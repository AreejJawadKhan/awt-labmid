import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import ResourceCard from '@/components/ResourceCard';
import { apiFetch } from '@/lib/api';
import { correlationIdOf } from '@/lib/logger';
import type { Page, Resource } from '@/lib/types';

// SSR: rendered on every request, never cached, because stock and search results change.
export const dynamic = 'force-dynamic';

const LIMIT = 6;
const CATEGORIES = ['Electronics', 'Computing', 'Measurement', 'Media', 'Fabrication', 'Networking'];

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (typeof sp.q === 'string' ? sp.q : '').slice(0, 100);
  const page = Math.min(100000, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const query = new URLSearchParams({ page: String(page), limit: String(LIMIT), q });

  const res = await apiFetch(`/api/v1/resources?${query}`, {
    cache: 'no-store',
    correlationId: correlationIdOf(await headers()),
  });
  if (!res.ok) throw new Error(`Could not load equipment (${res.status})`);
  const { data, meta }: Page<Resource> = await res.json();
  const href = (p: number) => `/resources?${new URLSearchParams({ q, page: String(p) })}`;
  // A page past the end (old link, edited URL) goes to the last real page
  if (meta.totalPages > 0 && meta.page > meta.totalPages) redirect(href(meta.totalPages));

  const chip = (label: string, value: string) => (
    <Link
      key={label}
      href={value ? `/resources?q=${value}` : '/resources'}
      aria-current={q === value ? 'true' : undefined}
      className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${q === value ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-brand-300'}`}
    >
      {label}
    </Link>
  );

  return (
    <section className="space-y-6">
      <div>
        <p className="eyebrow">Catalogue</p>
        <h1 className="page-title">Lab equipment</h1>
        <p className="mt-1 text-slate-500">{meta.total} {meta.total === 1 ? 'item' : 'items'}{q && <> matching “{q}”</>}</p>
      </div>
      <form action="/resources" className="flex max-w-xl gap-2">
        <input key={q} name="q" type="search" defaultValue={q} placeholder="Search by name or category" aria-label="Search equipment" className="input !mt-0" />
        <button className="btn">Search</button>
      </form>
      <div className="flex flex-wrap gap-2">
        {chip('All', '')}
        {CATEGORIES.map((c) => chip(c, c))}
      </div>

      {data.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="font-semibold">No equipment matches your search</p>
          <Link href="/resources" className="btn-light mt-4">Show all equipment</Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((r) => <ResourceCard key={r.id} resource={r} />)}
        </div>
      )}

      {meta.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between text-sm">
          {meta.page > 1 ? <Link href={href(meta.page - 1)} className="btn-light">← Previous</Link> : <span />}
          <span className="text-slate-500">Page {meta.page} of {meta.totalPages}</span>
          {meta.page < meta.totalPages ? <Link href={href(meta.page + 1)} className="btn-light">Next →</Link> : <span />}
        </nav>
      )}
    </section>
  );
}
