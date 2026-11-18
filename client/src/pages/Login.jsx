import { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../auth.jsx';
import { InlineError, fieldErrors } from '../ui.jsx';
import BookingDemo from '../demo/BookingDemo.jsx';

export default function Login() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); };
  const isLogin = mode === 'login';

  async function submit(e) {
    e.preventDefault();
    setFormError('');
    setErrors({});
    setBusy(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-label="How booking works">
        <div className="auth-copy">
          <p className="eyebrow">COMSATS University Islamabad</p>
          <h1>Borrow lab equipment without the queue.</h1>
          <p className="lead">See what's on the shelf right now, request it in one click, and follow your loan live from pending to returned.</p>
        </div>
        <div className="auth-demo" aria-hidden="true">
          <BookingDemo />
        </div>
      </section>

      <section className="auth-panel">
        <form className="auth-card" onSubmit={submit} noValidate>
          <h2>{isLogin ? 'Sign in' : 'Create a student account'}</h2>
          <p className="muted">{isLogin ? 'Use your university email.' : 'Staff accounts are created by an admin.'}</p>

          {!isLogin && (
            <div className="field">
              <label htmlFor="name">Full name</label>
              <input id="name" autoComplete="name" value={form.name} onChange={set('name')} required aria-invalid={Boolean(errors.name)} aria-describedby="name-err" />
              <InlineError id="name-err">{errors.name}</InlineError>
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" inputMode="email" value={form.email} onChange={set('email')} required aria-invalid={Boolean(errors.email)} aria-describedby="email-err" />
            <InlineError id="email-err">{errors.email}</InlineError>
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="input-wrap">
              <input id="password" type={show ? 'text' : 'password'} autoComplete={isLogin ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} required aria-invalid={Boolean(errors.password)} aria-describedby="password-hint password-err" />
              <button type="button" className="icon-btn input-wrap__btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {!isLogin && <p className="hint" id="password-hint">At least 6 characters.</p>}
            <InlineError id="password-err">{errors.password}</InlineError>
          </div>

          <InlineError>{formError}</InlineError>
          <button className="btn btn--primary btn--block" disabled={busy}>
            {busy && <Loader2 size={18} className="spin" aria-hidden />}
            {isLogin ? 'Sign in' : 'Create account'}
          </button>
          <p className="switch">
            {isLogin ? 'New here?' : 'Already registered?'}{' '}
            <button type="button" className="link" onClick={() => { setMode(isLogin ? 'register' : 'login'); setErrors({}); setFormError(''); }}>
              {isLogin ? 'Create a student account' : 'Sign in'}
            </button>
          </p>
        </form>
      </section>
    </div>
  );
}
