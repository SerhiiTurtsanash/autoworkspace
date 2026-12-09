// Analítica propia, anónima y sin cookies.
// - Sin identificadores persistentes: solo un id de sesión (sessionStorage, muere al cerrar la pestaña).
// - "view" cuenta cada carga; "engaged" se envía con la primera interacción real → visita humana.
// - Nunca se envían rutas de archivo ni URLs completas (el servidor se queda solo con el dominio).
import { safeStorage } from './storage.js';

function sessionId() {
  let sid = safeStorage.get('aw_sid', 'session');
  if (!sid) {
    sid = crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36);
    safeStorage.set('aw_sid', sid, 'session');
  }
  return sid;
}

export function track(type, payload = {}) {
  const body = JSON.stringify({ type, sid: sessionId(), ...payload });
  try {
    if (navigator.sendBeacon) {
      const ok = navigator.sendBeacon('/api/track/event', new Blob([body], { type: 'application/json' }));
      if (ok) return;
    }
    fetch('/api/track/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch { /* la analítica nunca debe romper la app */ }
}

let started = false;
export function startPageTracking() {
  if (started) return;
  started = true;
  track('view');

  const returning = safeStorage.get('aw_seen') === '1';
  safeStorage.set('aw_seen', '1');
  const t0 = Date.now();
  const events = ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'];

  const onInteract = () => {
    if (Date.now() - t0 < 600) return; // los scrapers "interactúan" al instante
    events.forEach(e => window.removeEventListener(e, onInteract));
    const params = new URLSearchParams(location.search);
    track('engaged', {
      webdriver: Boolean(navigator.webdriver),
      returning,
      ref: document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : '',
      utm: params.get('utm_source') || params.get('ref') || '',
      lang: navigator.language || '',
    });
  };
  events.forEach(e => window.addEventListener(e, onInteract, { passive: true }));
}
