import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { Field, Spinner } from '../components/ui';

export default function Auth({ mode }) {
  const isSignup = mode === 'signup';
  const { session, user, signIn, signUp } = useAuth();
  const nav = useNavigate();
  const from = useLocation().state?.from || '/dashboard';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (session && user && !busy) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (isSignup && form.name.trim().length < 2) local.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) local.email = 'Enter a valid email address';
    if (form.password.length < (isSignup ? 8 : 1)) local.password = isSignup ? 'Use at least 8 characters' : 'Enter your password';
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      if (isSignup) {
        const { needsConfirmation } = await signUp(form.name.trim(), form.email.trim(), form.password);
        if (needsConfirmation) { setConfirmEmail(true); return; }
        toast.success('Welcome to FitZone!');
      } else {
        await signIn(form.email.trim(), form.password);
        toast.success('Welcome back!');
      }
      nav(from, { replace: true });
    } catch (err) {
      toast.error(/invalid login/i.test(err.message) ? 'Email or password is incorrect.' : err.message);
    } finally { setBusy(false); }
  };

  if (confirmEmail) {
    return (
      <div className="container-x grid min-h-[70vh] place-items-center py-12">
        <div className="max-w-md rounded-3xl bg-zinc-100 p-8 text-center" role="status">
          <MailCheck className="mx-auto h-10 w-10 text-flare" />
          <h1 className="mt-3 text-4xl">Check your inbox</h1>
          <p className="mt-2 text-sm text-zinc-700">We sent a confirmation link to <strong>{form.email}</strong>. Open it, then log in.</p>
          <Link to="/login" className="btn btn-dark mt-5">Go to log in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-[80vh] lg:grid-cols-2">
      <div className="hidden bg-black p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <h2 className="text-7xl">{isSignup ? 'Your first class is one tap away.' : 'Welcome back. Your spot is waiting.'}</h2>
      </div>
      <div className="grid place-items-center px-4 py-12">
        <form onSubmit={submit} noValidate className="w-full max-w-sm space-y-4">
          <h1 className="text-5xl">{isSignup ? 'Create account' : 'Log in'}</h1>
          {isSignup && <Field label="Full name" error={errors.name}><input className="input" value={form.name} onChange={set('name')} autoComplete="name" required /></Field>}
          <Field label="Email" error={errors.email}><input type="email" className="input" value={form.email} onChange={set('email')} autoComplete="email" required /></Field>
          <Field label="Password" error={errors.password} hint={isSignup ? 'At least 8 characters.' : undefined}>
            <input type="password" className="input" value={form.password} onChange={set('password')} autoComplete={isSignup ? 'new-password' : 'current-password'} required />
          </Field>
          <button className="btn btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{isSignup ? 'Create account' : 'Log in'}</button>
          <p className="text-center text-sm text-zinc-600">
            {isSignup ? 'Already a member?' : 'New to FitZone?'}{' '}
            <Link className="font-semibold text-flare underline" to={isSignup ? '/login' : '/signup'} state={{ from }}>{isSignup ? 'Log in' : 'Create an account'}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
