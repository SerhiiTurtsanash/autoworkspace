// Gráficos ligeros en HTML/CSS (sin librerías). Una serie por gráfico, sin doble eje.
import React, { useState } from 'react';

const fmtDay = d => new Date(`${d}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

/** Barras diarias de una sola serie con tooltip al pasar el ratón / tocar. */
export function DailyBars({ data, label, color = 'bg-emerald-500' }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map(d => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  const active = hover != null ? data[hover] : null;

  return (
    <div className="card p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-slate-200">{label}</h3>
        <p className="text-xs text-slate-400 tabular-nums">
          {active ? <><span className="text-slate-100">{active.value}</span> · {fmtDay(active.day)}</> : <>Total <span className="text-slate-100">{total}</span></>}
        </p>
      </div>
      <div className="relative">
        <span className="absolute -top-1 left-0 text-[10px] text-slate-500 tabular-nums">{max}</span>
        <div className="flex h-36 items-end gap-[2px] border-b border-slate-700 pt-3" onMouseLeave={() => setHover(null)} role="img"
          aria-label={`${label}: total ${total} en ${data.length} días`}>
          {data.map((d, i) => (
            <div key={d.day} className="flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)}>
              <div className={`w-full rounded-t-[3px] ${color} transition-opacity ${hover != null && hover !== i ? 'opacity-40' : ''}`}
                style={{ height: d.value ? `${Math.max(3, (d.value / max) * 100)}%` : '1px' }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-slate-500">
          <span>{data[0] && fmtDay(data[0].day)}</span><span>{data.at(-1) && fmtDay(data.at(-1).day)}</span>
        </div>
      </div>
    </div>
  );
}

/** Lista de barras horizontales (top-N) para categorías. */
export function BarList({ title, items, empty = 'Sin datos aún', limit = 8, labels = {} }) {
  const sorted = Object.entries(items || {}).sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, limit);
  const total = sorted.reduce((s, [, v]) => s + v, 0);
  const max = top[0]?.[1] || 1;
  return (
    <div className="card p-4">
      <h3 className="mb-3 text-sm font-medium text-slate-200">{title}</h3>
      {top.length === 0 ? <p className="py-4 text-center text-xs text-slate-500">{empty}</p> : (
        <ul className="space-y-1.5">
          {top.map(([k, v]) => (
            <li key={k} className="relative flex items-center justify-between gap-2 overflow-hidden rounded px-2 py-1 text-xs" title={`${v} (${Math.round((v / total) * 100)}%)`}>
              <span className="absolute inset-y-0 left-0 rounded bg-emerald-500/15" style={{ width: `${(v / max) * 100}%` }} />
              <span className="relative truncate text-slate-200">{labels[k] || k}</span>
              <span className="relative tabular-nums text-slate-400">{v} <span className="text-slate-600">· {Math.round((v / total) * 100)}%</span></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Embudo de conversión: cada paso como % del primero. */
export function Funnel({ steps }) {
  const base = steps[0]?.value || 0;
  return (
    <div className="card p-4">
      <h3 className="mb-3 text-sm font-medium text-slate-200">Embudo</h3>
      <ol className="space-y-2.5">
        {steps.map((s, i) => {
          const pct = base ? (s.value / base) * 100 : 0;
          return (
            <li key={s.label}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-300">{i + 1}. {s.label}</span>
                <span className="tabular-nums text-slate-400"><span className="text-slate-100">{s.value}</span> · {base ? `${pct.toFixed(pct < 10 ? 1 : 0)}%` : '—'}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${Math.min(100, pct)}%` }} /></div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Tarjeta KPI con variación respecto al periodo anterior. */
export function Kpi({ label, value, prev, suffix = '', hint }) {
  const delta = prev > 0 ? ((value - prev) / prev) * 100 : null;
  return (
    <div className="card p-4" title={hint}>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-white">{value}{suffix}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">
        {delta == null ? 'sin periodo previo' : (
          <span className={delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(0)}% <span className="text-slate-500">vs. anterior</span></span>
        )}
      </p>
    </div>
  );
}
