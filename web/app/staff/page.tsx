import { headers } from 'next/headers';
import Link from 'next/link';
import Stats from '@/components/Stats';
import StatusBadge from '@/components/StatusBadge';
import StatusButton from '@/components/StatusButton';
import { formatDate } from '@/lib/format';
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
const LABEL: Record<BookingStatus, string> = { pending: 'Pending', confirmed: 'Confirm', completed: 'Mark returned', cancelled: 'Cancel loan' };

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ error?: string; status?: string }> }) {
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
  const { error, status: wanted } = await searchParams;
  const filter = wanted && wanted in NEXT ? (wanted as BookingStatus) : null;
  const shown = filter ? data.filter((b) => b.status === filter) : data;
  const count = (status: BookingStatus) => data.filter((b) => b.status === status).length;

  return (
    <section className="space-y-6">
      <div>
        <p className="eyebrow">Staff area</p>
        <h1 className="page-title">All loans</h1>
      </div>
      <Stats items={[
        { label: 'Waiting for approval', value: count('pending') },
        { label: 'Out on loan', value: count('confirmed') },
        { label: 'Returned', value: count('completed') },
      ]} />
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {[null, ...(Object.keys(NEXT) as BookingStatus[])].map((s) => (
          <Link
            key={s ?? 'all'}
            href={s ? `/staff?status=${s}` : '/staff'}
            aria-current={filter === s ? 'true' : undefined}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium capitalize ${filter === s ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-600'}`}
          >
            {s ?? 'all'}
          </Link>
        ))}
      </nav>
      {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {shown.length === 0 && <p className="card text-center text-slate-500">No loans to show.</p>}
      <ul className="space-y-3">
        {shown.map((b) => (
          <li key={b.id} className="card flex flex-wrap items-center justify-between gap-3 !p-4">
            <span>
              <span className="font-semibold">{b.resourceName}</span>
              <span className="text-slate-500"> × {b.quantity}</span>
              <span className="block text-sm text-slate-500">{b.userName} · return by {formatDate(b.dueDate)}</span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge status={b.status} />
              {NEXT[b.status].map((status) => (
                <form key={status} action={changeStatus}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="status" value={status} />
                  <StatusButton
                    label={LABEL[status]}
                    danger={status === 'cancelled'}
                    confirmText={status === 'cancelled' ? `Cancel the loan of ${b.resourceName} for ${b.userName}?` : undefined}
                  />
                </form>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
