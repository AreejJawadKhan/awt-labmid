import Link from 'next/link';
import type { Resource } from '@/lib/types';

export default function ResourceCard({ resource }: { resource: Resource }) {
  const { id, name, category, availableQty, totalQty } = resource;
  return (
    <article className="card flex flex-col gap-2">
      <p className="text-xs uppercase tracking-wide text-slate-500">{category}</p>
      <h2 className="font-semibold">
        <Link href={`/resources/${id}`} className="hover:underline">{name}</Link>
      </h2>
      <p className={availableQty > 0 ? 'text-sm text-emerald-700' : 'text-sm text-red-700'}>
        {availableQty > 0 ? `${availableQty} of ${totalQty} available` : 'Out of stock'}
      </p>
    </article>
  );
}
