export function apiErrorMessage(error, fallback) {
  const body = error?.response?.data;
  const validationErrors = body?.errors;
  const fieldNames = {
    nameEn: 'English service name',
    nameAr: 'Arabic service name',
    minPrice: 'minimum price',
    maxPrice: 'maximum price',
    serviceCategoryId: 'service category',
    duration: 'duration',
    descriptionEn: 'English description',
    descriptionAr: 'Arabic description',
  };
  const details = Array.isArray(validationErrors)
    ? validationErrors.join('; ')
    : validationErrors && typeof validationErrors === 'object'
      ? Object.entries(validationErrors)
          .map(([field, messages]) => {
            const label = fieldNames[field] || field;
            const message = Array.isArray(messages) ? messages.join(', ') : String(messages);
            return `${label}: ${message}`;
          })
          .join('; ')
      : null;

  if (details) return `Please check: ${details}`;
  if (body?.message || body?.title || body?.detail) return body.message || body.title || body.detail;
  if (error?.response?.status === 401) return 'Your session has expired. Please log in again.';
  if (error?.response?.status === 403) return 'You do not have permission to perform this action.';
  if (error?.response?.status === 400) {
    return 'The service details could not be saved. Check the category, prices, duration, and required fields, then try again.';
  }
  if (error?.request && !error?.response) return 'Unable to reach the server. Check your connection.';
  return fallback;
}

export function unwrapApiResponse(response, fallback) {
  const result = response.data;
  if (result?.isSuccess === false) {
    const error = new Error(result.message || result.title || fallback);
    error.payload = result;
    throw error;
  }
  return result;
}

export function rethrowApiError(error, fallback) {
  if (error?.response) {
    const normalized = new Error(apiErrorMessage(error, fallback));
    normalized.payload = error.response.data;
    normalized.status = error.response.status;
    throw normalized;
  }

  if (error?.request && !error?.response) {
    throw new Error(apiErrorMessage(error, fallback));
  }

  throw error;
}
