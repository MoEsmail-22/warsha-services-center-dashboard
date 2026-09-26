import apiClient from '../client';
import { rethrowApiError, unwrapApiResponse } from '../errors';

export async function forgotPassword(email) {
  try {
    const response = await apiClient.post('/Auth/workshop/forgot-password', { email });
    return unwrapApiResponse(response, 'Password reset request failed');
  } catch (error) {
    return rethrowApiError(error, 'Password reset request failed');
  }
}
