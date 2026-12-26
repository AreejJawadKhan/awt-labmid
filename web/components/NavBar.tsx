'use client';

import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';

export default function NavBar() {
  const { data: session, status } = useSession();
  const role = session?.user.role;
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3 text-sm">
        <Link href="/" className="mr-auto text-base font-semibold text-indigo-800">CUI Lab Booking</Link>
        <Link href="/resources">Equipment</Link>
        {role === 'student' && <Link href="/dashboard">My loans</Link>}
        {role === 'staff' && <Link href="/staff">Staff</Link>}
        {status === 'authenticated' ? (
          <button className="btn-light" onClick={() => signOut({ callbackUrl: '/' })}>
            Log out ({session.user.name})
          </button>
        ) : (
          <Link href="/login" className="btn-light">Log in</Link>
        )}
      </nav>
    </header>
  );
}
