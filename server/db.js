// Persistencia en un único JSON, cacheado en memoria y escrito de forma atómica.
// - Lecturas: siempre desde memoria (rápido, sin bloquear el event loop).
// - Escrituras: agrupadas (debounce) y atómicas (tmp + rename) → el archivo nunca queda corrupto.
// - En Railway, DATA_DIR debe apuntar a un Volume (p. ej. /data); si no, se pierde en cada deploy.
import fs from 'node:fs';
import path from 'node:path';

export const SCHEMA_VERSION = 2;
const FLUSH_DELAY_MS = 2000;

function emptyDb() {
  return {
    version: SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    totals: {
      pageViews: 0, humanVisits: 0, botVisits: 0, returningVisits: 0,
      generations: 0, codeViews: 0, templateUses: 0, saves: 0, requests: 0,
      tutorialDone: 0, tutorialSkipped: 0, affiliateClicks: 0,
    },
    byOS: { windows: 0, macos: 0, linux: 0, python: 0 },
    daily: {},     // 'YYYY-MM-DD' -> { views, humans, bots, generations, codeViews, requests }
    counters: {    // top-N acotados (ver bump())
      apps: {}, browsers: {}, domains: {}, referrers: {}, devices: {}, templates: {}, utm: {}, langs: {}, affiliates: {},
    },
    generations: [], // últimas 200
    appRequests: [], // leads
  };
}

// Migra el formato v1 (metrics/visitors) al v2 sin perder datos.
function migrate(raw) {
  if (raw && raw.version === SCHEMA_VERSION) {
    const base = emptyDb();
    return {
      ...base, ...raw,
      totals: { ...base.totals, ...raw.totals },
      byOS: { ...base.byOS, ...raw.byOS },
      counters: { ...base.counters, ...raw.counters },
    };
  }
  const db = emptyDb();
  if (raw && raw.metrics) {
    const m = raw.metrics;
    db.totals.pageViews = m.totalPageViews || 0;
    db.totals.humanVisits = m.realVisits || 0;
    db.totals.botVisits = m.botVisits || 0;
    db.totals.generations = m.generationsTotal || 0;
    Object.assign(db.byOS, m.generationsByOS || {});
    db.generations = Array.isArray(raw.generations) ? raw.generations.slice(0, 200) : [];
    db.appRequests = Array.isArray(raw.appRequests) ? raw.appRequests : [];
    db.totals.requests = db.appRequests.length;
    // Se descartan raw.visitors: contenían IP y user-agent en claro (dato personal innecesario).
  }
  return db;
}

export function createDb(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, 'stats.json');
  let data;
  try {
    data = migrate(JSON.parse(fs.readFileSync(file, 'utf-8')));
  } catch (err) {
    if (err.code !== 'ENOENT') {
      // Archivo corrupto: se aparta en vez de sobrescribirlo, para poder recuperarlo a mano.
      const backup = `${file}.corrupt-${Date.now()}`;
      try { fs.renameSync(file, backup); } catch { /* ignore */ }
      console.error(`[db] stats.json ilegible, movido a ${backup}:`, err.message);
    }
    data = emptyDb();
  }

  let timer = null;
  function flushNow() {
    if (timer) { clearTimeout(timer); timer = null; }
    const tmp = `${file}.tmp`;
    try {
      fs.writeFileSync(tmp, JSON.stringify(data), 'utf-8');
      fs.renameSync(tmp, file);
    } catch (err) {
      console.error('[db] Error escribiendo:', err.message);
    }
  }
  function save() {
    if (!timer) timer = setTimeout(flushNow, FLUSH_DELAY_MS);
  }

  flushNow(); // persiste la migración si la hubo
  return { get data() { return data; }, save, flushNow, file };
}

// Helpers de agregación ---------------------------------------------------

export const today = () => new Date().toISOString().slice(0, 10);

export function dayBucket(db) {
  const key = today();
  if (!db.daily[key]) {
    db.daily[key] = { views: 0, humans: 0, bots: 0, generations: 0, codeViews: 0, requests: 0 };
    // Conserva solo 400 días de histórico.
    const keys = Object.keys(db.daily).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - 400))) delete db.daily[k];
  }
  return db.daily[key];
}

const MAX_KEYS = 300;
// Incrementa un contador acotado: si hay demasiadas claves distintas, agrupa en "otros".
export function bump(map, key, n = 1) {
  if (!key) return;
  const k = String(key).slice(0, 80);
  if (!(k in map) && Object.keys(map).length >= MAX_KEYS) {
    map.otros = (map.otros || 0) + n;
    return;
  }
  map[k] = (map[k] || 0) + n;
}
