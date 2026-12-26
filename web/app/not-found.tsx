import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="space-y-3 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link href="/" className="btn">Go home</Link>
    </section>
  );
}
