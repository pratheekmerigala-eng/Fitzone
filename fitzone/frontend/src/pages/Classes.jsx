import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../lib/api';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, LEVELS } from '../lib/constants';
import { cap } from '../lib/format';
import ClassCard from '../components/ClassCard';
import ClassModal from '../components/ClassModal';
import { Empty, ErrorState, PageHeader, Spinner } from '../components/ui';

export default function Classes() {
  const { session } = useAuth();
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || 'all';
  const level = params.get('level') || 'all';
  const [text, setText] = useState(params.get('q') || '');
  const [search, setSearch] = useState(text);
  const [open, setOpen] = useState(null);

  useEffect(() => { const t = setTimeout(() => setSearch(text.trim()), 350); return () => clearTimeout(t); }, [text]);

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (!v || v === 'all') next.delete(k); else next.set(k, v);
    setParams(next, { replace: true });
  };

  const { data, loading, error, reload } = useAsync(
    () => api(`/classes?${new URLSearchParams({ category, level, search }).toString()}`),
    [category, level, search, session?.user?.id],
  );

  // keep the open modal in sync after booking
  useEffect(() => { if (open && data) setOpen(data.find((c) => c.id === open.id) || open); }, [data]); // eslint-disable-line

  return (
    <>
      <PageHeader title="Fitness classes" sub="Browse the upcoming schedule, check who is teaching and reserve your spot." />
      <div className="container-x py-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input className="input pl-10" placeholder="Search classes, e.g. yoga or deadlift" value={text}
              onChange={(e) => setText(e.target.value)} aria-label="Search classes" />
          </div>
          <select className="input lg:w-48" value={level} onChange={(e) => setParam('level', e.target.value)} aria-label="Level">
            <option value="all">All levels</option>
            {LEVELS.map((l) => <option key={l} value={l}>{cap(l)}</option>)}
          </select>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Category">
          {['all', ...CATEGORIES].map((c) => (
            <button key={c} onClick={() => setParam('category', c)} aria-pressed={category === c}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${category === c ? 'bg-black text-white' : 'bg-zinc-100 hover:bg-zinc-200'}`}>
              {c === 'all' ? 'All' : c}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {loading && <div className="grid h-40 place-items-center text-flare"><Spinner className="h-8 w-8" /></div>}
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && data.length === 0 && <Empty title="No classes match">Try another category or clear your search.</Empty>}
          {!loading && !error && data.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((c) => <ClassCard key={c.id} cls={c} onOpen={setOpen} />)}
            </div>
          )}
        </div>
      </div>
      <ClassModal cls={open} onClose={() => setOpen(null)} onChanged={reload} />
    </>
  );
}
