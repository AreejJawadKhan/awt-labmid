import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="card mx-auto max-w-lg space-y-4 py-14 text-center">
      <p className="text-6xl font-bold text-brand-600">404</p>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link href="/" className="btn">Go home</Link>
    </section>
  );
}
