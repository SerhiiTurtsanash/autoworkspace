import React, { useState } from 'react';
import { Check, Plus, Trash2, ChevronDown } from 'lucide-react';
import { POPULAR_APPS } from '../../data/appsCatalog';
import { sanitizePath, sanitizeText, LIMITS } from '../../utils/sanitize';
import { StepHeader, useToast } from '../ui';

const PATH_HINT = { windows: 'C:\\Program Files\\App\\app.exe', macos: '/Applications/App.app', linux: '/usr/bin/app', python: 'Ruta al programa' };

export function AppsStep({ selected, custom, os, onToggle, onCustomChange }) {
  const [open, setOpen] = useState(custom.length > 0);
  const [name, setName] = useState('');
  const [path, setPath] = useState('');
  const toast = useToast();

  const addCustom = e => {
    e.preventDefault();
    const p = sanitizePath(path);
    if (!p) return toast('Indica la ruta del programa.', 'error');
    if (custom.length >= LIMITS.customApps) return toast(`Máximo ${LIMITS.customApps} apps personalizadas.`, 'error');
    onCustomChange([...custom, { id: Math.random().toString(36).slice(2, 10), name: sanitizeText(name, 'App'), path: p }]);
    setName(''); setPath('');
  };

  return (
    <section className="card p-5">
      <StepHeader n={2} title="Aplicaciones" hint="Marca las que tienes instaladas." count={selected.length + custom.length} />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {POPULAR_APPS.map(app => {
          const on = selected.includes(app.id);
          return (
            <button key={app.id} type="button" onClick={() => onToggle(app.id)} aria-pressed={on}
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${on ? 'border-emerald-500/60 bg-emerald-500/10' : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'}`}>
              <span className={`grid h-4 w-4 shrink-0 place-items-center rounded ${on ? 'bg-emerald-500 text-slate-950' : 'border border-slate-600'}`}>
                {on && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm text-slate-100">{app.name}</span>
                <span className="block truncate text-[11px] text-slate-500">{app.category}</span>
              </span>
            </button>
          );
        })}
      </div>

      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-100 cursor-pointer">
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        ¿No está tu app? Añádela por ruta
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          <form onSubmit={addCustom} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
            <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="Nombre (opcional)" aria-label="Nombre de la app" />
            <input className="input font-mono" value={path} onChange={e => setPath(e.target.value)} placeholder={PATH_HINT[os]} aria-label="Ruta del programa" spellCheck="false" />
            <button type="submit" className="btn-secondary"><Plus className="h-4 w-4" />Añadir</button>
          </form>
          {custom.length > 0 && (
            <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800">
              {custom.map(a => (
                <li key={a.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <span className="text-slate-100">{a.name}</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-500" title={a.path}>{a.path}</span>
                  <button className="icon-btn hover:text-rose-400" onClick={() => onCustomChange(custom.filter(x => x.id !== a.id))} aria-label={`Quitar ${a.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
