import Link from 'next/link';
import { notFound } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import type { Page, Resource } from '@/lib/types';

// ISR: cached HTML, regenerated at most every 60 seconds.
export const revalidate = 60;

export async function generateStaticParams() {
  try {
    const res = await apiFetch('/api/v1/resources?limit=100', { next: { revalidate } });
    if (!res.ok) return [];
    const { data }: Page<Resource> = await res.json();
    return data.map((r) => ({ id: String(r.id) }));
  } catch {
    return []; // API not reachable at build time: pages are generated on first visit instead
  }
}

export default async function ResourcePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();

  const res = await apiFetch(`/api/v1/resources/${id}`, { next: { revalidate } });
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`Could not load this item (${res.status})`);
  const r: Resource = await res.json();

  return (
    <article className="card max-w-xl space-y-3">
      <p className="text-xs uppercase tracking-wide text-slate-500">{r.category}</p>
      <h1 className="text-2xl font-bold">{r.name}</h1>
      <p className="text-slate-600">{r.description}</p>
      <p>{r.availableQty} of {r.totalQty} units available</p>
      <p className="text-xs text-slate-500">Availability refreshes about once a minute.</p>
      <div className="flex gap-3">
        <Link href={`/dashboard?resource=${r.id}`} className="btn">Request a loan</Link>
        <Link href="/resources" className="btn-light">Back to list</Link>
      </div>
    </article>
  );
}
