import React, { useState } from 'react';
import { Copy, Check, Download, FileCode2, ShieldCheck } from 'lucide-react';
import { Modal } from './ui';
import { GENERATORS } from '../utils/generators';

const SAFETY = [
  'Texto plano: puedes abrirlo con el Bloc de notas y leer cada línea.',
  'Solo usa comandos del propio sistema (start, open, xdg-open).',
  'No pide permisos de administrador ni descarga nada de internet.',
];

export function CodeModal({ open, onClose, code, os, title, onDownload }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* portapapeles no disponible */ }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" icon={FileCode2} title={title || 'Tu script'}
      subtitle={`Archivo ${GENERATORS[os].label}`}
      footer={<>
        <button className="btn-secondary" onClick={copy}>{copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}{copied ? 'Copiado' : 'Copiar'}</button>
        <button className="btn-primary" onClick={onDownload}><Download className="h-4 w-4" />Descargar</button>
      </>}>
      <div className="space-y-4 p-5">
        <pre className="max-h-[50vh] overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-4 text-xs leading-relaxed text-slate-300"><code>{code}</code></pre>
        <ul className="space-y-1.5">
          {SAFETY.map(s => (
            <li key={s} className="flex items-start gap-2 text-xs text-slate-400">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />{s}
            </li>
          ))}
        </ul>
        {os === 'windows' && (
          <p className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-400">
            <span className="font-medium text-slate-200">¿Sin aviso de Windows?</span> Pulsa «Copiar», pégalo en el Bloc de notas y guárdalo como <span className="font-mono text-slate-300">mi_rutina.bat</span>. Al crearlo tú, Windows no pregunta.
          </p>
        )}
      </div>
    </Modal>
  );
}
