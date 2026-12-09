// Tutorial de 3 pasos: se muestra una vez (localStorage) y se puede reabrir con el botón "?".
import React, { useState } from 'react';
import { Globe, LayoutGrid, MousePointerClick } from 'lucide-react';
import { Modal } from './ui';

const STEPS = [
  { icon: Globe, title: 'Añade tus webs', text: 'Escribe las páginas que abres cada día y elige en qué navegador.' },
  { icon: LayoutGrid, title: 'Marca tus apps', text: 'Spotify, VS Code, Discord… las que tengas instaladas.' },
  { icon: MousePointerClick, title: 'Descarga y doble clic', text: 'Te bajas un archivo pequeño. Al abrirlo, se levanta todo tu entorno.' },
];

export function TutorialModal({ open, onClose }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  const close = action => { setI(0); onClose(action); };

  return (
    <Modal open={open} onClose={() => close('skip')} size="sm">
      <div className="px-6 pt-8 pb-6 text-center">
        <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-emerald-500/10 text-emerald-400">
          <step.icon className="h-6 w-6" />
        </span>
        <p className="text-xs font-medium text-emerald-400">Paso {i + 1} de {STEPS.length}</p>
        <h2 className="mt-1 text-lg font-semibold text-white">{step.title}</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-slate-400">{step.text}</p>

        <div className="mt-5 flex justify-center gap-1.5" aria-hidden="true">
          {STEPS.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-5 bg-emerald-400' : 'w-1.5 bg-slate-700'}`} />)}
        </div>

        <div className="mt-6 flex gap-2">
          <button className="btn-ghost flex-1" onClick={() => close('skip')}>Saltar</button>
          <button className="btn-primary flex-1" onClick={() => (last ? close('done') : setI(i + 1))} autoFocus>
            {last ? 'Empezar' : 'Siguiente'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
