// Panel privado (/admin). La autenticación la valida el SERVIDOR con ADMIN_TOKEN;
// el token solo se guarda en sessionStorage (se borra al cerrar la pestaña).
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Lock, RefreshCw, LogOut, Download, Trash2, Mail, ArrowLeft, Zap } from 'lucide-react';
import { DailyBars, BarList, Funnel, Kpi } from './charts';
import { POPULAR_APPS, BROWSERS, WORKSPACE_TEMPLATES } from '../../data/appsCatalog';
import { AFFILIATES } from '../../content/affiliates';
import { safeStorage, downloadText } from '../../utils/storage';

const TOKEN_KEY = 'aw_admin_token';
const RANGES = [7, 30, 90];
const APP_LABELS = Object.fromEntries(POPULAR_APPS.map(a => [a.id, a.name]));
const BROWSER_LABELS = Object.fromEntries(BROWSERS.map(b => [b.id, b.name]));
const TEMPLATE_LABELS = Object.fromEntries(WORKSPACE_TEMPLATES.map(t => [t.id, t.title]));
const OS_LABELS = { windows: 'Windows', macos: 'macOS', linux: 'Linux', python: 'Python' };
const DEVICE_LABELS = { desktop: 'Escritorio', mobile: 'Móvil', tablet: 'Tablet' };
const AFFILIATE_LABELS = Object.fromEntries(AFFILIATES.map(a => [a.id, a.name]));
const STATUS = { pending: 'Pendiente', contacted: 'Contactado', done: 'Hecho' };

async function api(path, token, opts = {}) {
  const res = await fetch(`/api/admin${path}`, {
    ...opts,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...opts.headers },
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Error ${res.status}`), { status: res.status });
  return data;
}

// Serie diaria de los últimos `days` días (rellena huecos con 0). offset desplaza la ventana hacia atrás.
function series(daily, field, days, offset = 0) {
  const out = [];
  const now = new Date();
  for (let i = days - 1 + offset; i >= offset; i--) {
    const d = new Date(now); d.setUTCDate(d.getUTCDate() - i);
    const day = d.toISOString().slice(0, 10);
    out.push({ day, value: daily?.[day]?.[field] || 0 });
  }
  return out;
}
const sum = arr => arr.reduce((s, d) => s + d.value, 0);

// CSV seguro: escapa comillas y neutraliza fórmulas (=, +, -, @) que Excel ejecutaría.
function csvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export default function AdminDashboard() {
  const [token, setToken] = useState(() => safeStorage.get(TOKEN_KEY, 'session') || '');
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [range, setRange] = useState(30);

  const logout = useCallback(() => { safeStorage.remove(TOKEN_KEY, 'session'); setToken(''); setStats(null); }, []);

  const load = useCallback(async (t = token) => {
    if (!t) return;
    setLoading(true); setError('');
    try {
      setStats(await api('/stats', t));
    } catch (e) {
      if (e.status === 401) logout();
      setError(e.message);
    } finally { setLoading(false); }
  }, [token, logout]);

  useEffect(() => { document.title = 'Métricas · AutoWorkspace'; load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!token || (!stats && error)) return <Login onLogin={t => { setToken(t); load(t); }} error={error} />;
  if (!stats) return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Cargando métricas…</div>;

  return <Dashboard stats={stats} range={range} setRange={setRange} loading={loading} onRefresh={() => load()} onLogout={logout} token={token} setStats={setStats} />;
}

function Login({ onLogin, error }) {
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState(error);
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setBusy(true); setMsg('');
    try {
      await api('/login', value.trim(), { method: 'POST' });
      safeStorage.set(TOKEN_KEY, value.trim(), 'session');
      onLogin(value.trim());
    } catch (err) {
      setMsg(err.status === 401 ? 'Token incorrecto.' : err.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-500/10 text-emerald-400"><Lock className="h-5 w-5" /></span>
          <div>
            <h1 className="font-semibold text-white">Panel de métricas</h1>
            <p className="text-xs text-slate-400">Acceso privado</p>
          </div>
        </div>
        <div>
          <label htmlFor="token" className="label">Token de administrador</label>
          <input id="token" type="password" className="input font-mono" value={value} onChange={e => setValue(e.target.value)} autoFocus autoComplete="current-password" />
        </div>
        {msg && <p role="alert" className="text-xs text-rose-400">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy || !value.trim()}>{busy ? 'Comprobando…' : 'Entrar'}</button>
        <a href="/" className="block text-center text-xs text-slate-500 hover:text-slate-300">Volver a la web</a>
      </form>
    </div>
  );
}

function Dashboard({ stats, range, setRange, loading, onRefresh, onLogout, token, setStats }) {
  const { daily, counters, totals } = stats;
  const s = useMemo(() => {
    const cur = f => series(daily, f, range);
    const prev = f => sum(series(daily, f, range, range));
    const humans = cur('humans'), gens = cur('generations');
    return {
      humans, gens,
      h: sum(humans), g: sum(gens), cv: sum(cur('codeViews')), r: sum(cur('requests')), b: sum(cur('bots')), v: sum(cur('views')),
      ph: prev('humans'), pg: prev('generations'), pr: prev('requests'),
    };
  }, [daily, range]);

  const conv = s.h ? (s.g / s.h) * 100 : 0;
  const pconv = s.ph ? (s.pg / s.ph) * 100 : 0;

  const setStatus = async (id, status) => {
    const updated = await api(`/requests/${id}`, token, { method: 'PATCH', body: JSON.stringify({ status }) });
    setStats(st => ({ ...st, appRequests: st.appRequests.map(r => (r.id === id ? updated : r)) }));
  };
  const remove = async id => {
    if (!window.confirm('¿Borrar esta petición? No se puede deshacer.')) return;
    await api(`/requests/${id}`, token, { method: 'DELETE' });
    setStats(st => ({ ...st, appRequests: st.appRequests.filter(r => r.id !== id) }));
  };
  const exportCsv = () => {
    const rows = [['Fecha', 'App', 'Email', 'SO', 'Estado', 'Notas'], ...stats.appRequests.map(r => [r.timestamp, r.appName, r.email, r.os, r.status, r.notes])];
    downloadText(`leads_${new Date().toISOString().slice(0, 10)}.csv`, '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2 font-semibold text-white">
            <span className="grid h-7 w-7 place-items-center rounded-md bg-emerald-500 text-slate-950"><Zap className="h-4 w-4" fill="currentColor" /></span>
            Métricas
          </div>
          <div className="flex items-center gap-1">
            <div className="mr-1 flex rounded-lg border border-slate-800 p-0.5" role="radiogroup" aria-label="Periodo">
              {RANGES.map(r => (
                <button key={r} role="radio" aria-checked={range === r} onClick={() => setRange(r)}
                  className={`rounded-md px-2.5 py-1 text-xs cursor-pointer ${range === r ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}>{r}d</button>
              ))}
            </div>
            <button className="icon-btn" onClick={onRefresh} aria-label="Actualizar" title="Actualizar"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></button>
            <a className="icon-btn" href="/" aria-label="Ir a la web" title="Ir a la web"><ArrowLeft className="h-4 w-4" /></a>
            <button className="icon-btn" onClick={onLogout} aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
        <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Kpi label="Visitas humanas" value={s.h} prev={s.ph} hint="Sesiones con interacción real, sin bots" />
          <Kpi label="Descargas" value={s.g} prev={s.pg} />
          <Kpi label="Conversión" value={conv.toFixed(1)} suffix="%" prev={pconv} hint="Descargas / visitas humanas" />
          <Kpi label="Leads" value={s.r} prev={s.pr} hint="Peticiones de apps con email" />
          <div className="card p-4 col-span-2 md:col-span-1" title="Cargas de página detectadas como bot o sin interacción">
            <p className="text-xs text-slate-400">Bots filtrados</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-white">{s.b}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">{s.v} cargas de página en total</p>
          </div>
        </section>

        <section className="grid gap-3 md:grid-cols-2">
          <DailyBars data={s.humans} label="Visitas humanas por día" />
          <DailyBars data={s.gens} label="Descargas por día" color="bg-sky-500" />
        </section>

        <section className="grid gap-3 md:grid-cols-3">
          <Funnel steps={[
            { label: 'Visitas humanas', value: s.h },
            { label: 'Vieron el código', value: s.cv },
            { label: 'Descargaron', value: s.g },
            { label: 'Dejaron su email', value: s.r },
          ]} />
          <BarList title="Sistema operativo (histórico)" items={stats.byOS} labels={OS_LABELS} />
          <BarList title="Apps más elegidas" items={counters.apps} labels={APP_LABELS} />
          <BarList title="Webs más añadidas (dominio)" items={counters.domains} />
          <BarList title="Navegadores" items={counters.browsers} labels={BROWSER_LABELS} />
          <BarList title="Origen del tráfico" items={{ ...counters.referrers, ...prefix(counters.utm, 'utm:') }} />
          <BarList title="Dispositivo" items={counters.devices} labels={DEVICE_LABELS} />
          <BarList title="Plantillas usadas" items={counters.templates} labels={TEMPLATE_LABELS} />
          <BarList title="Idioma del navegador" items={counters.langs} />
          <BarList title="Clics en afiliados" items={counters.affiliates} labels={AFFILIATE_LABELS} empty="Sin clics (o sin enlaces configurados)" />
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
            <h3 className="text-sm font-medium text-slate-200">Peticiones de apps ({stats.appRequests.length})</h3>
            <button className="btn-secondary py-1.5 text-xs" onClick={exportCsv} disabled={!stats.appRequests.length}><Download className="h-3.5 w-3.5" />CSV</button>
          </div>
          {stats.appRequests.length === 0 ? <p className="px-4 py-8 text-center text-xs text-slate-500">Aún no hay peticiones.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500"><tr>
                  <th className="px-4 py-2 font-medium">Fecha</th><th className="px-4 py-2 font-medium">App</th>
                  <th className="px-4 py-2 font-medium">Email</th><th className="px-4 py-2 font-medium">SO</th>
                  <th className="px-4 py-2 font-medium">Estado</th><th className="px-4 py-2" />
                </tr></thead>
                <tbody className="divide-y divide-slate-800">
                  {stats.appRequests.map(r => (
                    <tr key={r.id} className="text-slate-300">
                      <td className="whitespace-nowrap px-4 py-2 text-slate-500">{new Date(r.timestamp).toLocaleDateString('es-ES')}</td>
                      <td className="max-w-xs px-4 py-2">
                        <span className="font-medium text-slate-100">{r.appName}</span>
                        {r.notes && <p className="mt-0.5 whitespace-pre-line break-words text-slate-400">{r.notes}</p>}
                      </td>
                      <td className="px-4 py-2">{r.email ? <a className="inline-flex items-center gap-1 hover:text-emerald-400" href={`mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent(`AutoWorkspace: ${r.appName}`)}`}><Mail className="h-3 w-3" />{r.email}</a> : '—'}</td>
                      <td className="px-4 py-2">{OS_LABELS[r.os] || r.os}</td>
                      <td className="px-4 py-2">
                        <select className="rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-xs" value={r.status || 'pending'} onChange={e => setStatus(r.id, e.target.value)}
                          aria-label={`Estado de ${r.appName}`}>
                          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      </td>
                      <td className="px-2 py-2 text-right"><button className="icon-btn hover:text-rose-400" onClick={() => remove(r.id)} aria-label="Borrar petición"><Trash2 className="h-3.5 w-3.5" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card overflow-hidden">
          <h3 className="border-b border-slate-800 px-4 py-3 text-sm font-medium text-slate-200">Últimas descargas</h3>
          <ul className="divide-y divide-slate-800 text-xs">
            {stats.recentGenerations.length === 0 && <li className="px-4 py-6 text-center text-slate-500">Sin descargas aún.</li>}
            {stats.recentGenerations.map((g, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-slate-400">
                <span className="w-32 text-slate-500">{new Date(g.at || g.timestamp).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}</span>
                <span className="w-16 text-slate-200">{OS_LABELS[g.os]}</span>
                <span>{g.tabs ?? g.tabsCount ?? 0} webs · {g.apps ?? g.appsCount ?? 0} apps{g.custom ? ` · ${g.custom} rutas` : ''}</span>
                {g.template && <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">{TEMPLATE_LABELS[g.template]}</span>}
              </li>
            ))}
          </ul>
        </section>

        <p className="pb-4 text-center text-[11px] text-slate-600">
          Datos desde {new Date(stats.createdAt).toLocaleDateString('es-ES')} · Tutorial: {totals.tutorialDone} completados / {totals.tutorialSkipped} saltados · {totals.saves} rutinas guardadas · {totals.returningVisits} visitas recurrentes
        </p>
      </main>
    </div>
  );
}

function prefix(obj = {}, p) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [p + k, v]));
}
