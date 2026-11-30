import { useMemo, useState } from 'react';
import { Award } from 'lucide-react';
import { api } from '../lib/api';
import { useAsync } from '../hooks/useAsync';
import Img from '../components/Img';
import { Empty, ErrorState, PageHeader, Spinner } from '../components/ui';

export default function Trainers() {
  const { data, loading, error, reload } = useAsync(() => api('/trainers'), []);
  const [q, setQ] = useState('');
  const list = useMemo(() => (data || []).filter((t) => `${t.name} ${t.specialty}`.toLowerCase().includes(q.toLowerCase())), [data, q]);

  return (
    <>
      <PageHeader title="Meet your trainers" sub="Certified coaches with real competition and teaching experience." />
      <div className="container-x py-10">
        <input className="input max-w-md" placeholder="Search by name or specialty" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search trainers" />
        <div className="mt-8">
          {loading && <div className="grid h-40 place-items-center text-flare"><Spinner className="h-8 w-8" /></div>}
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && list.length === 0 && <Empty title="No trainers found">Try a different search.</Empty>}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((t) => (
              <article key={t.id} className="overflow-hidden rounded-3xl border border-zinc-200">
                <Img src={t.photo_url} alt={t.name} className="h-72 w-full" />
                <div className="p-5">
                  <h2 className="text-3xl">{t.name}</h2>
                  <p className="mt-1 font-semibold text-flare-dark">{t.specialty}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-600"><Award className="h-4 w-4" />{t.experience_years} years experience</p>
                  <p className="mt-3 text-sm text-zinc-700">{t.bio}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
