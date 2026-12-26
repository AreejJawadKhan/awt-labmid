import { forwardAs } from '@/lib/proxy';

export const dynamic = 'force-dynamic';
export const GET = (request: Request) => forwardAs('student', request, '/api/v1/bookings/mine');
