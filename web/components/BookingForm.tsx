'use client';

import { useState } from 'react';
import type { NewBooking, Resource } from '@/lib/types';

interface Props {
  resources: Resource[];
  onSubmit: (booking: NewBooking) => void;
  pending?: boolean;
  /** Message returned by the API, e.g. "Not enough units left" on 409 */
  apiError?: string | null;
  initialResourceId?: string;
}

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

export default function BookingForm({ resources, onSubmit, pending, apiError, initialResourceId = '' }: Props) {
  const [resourceId, setResourceId] = useState(initialResourceId);
  const [quantity, setQuantity] = useState('1');
  const [dueDate, setDueDate] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!resourceId) next.resourceId = 'Choose an item';
    if (!/^[1-9]\d*$/.test(quantity)) next.quantity = 'Quantity must be a whole number, at least 1';
    if (!dueDate) next.dueDate = 'Choose a return date';
    else if (dueDate < today()) next.dueDate = 'Return date cannot be in the past';
    setErrors(next);
    if (Object.keys(next).length === 0) onSubmit({ resourceId: Number(resourceId), quantity: Number(quantity), dueDate });
  }

  const error = (field: string) =>
    errors[field] && <p className="mt-1 text-sm text-red-700">{errors[field]}</p>;

  return (
    <form onSubmit={submit} noValidate className="card space-y-3">
      <h2 className="font-semibold">Request a loan</h2>
      <div>
        <label htmlFor="resourceId" className="text-sm">Equipment</label>
        <select id="resourceId" className="input" value={resourceId} onChange={(e) => setResourceId(e.target.value)}>
          <option value="">Select…</option>
          {resources.map((r) => (
            <option key={r.id} value={r.id}>{r.name} ({r.availableQty} left)</option>
          ))}
        </select>
        {error('resourceId')}
      </div>
      <div>
        <label htmlFor="quantity" className="text-sm">Quantity</label>
        <input id="quantity" type="number" min={1} className="input" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        {error('quantity')}
      </div>
      <div>
        <label htmlFor="dueDate" className="text-sm">Return date</label>
        <input id="dueDate" type="date" min={today()} className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        {error('dueDate')}
      </div>
      {apiError && (
        <p role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-800">
          {apiError}
        </p>
      )}
      <button className="btn w-full" disabled={pending}>{pending ? 'Sending…' : 'Request loan'}</button>
    </form>
  );
}
