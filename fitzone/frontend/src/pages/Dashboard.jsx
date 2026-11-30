import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarCheck, Clock3, Flame, Scale, ShieldCheck, Timer, Trash2, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { daysUntil, fmtDate, fmtDateTime, today } from '../lib/format';
import { Empty, ErrorState, Field, PageSpinner, Spinner } from '../components/ui';

const TABS = [['overview', 'Overview'], ['bookings', 'Bookings'], ['progress', 'Progress'], ['profile', 'Profile']];

function MembershipCard({ membership }) {
  const c = membership?.current;
  if (!c) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-zinc-300 p-6">
        <h3 className="text-3xl">No membership yet</h3>
        <p className="mt-1 text-sm text-zinc-600">Pick a plan to unlock programs, nutrition guides and progress tools.</p>
        <Link to="/membership" className="btn btn-primary mt-4">See plans</Link>
      </div>
    );
  }
  if (c.status === 'selected') {
    return (
      <div className="rounded-3xl bg-flare-soft p-6">
        <p className="flex items-center gap-2 text-sm font-bold text-flare-dark"><Clock3 className="h-4 w-4" />Payment pending</p>
        <h3 className="mt-1 text-4xl">{c.membership.name} selected</h3>
        <p className="mt-1 text-sm">Not active yet. Our team will contact you to confirm payment, then your plan starts.</p>
        <Link to="/membership" className="btn btn-outline btn-sm mt-4">Change or remove</Link>
      </div>
    );
  }
  const left = daysUntil(c.end_date);
  return (
    <div className="rounded-3xl bg-black p-6 text-white">
      <p className="flex items-center gap-2 text-sm font-bold text-flare"><ShieldCheck className="h-4 w-4" />Active and paid</p>
      <h3 className="mt-1 text-4xl">{c.membership.name}</h3>
      <p className="mt-1 text-sm text-zinc-300">{fmtDate(c.start_date)} to {fmtDate(c.end_date)}</p>
      <p className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${left <= 7 ? 'bg-flare' : 'bg-white/15'}`}>
        {left <= 0 ? 'Expires today' : `${left} day${left === 1 ? '' : 's'} left`}
      </p>
    </div>
  );
}

function Bookings({ bookings, reload, limit }) {
  const [busy, setBusy] = useState(null);
  const cancel = async (b) => {
    if (!window.confirm(`Cancel your booking for ${b.class.title}?`)) return;
    setBusy(b.id);
    try { await api(`/bookings/${b.id}`, { method: 'DELETE' }); toast.success('Booking cancelled.'); reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(null); }
  };
  const list = limit ? bookings.filter((b) => b.status === 'booked' && new Date(b.class.schedule) > new Date()).slice(0, limit) : bookings;
  if (!list.length) return <Empty title={limit ? 'No upcoming classes' : 'No bookings yet'}><Link className="font-semibold text-flare underline" to="/classes">Browse classes</Link> and book your first one.</Empty>;
  return (
    <ul className="space-y-3">
      {list.map((b) => {
        const upcoming = b.status === 'booked' && new Date(b.class.schedule) > new Date();
        return (
          <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 p-4">
            <div>
              <p className="text-lg font-bold">{b.class.title}</p>
              <p className="text-sm text-zinc-600">{fmtDateTime(b.class.schedule)} &middot; {b.class.location} &middot; {b.class.trainer?.name}</p>
              <p className="mt-1 text-xs text-zinc-500">Booked {fmtDate(b.created_at)}, ref {b.id.slice(0, 8).toUpperCase()}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`chip ${b.status === 'cancelled' ? 'bg-zinc-200 text-zinc-600' : upcoming ? 'bg-green-100 text-green-800' : ''}`}>
                {b.status === 'cancelled' ? 'Cancelled' : upcoming ? 'Confirmed' : 'Attended'}
              </span>
              {upcoming && <button className="btn btn-outline btn-sm" disabled={busy === b.id} onClick={() => cancel(b)}>{busy === b.id && <Spinner className="h-3 w-3" />}Cancel</button>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Progress() {
  const { data, loading, error, reload } = useAsync(() => api('/me/progress'), []);
  const [form, setForm] = useState({ log_date: today(), weight_kg: '', workout_minutes: '', calories_burned: '', notes: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const num = (v) => (v === '' ? null : Number(v));

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({});
    try {
      await api('/me/progress', { method: 'POST', body: {
        log_date: form.log_date, weight_kg: num(form.weight_kg), workout_minutes: num(form.workout_minutes),
        calories_burned: num(form.calories_burned), notes: form.notes,
      } });
      toast.success('Progress saved.'); setForm({ ...form, weight_kg: '', workout_minutes: '', calories_burned: '', notes: '' }); reload();
    } catch (err) { setErrors(err.fields || {}); toast.error(err.message); } finally { setBusy(false); }
  };
  const remove = async (id) => {
    try { await api(`/me/progress/${id}`, { method: 'DELETE' }); reload(); } catch (e) { toast.error(e.message); }
  };

  const logs = data || [];
  const week = logs.filter((l) => Date.now() - new Date(l.log_date).getTime() < 7 * 86400000);
  const minutes = week.reduce((s, l) => s + (l.workout_minutes || 0), 0);
  const burned = week.reduce((s, l) => s + (l.calories_burned || 0), 0);
  const weights = logs.filter((l) => l.weight_kg != null).slice(0, 12).reverse();
  const maxW = Math.max(...weights.map((w) => Number(w.weight_kg)), 1);
  const minW = Math.min(...weights.map((w) => Number(w.weight_kg)), maxW);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
      <form onSubmit={submit} className="space-y-3 rounded-3xl bg-zinc-100 p-5">
        <h3 className="text-3xl">Log today</h3>
        <Field label="Date"><input type="date" max={today()} className="input" value={form.log_date} onChange={set('log_date')} required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Weight (kg)" error={errors.weight_kg}><input type="number" step="0.1" className="input" value={form.weight_kg} onChange={set('weight_kg')} /></Field>
          <Field label="Workout (min)" error={errors.workout_minutes}><input type="number" className="input" value={form.workout_minutes} onChange={set('workout_minutes')} /></Field>
        </div>
        <Field label="Calories burned" error={errors.calories_burned}><input type="number" className="input" value={form.calories_burned} onChange={set('calories_burned')} /></Field>
        <Field label="Notes" error={errors.notes}><input className="input" value={form.notes} onChange={set('notes')} placeholder="How did it feel?" /></Field>
        {errors._ && <p className="text-xs font-medium text-red-600">{errors._}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Save entry</button>
      </form>
      <div>
        {loading && <PageSpinner />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {!loading && !error && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-black p-4 text-white"><Timer className="h-5 w-5 text-flare" /><p className="mt-2 font-display text-4xl font-extrabold">{minutes}</p><p className="text-xs text-zinc-400">workout minutes, last 7 days</p></div>
              <div className="rounded-2xl bg-black p-4 text-white"><Flame className="h-5 w-5 text-flare" /><p className="mt-2 font-display text-4xl font-extrabold">{burned}</p><p className="text-xs text-zinc-400">calories burned, last 7 days</p></div>
            </div>
            {weights.length > 1 && (
              <div className="mt-5 rounded-2xl border border-zinc-200 p-4">
                <p className="mb-3 flex items-center gap-2 text-sm font-bold"><Scale className="h-4 w-4 text-flare" />Weight trend (kg)</p>
                <div className="flex h-32 items-end gap-1.5">
                  {weights.map((w) => {
                    const pct = maxW === minW ? 60 : 20 + ((Number(w.weight_kg) - minW) / (maxW - minW)) * 80;
                    return <div key={w.id} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${w.weight_kg} kg on ${fmtDate(w.log_date)}`}>
                      <span className="text-[10px] text-zinc-500">{w.weight_kg}</span>
                      <div className="w-full rounded-t bg-flare" style={{ height: `${pct}%` }} />
                    </div>;
                  })}
                </div>
              </div>
            )}
            <h3 className="mb-2 mt-6 text-2xl">History</h3>
            {logs.length === 0 ? <Empty title="Nothing logged yet">Add your first entry to start tracking.</Empty> : (
              <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200">
                {logs.slice(0, 15).map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div>
                      <p className="font-semibold">{fmtDate(l.log_date)}</p>
                      <p className="text-zinc-600">{[l.weight_kg != null && `${l.weight_kg} kg`, l.workout_minutes != null && `${l.workout_minutes} min`, l.calories_burned != null && `${l.calories_burned} kcal`].filter(Boolean).join(', ')}{l.notes ? `. ${l.notes}` : ''}</p>
                    </div>
                    <button onClick={() => remove(l.id)} aria-label="Delete entry" className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Profile() {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    full_name: user.full_name || '', phone: user.phone || '', date_of_birth: user.date_of_birth || '',
    height_cm: user.height_cm ?? '', weight_kg: user.weight_kg ?? '', fitness_goal: user.fitness_goal || '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const num = (v) => (v === '' ? null : Number(v));

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErrors({});
    try {
      await api('/me', { method: 'PUT', body: { ...form, height_cm: num(form.height_cm), weight_kg: num(form.weight_kg) } });
      await refreshProfile(); toast.success('Profile updated.');
    } catch (err) { setErrors(err.fields || {}); toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="grid max-w-2xl gap-4 sm:grid-cols-2">
      <Field label="Full name" error={errors.full_name} className="sm:col-span-2"><input className="input" value={form.full_name} onChange={set('full_name')} required /></Field>
      <Field label="Email" hint="Email is managed by your login and can't be changed here."><input className="input bg-zinc-100" value={user.email} disabled /></Field>
      <Field label="Phone" error={errors.phone}><input className="input" value={form.phone} onChange={set('phone')} autoComplete="tel" /></Field>
      <Field label="Date of birth" error={errors.date_of_birth}><input type="date" max={today()} className="input" value={form.date_of_birth} onChange={set('date_of_birth')} /></Field>
      <Field label="Height (cm)" error={errors.height_cm}><input type="number" step="0.1" className="input" value={form.height_cm} onChange={set('height_cm')} /></Field>
      <Field label="Weight (kg)" error={errors.weight_kg}><input type="number" step="0.1" className="input" value={form.weight_kg} onChange={set('weight_kg')} /></Field>
      <Field label="Fitness goal" error={errors.fitness_goal} className="sm:col-span-2"><input className="input" value={form.fitness_goal} onChange={set('fitness_goal')} placeholder="e.g. Run a 10K, build strength" /></Field>
      <div className="sm:col-span-2"><button className="btn btn-primary px-7" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Save changes</button></div>
    </form>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'overview';
  const bookings = useAsync(() => api('/me/bookings'), []);
  const membership = useAsync(() => api('/me/membership'), []);

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-flare text-white"><UserRound /></span>
        <div>
          <h1 className="text-5xl">Hi, {user?.full_name?.split(' ')[0] || 'there'}</h1>
          <p className="text-sm text-zinc-600">{user?.email}</p>
        </div>
      </div>
      <div className="mt-8 flex gap-1 overflow-x-auto border-b border-zinc-200" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setParams({ tab: k }, { replace: true })}
            className={`-mb-px whitespace-nowrap border-b-4 px-4 py-2.5 text-sm font-semibold ${tab === k ? 'border-flare text-black' : 'border-transparent text-zinc-500 hover:text-black'}`}>{label}</button>
        ))}
      </div>
      <div className="mt-8">
        {tab === 'overview' && (
          <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
            <div>
              {membership.loading ? <PageSpinner /> : membership.error ? <ErrorState error={membership.error} onRetry={membership.reload} /> : <MembershipCard membership={membership.data} />}
            </div>
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-3xl"><CalendarCheck className="h-6 w-6 text-flare" />Upcoming classes</h2>
              {bookings.loading ? <PageSpinner /> : bookings.error ? <ErrorState error={bookings.error} onRetry={bookings.reload} /> : <Bookings bookings={bookings.data} reload={bookings.reload} limit={4} />}
            </div>
          </div>
        )}
        {tab === 'bookings' && (bookings.loading ? <PageSpinner /> : bookings.error ? <ErrorState error={bookings.error} onRetry={bookings.reload} /> : <Bookings bookings={bookings.data} reload={bookings.reload} />)}
        {tab === 'progress' && <Progress />}
        {tab === 'profile' && <Profile />}
      </div>
    </div>
  );
}
