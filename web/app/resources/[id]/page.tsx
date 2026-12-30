import Link from 'next/link';
import { notFound } from 'next/navigation';
import CategoryIcon from '@/components/CategoryIcon';
import StockMeter from '@/components/StockMeter';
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
    <div className="mx-auto max-w-4xl space-y-4">
      <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
        <Link href="/resources" className="font-medium text-brand-700 hover:underline">Equipment</Link> / {r.name}
      </nav>
      <article className="card grid overflow-hidden !p-0 md:grid-cols-[2fr_3fr]">
        <div className="grid min-h-48 place-items-center bg-gradient-to-br from-brand-50 to-brand-100 text-brand-600">
          <CategoryIcon category={r.category} className="size-24" />
        </div>
        <div className="space-y-5 p-6 sm:p-8">
          <div>
            <p className="eyebrow">{r.category}</p>
            <h1 className="page-title">{r.name}</h1>
            <p className="mt-2 text-slate-600">{r.description}</p>
          </div>
          <StockMeter available={r.availableQty} total={r.totalQty} />
          <div className="flex flex-wrap gap-3">
            {r.availableQty > 0 && <Link href={`/dashboard?resource=${r.id}`} className="btn">Request a loan</Link>}
            <Link href="/resources" className="btn-light">Back to list</Link>
          </div>
          <p className="text-xs text-slate-400">Availability refreshes about once a minute.</p>
        </div>
      </article>
    </div>
  );
}
