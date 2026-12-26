import { NextResponse } from 'next/server';
import { apiFetch } from './api';
import { getApiToken, getSession } from './auth';
import { correlationIdOf, requestLogger } from './logger';
import type { Role } from './types';

/**
 * Forwards a browser request to the API with the user's token.
 * The session and role are checked here, independently of the middleware.
 */
export async function forwardAs(role: Role, request: Request, path: string) {
  const correlationId = correlationIdOf(request.headers);
  const log = requestLogger(correlationId);
  const session = await getSession();
  const token = session ? await getApiToken() : undefined;

  const reply = (status: number, body: unknown) => {
    log.info({ method: request.method, url: new URL(request.url).pathname, status }, 'request completed');
    return NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } });
  };
  const fail = (status: number, message: string) => reply(status, { error: { message } });

  if (!session || !token) return fail(401, 'Please log in');
  if (session.user.role !== role) return fail(403, `Only ${role} accounts can do this`);

  try {
    const res = await apiFetch(path, {
      method: request.method,
      body: request.method === 'GET' ? undefined : await request.text(),
      token,
      correlationId,
      cache: 'no-store',
    });
    return reply(res.status, await res.json());
  } catch {
    return fail(502, 'The booking API is unreachable');
  }
}
