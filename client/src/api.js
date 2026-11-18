export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export class ApiError extends Error {
  constructor(status, body) {
    // Prefer the first field-level message over the generic "Request validation failed"
    const detail = body?.error?.details?.[0]?.message;
    super(detail || body?.error?.message || `Request failed (${status})`);
    this.status = status;
    this.code = body?.error?.code;
    this.details = body?.error?.details;
  }
}

export async function api(path, { method = 'GET', body, token, signal } = {}) {
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    // fetch only rejects when the server can't be reached at all
    throw new ApiError(0, { error: { code: 'NETWORK', message: "Can't reach the server. Check your connection and try again." } });
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON body, e.g. a proxy error page */ }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}
