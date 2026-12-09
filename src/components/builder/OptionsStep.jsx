import React from 'react';
import { StepHeader } from '../ui';

const FOLDER_HINT = { windows: 'C:\\Users\\tu\\Proyectos\\web', macos: '~/Proyectos/web', linux: '~/proyectos/web', python: '~/Proyectos/web' };

export function OptionsStep({ folderPath, delaySeconds, os, onChange }) {
  return (
    <section className="card p-5">
      <StepHeader n={3} title="Extras" hint="Opcional." />
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <div>
          <label htmlFor="folder" className="label">Abrir carpeta</label>
          <input id="folder" className="input font-mono" value={folderPath} spellCheck="false"
            onChange={e => onChange({ folderPath: e.target.value })} placeholder={FOLDER_HINT[os]} />
        </div>
        <div>
          <label htmlFor="delay" className="label">Espera antes de las apps</label>
          <select id="delay" className="input" value={delaySeconds} onChange={e => onChange({ delaySeconds: Number(e.target.value) })}>
            {[0, 1, 2, 3, 5, 10].map(s => <option key={s} value={s}>{s === 0 ? 'Sin espera' : `${s} s`}</option>)}
          </select>
        </div>
      </div>
    </section>
  );
}
