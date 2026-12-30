import Link from 'next/link';
import CategoryIcon from '@/components/CategoryIcon';

// SSG: no data and no request APIs, so it is built once.
export const dynamic = 'force-static';

const CATEGORIES = ['Electronics', 'Computing', 'Measurement', 'Media', 'Fabrication', 'Networking'];
const STEPS = [
  ['Find equipment', 'Search the catalogue and see how many units are free.'],
  ['Request a loan', 'Choose a quantity and return date. Units are held for you at once.'],
  ['Collect and return', 'Staff confirm your request and record the return.'],
];

export default function Home() {
  return (
    <div className="space-y-12">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-700 to-brand-600 px-6 py-14 text-white sm:px-12">
        <p className="text-sm font-semibold uppercase tracking-wider text-accent-400">COMSATS University Islamabad</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">Borrow lab equipment without the paperwork</h1>
        <p className="mt-4 max-w-xl text-lg text-blue-100">
          Check what is available, request a loan online and follow its status from your dashboard.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/resources" className="btn-light !border-transparent !px-5 !py-3">Browse equipment</Link>
          <Link href="/dashboard" className="btn !border !border-white/40 !bg-white/10 !px-5 !py-3 hover:!bg-white/20">My loans</Link>
        </div>
      </section>

      <section aria-labelledby="categories">
        <h2 id="categories" className="text-xl font-bold">Browse by category</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((c) => (
            <li key={c}>
              <Link href={`/resources?q=${c}`} className="card flex flex-col items-center gap-2 !p-4 text-sm font-medium transition hover:border-brand-300 hover:shadow-md">
                <span className="text-brand-600"><CategoryIcon category={c} className="size-7" /></span>
                {c}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how">
        <h2 id="how" className="text-xl font-bold">How it works</h2>
        <ol className="mt-4 grid gap-4 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="card">
              <span className="grid size-9 place-items-center rounded-full bg-brand-50 font-bold text-brand-700">{i + 1}</span>
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-slate-500">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
