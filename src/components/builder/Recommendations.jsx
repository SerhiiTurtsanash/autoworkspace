// Bloque «Completa tu setup» tras descargar. No se muestra si no hay enlaces de afiliado configurados.
import React from 'react';
import { ExternalLink } from 'lucide-react';
import { pickAffiliates } from '../../content/affiliates';
import { track } from '../../utils/analytics';

export function Recommendations({ cfg, template }) {
  const recs = pickAffiliates({ selectedApps: cfg.selectedApps, template });
  if (!recs.length) return null;

  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-slate-300">Completa tu setup</p>
      <ul className="mt-2 space-y-1.5">
        {recs.map(a => (
          <li key={a.id}>
            <a href={a.url} target="_blank" rel="sponsored nofollow noopener noreferrer"
              onClick={() => track('affiliate_click', { id: a.id })}
              className="group flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-800/60">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-slate-100 group-hover:text-emerald-300">{a.name}</span>
                <span className="block text-xs text-slate-400">{a.pitch}</span>
              </span>
              <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] leading-snug text-slate-500">
        Enlaces de afiliado: si compras, recibimos una comisión sin coste extra para ti.
      </p>
    </div>
  );
}
