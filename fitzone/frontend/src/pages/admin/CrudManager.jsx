import { useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';
import { useAsync } from '../../hooks/useAsync';
import { toLocalInput } from '../../lib/format';
import Img from '../../components/Img';
import { Empty, ErrorState, Field, Modal, PageSpinner, Spinner } from '../../components/ui';

const blankValue = (f) => (f.type === 'checkbox' ? (f.default ?? true) : f.default ?? '');

const toForm = (fields, row) => Object.fromEntries(fields.map((f) => {
  if (!row) return [f.name, blankValue(f)];
  const v = row[f.name];
  if (f.type === 'datetime') return [f.name, v ? toLocalInput(v) : ''];
  if (f.type === 'lines') return [f.name, (v || []).join('\n')];
  if (f.type === 'checkbox') return [f.name, !!v];
  return [f.name, v ?? ''];
}));

function toPayload(fields, form) {
  const out = {};
  for (const f of fields) {
    const v = form[f.name];
    if (f.type === 'number') out[f.name] = v === '' ? null : Number(v);
    else if (f.type === 'datetime') out[f.name] = v ? new Date(v).toISOString() : '';
    else if (f.type === 'lines') out[f.name] = String(v).split('\n').map((s) => s.trim()).filter(Boolean);
    else out[f.name] = v;
  }
  return out;
}

function FieldInput({ f, value, onChange, lookups }) {
  const common = { className: 'input', required: f.required, value, id: f.name };
  if (f.type === 'textarea') return <textarea rows={3} {...common} onChange={(e) => onChange(e.target.value)} />;
  if (f.type === 'lines') return <textarea rows={5} {...common} onChange={(e) => onChange(e.target.value)} placeholder="One item per line" />;
  if (f.type === 'number') return <input type="number" step={f.step || 1} min={f.min} {...common} onChange={(e) => onChange(e.target.value)} />;
  if (f.type === 'datetime') return <input type="datetime-local" {...common} onChange={(e) => onChange(e.target.value)} />;
  if (f.type === 'checkbox') return <input type="checkbox" className="ml-2 h-4 w-4 accent-flare" checked={!!value} onChange={(e) => onChange(e.target.checked)} />;
  if (f.type === 'select') {
    const opts = f.optionsFrom ? (lookups[f.optionsFrom] || []).map((o) => [o.id, o.name]) : f.options.map((o) => (Array.isArray(o) ? o : [o, o]));
    return (
      <select {...common} onChange={(e) => onChange(f.numeric ? Number(e.target.value) : e.target.value)}>
        {!f.required && <option value="">None</option>}
        {f.required && value === '' && <option value="">Choose...</option>}
        {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    );
  }
  return <input type="text" {...common} onChange={(e) => onChange(e.target.value)} />;
}

function ImageField({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Image must be 2 MB or smaller.'); return; }
    const fd = new FormData(); fd.append('file', file);
    setBusy(true);
    try { const { url } = await api('/admin/upload/trainer-photo', { method: 'POST', form: fd }); onChange(url); toast.success('Photo uploaded.'); }
    catch (err) { toast.error(err.message); } finally { setBusy(false); e.target.value = ''; }
  };
  return (
    <div className="flex items-center gap-3">
      <Img src={value} alt="Preview" className="h-16 w-16 rounded-full" fallback="?" />
      <div className="flex-1 space-y-2">
        <label className="btn btn-outline btn-sm cursor-pointer">
          {busy ? <Spinner className="h-3 w-3" /> : <Upload className="h-3 w-3" />}Upload photo
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} disabled={busy} />
        </label>
        <input className="input" placeholder="or paste an image URL" value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  );
}

export default function CrudManager({ title, singular, endpoint, columns, fields, lookups: lookupEndpoints = {} }) {
  const { data, loading, error, reload } = useAsync(async () => {
    const entries = await Promise.all(Object.entries(lookupEndpoints).map(async ([k, p]) => [k, await api(p)]));
    return { rows: await api(endpoint), lookups: Object.fromEntries(entries) };
  }, [endpoint]);
  const [editing, setEditing] = useState(null); // { row|null }
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const openForm = (row) => { setEditing({ row }); setForm(toForm(fields, row)); setErrors({}); };

  const save = async (e) => {
    e.preventDefault();
    const local = {};
    for (const f of fields) if (f.required && form[f.name] === '') local[f.name] = 'Required';
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const body = toPayload(fields, form);
      if (editing.row) await api(`${endpoint}/${editing.row.id}`, { method: 'PUT', body });
      else await api(endpoint, { method: 'POST', body });
      toast.success(`${singular} saved.`); setEditing(null); reload();
    } catch (err) { setErrors(err.fields || {}); toast.error(err.message); } finally { setBusy(false); }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete this ${singular.toLowerCase()}? This cannot be undone.`)) return;
    try { await api(`${endpoint}/${row.id}`, { method: 'DELETE' }); toast.success(`${singular} deleted.`); reload(); }
    catch (err) { toast.error(err.message); }
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-4xl">{title}</h2>
        <button className="btn btn-primary" onClick={() => openForm(null)}><Plus className="h-4 w-4" />Add {singular.toLowerCase()}</button>
      </div>
      {loading && <PageSpinner />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (data.rows.length === 0 ? <Empty title={`No ${title.toLowerCase()} yet`}>Add the first one.</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200">
          <table className="w-full min-w-[640px]">
            <thead className="bg-zinc-50"><tr>{columns.map((c) => <th key={c.label} className="th">{c.label}</th>)}<th className="th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-zinc-200">
              {data.rows.map((row) => (
                <tr key={row.id}>
                  {columns.map((c) => <td key={c.label} className="td">{c.render ? c.render(row) : row[c.key]}</td>)}
                  <td className="td whitespace-nowrap text-right">
                    <button className="btn btn-ghost btn-sm" onClick={() => openForm(row)} aria-label={`Edit ${singular}`}><Pencil className="h-4 w-4" /></button>
                    <button className="btn btn-ghost btn-sm text-red-600" onClick={() => remove(row)} aria-label={`Delete ${singular}`}><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={`${editing?.row ? 'Edit' : 'Add'} ${singular.toLowerCase()}`} wide>
        <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => (
            <Field key={f.name} label={f.label} error={errors[f.name]} hint={f.hint} className={f.wide ? 'sm:col-span-2' : ''}>
              {f.type === 'image'
                ? <div><ImageField value={form[f.name]} onChange={(v) => setForm({ ...form, [f.name]: v })} /></div>
                : <FieldInput f={f} value={form[f.name]} lookups={data?.lookups || {}} onChange={(v) => setForm({ ...form, [f.name]: v })} />}
            </Field>
          ))}
          <div className="flex gap-2 sm:col-span-2">
            <button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Save {singular.toLowerCase()}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
