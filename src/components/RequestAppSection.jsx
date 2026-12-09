// Captación de leads: "¿Te falta alguna app? Te la configuramos".
import React, { useState } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';

const NOTES_MAX = 500; // debe coincidir con el límite de server/routes.js

export function RequestAppSection({ os }) {
  const [form, setForm] = useState({ appName: '', email: '', notes: '', consent: false, website: '' });
  const [state, setState] = useState({ status: 'idle', error: '' });
  const set = patch => setForm(f => ({ ...f, ...patch }));

  const submit = async e => {
    e.preventDefault();
    setState({ status: 'sending', error: '' });
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, os }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se pudo enviar. Inténtalo más tarde.');
      setState({ status: 'sent', error: '' });
    } catch (err) {
      setState({ status: 'idle', error: err.message });
    }
  };

  if (state.status === 'sent') {
    return (
      <section className="card flex items-center gap-3 p-5">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
        <p className="text-sm text-slate-300">Recibido. Te escribiremos cuando la app esté lista.</p>
      </section>
    );
  }

  return (
    <section className="card p-5" aria-labelledby="request-title">
      <h2 id="request-title" className="text-[15px] font-semibold text-white">¿Te falta alguna app?</h2>
      <p className="mt-0.5 text-xs text-slate-400">Dinos cuál y te la configuramos gratis.</p>

      <form onSubmit={submit} className="mt-4 space-y-3">
        {/* Honeypot anti-bots: invisible para personas */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden"
          value={form.website} onChange={e => set({ website: e.target.value })} />
        <div className="grid gap-2 sm:grid-cols-2">
          <input className="input" required maxLength={120} value={form.appName} onChange={e => set({ appName: e.target.value })}
            placeholder="App (ej. Figma)" aria-label="Aplicación que te falta" />
          <input className="input" required type="email" maxLength={200} value={form.email} onChange={e => set({ email: e.target.value })}
            placeholder="tu@correo.com" aria-label="Tu correo" autoComplete="email" />
        </div>
        <div>
          <textarea className="input min-h-[76px] resize-y" maxLength={NOTES_MAX} rows={3} value={form.notes}
            onChange={e => set({ notes: e.target.value })}
            placeholder="Comentario (opcional): cómo la usas, qué debería abrir…" aria-label="Comentario opcional" />
          {form.notes.length > NOTES_MAX - 100 && (
            <p className="mt-1 text-right text-[11px] text-slate-500 tabular-nums">{form.notes.length}/{NOTES_MAX}</p>
          )}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-start gap-2 text-xs text-slate-400">
            <input type="checkbox" required checked={form.consent} onChange={e => set({ consent: e.target.checked })}
              className="mt-0.5 accent-emerald-500" />
            <span>
              Acepto que uséis mi correo solo para responder a esta petición
              (<a href="/privacidad" target="_blank" className="text-slate-300 underline underline-offset-2 hover:text-emerald-400">política de privacidad</a>).
            </span>
          </label>
          <button type="submit" className="btn-primary shrink-0" disabled={state.status === 'sending'}>
            <Send className="h-4 w-4" />{state.status === 'sending' ? 'Enviando…' : 'Enviar'}
          </button>
        </div>
        {state.error && <p role="alert" className="text-xs text-rose-400">{state.error}</p>}
      </form>
    </section>
  );
}
