'use client';

import { getSession, signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

export default function LoginForm() {
  const params = useSearchParams();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const result = await signIn('credentials', {
      username: form.get('username'),
      password: form.get('password'),
      redirect: false,
    });
    if (!result?.ok || result.error) {
      setError(result?.error === 'CredentialsSignin' ? 'Invalid username or password' : 'Login is unavailable, try again');
      setBusy(false);
      return;
    }
    const session = await getSession();
    const callback = params.get('callbackUrl') ?? '';
    // Only same-site paths, so the link cannot send users elsewhere
    const safe = /^\/(?![/\\])/.test(callback) ? callback : null;
    window.location.assign(safe ?? (session?.user.role === 'staff' ? '/staff' : '/dashboard'));
  }

  return (
    <form method="post" onSubmit={submit} className="card mx-auto max-w-sm space-y-3">
      <h1 className="text-xl font-bold">Log in</h1>
      <div>
        <label htmlFor="username" className="text-sm">Username</label>
        <input id="username" name="username" required autoComplete="username" className="input" />
      </div>
      <div>
        <label htmlFor="password" className="text-sm">Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
    </form>
  );
}
