import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, Clock, MapPin, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { cap, fmtDateTime } from '../lib/format';
import Img from './Img';
import { Modal, Spinner } from './ui';

export default function ClassModal({ cls, onClose, onChanged }) {
  const { session } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [busy, setBusy] = useState(false);
  const [booking, setBooking] = useState(null); // set once booked in this session
  useEffect(() => setBooking(null), [cls?.id]);
  if (!cls) return null;

  const full = cls.spots_left === 0 && !cls.booked_by_me;
  const book = async () => {
    if (!session) { toast('Log in to book a class.'); nav('/login', { state: { from: loc.pathname } }); return; }
    setBusy(true);
    try {
      const b = await api('/bookings', { method: 'POST', body: { class_id: cls.id } });
      setBooking(b);
      toast.success(`You're booked into ${cls.title}.`);
      onChanged?.();
    } catch (e) { toast.error(e.message); onChanged?.(); } finally { setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} title={cls.title} wide>
      <Img src={cls.image_url} alt={cls.title} className="mb-5 h-56 w-full rounded-2xl" />
      {booking ? (
        <div className="rounded-2xl bg-green-50 p-5 text-green-900" role="status">
          <CheckCircle2 className="mb-2 h-8 w-8 text-green-600" />
          <p className="text-lg font-bold">Booking confirmed</p>
          <p className="mt-1 text-sm">{cls.title}, {fmtDateTime(cls.schedule)} at {cls.location}.</p>
          <p className="mt-1 text-sm">Reference: <span className="font-mono">{booking.id.slice(0, 8).toUpperCase()}</span>. Manage or cancel it from your dashboard.</p>
          <div className="mt-4 flex gap-2">
            <button className="btn btn-dark" onClick={() => nav('/dashboard?tab=bookings')}>Go to my bookings</button>
            <button className="btn btn-ghost" onClick={onClose}>Close</button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-zinc-700">{cls.description}</p>
          <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-flare" />{fmtDateTime(cls.schedule)}, {cls.duration_minutes} min</li>
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-flare" />{cls.location}</li>
            <li className="flex items-center gap-2"><CalendarCheck className="h-4 w-4 text-flare" />{cls.category}, {cap(cls.level)} level</li>
            <li className="flex items-center gap-2"><Users className="h-4 w-4 text-flare" />{cls.spots_left} of {cls.capacity} spots left</li>
          </ul>
          {cls.trainer && (
            <div className="mt-5 flex items-center gap-4 rounded-2xl bg-zinc-100 p-4">
              <Img src={cls.trainer.photo_url} alt={cls.trainer.name} className="h-16 w-16 rounded-full" />
              <div>
                <p className="font-bold">{cls.trainer.name}</p>
                <p className="text-sm text-zinc-600">{cls.trainer.specialty}, {cls.trainer.experience_years} years experience</p>
              </div>
            </div>
          )}
          <div className="mt-6">
            {cls.booked_by_me ? (
              <p className="rounded-xl bg-flare-soft p-3 text-sm font-semibold text-flare-dark">You have already booked this class. Cancel it from your dashboard if your plans change.</p>
            ) : (
              <button className="btn btn-primary w-full sm:w-auto" disabled={busy || full} onClick={book}>
                {busy && <Spinner className="h-4 w-4" />}{full ? 'Class full' : session ? 'Confirm booking' : 'Log in to book'}
              </button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
