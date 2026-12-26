import { forwardAs } from '@/lib/proxy';

export const dynamic = 'force-dynamic';
// Role is checked inside forwardAs; the middleware matcher is not relied on.
export const GET = (request: Request) => forwardAs('staff', request, '/api/v1/bookings');
