// Si algo falla al renderizar, muestra el error en vez de una pantalla en negro.
import React from 'react';

export class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[AutoWorkspace]', error, info?.componentStack);
  }

  reset = () => {
    // Un borrador o una rutina corrupta en localStorage es la causa más habitual.
    try { localStorage.removeItem('aw_draft'); } catch { /* ignore */ }
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="card max-w-md space-y-3 p-6 text-center">
          <h1 className="text-lg font-semibold text-white">Algo ha fallado</h1>
          <p className="text-sm text-slate-400">Recarga la página. Si sigue pasando, reinicia el borrador.</p>
          <pre className="max-h-32 overflow-auto rounded bg-slate-950 p-2 text-left text-[11px] text-rose-300">{String(this.state.error?.message || this.state.error)}</pre>
          <button className="btn-primary w-full" onClick={this.reset}>Reiniciar borrador y recargar</button>
        </div>
      </div>
    );
  }
}
