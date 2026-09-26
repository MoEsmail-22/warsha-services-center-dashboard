import apiClient from '../client';
import { rethrowApiError, unwrapApiResponse } from '../errors';

export async function loginUser(credentials) {
  try {
    const response = await apiClient.post('/Auth/workshop/login', {
      email: credentials.email,
      password: credentials.password,
    });

    return unwrapApiResponse(response, 'Login failed');
  } catch (error) {
    return rethrowApiError(error, 'Login failed');
  }
}
