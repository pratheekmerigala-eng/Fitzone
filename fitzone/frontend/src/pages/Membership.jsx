import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, Clock3, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { fmtDate, inr } from '../lib/format';
import { ErrorState, PageHeader, Spinner } from '../components/ui';

export default function Membership() {
  const { session } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [busy, setBusy] = useState(null);
  const plans = useAsync(() => api('/memberships'), []);
  const mine = useAsync(() => (session ? api('/me/membership') : Promise.resolve({ current: null })), [session?.user?.id]);
  const current = mine.data?.current;

  const select = async (plan) => {
    if (!session) { toast('Log in to choose a plan.'); nav('/login', { state: { from: loc.pathname } }); return; }
    setBusy(plan.id);
    try {
      await api('/me/membership', { method: 'POST', body: { membership_id: plan.id } });
      toast.success(`${plan.name} selected. It activates once payment is confirmed.`);
      mine.reload();
    } catch (e) { toast.error(e.message); } finally { setBusy(null); }
  };

  const removeSelection = async () => {
    try { await api('/me/membership', { method: 'DELETE' }); toast.success('Plan selection removed.'); mine.reload(); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <PageHeader title="Memberships" sub="Simple monthly plans. Choosing a plan reserves it for you; it becomes active after our team confirms your payment." />
      <div className="container-x py-12">
        {current && (
          <div className={`mb-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 ${current.status === 'active' ? 'bg-black text-white' : 'bg-flare-soft'}`} role="status">
            <div className="flex items-start gap-3">
              {current.status === 'active' ? <ShieldCheck className="mt-1 h-6 w-6 text-flare" /> : <Clock3 className="mt-1 h-6 w-6 text-flare-dark" />}
              <div>
                {current.status === 'active' ? (
                  <>
                    <p className="text-lg font-bold">{current.membership.name} is active</p>
                    <p className="text-sm opacity-80">Paid. Valid until {fmtDate(current.end_date)}.</p>
                  </>
                ) : (
                  <>
                    <p className="text-lg font-bold">{current.membership.name} selected, payment pending</p>
                    <p className="max-w-xl text-sm">This plan is not active yet and you have not been charged here. Our team will contact you to collect payment and activate it. You can change your selection until then.</p>
                  </>
                )}
              </div>
            </div>
            {current.status === 'selected' && <button onClick={removeSelection} className="btn btn-outline btn-sm">Remove selection</button>}
          </div>
        )}

        {plans.loading && <div className="grid h-40 place-items-center text-flare"><Spinner className="h-8 w-8" /></div>}
        {plans.error && <ErrorState error={plans.error} onRetry={plans.reload} />}
        <div className="grid gap-6 md:grid-cols-3">
          {plans.data?.map((p) => {
            const isCurrent = current?.membership_id === p.id;
            const locked = current?.status === 'active';
            return (
              <div key={p.id} className={`flex flex-col rounded-3xl p-7 ${p.tier === 2 ? 'bg-black text-white' : 'border-2 border-zinc-200'} ${isCurrent ? 'ring-4 ring-flare' : ''}`}>
                <div className="h-7">{p.badge && <span className="rounded-full bg-flare px-3 py-1 text-xs font-bold text-white">{p.badge}</span>}</div>
                <h2 className="mt-3 text-5xl">{p.name}</h2>
                <p className="mt-3 font-display text-6xl font-extrabold">{inr(p.price_inr)}</p>
                <p className="text-sm opacity-60">per {p.duration_days === 30 ? 'month' : `${p.duration_days} days`}</p>
                <ul className="my-6 flex-1 space-y-3 text-sm">
                  {p.benefits.map((b) => <li key={b} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-flare" />{b}</li>)}
                </ul>
                <button disabled={busy === p.id || locked || isCurrent} onClick={() => select(p)}
                  className={`btn w-full py-3 ${p.tier === 2 ? 'btn-primary' : 'btn-dark'}`}>
                  {busy === p.id && <Spinner className="h-4 w-4" />}
                  {isCurrent ? (current.status === 'active' ? 'Your active plan' : 'Selected') : `Select ${p.name}`}
                </button>
              </div>
            );
          })}
        </div>
        <p className="mt-8 max-w-2xl text-sm text-zinc-600">
          How it works: select a plan, then our team confirms payment with you. Only then does the plan show as <strong>Active</strong> with a start and expiry date in your <Link className="font-semibold text-flare underline" to="/dashboard">dashboard</Link>.
        </p>
      </div>
    </>
  );
}
