import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Lock } from 'lucide-react';
import { api } from '../lib/api';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { TIER_NAMES } from '../lib/constants';
import { ErrorState, Modal, PageHeader, Spinner } from '../components/ui';

const Macro = ({ label, value }) => (
  <div className="rounded-xl bg-zinc-100 px-3 py-2 text-center">
    <p className="font-display text-2xl font-extrabold leading-none">{value}g</p>
    <p className="mt-1 text-xs text-zinc-600">{label}</p>
  </div>
);

export default function Nutrition() {
  const { session } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api('/nutrition'), [session?.user?.id]);
  const [open, setOpen] = useState(null);

  return (
    <>
      <PageHeader title="Nutrition plans" sub="Calorie and macro targets built around everyday Indian food. These are general guides, not medical advice." />
      <div className="container-x py-10">
        {loading && <div className="grid h-40 place-items-center text-flare"><Spinner className="h-8 w-8" /></div>}
        {error && <ErrorState error={error} onRetry={reload} />}
        <div className="grid gap-6 md:grid-cols-2">
          {data?.items.map((p) => (
            <article key={p.id} className="rounded-3xl border border-zinc-200 p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="chip">{p.goal}</span>
                  <h2 className="mt-3 text-4xl">{p.title}</h2>
                </div>
                <div className="text-right">
                  <p className="flex items-center justify-end gap-1 font-display text-4xl font-extrabold text-flare"><Flame className="h-6 w-6" />{p.calories}</p>
                  <p className="text-xs text-zinc-500">calories a day</p>
                </div>
              </div>
              <p className="mt-3 text-sm text-zinc-600">{p.description}</p>
              <div className="mt-4 grid grid-cols-3 gap-2"><Macro label="Protein" value={p.protein_g} /><Macro label="Carbs" value={p.carbs_g} /><Macro label="Fats" value={p.fats_g} /></div>
              <button className="btn btn-dark mt-5" onClick={() => setOpen(p)}>{p.locked ? <><Lock className="h-4 w-4" />Unlock meal plan</> : 'View meal plan'}</button>
            </article>
          ))}
        </div>
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title || ''}>
        {open && (open.locked ? (
          <div className="text-center">
            <Lock className="mx-auto h-8 w-8 text-flare" />
            <p className="mt-3 font-semibold">Meal plans are included with an active {TIER_NAMES[open.min_tier]} plan or higher.</p>
            <Link to={session ? '/membership' : '/login'} className="btn btn-primary mt-5">{session ? 'See memberships' : 'Log in'}</Link>
          </div>
        ) : (
          <ul className="space-y-2">{open.meals.map((m, i) => <li key={i} className="rounded-xl bg-zinc-100 px-4 py-2.5 text-sm">{m}</li>)}</ul>
        ))}
      </Modal>
    </>
  );
}
