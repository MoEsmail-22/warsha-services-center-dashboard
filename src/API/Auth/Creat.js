import apiClient from '../client';
import { rethrowApiError, unwrapApiResponse } from '../errors';

export async function createWorkshop(workshopData) {
  try {
    const response = await apiClient.post('/Auth/workshop/create', workshopData);
    return unwrapApiResponse(response, 'Registration failed');
  } catch (error) {
    return rethrowApiError(error, 'Registration failed');
  }
}
