// Shared UI pieces: dialog, toasts, status badge, empty state, skeleton.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, CircleDashed, Clock, PackageCheck, X, XCircle, AlertTriangle, Inbox, RotateCw, WifiOff } from 'lucide-react';

const STATUS = {
  pending: { label: 'Pending', Icon: Clock },
  confirmed: { label: 'Confirmed', Icon: CheckCircle2 },
  completed: { label: 'Completed', Icon: PackageCheck },
  cancelled: { label: 'Cancelled', Icon: XCircle },
};

/** Status is told by icon + word, never by color alone. */
export function StatusBadge({ status }) {
  const { label, Icon } = STATUS[status] || { label: status, Icon: CircleDashed };
  return (
    <span className={`badge badge--${status}`}>
      <Icon size={14} aria-hidden /> {label}
    </span>
  );
}

/**
 * Accessible modal: role=dialog, Escape closes, Tab stays inside, focus moves in
 * once on open and returns to the opener on close.
 */
export function Dialog({ title, onClose, children, labelledBy = 'dialog-title' }) {
  const ref = useRef(null);
  // Keep the latest onClose without re-running the effect: callers pass a new
  // arrow every render, and re-running would steal focus while the user types.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const prev = document.activeElement;
    const first = ref.current?.querySelector('input, select, textarea, button:not(.dialog__close)');
    first?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { closeRef.current(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const f = [...ref.current.querySelectorAll('button:not([disabled]), input, select, textarea, a[href]')];
      if (!f.length) return;
      const [a, z] = [f[0], f[f.length - 1]];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, []);
  return (
    <div className="scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={ref}>
        <div className="dialog__head">
          <h2 id={labelledBy}>{title}</h2>
          <button className="icon-btn dialog__close" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, tone = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.tone}`}>
            {t.tone === 'error' ? <AlertTriangle size={16} aria-hidden /> : <CheckCircle2 size={16} aria-hidden />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

export function EmptyState({ title, children, icon: Icon = Inbox }) {
  return (
    <div className="empty">
      <Icon size={28} aria-hidden />
      <p className="empty__title">{title}</p>
      {children && <p className="muted">{children}</p>}
    </div>
  );
}

/** A failed load: say what happened and offer the fix, instead of a skeleton forever. */
export function ErrorState({ message, onRetry }) {
  return (
    <div className="empty" role="alert">
      <WifiOff size={28} aria-hidden />
      <p className="empty__title">Couldn't load this</p>
      <p className="muted">{message}</p>
      {onRetry && <button className="btn" onClick={onRetry}><RotateCw size={16} aria-hidden /> Try again</button>}
    </div>
  );
}

export function Skeleton({ h = 16, w = '100%', r = 6 }) {
  return <span className="skeleton" style={{ height: h, width: w, borderRadius: r }} aria-hidden />;
}

/** Inline error placed next to what caused it. */
export function InlineError({ children, id }) {
  if (!children) return null;
  return <p className="field-error" id={id} role="alert"><AlertTriangle size={14} aria-hidden /> {children}</p>;
}

/** Turns zod details from the API into { field: message }. */
export function fieldErrors(err) {
  const out = {};
  (err?.details || []).forEach((d) => { if (Array.isArray(d.path?.split?.('.'))) out[d.path.split('.').pop()] = d.message; });
  return out;
}
