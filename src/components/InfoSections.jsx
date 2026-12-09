// Contenido informativo (útil para el usuario y para el SEO): «Cómo funciona» y preguntas frecuentes.
import React from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ, HOW_IT_WORKS } from '../content/faq';

export function InfoSections() {
  return (
    <div className="mt-14 space-y-14">
      <section aria-labelledby="how-title">
        <h2 id="how-title" className="text-xl font-semibold text-white">Cómo funciona</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {HOW_IT_WORKS.map((s, i) => (
            <li key={s.title} className="card p-5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500/15 text-sm font-bold text-emerald-400">{i + 1}</span>
              <h3 className="mt-3 text-[15px] font-semibold text-white">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-400">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-xl font-semibold text-white">Preguntas frecuentes</h2>
        <div className="mt-5 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/40">
          {FAQ.map(f => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-slate-100 [&::-webkit-details-marker]:hidden">
                <h3 className="text-[15px] font-medium">{f.q}</h3>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
