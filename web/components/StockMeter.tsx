export default function StockMeter({ available, total }: { available: number; total: number }) {
  const share = total > 0 ? available / total : 0;
  const tone = available === 0 ? 'text-red-700' : share <= 0.35 ? 'text-amber-700' : 'text-emerald-700';
  const bar = share <= 0.35 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div>
      <p className={`text-sm font-semibold ${tone}`}>
        {available > 0 ? `${available} of ${total} available` : 'Out of stock'}
      </p>
      <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${share * 100}%` }} />
      </div>
    </div>
  );
}
