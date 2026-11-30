import { Clock, MapPin, Users } from 'lucide-react';
import Img from './Img';
import { cap, fmtDateTime } from '../lib/format';

export default function ClassCard({ cls, onOpen }) {
  const full = cls.spots_left === 0;
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white transition hover:border-black">
      <div className="relative">
        <Img src={cls.image_url} alt={cls.title} className="h-48 w-full" />
        <span className="absolute left-3 top-3 rounded-full bg-black px-3 py-1 text-xs font-semibold text-white">{cls.category}</span>
        {cls.booked_by_me && <span className="absolute right-3 top-3 rounded-full bg-flare px-3 py-1 text-xs font-semibold text-white">Booked</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-3xl">{cls.title}</h3>
        <p className="mt-1 text-sm text-zinc-600">with {cls.trainer?.name || 'FitZone coach'} &middot; {cap(cls.level)}</p>
        <ul className="mt-4 space-y-1.5 text-sm text-zinc-700">
          <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-flare" />{fmtDateTime(cls.schedule)} ({cls.duration_minutes} min)</li>
          <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-flare" />{cls.location}</li>
          <li className="flex items-center gap-2"><Users className="h-4 w-4 text-flare" />{full ? 'Class full' : `${cls.spots_left} of ${cls.capacity} spots left`}</li>
        </ul>
        <button onClick={() => onOpen(cls)} className={`btn mt-5 ${cls.booked_by_me ? 'btn-outline' : full ? 'btn-outline' : 'btn-primary'}`}>
          {cls.booked_by_me ? 'View booking' : full ? 'View details' : 'View and book'}
        </button>
      </div>
    </article>
  );
}
