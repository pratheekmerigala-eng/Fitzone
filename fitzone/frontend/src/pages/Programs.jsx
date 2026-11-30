import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Lock, Repeat } from 'lucide-react';
import { api } from '../lib/api';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { LEVELS, TIER_NAMES } from '../lib/constants';
import { cap } from '../lib/format';
import Img from '../components/Img';
import { ErrorState, Modal, PageHeader, Spinner } from '../components/ui';

export default function Programs() {
  const { session } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api('/programs'), [session?.user?.id]);
  const [level, setLevel] = useState('all');
  const [open, setOpen] = useState(null);
  const items = (data?.items || []).filter((p) => level === 'all' || p.level === level);

  return (
    <>
      <PageHeader title="Workout programs" sub="Structured routines for every stage. Pick your level and follow the plan." />
      <div className="container-x py-10">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Level">
          {['all', ...LEVELS].map((l) => (
            <button key={l} onClick={() => setLevel(l)} aria-pressed={level === l}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${level === l ? 'bg-black text-white' : 'bg-zinc-100 hover:bg-zinc-200'}`}>
              {l === 'all' ? 'All levels' : cap(l)}
            </button>
          ))}
        </div>
        {loading && <div className="grid h-40 place-items-center text-flare"><Spinner className="h-8 w-8" /></div>}
        {error && <div className="mt-8"><ErrorState error={error} onRetry={reload} /></div>}
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <article key={p.id} className="flex flex-col overflow-hidden rounded-3xl border border-zinc-200">
              <Img src={p.image_url} alt={p.title} className="h-44 w-full" />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-2">
                  <span className="chip">{cap(p.level)}</span>
                  {p.locked && <span className="chip bg-flare-soft text-flare-dark"><Lock className="mr-1 h-3 w-3" />{TIER_NAMES[p.min_tier]} plan</span>}
                </div>
                <h2 className="mt-3 text-3xl">{p.title}</h2>
                <p className="mt-2 flex-1 text-sm text-zinc-600">{p.description}</p>
                <p className="mt-3 flex gap-4 text-sm text-zinc-700">
                  <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-flare" />{p.duration_weeks} weeks</span>
                  <span className="flex items-center gap-1.5"><Repeat className="h-4 w-4 text-flare" />{p.days_per_week} days/week</span>
                </p>
                <button className="btn btn-dark mt-4" onClick={() => setOpen(p)}>{p.locked ? 'See what is included' : 'View routine'}</button>
              </div>
            </article>
          ))}
        </div>
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title || ''}>
        {open && (open.locked ? (
          <div className="text-center">
            <Lock className="mx-auto h-8 w-8 text-flare" />
            <p className="mt-3 font-semibold">The full routine is included with an active {TIER_NAMES[open.min_tier]} plan or higher.</p>
            <p className="mt-1 text-sm text-zinc-600">{session ? 'Select a plan; the routine unlocks once your payment is confirmed.' : 'Log in and pick a plan to get started.'}</p>
            <Link to={session ? '/membership' : '/login'} className="btn btn-primary mt-5">{session ? 'See memberships' : 'Log in'}</Link>
          </div>
        ) : (
          <>
            <p className="text-sm text-zinc-600">{open.description}</p>
            <ol className="mt-4 space-y-2">
              {open.exercises.map((e, i) => <li key={i} className="rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-medium">{e}</li>)}
            </ol>
          </>
        ))}
      </Modal>
    </>
  );
}
