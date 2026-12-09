import React, { useRef } from 'react';
import { FolderOpen, Trash2, Upload, Download, Play } from 'lucide-react';
import { Modal, useToast } from './ui';
import { summary } from './builder/ScriptPanel';
import { sanitizeConfig } from '../utils/sanitize';
import { downloadText } from '../utils/storage';

const OS_LABEL = { windows: 'Windows', macos: 'macOS', linux: 'Linux', python: 'Python' };

export function SavedRoutinesModal({ open, onClose, routines, onLoad, onDelete, onImport }) {
  const fileRef = useRef(null);
  const toast = useToast();

  const exportAll = () =>
    downloadText(`rutinas_autoworkspace_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(routines, null, 2), 'application/json');

  const importFile = e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 200_000) return toast('Archivo demasiado grande.', 'error');
    file.text().then(text => {
      const data = JSON.parse(text);
      if (!Array.isArray(data)) throw new Error('formato');
      // Todo lo importado se sanea: un JSON ajeno no puede colar comandos en tus scripts.
      const clean = data.slice(0, 50).map(r => ({ ...sanitizeConfig(r), id: Math.random().toString(36).slice(2, 10), updatedAt: new Date().toISOString() }));
      onImport(clean);
      toast(`${clean.length} rutina(s) importada(s).`);
    }).catch(() => toast('El archivo no es un JSON de rutinas válido.', 'error'));
  };

  return (
    <Modal open={open} onClose={onClose} icon={FolderOpen} title="Mis rutinas" subtitle="Guardadas solo en este navegador"
      footer={<>
        <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={importFile} />
        <button className="btn-ghost" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" />Importar</button>
        <button className="btn-ghost" onClick={exportAll} disabled={!routines.length}><Download className="h-4 w-4" />Exportar</button>
      </>}>
      {routines.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-slate-400">Aún no has guardado ninguna rutina.</p>
      ) : (
        <ul className="divide-y divide-slate-800">
          {routines.map(r => (
            <li key={r.id} className="flex items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{r.title}</p>
                <p className="truncate text-xs text-slate-500">{OS_LABEL[r.os] || 'Windows'} · {summary(r) || 'vacía'}</p>
              </div>
              <button className="btn-secondary py-1.5" onClick={() => { onLoad(r); onClose(); }}><Play className="h-3.5 w-3.5" />Cargar</button>
              <button className="icon-btn hover:text-rose-400" onClick={() => onDelete(r.id)} aria-label={`Borrar ${r.title}`}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
