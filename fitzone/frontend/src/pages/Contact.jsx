import { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { Field, PageHeader, Spinner } from '../components/ui';

const EMPTY = { name: '', email: '', subject: '', message: '' };

export default function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (form.name.trim().length < 2) local.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) local.email = 'Enter a valid email address';
    if (form.subject.trim().length < 3) local.subject = 'Enter a subject';
    if (form.message.trim().length < 10) local.message = 'Write at least 10 characters';
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      await api('/contact', { method: 'POST', body: form });
      setSent(true); setForm(EMPTY); toast.success('Message sent.');
    } catch (err) { setErrors(err.fields || {}); toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Contact us" sub="Questions about classes, memberships or payments? Send a message and we will reply by email." />
      <div className="container-x grid gap-10 py-12 lg:grid-cols-[1.3fr_1fr]">
        {sent ? (
          <div className="rounded-3xl bg-green-50 p-8 text-green-900" role="status">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
            <h2 className="mt-3 text-4xl">Message received</h2>
            <p className="mt-2">Thanks for reaching out. We usually reply within one working day.</p>
            <button className="btn btn-dark mt-5" onClick={() => setSent(false)}>Send another message</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name" error={errors.name}><input className="input" value={form.name} onChange={set('name')} autoComplete="name" required /></Field>
            <Field label="Email" error={errors.email}><input type="email" className="input" value={form.email} onChange={set('email')} autoComplete="email" required /></Field>
            <Field label="Subject" error={errors.subject} className="sm:col-span-2"><input className="input" value={form.subject} onChange={set('subject')} required /></Field>
            <Field label="Message" error={errors.message} className="sm:col-span-2"><textarea rows={6} className="input" value={form.message} onChange={set('message')} required /></Field>
            <div className="sm:col-span-2"><button className="btn btn-primary px-7 py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Send message</button></div>
          </form>
        )}
        <aside className="space-y-4 rounded-3xl bg-zinc-100 p-6 text-sm">
          <h2 className="text-3xl">Support</h2>
          <p className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-flare" />Linking Road, Bandra West, Mumbai 400050</p>
          <p className="flex gap-3"><Phone className="h-5 w-5 shrink-0 text-flare" />+91 98200 00000</p>
          <p className="flex gap-3"><Mail className="h-5 w-5 shrink-0 text-flare" />hello@fitzone.example</p>
          <p className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-flare" />Mon to Sat, 6 am to 10 pm. Sunday, 7 am to 1 pm.</p>
        </aside>
      </div>
    </>
  );
}
