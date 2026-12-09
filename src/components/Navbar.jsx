import React from 'react';
import { Zap, FolderOpen, HelpCircle } from 'lucide-react';

export function Navbar({ savedCount, onOpenSaved, onOpenHelp }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <a href="/" className="flex items-center gap-2 font-semibold text-white">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-emerald-500 text-slate-950"><Zap className="h-4 w-4" fill="currentColor" /></span>
          AutoWorkspace
        </a>
        <div className="flex items-center gap-1">
          <button className="btn-ghost" onClick={onOpenSaved}>
            <FolderOpen className="h-4 w-4" />
            <span className="hidden sm:inline">Mis rutinas</span>
            {savedCount > 0 && <span className="rounded-full bg-slate-800 px-1.5 text-xs text-slate-300">{savedCount}</span>}
          </button>
          <button className="icon-btn" onClick={onOpenHelp} aria-label="Cómo funciona" title="Cómo funciona">
            <HelpCircle className="h-[18px] w-[18px]" />
          </button>
        </div>
      </nav>
    </header>
  );
}
