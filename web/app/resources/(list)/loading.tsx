// In a route group so it covers only the list: above [id] it would turn the 404 status into 200.
export default function Loading() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading equipment…</span>
      <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-200" />)}
      </div>
    </div>
  );
}
