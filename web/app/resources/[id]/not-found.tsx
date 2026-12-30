import Link from 'next/link';

export default function ResourceNotFound() {
  return (
    <section className="card mx-auto max-w-lg space-y-4 py-14 text-center">
      <p className="text-6xl font-bold text-brand-600">404</p>
      <h1 className="text-xl font-semibold">We don&apos;t have that equipment</h1>
      <p className="text-slate-600">It may have been removed, or the link is wrong.</p>
      <Link href="/resources" className="btn">See all equipment</Link>
    </section>
  );
}
