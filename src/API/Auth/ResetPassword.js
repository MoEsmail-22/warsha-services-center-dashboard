import apiClient from '../client';
import { rethrowApiError, unwrapApiResponse } from '../errors';

export async function resetPassword(resetData) {
  try {
    const response = await apiClient.post('/Auth/workshop/reset-password', resetData);
    return unwrapApiResponse(response, 'Password reset failed');
  } catch (error) {
    return rethrowApiError(error, 'Password reset failed');
  }
}
