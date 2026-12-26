'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section role="alert" className="space-y-3 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="text-slate-600">The booking service may be unavailable. Please try again.</p>
      <button className="btn" onClick={reset}>Try again</button>
    </section>
  );
}
