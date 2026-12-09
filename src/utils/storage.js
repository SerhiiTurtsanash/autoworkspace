// Acceso a localStorage/sessionStorage que nunca lanza (modo privado, almacenamiento bloqueado…).
const pick = kind => (kind === 'session' ? window.sessionStorage : window.localStorage);

export const safeStorage = {
  get(key, kind) {
    try { return pick(kind).getItem(key); } catch { return null; }
  },
  set(key, value, kind) {
    try { pick(kind).setItem(key, value); } catch { /* ignore */ }
  },
  remove(key, kind) {
    try { pick(kind).removeItem(key); } catch { /* ignore */ }
  },
  getJSON(key, fallback, kind) {
    try { return JSON.parse(pick(kind).getItem(key)) ?? fallback; } catch { return fallback; }
  },
  setJSON(key, value, kind) {
    try { pick(kind).setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  },
};

/** Descarga un texto como archivo sin dependencias. */
export function downloadText(filename, content, mime = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function detectOS() {
  if (typeof navigator === 'undefined') return 'windows'; // prerender en Node
  const p = (navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '').toLowerCase();
  if (p.includes('mac')) return 'macos';
  if (p.includes('linux') && !p.includes('android')) return 'linux';
  return 'windows';
}
