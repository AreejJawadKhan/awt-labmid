import Link from 'next/link';

export default function ResourceNotFound() {
  return (
    <section className="space-y-3 text-center">
      <p className="text-5xl font-bold text-indigo-800">404</p>
      <h1 className="text-xl font-semibold">We don&apos;t have that equipment</h1>
      <p className="text-slate-600">It may have been removed, or the link is wrong.</p>
      <Link href="/resources" className="btn">See all equipment</Link>
    </section>
  );
}
