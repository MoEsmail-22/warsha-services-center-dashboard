import axios from 'axios';

const baseURL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
const refreshTokenPath = import.meta.env.VITE_REFRESH_TOKEN_PATH || '/Auth/client/refresh-token';
const REFRESH_INTERVAL_MS = 60 * 1000;

const apiClient = axios.create({
  baseURL,
  headers: {
    Accept: '*/*',
    'Content-Type': 'application/json',
  },
});

let refreshPromise = null;

const getTokenValue = (payload, keys) => {
  const sources = [payload?.data?.tokens, payload?.data, payload?.tokens, payload];

  for (const source of sources) {
    for (const key of keys) {
      if (typeof source?.[key] === 'string' && source[key]) return source[key];
    }
  }

  return null;
};

function getTokenData(payload) {
  return payload?.data?.tokens || payload?.data || payload?.tokens || payload || {};
}

export function persistAuthTokens(payload) {
  const accessToken = getTokenValue(payload, ['accessToken', 'access_token', 'token']);
  const refreshToken = getTokenValue(payload, ['refreshToken', 'refresh_token']);
  const tokenData = getTokenData(payload);

  if (accessToken) localStorage.setItem('auth_token', accessToken);
  if (refreshToken) localStorage.setItem('auth_refresh_token', refreshToken);
  if (tokenData.expiresAt) localStorage.setItem('auth_token_expires_at', tokenData.expiresAt);
  if (tokenData.refreshTokenExpiresAt) {
    localStorage.setItem('auth_refresh_token_expires_at', tokenData.refreshTokenExpiresAt);
  }

  return { accessToken, refreshToken };
}

function clearSavedSession() {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_token_expires_at');
    localStorage.removeItem('auth_refresh_token');
    localStorage.removeItem('auth_refresh_token_expires_at');
    localStorage.removeItem('auth_user');
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('auth:session-expired'));
  }
}

async function refreshAccessToken(refreshToken) {
  const response = await axios.post(
    `${baseURL}/${refreshTokenPath.replace(/^\//, '')}`,
    { refreshToken },
    {
      headers: {
        Accept: '*/*',
        'Content-Type': 'application/json',
      },
    }
  );
  const result = response.data;

  if (result?.isSuccess !== true) {
    throw new Error(result?.message || 'Unable to refresh the session.');
  }

  const tokens = persistAuthTokens(result);
  if (!tokens.accessToken) throw new Error('The refresh endpoint returned no access token.');

  return tokens.accessToken;
}

function getSharedRefreshPromise(refreshToken) {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken(refreshToken).finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

export const isDemoMode = () =>
  typeof localStorage !== 'undefined' && localStorage.getItem('demo_mode') === 'true';

async function refreshSessionOnInterval() {
  if (
    typeof localStorage === 'undefined' ||
    isDemoMode() ||
    (import.meta.env.VITE_ENABLE_DEV_AUTH === 'true' && import.meta.env.VITE_DEV_ACCESS_TOKEN)
  ) {
    return;
  }

  const refreshToken = localStorage.getItem('auth_refresh_token');
  if (!localStorage.getItem('auth_token') || !refreshToken) return;

  try {
    await getSharedRefreshPromise(refreshToken);
  } catch (error) {
    console.error('Scheduled token refresh failed:', error);
    clearSavedSession();
  }
}

if (typeof window !== 'undefined' && !window.__warshaAuthRefreshTimer) {
  window.__warshaAuthRefreshTimer = window.setInterval(() => {
    void refreshSessionOnInterval();
  }, REFRESH_INTERVAL_MS);
}

apiClient.interceptors.request.use((config) => {
  // Keep demo mode local while returning the API response envelope.
  if (isDemoMode()) {
    config.adapter = async (requestConfig) => ({
      data: { isSuccess: true, data: [], message: 'demo' },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: requestConfig,
      request: {},
    });
    return config;
  }

  const devAuthEnabled = import.meta.env.VITE_ENABLE_DEV_AUTH === 'true';
  const token =
    devAuthEnabled && import.meta.env.VITE_DEV_ACCESS_TOKEN
      ? import.meta.env.VITE_DEV_ACCESS_TOKEN
      : typeof localStorage !== 'undefined'
        ? localStorage.getItem('auth_token')
        : null;

  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const isRefreshRequest = originalRequest?.url?.includes('/Auth/client/refresh-token');
    const devAuthEnabled = import.meta.env.VITE_ENABLE_DEV_AUTH === 'true';

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isRefreshRequest ||
      isDemoMode() ||
      (devAuthEnabled && import.meta.env.VITE_DEV_ACCESS_TOKEN)
    ) {
      return Promise.reject(error);
    }

    const refreshToken = localStorage.getItem('auth_refresh_token');
    if (!refreshToken) {
      clearSavedSession();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const accessToken = await getSharedRefreshPromise(refreshToken);
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      console.error('Token refresh failed:', refreshError);
      clearSavedSession();
      return Promise.reject(refreshError);
    }
  }
);

export default apiClient;
