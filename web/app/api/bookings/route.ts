import { forwardAs } from '@/lib/proxy';

export const POST = (request: Request) => forwardAs('student', request, '/api/v1/bookings');
