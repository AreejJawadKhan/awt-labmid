'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import BookingForm from './BookingForm';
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

  return (
    <div className="grid items-start gap-6 md:grid-cols-[1fr_20rem]">
      <section>
        <h1 className="mb-4 text-2xl font-bold">My loans</h1>
        {bookings.isPending && <p role="status">Loading your loans…</p>}
        {bookings.isError && (
          <div role="alert" className="card text-red-800">
            <p>{bookings.error.message}</p>
            <button className="btn-light mt-2" onClick={() => bookings.refetch()}>Try again</button>
          </div>
        )}
        {bookings.data?.data.length === 0 && <p>You have no loans yet.</p>}
        <ul aria-label="My loans" className="space-y-2">
          {bookings.data?.data.map((b) => (
            <li key={b.id} className={`card flex justify-between gap-3 ${b.id < 0 ? 'opacity-60' : ''}`}>
              <span>
                <span className="font-medium">{b.resourceName}</span> × {b.quantity}
                <span className="block text-sm text-slate-500">Return by {b.dueDate}</span>
              </span>
              <span className="text-sm capitalize">{b.id < 0 ? 'saving…' : b.status}</span>
            </li>
          ))}
        </ul>
      </section>
      <div>
        {resources.isError && <p role="alert" className="mb-2 text-red-800">{resources.error.message}</p>}
        {create.isSuccess && (
          <p role="status" className="mb-3 rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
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
  );
}
