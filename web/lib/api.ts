import { CORRELATION_HEADER, requestLogger } from './logger';

export const apiBaseUrl = () => (process.env.API_BASE_URL ?? 'http://localhost:4000').replace(/\/+$/, '');

interface ApiOptions extends RequestInit {
  token?: string;
  /** Pass for request-time calls so the call is logged and forwarded with the id. */
  correlationId?: string;
  next?: { revalidate?: number };
}

/** Server-side call to the Express API. Never imported by Client Components. */
export async function apiFetch(path: string, { token, correlationId, headers, ...init }: ApiOptions = {}) {
  const h = new Headers(headers);
  if (token) h.set('authorization', `Bearer ${token}`);
  if (init.body) h.set('content-type', 'application/json');
  if (correlationId) h.set(CORRELATION_HEADER, correlationId);

  const started = Date.now();
  const log = correlationId ? requestLogger(correlationId) : null;
  try {
    const res = await fetch(`${apiBaseUrl()}${path}`, {
      signal: AbortSignal.timeout(8000),
      ...init,
      headers: h,
    });
    log?.info({ method: init.method ?? 'GET', path, status: res.status, ms: Date.now() - started }, 'upstream API call');
    return res;
  } catch (err) {
    log?.error({ path, ms: Date.now() - started, err }, 'upstream API unreachable');
    throw err;
  }
}
