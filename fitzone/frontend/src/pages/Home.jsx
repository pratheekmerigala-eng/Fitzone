import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { api } from '../lib/api';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, CATEGORY_IMG, HERO_IMG } from '../lib/constants';
import { cap, fmtDay, fmtTime, inr } from '../lib/format';
import Img from '../components/Img';
import ClassModal from '../components/ClassModal';
import { ErrorState, Spinner } from '../components/ui';

function ScheduleBoard() {
  const { session } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api('/classes'), [session?.user?.id]);
  const [open, setOpen] = useState(null);
  const rows = (data || []).slice(0, 5);

  return (
    <div className="rounded-3xl bg-white p-5 text-black shadow-2xl sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-3xl">Next up at FitZone</h2>
        <span className="flex items-center gap-2 text-xs font-semibold text-flare"><span className="live-dot h-2 w-2 rounded-full bg-flare" />Live availability</span>
      </div>
      {loading && <div className="grid h-48 place-items-center text-flare"><Spinner className="h-7 w-7" /></div>}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading && !error && rows.length === 0 && <p className="py-10 text-center text-sm text-zinc-600">No upcoming classes yet. Check back soon.</p>}
      <ul className="divide-y divide-zinc-200">
        {rows.map((c, i) => (
          <li key={c.id} className="board-row" style={{ animationDelay: `${i * 90}ms` }}>
            <button onClick={() => setOpen(c)} className="flex w-full items-center gap-4 rounded-xl px-2 py-3 text-left transition hover:bg-zinc-100">
              <div className="w-20 shrink-0">
                <p className="font-display text-2xl font-extrabold leading-none">{fmtTime(c.schedule)}</p>
                <p className="text-xs text-zinc-500">{fmtDay(c.schedule)}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{c.title}</p>
                <p className="truncate text-xs text-zinc-500">{c.trainer?.name} &middot; {cap(c.level)}</p>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${c.booked_by_me ? 'bg-black text-white' : c.spots_left === 0 ? 'bg-zinc-200 text-zinc-600' : c.spots_left <= 5 ? 'bg-flare text-white' : 'bg-zinc-100'}`}>
                {c.booked_by_me ? 'Booked' : c.spots_left === 0 ? 'Full' : `${c.spots_left} left`}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Link to="/classes" className="btn btn-dark mt-4 w-full">See the full schedule<ArrowRight className="h-4 w-4" /></Link>
      <ClassModal cls={open} onClose={() => setOpen(null)} onChanged={reload} />
    </div>
  );
}

export default function Home() {
  const plans = useAsync(() => api('/memberships'), []);
  const programs = useAsync(() => api('/programs'), []);

  return (
    <>
      <section className="relative overflow-hidden bg-black text-white">
        <Img src={HERO_IMG} alt="" className="absolute inset-0 h-full w-full opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/30" />
        <div className="container-x relative grid items-center gap-10 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div>
            <h1 className="text-[4.2rem] sm:text-[7rem] lg:text-[8.5rem]">Train hard.<br /><span className="text-flare">Book easy.</span></h1>
            <p className="mt-6 max-w-lg text-lg text-zinc-300">Strength, yoga, HIIT, boxing and more. Pick a class, reserve your spot in seconds and keep every workout on record.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/classes" className="btn btn-primary px-7 py-3 text-base">Book a class</Link>
              <Link to="/membership" className="btn border-2 border-white px-7 py-3 text-base text-white hover:bg-white hover:text-black">See memberships</Link>
            </div>
          </div>
          <ScheduleBoard />
        </div>
      </section>

      <section className="container-x py-16">
        <h2 className="text-5xl sm:text-6xl">Find your kind of sweat</h2>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link key={c} to={`/classes?category=${c}`} className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-black">
              <Img src={CATEGORY_IMG[c]} alt="" className="absolute inset-0 h-full w-full opacity-80 transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
              <span className="absolute bottom-4 left-4 font-display text-4xl font-extrabold text-white">{c}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-zinc-100 py-16">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-5xl sm:text-6xl">Featured workouts</h2>
            <Link to="/programs" className="btn btn-outline">All programs</Link>
          </div>
          {programs.loading && <div className="mt-8 text-flare"><Spinner className="h-7 w-7" /></div>}
          {programs.error && <div className="mt-8"><ErrorState error={programs.error} onRetry={programs.reload} /></div>}
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {programs.data?.items.slice(0, 3).map((p) => (
              <Link key={p.id} to="/programs" className="group overflow-hidden rounded-3xl bg-white">
                <Img src={p.image_url} alt={p.title} className="h-44 w-full transition duration-500 group-hover:scale-105" />
                <div className="p-5">
                  <span className="chip">{cap(p.level)}</span>
                  <h3 className="mt-3 text-3xl">{p.title}</h3>
                  <p className="mt-1 text-sm text-zinc-600">{p.duration_weeks} weeks, {p.days_per_week} days a week</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-16">
        <h2 className="text-5xl sm:text-6xl">Pick a plan</h2>
        <p className="mt-3 max-w-xl text-zinc-600">Choose a plan online. It starts as soon as our team confirms your payment.</p>
        {plans.loading && <div className="mt-8 text-flare"><Spinner className="h-7 w-7" /></div>}
        {plans.error && <div className="mt-8"><ErrorState error={plans.error} onRetry={plans.reload} /></div>}
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {plans.data?.map((p) => (
            <div key={p.id} className={`rounded-3xl p-6 ${p.tier === 2 ? 'bg-black text-white' : 'border border-zinc-300'}`}>
              {p.badge && <span className="rounded-full bg-flare px-3 py-1 text-xs font-bold text-white">{p.badge}</span>}
              <h3 className="mt-3 text-4xl">{p.name}</h3>
              <p className="mt-2 font-display text-5xl font-extrabold">{inr(p.price_inr)}<span className="text-base font-medium opacity-60">/month</span></p>
              <ul className="mt-4 space-y-2 text-sm">
                {p.benefits.map((b) => <li key={b} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-flare" />{b}</li>)}
              </ul>
              <Link to="/membership" className={`btn mt-6 w-full ${p.tier === 2 ? 'btn-primary' : 'btn-dark'}`}>Choose {p.name}</Link>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
