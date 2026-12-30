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
const inOneYear = () => new Date(Date.now() + 365 * 864e5).toLocaleDateString('en-CA');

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
    else if (Number(quantity) > 1000) next.quantity = 'You can request at most 1000 units';
    if (!dueDate) next.dueDate = 'Choose a return date';
    else if (dueDate < today()) next.dueDate = 'Return date cannot be in the past';
    else if (dueDate > inOneYear()) next.dueDate = 'Return date must be within a year';
    setErrors(next);
    if (Object.keys(next).length === 0) onSubmit({ resourceId: Number(resourceId), quantity: Number(quantity), dueDate });
  }

  const error = (field: string) =>
    errors[field] && <p id={`${field}-error`} className="mt-1 text-sm text-red-700">{errors[field]}</p>;
  const aria = (field: string) => ({ 'aria-invalid': !!errors[field], 'aria-describedby': errors[field] ? `${field}-error` : undefined });

  return (
    <form onSubmit={submit} noValidate className="card space-y-4">
      <div>
        <h2 className="text-lg font-bold">Request a loan</h2>
        <p className="text-sm text-slate-500">Units are held as soon as you submit.</p>
      </div>
      <div>
        <label htmlFor="resourceId" className="label">Equipment</label>
        <select id="resourceId" {...aria('resourceId')} className="input" value={resourceId} onChange={(e) => setResourceId(e.target.value)}>
          <option value="">Select…</option>
          {resources.map((r) => (
            <option key={r.id} value={r.id}>{r.name} ({r.availableQty} left)</option>
          ))}
        </select>
        {error('resourceId')}
      </div>
      <div>
        <label htmlFor="quantity" className="label">Quantity</label>
        <input id="quantity" {...aria('quantity')} type="number" min={1} className="input" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        {error('quantity')}
      </div>
      <div>
        <label htmlFor="dueDate" className="label">Return date</label>
        <input id="dueDate" {...aria('dueDate')} type="date" min={today()} max={inOneYear()} className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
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
