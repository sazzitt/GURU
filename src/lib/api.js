const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const url = `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(url, {
      method: options.method || 'GET',
      credentials: 'include', // Send & receive HTTP-only auth cookies
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Could not reach the API server. Make sure the backend is running on port 4000.'
    );
  }

  if (response.status === 204) return null;

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errPayload = data?.error || {};
    if (!data && response.status >= 500) {
      throw new ApiError(
        503,
        'NETWORK_ERROR',
        'Backend API is not running on port 4000. Configure server/.env and start it with: cd server && npm run dev'
      );
    }
    throw new ApiError(
      response.status,
      errPayload.code || 'REQUEST_FAILED',
      errPayload.message || `Request failed (${response.status})`,
      errPayload.details
    );
  }

  return data;
}
