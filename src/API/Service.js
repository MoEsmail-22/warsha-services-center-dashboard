import apiClient from './client';
import { rethrowApiError, unwrapApiResponse } from './errors';

async function request(action, requestFn) {
  try {
    const response = await requestFn();
    return unwrapApiResponse(response, `${action} failed`);
  } catch (error) {
    return rethrowApiError(error, `${action} failed`);
  }
}

export const getServices = () => request('Loading services', () => apiClient.get('/Workshop/service'));

export const createService = (serviceData) =>
  request('Creating service', () => apiClient.post('/Workshop/service', serviceData));

export const editService = (id, serviceData) =>
  request('Updating service', () => apiClient.put(`/Workshop/service/${id}`, serviceData));

export const removeService = (id) =>
  request('Deleting service', () => apiClient.delete(`/Workshop/service/${id}`));

export const updateProfile = (id, profileData) =>
  request('Profile update', () => apiClient.post(`/Workshop/update-profile/${id}`, profileData));

export const updateSettings = (id, settingsData) =>
  request('Settings update', () => apiClient.post(`/Workshop/update-settings/${id}`, settingsData));
