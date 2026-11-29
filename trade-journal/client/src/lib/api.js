const BASE_URL = '/api';

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

/** Builds a query string, skipping empty values. */
export function toQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') sp.append(key, String(value));
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export async function request(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(data.message || 'Something went wrong', res.status, data.errors);
  }
  return data;
}

export const authApi = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
};

export const tradeApi = {
  list: (params) => request(`/trades${toQuery(params)}`),
  get: (id) => request(`/trades/${id}`),
  create: (body) => request('/trades', { method: 'POST', body }),
  update: (id, body) => request(`/trades/${id}`, { method: 'PUT', body }),
  remove: (id) => request(`/trades/${id}`, { method: 'DELETE' }),
  duplicate: (id) => request(`/trades/${id}/duplicate`, { method: 'POST' }),
};

export const strategyApi = {
  list: () => request('/strategies'),
  create: (body) => request('/strategies', { method: 'POST', body }),
  remove: (id) => request(`/strategies/${id}`, { method: 'DELETE' }),
};
