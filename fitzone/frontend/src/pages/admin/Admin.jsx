import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Eye, EyeOff, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { CATEGORIES, LEVELS, TIER_NAMES } from '../../lib/constants';
import { cap, fmtDate, fmtDateTime, inr } from '../../lib/format';
import { Logo } from '../../components/Navbar';
import Img from '../../components/Img';
import { Empty, ErrorState, Modal, PageSpinner, Spinner } from '../../components/ui';
import CrudManager from './CrudManager';

const tierOptions = [[1, 'Basic (1)'], [2, 'Pro (2)'], [3, 'Premium (3)']];
const levelOptions = LEVELS.map((l) => [l, cap(l)]);

const CLASS_FIELDS = [
  { name: 'title', label: 'Title', required: true, wide: true },
  { name: 'category', label: 'Category', type: 'select', options: CATEGORIES, required: true },
  { name: 'level', label: 'Level', type: 'select', options: [['all', 'All levels'], ...levelOptions], required: true, default: 'all' },
  { name: 'trainer_id', label: 'Trainer', type: 'select', optionsFrom: 'trainers' },
  { name: 'schedule', label: 'Date and time', type: 'datetime', required: true },
  { name: 'duration_minutes', label: 'Duration (min)', type: 'number', required: true, default: 45 },
  { name: 'capacity', label: 'Capacity', type: 'number', required: true, default: 20 },
  { name: 'location', label: 'Location', required: true, default: 'Studio 1' },
  { name: 'image_url', label: 'Image URL', wide: true },
  { name: 'description', label: 'Description', type: 'textarea', wide: true },
];
const CLASS_COLS = [
  { label: 'Class', render: (r) => <><p className="font-semibold">{r.title}</p><p className="text-xs text-zinc-500">{r.category}, {cap(r.level)}</p></> },
  { label: 'When', render: (r) => <span className={new Date(r.schedule) < new Date() ? 'text-zinc-400' : ''}>{fmtDateTime(r.schedule)}</span> },
  { label: 'Trainer', render: (r) => r.trainer?.name || 'None' },
  { label: 'Capacity', key: 'capacity' },
];

const TRAINER_FIELDS = [
  { name: 'photo_url', label: 'Photo', type: 'image', wide: true },
  { name: 'name', label: 'Name', required: true },
  { name: 'specialty', label: 'Specialty', required: true },
  { name: 'experience_years', label: 'Years of experience', type: 'number', required: true, default: 1 },
  { name: 'bio', label: 'Bio', type: 'textarea', wide: true },
];
const TRAINER_COLS = [
  { label: 'Trainer', render: (r) => <div className="flex items-center gap-3"><Img src={r.photo_url} alt={r.name} className="h-10 w-10 rounded-full text-lg" /><span className="font-semibold">{r.name}</span></div> },
  { label: 'Specialty', key: 'specialty' },
  { label: 'Experience', render: (r) => `${r.experience_years} yrs` },
];

const PLAN_FIELDS = [
  { name: 'name', label: 'Plan name', required: true },
  { name: 'tier', label: 'Tier', type: 'select', options: tierOptions, numeric: true, required: true, hint: 'Controls which programs and nutrition plans it unlocks.' },
  { name: 'price_inr', label: 'Price (INR)', type: 'number', required: true },
  { name: 'duration_days', label: 'Duration (days)', type: 'number', required: true, default: 30 },
  { name: 'badge', label: 'Badge (optional)' },
  { name: 'is_active', label: 'Visible to customers', type: 'checkbox', default: true },
  { name: 'benefits', label: 'Benefits', type: 'lines', wide: true },
];
const PLAN_COLS = [
  { label: 'Plan', render: (r) => <span className="font-semibold">{r.name}</span> },
  { label: 'Price', render: (r) => inr(r.price_inr) },
  { label: 'Duration', render: (r) => `${r.duration_days} days` },
  { label: 'Status', render: (r) => (r.is_active ? 'Visible' : 'Hidden') },
];

const PROGRAM_FIELDS = [
  { name: 'title', label: 'Title', required: true, wide: true },
  { name: 'level', label: 'Level', type: 'select', options: levelOptions, required: true },
  { name: 'min_tier', label: 'Minimum plan tier', type: 'select', options: tierOptions, numeric: true, required: true, default: 1 },
  { name: 'duration_weeks', label: 'Weeks', type: 'number', required: true, default: 4 },
  { name: 'days_per_week', label: 'Days per week', type: 'number', required: true, default: 3 },
  { name: 'image_url', label: 'Image URL', wide: true },
  { name: 'description', label: 'Description', type: 'textarea', wide: true },
  { name: 'exercises', label: 'Exercises', type: 'lines', wide: true },
];
const PROGRAM_COLS = [
  { label: 'Program', render: (r) => <span className="font-semibold">{r.title}</span> },
  { label: 'Level', render: (r) => cap(r.level) },
  { label: 'Plan', render: (r) => TIER_NAMES[r.min_tier] },
  { label: 'Length', render: (r) => `${r.duration_weeks}w x ${r.days_per_week}d` },
];

const NUTRITION_FIELDS = [
  { name: 'title', label: 'Title', required: true },
  { name: 'goal', label: 'Goal', required: true },
  { name: 'calories', label: 'Calories', type: 'number', required: true },
  { name: 'min_tier', label: 'Minimum plan tier', type: 'select', options: tierOptions, numeric: true, required: true, default: 2 },
  { name: 'protein_g', label: 'Protein (g)', type: 'number', required: true, default: 0 },
  { name: 'carbs_g', label: 'Carbs (g)', type: 'number', required: true, default: 0 },
  { name: 'fats_g', label: 'Fats (g)', type: 'number', required: true, default: 0 },
  { name: 'description', label: 'Description', type: 'textarea', wide: true },
  { name: 'meals', label: 'Meals', type: 'lines', wide: true },
];
const NUTRITION_COLS = [
  { label: 'Plan', render: (r) => <span className="font-semibold">{r.title}</span> },
  { label: 'Goal', key: 'goal' },
  { label: 'Calories', key: 'calories' },
  { label: 'Plan tier', render: (r) => TIER_NAMES[r.min_tier] },
];

function Overview() {
  const { data, loading, error, reload } = useAsync(() => api('/admin/stats'), []);
  if (loading) return <PageSpinner />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const cards = [
    ['Registered users', data.users], ['Active bookings', data.bookings], ['Active memberships', data.activeMemberships],
    ['Trainers', data.trainers], ['Upcoming classes', data.upcomingClasses],
    ['Payments to confirm', data.pendingPayments], ['Unread messages', data.unreadMessages],
  ];
  return (
    <div>
      <h2 className="mb-5 text-4xl">Overview</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-zinc-200 p-5">
            <p className="font-display text-6xl font-extrabold leading-none text-flare">{v}</p>
            <p className="mt-2 text-sm font-semibold text-zinc-700">{l}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const StatusChip = ({ s }) => {
  const cls = { active: 'bg-green-100 text-green-800', selected: 'bg-amber-100 text-amber-800', booked: 'bg-green-100 text-green-800', unread: 'bg-flare-soft text-flare-dark' }[s] || 'bg-zinc-200 text-zinc-700';
  return <span className={`chip ${cls}`}>{cap(s)}</span>;
};

function Table({ head, children }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-zinc-200">
      <table className="w-full min-w-[720px]">
        <thead className="bg-zinc-50"><tr>{head.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-zinc-200">{children}</tbody>
      </table>
    </div>
  );
}

function Subscriptions() {
  const { data, loading, error, reload } = useAsync(() => api('/admin/subscriptions'), []);
  const [target, setTarget] = useState(null);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);

  const activate = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await api(`/admin/subscriptions/${target.id}/activate`, { method: 'PATCH', body: { payment_reference: ref } }); toast.success('Membership activated.'); setTarget(null); setRef(''); reload(); }
    catch (err) { toast.error(err.fields?.payment_reference || err.message); } finally { setBusy(false); }
  };
  const cancel = async (s) => {
    if (!window.confirm('Cancel this membership?')) return;
    try { await api(`/admin/subscriptions/${s.id}/cancel`, { method: 'PATCH' }); toast.success('Membership cancelled.'); reload(); } catch (err) { toast.error(err.message); }
  };

  return (
    <div>
      <h2 className="text-4xl">Subscriptions</h2>
      <p className="mb-5 mt-1 max-w-2xl text-sm text-zinc-600">Members choose a plan; it stays <strong>Selected</strong> (unpaid) until you confirm payment here with a payment reference. Only then does it become <strong>Active</strong>.</p>
      {loading && <PageSpinner />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (data.length === 0 ? <Empty title="No subscriptions yet" /> : (
        <Table head={['Member', 'Plan', 'Status', 'Payment', 'Period', 'Actions']}>
          {data.map((s) => (
            <tr key={s.id}>
              <td className="td"><p className="font-semibold">{s.user?.full_name || 'Unnamed'}</p><p className="text-xs text-zinc-500">{s.user?.email}{s.user?.phone ? `, ${s.user.phone}` : ''}</p></td>
              <td className="td">{s.membership?.name}<p className="text-xs text-zinc-500">{inr(s.membership?.price_inr)}</p></td>
              <td className="td"><StatusChip s={s.status} /></td>
              <td className="td">{s.payment_status === 'paid' ? <>Paid<p className="text-xs text-zinc-500">{s.payment_reference}</p></> : 'Unpaid'}</td>
              <td className="td text-xs">{s.start_date ? `${fmtDate(s.start_date)} to ${fmtDate(s.end_date)}` : 'Not started'}</td>
              <td className="td whitespace-nowrap">
                {s.status === 'selected' && <button className="btn btn-primary btn-sm" onClick={() => { setTarget(s); setRef(''); }}>Confirm payment</button>}
                {['selected', 'active'].includes(s.status) && <button className="btn btn-ghost btn-sm text-red-600" onClick={() => cancel(s)}>Cancel</button>}
              </td>
            </tr>
          ))}
        </Table>
      ))}
      <Modal open={!!target} onClose={() => setTarget(null)} title="Confirm payment received">
        {target && (
          <form onSubmit={activate} className="space-y-4">
            <p className="text-sm">Activate <strong>{target.membership?.name}</strong> for <strong>{target.user?.full_name || target.user?.email}</strong> ({inr(target.membership?.price_inr)}). Only do this after you have actually received the money.</p>
            <label className="label">Payment reference (UPI ID, receipt no.)<input className="input mt-1.5" value={ref} onChange={(e) => setRef(e.target.value)} required minLength={3} /></label>
            <button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Activate membership</button>
          </form>
        )}
      </Modal>
    </div>
  );
}

function Bookings() {
  const { data, loading, error, reload } = useAsync(() => api('/admin/bookings'), []);
  const setStatus = async (b, status) => {
    try { await api(`/admin/bookings/${b.id}`, { method: 'PATCH', body: { status } }); toast.success(status === 'cancelled' ? 'Booking cancelled.' : 'Booking restored.'); reload(); }
    catch (e) { toast.error(e.message); }
  };
  return (
    <div>
      <h2 className="mb-5 text-4xl">Bookings</h2>
      {loading && <PageSpinner />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (data.length === 0 ? <Empty title="No bookings yet" /> : (
        <Table head={['Member', 'Class', 'Class time', 'Status', 'Booked', 'Actions']}>
          {data.map((b) => (
            <tr key={b.id}>
              <td className="td"><p className="font-semibold">{b.user?.full_name || 'Unnamed'}</p><p className="text-xs text-zinc-500">{b.user?.email}</p></td>
              <td className="td">{b.class?.title}</td>
              <td className="td">{b.class && fmtDateTime(b.class.schedule)}</td>
              <td className="td"><StatusChip s={b.status} /></td>
              <td className="td text-xs">{fmtDate(b.created_at)}</td>
              <td className="td">
                {b.status === 'booked'
                  ? <button className="btn btn-ghost btn-sm text-red-600" onClick={() => setStatus(b, 'cancelled')}>Cancel</button>
                  : <button className="btn btn-ghost btn-sm" onClick={() => setStatus(b, 'booked')}>Restore</button>}
              </td>
            </tr>
          ))}
        </Table>
      ))}
    </div>
  );
}

function Messages() {
  const { data, loading, error, reload } = useAsync(() => api('/admin/messages'), []);
  const [open, setOpen] = useState(null);
  const mark = async (m, status) => {
    try { await api(`/admin/messages/${m.id}`, { method: 'PATCH', body: { status } }); reload(); } catch (e) { toast.error(e.message); }
  };
  const view = (m) => { setOpen(m); if (m.status === 'unread') mark(m, 'read'); };
  const del = async (m) => {
    if (!window.confirm('Delete this message?')) return;
    try { await api(`/admin/messages/${m.id}`, { method: 'DELETE' }); setOpen(null); toast.success('Message deleted.'); reload(); } catch (e) { toast.error(e.message); }
  };
  return (
    <div>
      <h2 className="mb-5 text-4xl">Contact messages</h2>
      {loading && <PageSpinner />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (data.length === 0 ? <Empty title="No messages yet" /> : (
        <Table head={['From', 'Subject', 'Received', 'Status', 'Actions']}>
          {data.map((m) => (
            <tr key={m.id} className={m.status === 'unread' ? 'bg-flare-soft/40' : ''}>
              <td className="td"><p className="font-semibold">{m.name}</p><p className="text-xs text-zinc-500">{m.email}</p></td>
              <td className="td">{m.subject}</td>
              <td className="td text-xs">{fmtDateTime(m.created_at)}</td>
              <td className="td"><StatusChip s={m.status} /></td>
              <td className="td whitespace-nowrap">
                <button className="btn btn-ghost btn-sm" onClick={() => view(m)} aria-label="Read message"><Eye className="h-4 w-4" /></button>
                <button className="btn btn-ghost btn-sm" onClick={() => mark(m, m.status === 'read' ? 'unread' : 'read')} aria-label="Toggle read">{m.status === 'read' ? <EyeOff className="h-4 w-4" /> : <Check className="h-4 w-4" />}</button>
                <button className="btn btn-ghost btn-sm text-red-600" onClick={() => del(m)} aria-label="Delete message"><Trash2 className="h-4 w-4" /></button>
              </td>
            </tr>
          ))}
        </Table>
      ))}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.subject || ''}>
        {open && <>
          <p className="text-sm text-zinc-600">From {open.name} (<a className="text-flare underline" href={`mailto:${open.email}`}>{open.email}</a>), {fmtDateTime(open.created_at)}</p>
          <p className="mt-4 whitespace-pre-wrap">{open.message}</p>
          <a className="btn btn-primary mt-5" href={`mailto:${open.email}?subject=Re: ${encodeURIComponent(open.subject)}`}>Reply by email</a>
        </>}
      </Modal>
    </div>
  );
}

function Users() {
  const { user: me } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api('/admin/users'), []);
  const setRole = async (u, role) => {
    if (!window.confirm(`Make ${u.full_name || u.email} ${role === 'admin' ? 'an admin' : 'a regular user'}?`)) return;
    try { await api(`/admin/users/${u.id}/role`, { method: 'PATCH', body: { role } }); toast.success('Role updated.'); reload(); } catch (e) { toast.error(e.message); }
  };
  return (
    <div>
      <h2 className="mb-5 text-4xl">Users</h2>
      {loading && <PageSpinner />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (
        <Table head={['Name', 'Email', 'Phone', 'Role', 'Joined', 'Actions']}>
          {data.map((u) => (
            <tr key={u.id}>
              <td className="td font-semibold">{u.full_name || 'Unnamed'}</td>
              <td className="td">{u.email}</td>
              <td className="td">{u.phone || 'None'}</td>
              <td className="td"><span className={`chip ${u.role === 'admin' ? 'bg-black text-white' : ''}`}>{cap(u.role)}</span></td>
              <td className="td text-xs">{fmtDate(u.created_at)}</td>
              <td className="td">{u.id !== me.id && (u.role === 'admin'
                ? <button className="btn btn-ghost btn-sm" onClick={() => setRole(u, 'user')}>Remove admin</button>
                : <button className="btn btn-ghost btn-sm" onClick={() => setRole(u, 'admin')}>Make admin</button>)}</td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

const SECTIONS = [
  ['overview', 'Overview'], ['classes', 'Classes'], ['trainers', 'Trainers'], ['plans', 'Membership plans'],
  ['subscriptions', 'Subscriptions'], ['bookings', 'Bookings'], ['messages', 'Messages'], ['users', 'Users'],
  ['programs', 'Workout programs'], ['nutrition', 'Nutrition plans'],
];

export default function Admin() {
  const [section, setSection] = useState('overview');
  const render = {
    overview: <Overview />,
    classes: <CrudManager key="c" title="Classes" singular="Class" endpoint="/admin/classes" columns={CLASS_COLS} fields={CLASS_FIELDS} lookups={{ trainers: '/admin/trainers' }} />,
    trainers: <CrudManager key="t" title="Trainers" singular="Trainer" endpoint="/admin/trainers" columns={TRAINER_COLS} fields={TRAINER_FIELDS} />,
    plans: <CrudManager key="p" title="Membership plans" singular="Plan" endpoint="/admin/memberships" columns={PLAN_COLS} fields={PLAN_FIELDS} />,
    subscriptions: <Subscriptions />,
    bookings: <Bookings />,
    messages: <Messages />,
    users: <Users />,
    programs: <CrudManager key="g" title="Workout programs" singular="Program" endpoint="/admin/programs" columns={PROGRAM_COLS} fields={PROGRAM_FIELDS} />,
    nutrition: <CrudManager key="n" title="Nutrition plans" singular="Plan" endpoint="/admin/nutrition" columns={NUTRITION_COLS} fields={NUTRITION_FIELDS} />,
  }[section];

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="bg-black p-4 text-white lg:min-h-screen lg:p-5">
        <div className="flex items-center justify-between lg:block">
          <Logo />
          <Link to="/" className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white lg:mt-2"><ExternalLink className="h-3 w-3" />Back to site</Link>
        </div>
        <p className="mt-4 hidden text-xs text-zinc-500 lg:block">Admin panel</p>
        <nav className="mt-3 flex gap-1 overflow-x-auto lg:flex-col" aria-label="Admin sections">
          {SECTIONS.map(([k, label]) => (
            <button key={k} onClick={() => setSection(k)} aria-current={section === k ? 'page' : undefined}
              className={`whitespace-nowrap rounded-xl px-3 py-2 text-left text-sm font-medium ${section === k ? 'bg-flare text-white' : 'text-zinc-300 hover:bg-white/10'}`}>{label}</button>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 p-4 sm:p-8">{render}</main>
    </div>
  );
}
