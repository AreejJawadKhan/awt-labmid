import { NextResponse } from 'next/server';
import { apiFetch } from '@/lib/api';
import { correlationIdOf } from '@/lib/logger';

export const dynamic = 'force-dynamic';

// Options for the booking form (public data)
export async function GET(request: Request) {
  try {
    const res = await apiFetch('/api/v1/resources?limit=100', {
      cache: 'no-store',
      correlationId: correlationIdOf(request.headers),
    });
    return NextResponse.json(await res.json(), { status: res.status });
  } catch {
    return NextResponse.json({ error: { message: 'The booking API is unreachable' } }, { status: 502 });
  }
}
