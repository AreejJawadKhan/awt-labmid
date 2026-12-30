import Link from 'next/link';
import CategoryIcon from './CategoryIcon';
import StockMeter from './StockMeter';
import type { Resource } from '@/lib/types';

export default function ResourceCard({ resource }: { resource: Resource }) {
  const { id, name, description, category, availableQty, totalQty } = resource;
  return (
    <article className="card group relative flex flex-col gap-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
          <CategoryIcon category={category} />
        </span>
        <p className="eyebrow">{category}</p>
      </div>
      <div className="flex-1">
        <h2 className="font-semibold text-slate-900 group-hover:text-brand-700">
          {/* The stretched link makes the whole card clickable */}
          <Link href={`/resources/${id}`} className="after:absolute after:inset-0">{name}</Link>
        </h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <StockMeter available={availableQty} total={totalQty} />
    </article>
  );
}
