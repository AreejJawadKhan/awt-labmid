import { NextResponse } from 'next/server';
import { apiFetch } from '@/lib/api';
import { correlationIdOf, requestLogger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const correlationId = correlationIdOf(request.headers);
  let api: 'up' | 'down' = 'down';
  try {
    // The API's own /health also fails (503) when its database is down
    const res = await apiFetch('/health', { cache: 'no-store', signal: AbortSignal.timeout(5000), correlationId });
    if (res.ok) api = 'up';
  } catch {
    // already logged by apiFetch
  }
  const status = api === 'up' ? 200 : 503;
  requestLogger(correlationId).info({ status, api }, 'health check completed');
  return NextResponse.json(
    {
      status: api === 'up' ? 'ok' : 'degraded',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      dependencies: { api },
    },
    { status, headers: { 'cache-control': 'no-store' } },
  );
}
