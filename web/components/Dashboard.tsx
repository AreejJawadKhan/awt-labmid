'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import Link from 'next/link';
import BookingForm from './BookingForm';
import Stats from './Stats';
import StatusBadge from './StatusBadge';
import { formatDate } from '@/lib/format';
import type { Booking, NewBooking, Page, Resource } from '@/lib/types';

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => null);
  // Session ended: send the user to log in again
  if (res.status === 401) window.location.assign('/login?callbackUrl=/dashboard');
  if (!res.ok) throw new Error(body?.error?.message ?? `Request failed (${res.status})`);
  return body as T;
}

const BOOKINGS = ['bookings', 'mine'] as const;

export default function Dashboard({ initialResourceId }: { initialResourceId?: string }) {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(0); // changing the form's key clears it after a success
  const bookings = useQuery({ queryKey: BOOKINGS, queryFn: () => getJson<{ data: Booking[] }>('/api/bookings/mine') });
  const resources = useQuery({ queryKey: ['resources'], queryFn: () => getJson<Page<Resource>>('/api/resources') });

  const create = useMutation({
    mutationFn: (input: NewBooking) =>
      getJson<Booking>('/api/bookings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
      }),
    // Optimistic update: show the loan before the server answers
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: BOOKINGS });
      const previous = queryClient.getQueryData<{ data: Booking[] }>(BOOKINGS);
      const optimistic: Booking = {
        ...input,
        id: -Date.now(), // negative ids mark rows that are not saved yet
        resourceName: resources.data?.data.find((r) => r.id === input.resourceId)?.name ?? 'Equipment',
        userName: '',
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      queryClient.setQueryData<{ data: Booking[] }>(BOOKINGS, { data: [optimistic, ...(previous?.data ?? [])] });
      return { previous };
    },
    onSuccess: () => setSaved((n) => n + 1),
    // Roll back if the API refuses
    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(BOOKINGS, context.previous);
      else queryClient.removeQueries({ queryKey: BOOKINGS });
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: BOOKINGS }),
        queryClient.invalidateQueries({ queryKey: ['resources'] }),
      ]),
  });

  const loans = bookings.data?.data ?? [];
  const count = (status: Booking['status']) => loans.filter((b) => b.status === status).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Student dashboard</p>
        <h1 className="page-title">My loans</h1>
      </div>
      {bookings.data && (
        <Stats items={[
          { label: 'Pending', value: count('pending') },
          { label: 'Confirmed', value: count('confirmed') },
          { label: 'Returned', value: count('completed') },
        ]} />
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <section>
          {bookings.isPending && <p role="status" className="card animate-pulse text-slate-500">Loading your loans…</p>}
          {bookings.isError && (
            <div role="alert" className="card text-red-800">
              <p>{bookings.error.message}</p>
              <button className="btn-light mt-2" onClick={() => bookings.refetch()}>Try again</button>
            </div>
          )}
          {bookings.data && loans.length === 0 && (
            <div className="card py-12 text-center">
              <p className="font-semibold">You have no loans yet</p>
              <p className="mt-1 text-sm text-slate-500">Use the form to make your first request.</p>
              <Link href="/resources" className="btn-light mt-4">Browse equipment</Link>
            </div>
          )}
          <ul aria-label="My loans" className="space-y-3">
            {loans.map((b) => (
              <li key={b.id} className={`card flex items-center justify-between gap-3 !p-4 ${b.id < 0 ? 'border-dashed opacity-60' : ''}`}>
                <span>
                  <span className="font-semibold">{b.resourceName}</span>
                  <span className="text-slate-500"> × {b.quantity}</span>
                  <span className="block text-sm text-slate-500">Return by <time dateTime={b.dueDate}>{formatDate(b.dueDate)}</time></span>
                </span>
                <StatusBadge status={b.id < 0 ? 'saving…' : b.status} />
              </li>
            ))}
          </ul>
        </section>
        <div className="order-first lg:order-none lg:sticky lg:top-24">
          {resources.isError && <p role="alert" className="mb-3 text-red-800">{resources.error.message}</p>}
          {create.isSuccess && (
            <p role="status" className="mb-3 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
              Loan requested
            </p>
          )}
          <BookingForm
            key={saved}
            resources={resources.data?.data ?? []}
            onSubmit={(input) => create.mutate(input)}
            pending={create.isPending || bookings.isPending}
            apiError={create.error?.message}
            initialResourceId={saved === 0 ? initialResourceId : undefined}
          />
        </div>
      </div>
    </div>
  );
}
