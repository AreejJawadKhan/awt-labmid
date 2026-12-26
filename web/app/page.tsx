import Link from 'next/link';

// SSG: no data and no request APIs, so it is built once.
export const dynamic = 'force-static';

export default function Home() {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">Campus Resource Booking</h1>
      <p className="max-w-2xl text-slate-600">
        Browse the lab equipment at CUI, check how many units are free, and request a loan online.
        Staff confirm requests and record returns.
      </p>
      <div className="flex gap-3">
        <Link href="/resources" className="btn">Browse equipment</Link>
        <Link href="/dashboard" className="btn-light">My loans</Link>
        <Link href="/login" className="btn-light">Log in</Link>
      </div>
    </section>
  );
}
