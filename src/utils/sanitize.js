// Validación y saneado de la configuración de una rutina.
// TODA configuración (escrita, cargada de localStorage o importada de un JSON ajeno)
// pasa por sanitizeConfig() antes de llegar a los generadores. Así un JSON malicioso
// no puede inyectar comandos en el .bat/.sh/.py que el usuario va a ejecutar.
import { POPULAR_APPS, BROWSERS } from '../data/appsCatalog.js';

export const LIMITS = { links: 30, customApps: 15, delayMax: 60, text: 60, path: 260, url: 2000 };
export const OS_LIST = ['windows', 'macos', 'linux', 'python'];

const APP_IDS = new Set(POPULAR_APPS.map(a => a.id));
const BROWSER_IDS = new Set(BROWSERS.map(b => b.id));
// Caracteres de control (incluye saltos de línea, que permitirían romper una línea del script).
const CONTROL = new RegExp('[\u0000-\u001f\u007f-\u009f\u2028\u2029]', 'g');

/** Devuelve la URL normalizada (http/https) o '' si no es válida. */
export function sanitizeUrl(raw) {
  let s = String(raw ?? '').replace(CONTROL, '').trim();
  if (!s) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = `https://${s}`;
  let u;
  try { u = new URL(s); } catch { return ''; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
  if (!u.hostname || u.username || u.password) return '';
  // URL serializa ", espacios, <, > y ` con %-encoding; quitamos lo que pudiera quedar.
  const href = u.href.replace(/["'`\\]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return href.length <= LIMITS.url ? href : '';
}

/** Texto visible (título, nombre de app): solo letras, números y puntuación básica. */
export function sanitizeText(raw, fallback = '') {
  const s = String(raw ?? '')
    .replace(CONTROL, '')
    .replace(/[^\p{L}\p{N} ._()+#@-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LIMITS.text);
  return s || fallback;
}

/** Ruta de archivo/carpeta. Se permiten %VARIABLES% y ~/, pero nunca comillas ni saltos de línea. */
export function sanitizePath(raw) {
  return String(raw ?? '')
    .replace(CONTROL, '')
    .replace(/["`]/g, '')
    .trim()
    .slice(0, LIMITS.path);
}

const uid = () => Math.random().toString(36).slice(2, 10);

/** Normaliza una rutina completa. Acepta también el formato antiguo (urls: string[]). */
export function sanitizeConfig(cfg = {}) {
  const rawLinks = Array.isArray(cfg.links) && cfg.links.length ? cfg.links
    : Array.isArray(cfg.urls) ? cfg.urls : [];
  const links = rawLinks
    .map(l => (typeof l === 'string' ? { url: l } : l || {}))
    .map(l => ({
      id: typeof l.id === 'string' ? l.id.slice(0, 20) : uid(),
      url: sanitizeUrl(l.url),
      browser: BROWSER_IDS.has(l.browser) ? l.browser : 'default',
    }))
    .filter(l => l.url)
    .slice(0, LIMITS.links);

  const selectedApps = [...new Set(Array.isArray(cfg.selectedApps) ? cfg.selectedApps : [])]
    .filter(id => APP_IDS.has(id));

  const customApps = (Array.isArray(cfg.customApps) ? cfg.customApps : [])
    .map(a => ({
      id: typeof a?.id === 'string' ? a.id.slice(0, 20) : uid(),
      name: sanitizeText(a?.name, 'App'),
      path: sanitizePath(a?.path),
    }))
    .filter(a => a.path)
    .slice(0, LIMITS.customApps);

  const delay = Number.parseInt(cfg.delaySeconds, 10);

  return {
    title: sanitizeText(cfg.title, 'Mi rutina'),
    os: OS_LIST.includes(cfg.os) ? cfg.os : undefined,
    links,
    selectedApps,
    customApps,
    delaySeconds: Number.isFinite(delay) ? Math.min(LIMITS.delayMax, Math.max(0, delay)) : 0,
    folderPath: sanitizePath(cfg.folderPath),
  };
}
