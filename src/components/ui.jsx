// Primitivas de UI compartidas: Modal (accesible) y Toasts.
import React, { useEffect, useRef, useState, useCallback, createContext, useContext } from 'react';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';

export function Modal({ open, onClose, title, subtitle, icon: Icon, size = 'md', children, footer }) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Depende solo de `open`: si dependiera de onClose, cada render robaría el foco de los inputs.
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const onKey = e => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  const width = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-3xl' }[size];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${width} max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl outline-none`}
      >
        {title && (
          <header className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
            <div className="flex items-center gap-3 min-w-0">
              {Icon && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-emerald-400"><Icon className="h-[18px] w-[18px]" /></span>}
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-white">{title}</h2>
                {subtitle && <p className="truncate text-xs text-slate-400">{subtitle}</p>}
              </div>
            </div>
            <button className="icon-btn" onClick={onClose} aria-label="Cerrar"><X className="h-4 w-4" /></button>
          </header>
        )}
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-800 px-5 py-3">{footer}</footer>}
      </div>
    </div>
  );
}

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, kind = 'ok') => {
    const id = Math.random();
    setToasts(t => [...t.slice(-2), { id, message, kind }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 lg:bottom-6 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-slate-100 shadow-xl">
            {t.kind === 'error'
              ? <AlertCircle className="h-4 w-4 text-rose-400" />
              : <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/** Cabecera de cada paso del constructor. */
export function StepHeader({ n, title, hint, count }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-400">{n}</span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] font-semibold text-white">{title}</h2>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
      {count > 0 && <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">{count}</span>}
    </div>
  );
}
