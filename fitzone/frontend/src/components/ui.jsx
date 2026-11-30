import { useEffect } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';

export const Spinner = ({ className = '' }) => <Loader2 className={`animate-spin ${className}`} aria-label="Loading" />;

export const PageSpinner = () => (
  <div className="grid min-h-[40vh] place-items-center text-flare"><Spinner className="h-8 w-8" /></div>
);

export function ErrorState({ error, onRetry }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center" role="alert">
      <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-red-600" />
      <p className="font-semibold text-red-800">{error?.message || 'Something went wrong.'}</p>
      {onRetry && <button className="btn btn-dark mt-4" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export const Empty = ({ title, children }) => (
  <div className="rounded-2xl border-2 border-dashed border-zinc-300 p-10 text-center">
    <p className="font-display text-2xl font-extrabold">{title}</p>
    {children && <div className="mt-2 text-sm text-zinc-600">{children}</div>}
  </div>
);

export const PageHeader = ({ title, sub, children }) => (
  <header className="bg-black text-white">
    <div className="container-x py-14 sm:py-20">
      <h1 className="max-w-3xl text-5xl sm:text-7xl">{title}</h1>
      {sub && <p className="mt-4 max-w-2xl text-lg text-zinc-300">{sub}</p>}
      {children}
    </div>
  </header>
);

export const Field = ({ label, error, hint, children, className = '' }) => (
  <div className={className}>
    <label className="label">{label}{children.props?.required && <span className="text-flare"> *</span>}
      {children}
    </label>
    {hint && !error && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    {error && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{error}</p>}
  </div>
);

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white sm:rounded-3xl ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-5 py-3">
          <h2 className="text-2xl">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-zinc-100"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
