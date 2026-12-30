'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

export default function NavBar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const role = session?.user.role;

  const link = (href: string, label: string) => {
    const active = pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`rounded-lg px-3 py-2 font-medium transition ${active ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-1 px-4 py-3 text-sm">
        <Link href="/" className="mr-auto flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={32} height={32} />
          <span className="leading-tight max-[430px]:sr-only">
            <span className="block text-base font-bold text-slate-900">CUI Lab Booking</span>
            <span className="hidden text-xs text-slate-500 sm:block">Campus equipment service</span>
          </span>
        </Link>
        {link('/resources', 'Equipment')}
        {role === 'student' && link('/dashboard', 'My loans')}
        {role === 'staff' && link('/staff', 'Staff')}
        {status === 'authenticated' ? (
          <span className="ml-2 flex items-center gap-2">
            <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-brand-950 text-xs font-bold text-white">
              {session.user.name?.charAt(0)}
            </span>
            <button className="btn-light" onClick={() => signOut({ callbackUrl: '/' })}>
              Log out<span className="sr-only"> ({session.user.name})</span>
            </button>
          </span>
        ) : (
          <Link href="/login" className="btn ml-2">Log in</Link>
        )}
      </nav>
    </header>
  );
}
