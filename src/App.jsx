import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { Code2, BookOpen, Gamepad2, LineChart, ShieldCheck, Download } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { LinksStep } from './components/builder/LinksStep';
import { AppsStep } from './components/builder/AppsStep';
import { OptionsStep } from './components/builder/OptionsStep';
import { ScriptPanel, summary } from './components/builder/ScriptPanel';
import { RequestAppSection } from './components/RequestAppSection';
import { InfoSections } from './components/InfoSections';
import { PrivacyPage } from './components/PrivacyPage';
import { Recommendations } from './components/builder/Recommendations';
import { CodeModal } from './components/CodeModal';
import { SavedRoutinesModal } from './components/SavedRoutinesModal';
import { TutorialModal } from './components/TutorialModal';
import { ToastProvider, useToast } from './components/ui';
import { WORKSPACE_TEMPLATES } from './data/appsCatalog';
import { GENERATORS } from './utils/generators';
import { sanitizeConfig } from './utils/sanitize';
import { safeStorage, downloadText, detectOS } from './utils/storage';
import { track, startPageTracking } from './utils/analytics';

// El panel privado se carga aparte: no engorda el bundle público.
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));
// En el prerender (Node) no hay window: se renderiza la portada.
const currentPath = () => (typeof window === 'undefined' ? '/' : window.location.pathname.replace(/\/+$/, '') || '/');

const TEMPLATE_ICONS = { code: Code2, book: BookOpen, gamepad: Gamepad2, chart: LineChart };

const DEFAULT_CFG = {
  title: 'Mi rutina',
  links: [],
  selectedApps: [],
  customApps: [],
  delaySeconds: 0,
  folderPath: '',
};

function loadDraft() {
  const draft = safeStorage.getJSON('aw_draft', null);
  const os = detectOS();
  if (!draft) return { ...DEFAULT_CFG, os };
  const clean = sanitizeConfig(draft);
  return { ...DEFAULT_CFG, ...clean, os: clean.os || os };
}

export default function App() {
  const path = currentPath();
  if (path === '/admin') {
    return (
      <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-slate-500">Cargando…</div>}>
        <AdminDashboard />
      </Suspense>
    );
  }
  if (path === '/privacidad') return <PrivacyPage />;
  if (path !== '/') return <NotFound />;
  return <ToastProvider><Builder /></ToastProvider>;
}

function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="text-sm font-semibold text-emerald-400">404</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Esta página no existe</h1>
        <a href="/" className="btn-primary mt-6">Ir a AutoWorkspace</a>
      </div>
    </main>
  );
}

function Builder() {
  const toast = useToast();
  const [cfg, setCfg] = useState(loadDraft);
  const [template, setTemplate] = useState(null);
  // Rutinas guardadas por v1 u otras versiones: se validan para que nada corrupto rompa la página.
  const [routines, setRoutines] = useState(() => {
    const raw = safeStorage.getJSON('aw_saved_routines', []);
    return (Array.isArray(raw) ? raw : [])
      .filter(r => r && typeof r === 'object')
      .map(r => ({ ...sanitizeConfig(r), os: sanitizeConfig(r).os || 'windows', id: String(r.id || Math.random().toString(36).slice(2, 10)), updatedAt: r.updatedAt }));
  });
  const [modal, setModal] = useState(null); // 'code' | 'saved' | 'tutorial' | null
  const [downloaded, setDownloaded] = useState(false);

  const update = useCallback(patch => setCfg(c => ({ ...c, ...patch })), []);

  useEffect(() => { startPageTracking(); }, []);

  // Tutorial: solo la primera visita, tras un instante para no tapar la carga.
  useEffect(() => {
    if (safeStorage.get('aw_tutorial_done')) return;
    const t = setTimeout(() => setModal(m => m || 'tutorial'), 700);
    return () => clearTimeout(t);
  }, []);

  // Autoguardado del borrador: recargar la página no pierde el trabajo.
  useEffect(() => {
    const t = setTimeout(() => safeStorage.setJSON('aw_draft', cfg), 300);
    return () => clearTimeout(t);
  }, [cfg]);

  const persistRoutines = list => { setRoutines(list); safeStorage.setJSON('aw_saved_routines', list); };

  const isEmpty = !cfg.links.length && !cfg.selectedApps.length && !cfg.customApps.length && !cfg.folderPath.trim();
  const code = useMemo(() => (modal === 'code' ? GENERATORS[cfg.os].fn(cfg) : ''), [modal, cfg]);

  const applyTemplate = tpl => {
    setCfg(c => ({ ...c, ...sanitizeConfig(tpl.data), os: c.os }));
    setTemplate(tpl.id);
    track('template', { id: tpl.id });
    toast(`Plantilla «${tpl.title}» cargada. Ajústala a tu gusto.`);
  };

  const download = () => {
    if (isEmpty) return;
    const gen = GENERATORS[cfg.os];
    const clean = sanitizeConfig(cfg);
    const name = (clean.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '') || 'rutina');
    downloadText(`${name}.${gen.ext}`, gen.fn(cfg));
    track('generate', {
      os: cfg.os,
      tabs: clean.links.length,
      appIds: clean.selectedApps,
      custom: clean.customApps.length,
      browsers: clean.links.map(l => l.browser),
      urls: clean.links.map(l => l.url), // el servidor solo conserva el dominio público
      template,
    });
    setDownloaded(true);
    toast('Script descargado. Haz doble clic para probarlo.');
  };

  const save = () => {
    const routine = { ...sanitizeConfig(cfg), os: cfg.os, id: Math.random().toString(36).slice(2, 10), updatedAt: new Date().toISOString() };
    persistRoutines([routine, ...routines.filter(r => r.title !== routine.title)].slice(0, 50));
    track('save');
    toast('Rutina guardada en este navegador.');
  };

  const closeTutorial = action => {
    safeStorage.set('aw_tutorial_done', '1');
    track('tutorial', { action });
    setModal(null);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar savedCount={routines.length} onOpenSaved={() => setModal('saved')} onOpenHelp={() => setModal('tutorial')} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-8 lg:pb-12">
        {/* Hero: una idea, una frase */}
        <div className="mb-8 max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Abre todo tu entorno de trabajo <span className="text-emerald-400">con un doble clic</span>
          </h1>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            Elige tus webs y apps, descarga un pequeño script y ejecútalo. Sin instalar nada.
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Código visible antes de descargar · Gratis · Sin registro
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            {/* Plantillas */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs text-slate-500">Empieza con:</span>
              {WORKSPACE_TEMPLATES.map(t => {
                const Icon = TEMPLATE_ICONS[t.icon] || Code2;
                const on = template === t.id;
                return (
                  <button key={t.id} className={`chip ${on ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300' : 'border-slate-800 text-slate-300 hover:border-slate-600'}`}
                    onClick={() => applyTemplate(t)} title={t.description}>
                    <Icon className="h-3.5 w-3.5" />{t.title}
                  </button>
                );
              })}
            </div>

            <LinksStep links={cfg.links} onChange={links => update({ links })} />
            <AppsStep
              selected={cfg.selectedApps}
              custom={cfg.customApps}
              os={cfg.os}
              onToggle={id => update({ selectedApps: cfg.selectedApps.includes(id) ? cfg.selectedApps.filter(x => x !== id) : [...cfg.selectedApps, id] })}
              onCustomChange={customApps => update({ customApps })}
            />
            <OptionsStep folderPath={cfg.folderPath} delaySeconds={cfg.delaySeconds} os={cfg.os} onChange={update} />
          </div>

          <aside className="lg:sticky lg:top-20 lg:self-start">
            <ScriptPanel
              cfg={cfg}
              onChange={update}
              isEmpty={isEmpty}
              onDownload={download}
              onViewCode={() => { setModal('code'); track('code_view'); }}
              onSave={save}
            />
            {downloaded && <div className="mt-4"><Recommendations cfg={cfg} template={template} /></div>}
          </aside>
        </div>

        <div className="mt-10 lg:max-w-[calc(100%-364px)]">
          <RequestAppSection os={cfg.os} />
        </div>

        <InfoSections />
      </main>

      <footer className="border-t border-slate-800/80 px-4 py-6 text-center text-xs text-slate-500">
        AutoWorkspace · Sin cookies de seguimiento · Tus rutinas se guardan solo en tu navegador
        <span className="mx-2">·</span>
        <a href="/privacidad" className="text-slate-400 underline-offset-2 hover:text-slate-200 hover:underline">Privacidad</a>
      </footer>

      {/* Barra fija en móvil: la acción principal siempre a mano */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <span className="min-w-0 flex-1 truncate text-xs text-slate-400">{summary(cfg) || 'Añade webs o apps'}</span>
          <button className="btn-primary" onClick={download} disabled={isEmpty}>
            <Download className="h-4 w-4" />Descargar {GENERATORS[cfg.os].label}
          </button>
        </div>
      </div>

      <CodeModal open={modal === 'code'} onClose={() => setModal(null)} code={code} os={cfg.os} title={cfg.title} onDownload={download} />
      <SavedRoutinesModal
        open={modal === 'saved'}
        onClose={() => setModal(null)}
        routines={routines}
        onLoad={r => { const c = sanitizeConfig(r); setCfg({ ...DEFAULT_CFG, ...c, os: c.os || cfg.os }); setTemplate(null); toast(`«${r.title}» cargada.`); }}
        onDelete={id => persistRoutines(routines.filter(r => r.id !== id))}
        onImport={list => persistRoutines([...list, ...routines].slice(0, 50))}
      />
      <TutorialModal open={modal === 'tutorial'} onClose={closeTutorial} />
    </div>
  );
}
