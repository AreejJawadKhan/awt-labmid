import Link from 'next/link';
import { headers } from 'next/headers';
import ResourceCard from '@/components/ResourceCard';
import { apiFetch } from '@/lib/api';
import { correlationIdOf } from '@/lib/logger';
import type { Page, Resource } from '@/lib/types';

// SSR: rendered on every request, never cached, because stock and search results change.
export const dynamic = 'force-dynamic';

const LIMIT = 6;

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

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">Lab equipment</h1>
      <form action="/resources" className="flex gap-2">
        <input key={q} name="q" defaultValue={q} placeholder="Search name or category" aria-label="Search equipment" className="input max-w-sm" />
        <button className="btn">Search</button>
      </form>

      {data.length === 0 ? (
        <p>No equipment matches your search. <Link href="/resources" className="underline">Show all</Link></p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((r) => <ResourceCard key={r.id} resource={r} />)}
        </div>
      )}

      <nav aria-label="Pagination" className="flex items-center gap-3 text-sm">
        {meta.page > 1 && <Link href={href(meta.page - 1)} className="btn-light">Previous</Link>}
        <span>Page {meta.page} of {Math.max(meta.totalPages, 1)} · {meta.total} items</span>
        {meta.page < meta.totalPages && <Link href={href(meta.page + 1)} className="btn-light">Next</Link>}
      </nav>
    </section>
  );
}
