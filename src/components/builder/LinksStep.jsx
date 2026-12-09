import React, { useState, useRef, useEffect } from 'react';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { BROWSERS } from '../../data/appsCatalog';
import { sanitizeUrl, LIMITS } from '../../utils/sanitize';
import { StepHeader, useToast } from '../ui';

function splitUrl(href) {
  try {
    const u = new URL(href);
    const rest = (u.pathname === '/' ? '' : u.pathname) + u.search;
    return { host: u.host.replace(/^www\./, ''), rest };
  } catch { return { host: href, rest: '' }; }
}

const moveItem = (arr, from, to) => {
  const copy = [...arr];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
};

/**
 * Reordenación estilo Trello/Notion, sin librerías:
 * - La fila arrastrada sigue al puntero (ratón o dedo); las demás se deslizan para dejar hueco.
 * - El orden real solo cambia al soltar → nada "salta" mientras arrastras.
 * - Teclado: foco en el asa y flechas ↑/↓.
 */
function useSortable(items, onChange) {
  const listRef = useRef(null);
  const latest = useRef({ items, onChange });
  latest.current = { items, onChange };
  const [drag, setDrag] = useState(null); // { id, from, over, dy, step }
  const [settling, setSettling] = useState(false); // desactiva transiciones 1 frame tras soltar

  useEffect(() => {
    if (!settling) return;
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setSettling(false)));
    return () => cancelAnimationFrame(r);
  }, [settling]);

  const onPointerDown = (e, id) => {
    if (e.button !== 0 || latest.current.items.length < 2) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);

    const rows = [...listRef.current.children];
    const from = latest.current.items.findIndex(x => x.id === id);
    // Posiciones en coordenadas de página (no cambian si se hace scroll durante el arrastre).
    const mids = rows.map(r => { const b = r.getBoundingClientRect(); return b.top + window.scrollY + b.height / 2; });
    const step = rows.length > 1 ? rows[1].getBoundingClientRect().top - rows[0].getBoundingClientRect().top : rows[0].offsetHeight;
    const startY = e.pageY;
    let over = from;

    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'grabbing';
    setDrag({ id, from, over, dy: 0, step });

    const onMove = ev => {
      const dy = ev.pageY - startY;
      const center = mids[from] + dy;
      over = mids.filter((m, i) => i !== from && m < center).length;
      setDrag({ id, from, over, dy, step });
      // Auto-scroll cerca de los bordes de la ventana
      if (ev.clientY < 70) window.scrollBy(0, -10);
      else if (ev.clientY > window.innerHeight - 90) window.scrollBy(0, 10);
    };
    const onUp = () => {
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      setSettling(true);
      setDrag(null);
      if (over !== from) latest.current.onChange(moveItem(latest.current.items, from, over));
    };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  };

  const onKeyDown = (e, id) => {
    const delta = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!delta) return;
    e.preventDefault();
    const from = items.findIndex(x => x.id === id);
    const to = from + delta;
    if (to >= 0 && to < items.length) onChange(moveItem(items, from, to));
  };

  /** Estilo de cada fila según el arrastre en curso. */
  const rowStyle = index => {
    if (!drag) return settling ? { transition: 'none' } : undefined;
    const { from, over, dy, step } = drag;
    if (index === from) return { transform: `translateY(${dy}px)`, transition: 'none', zIndex: 10, position: 'relative' };
    let shift = 0;
    if (from < over && index > from && index <= over) shift = -step;
    if (from > over && index >= over && index < from) shift = step;
    return { transform: `translateY(${shift}px)`, transition: 'transform 180ms ease' };
  };

  // Número que verá cada fila mientras se arrastra (posición en la que quedará).
  const displayIndex = index => {
    if (!drag) return index;
    const { from, over } = drag;
    if (index === from) return over;
    if (from < over && index > from && index <= over) return index - 1;
    if (from > over && index >= over && index < from) return index + 1;
    return index;
  };

  return { listRef, drag, onPointerDown, onKeyDown, rowStyle, displayIndex };
}

export function LinksStep({ links, onChange }) {
  const [url, setUrl] = useState('');
  const [browser, setBrowser] = useState('default');
  const toast = useToast();
  const { listRef, drag, onPointerDown, onKeyDown, rowStyle, displayIndex } = useSortable(links, onChange);
  const canSort = links.length > 1;

  const add = e => {
    e.preventDefault();
    if (!url.trim()) return;
    const clean = sanitizeUrl(url);
    if (!clean) return toast('Esa dirección no es válida (usa http o https).', 'error');
    if (links.length >= LIMITS.links) return toast(`Máximo ${LIMITS.links} webs por rutina.`, 'error');
    if (links.some(l => l.url === clean && l.browser === browser)) return toast('Esa web ya está en la lista.', 'error');
    onChange([...links, { id: Math.random().toString(36).slice(2, 10), url: clean, browser }]);
    setUrl('');
  };

  const update = (id, patch) => onChange(links.map(l => (l.id === id ? { ...l, ...patch } : l)));

  return (
    <section className="card p-5">
      <StepHeader n={1} title="Webs"
        hint={canSort ? 'Se abren en este orden. Arrastra desde ⋮⋮ para cambiarlo.' : 'Se abren como pestañas. Elige el navegador de cada una.'}
        count={links.length} />

      <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="new-url" className="sr-only">Dirección web</label>
        <input id="new-url" className="input flex-1 font-mono" value={url} onChange={e => setUrl(e.target.value)}
          placeholder="github.com" autoComplete="off" spellCheck="false" inputMode="url" />
        <div className="flex gap-2">
          <label htmlFor="new-browser" className="sr-only">Navegador</label>
          <select id="new-browser" className="input w-auto" value={browser} onChange={e => setBrowser(e.target.value)}>
            {BROWSERS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button type="submit" className="btn-primary shrink-0"><Plus className="h-4 w-4" />Añadir</button>
        </div>
      </form>

      {links.length > 0 ? (
        <ol ref={listRef} className="mt-4 space-y-2">
          {links.map((l, i) => {
            const { host, rest } = splitUrl(l.url);
            const lifted = drag?.id === l.id;
            return (
              <li key={l.id} style={rowStyle(i)}
                className={`group flex items-center gap-3 rounded-lg border px-2 py-2 sm:px-3 ${lifted
                  ? 'border-emerald-500/70 bg-slate-800 shadow-2xl shadow-black/50'
                  : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'}`}>
                {canSort && (
                  <button type="button"
                    className={`-my-1 flex h-10 w-7 shrink-0 touch-none items-center justify-center rounded-md transition-colors ${lifted
                      ? 'cursor-grabbing text-emerald-400'
                      : 'cursor-grab text-slate-600 hover:bg-slate-800 hover:text-slate-300 group-hover:text-slate-400'}`}
                    onPointerDown={e => onPointerDown(e, l.id)}
                    onKeyDown={e => onKeyDown(e, l.id)}
                    aria-label={`Mover ${host}, posición ${i + 1} de ${links.length}. Usa las flechas arriba y abajo.`}
                    title="Arrastra para cambiar el orden">
                    <GripVertical className="h-5 w-5" />
                  </button>
                )}

                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md text-xs font-semibold tabular-nums ${lifted ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
                  aria-hidden="true">
                  {displayIndex(i) + 1}
                </span>

                <span className="min-w-0 flex-1 leading-tight" title={l.url}>
                  <span className="block truncate text-sm font-medium text-slate-100">{host}</span>
                  {rest && <span className="block truncate text-xs text-slate-500">{rest}</span>}
                </span>

                <select aria-label={`Navegador para ${host}`}
                  className="max-w-[9.5rem] shrink-0 cursor-pointer rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-300 hover:border-slate-600 focus:border-emerald-500 focus:outline-none"
                  value={l.browser} onChange={e => update(l.id, { browser: e.target.value })}>
                  {BROWSERS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>

                <button className="icon-btn shrink-0 hover:text-rose-400" onClick={() => onChange(links.filter(x => x.id !== l.id))} aria-label={`Quitar ${host}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-4 rounded-lg border border-dashed border-slate-800 px-3 py-5 text-center text-xs text-slate-500">
          Aún no hay webs. Escribe una dirección o usa una plantilla.
        </p>
      )}
    </section>
  );
}
