import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { getApiToken, getSession } from '@/lib/auth';
import { correlationIdOf } from '@/lib/logger';
import type { Booking, BookingStatus } from '@/lib/types';
import { changeStatus } from './actions';

export const dynamic = 'force-dynamic';

// Forward only, mirroring the API's rule
const NEXT: Record<BookingStatus, BookingStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};
const LABEL: Record<BookingStatus, string> = { pending: 'Pending', confirmed: 'Confirm', completed: 'Mark returned', cancelled: 'Cancel' };

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  // Checked again on the server, not only in the middleware
  const session = await getSession();
  if (!session) redirect('/login?callbackUrl=/staff');
  if (session.user.role !== 'staff') redirect('/dashboard');

  const res = await apiFetch('/api/v1/bookings', {
    token: await getApiToken(),
    correlationId: correlationIdOf(await headers()),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Could not load loans (${res.status})`);
  const { data }: { data: Booking[] } = await res.json();
  const { error } = await searchParams;

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">All loans</h1>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {data.length === 0 && <p>No loans yet.</p>}
      <ul className="space-y-2">
        {data.map((b) => (
          <li key={b.id} className="card flex flex-wrap items-center justify-between gap-3">
            <span>
              <span className="font-medium">{b.resourceName}</span> × {b.quantity}
              <span className="block text-sm text-slate-500">{b.userName} · return by {b.dueDate}</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="text-sm capitalize">{b.status}</span>
              {NEXT[b.status].map((status) => (
                <form key={status} action={changeStatus}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="status" value={status} />
                  <button className="btn-light">{LABEL[status]}</button>
                </form>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
