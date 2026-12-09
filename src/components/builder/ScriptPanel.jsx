import React from 'react';
import { Download, Eye, Save } from 'lucide-react';
import { GENERATORS, RUN_STEPS } from '../../utils/generators';

const OS_TABS = [
  { id: 'windows', label: 'Windows' },
  { id: 'macos', label: 'macOS' },
  { id: 'linux', label: 'Linux' },
  { id: 'python', label: 'Python' },
];

export function summary(cfg) {
  const parts = [];
  const apps = cfg.selectedApps.length + cfg.customApps.length;
  if (cfg.links.length) parts.push(`${cfg.links.length} web${cfg.links.length > 1 ? 's' : ''}`);
  if (apps) parts.push(`${apps} app${apps > 1 ? 's' : ''}`);
  if (cfg.folderPath.trim()) parts.push('1 carpeta');
  return parts.join(' · ');
}

export function ScriptPanel({ cfg, onChange, onDownload, onViewCode, onSave, isEmpty }) {
  return (
    <div className="card p-5 space-y-5">
      <div>
        <label htmlFor="title" className="label">Nombre de la rutina</label>
        <input id="title" className="input" value={cfg.title} maxLength={60} onChange={e => onChange({ title: e.target.value })} placeholder="Mi rutina" />
      </div>

      <div>
        <span className="label" id="os-label">Sistema</span>
        <div role="radiogroup" aria-labelledby="os-label" className="grid grid-cols-4 gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
          {OS_TABS.map(t => (
            <button key={t.id} role="radio" aria-checked={cfg.os === t.id} onClick={() => onChange({ os: t.id })}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${cfg.os === t.id ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-100'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-slate-950/60 px-3 py-2.5 text-sm">
        <span className="text-slate-400">Incluye: </span>
        <span className="text-slate-100">{summary(cfg) || 'nada todavía'}</span>
      </div>

      <div className="space-y-2">
        <button className="btn-primary w-full py-2.5" onClick={onDownload} disabled={isEmpty}>
          <Download className="h-4 w-4" />Descargar {GENERATORS[cfg.os].label}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-secondary" onClick={onViewCode} disabled={isEmpty}><Eye className="h-4 w-4" />Ver código</button>
          <button className="btn-secondary" onClick={onSave} disabled={isEmpty}><Save className="h-4 w-4" />Guardar</button>
        </div>
      </div>

      <div className="border-t border-slate-800 pt-4">
        <p className="mb-2 text-xs font-medium text-slate-300">Cómo usarlo</p>
        <ol className="space-y-1.5 text-xs text-slate-400">
          {RUN_STEPS[cfg.os].map((s, i) => (
            <li key={i} className="flex gap-2"><span className="text-slate-600">{i + 1}.</span><span>{s}</span></li>
          ))}
        </ol>
      </div>
    </div>
  );
}
