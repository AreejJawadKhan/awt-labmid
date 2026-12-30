export default function Stats({ items }: { items: { label: string; value: number }[] }) {
  return (
    <dl className="grid grid-cols-3 gap-3">
      {items.map((s) => (
        <div key={s.label} className="card !p-4">
          <dt className="text-xs font-medium text-slate-500 sm:text-sm">{s.label}</dt>
          <dd className="mt-1 text-2xl font-bold text-slate-900">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
