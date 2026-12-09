// Rutas de la API: tracking anónimo, formulario de leads y panel privado.
import express from 'express';
import crypto from 'node:crypto';
import { POPULAR_APPS, BROWSERS, WORKSPACE_TEMPLATES } from '../src/data/appsCatalog.js';
import { AFFILIATE_IDS } from '../src/content/affiliates.js';
import { LEADS_RETENTION_MONTHS } from '../src/content/legal.js';
import { bump, dayBucket } from './db.js';
import { rateLimit, requireAdmin, isBotRequest, deviceFromUA } from './security.js';

const OS_IDS = ['windows', 'macos', 'linux', 'python'];
const APP_IDS = new Set(POPULAR_APPS.map(a => a.id));
const BROWSER_IDS = new Set(BROWSERS.map(b => b.id));
const TEMPLATE_IDS = new Set(WORKSPACE_TEMPLATES.map(t => t.id));
const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,24}$/i;

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v, min, max) => Math.min(max, Math.max(min, Number.parseInt(v, 10) || 0));

// Solo guardamos el dominio (nunca la ruta ni la query) y descartamos hosts privados.
function publicHost(raw) {
  try {
    const h = new URL(String(raw)).hostname.replace(/^www\./, '').toLowerCase();
    if (!h.includes('.') || /^(\d+\.){3}\d+$/.test(h) || /\.(local|lan|internal|localhost)$/.test(h)) return '';
    return h.slice(0, 80);
  } catch { return ''; }
}

export function createRouter({ db, adminToken }) {
  const router = express.Router();
  // Sesiones humanas ya contadas (en memoria: tras reiniciar puede contar 1 de más, aceptable).
  const humanSessions = new Map();
  setInterval(() => {
    const cutoff = Date.now() - 6 * 3600_000;
    for (const [k, t] of humanSessions) if (t < cutoff) humanSessions.delete(k);
  }, 3600_000).unref();

  // RGPD: los leads se borran solos pasado el plazo anunciado en la política de privacidad.
  const pruneLeads = () => {
    const cutoff = Date.now() - LEADS_RETENTION_MONTHS * 30.44 * 86_400_000;
    const list = db.data.appRequests;
    const kept = list.filter(r => !(Date.parse(r.timestamp) < cutoff));
    if (kept.length !== list.length) {
      db.data.appRequests = kept;
      db.save();
      console.log(`[rgpd] ${list.length - kept.length} petición(es) con más de ${LEADS_RETENTION_MONTHS} meses borrada(s).`);
    }
  };
  pruneLeads();
  setInterval(pruneLeads, 24 * 3600_000).unref();

  const trackLimiter =rateLimit({ windowMs: 60_000, max: 60, name: 'track' });
  const requestLimiter = rateLimit({ windowMs: 15 * 60_000, max: 5, name: 'requests' });
  const adminLimiter = rateLimit({ windowMs: 15 * 60_000, max: 100, name: 'admin' });
  const loginLimiter = rateLimit({ windowMs: 15 * 60_000, max: 10, name: 'login' });

  // ---------------- Tracking ----------------
  router.post('/track/event', trackLimiter, (req, res) => {
    const d = db.data;
    const b = req.body || {};
    const type = str(b.type, 20);
    const bot = isBotRequest(req);
    const day = dayBucket(d);

    switch (type) {
      case 'view': {
        d.totals.pageViews++; day.views++;
        if (bot) { d.totals.botVisits++; day.bots++; }
        break;
      }
      case 'engaged': {
        // Visita humana = sesión con interacción real (ratón/teclado/scroll/toque) y sin webdriver.
        const sid = str(b.sid, 64);
        if (bot || b.webdriver === true || !sid || humanSessions.has(sid)) break;
        if (humanSessions.size > 50_000) humanSessions.clear();
        humanSessions.set(sid, Date.now());
        d.totals.humanVisits++; day.humans++;
        if (b.returning === true) d.totals.returningVisits++;
        bump(d.counters.devices, deviceFromUA(req.get('user-agent')));
        bump(d.counters.referrers, publicHost(b.ref) || 'directo');
        const lang = str(b.lang, 10).toLowerCase().split('-')[0];
        if (/^[a-z]{2,3}$/.test(lang)) bump(d.counters.langs, lang);
        const utm = str(b.utm, 40).replace(/[^\w.-]/g, '');
        if (utm) bump(d.counters.utm, utm);
        break;
      }
      case 'generate': {
        if (bot) break;
        const os = OS_IDS.includes(b.os) ? b.os : 'windows';
        const appIds = (Array.isArray(b.appIds) ? b.appIds : []).filter(id => APP_IDS.has(id)).slice(0, 30);
        const browsers = (Array.isArray(b.browsers) ? b.browsers : []).filter(id => BROWSER_IDS.has(id)).slice(0, 30);
        const domains = (Array.isArray(b.urls) ? b.urls : []).slice(0, 30).map(publicHost).filter(Boolean);
        d.totals.generations++; day.generations++;
        d.byOS[os]++;
        appIds.forEach(id => bump(d.counters.apps, id));
        new Set(browsers).forEach(id => bump(d.counters.browsers, id));
        new Set(domains).forEach(h => bump(d.counters.domains, h));
        d.generations.unshift({
          os,
          tabs: int(b.tabs, 0, 99),
          apps: appIds.length,
          custom: int(b.custom, 0, 99),
          template: TEMPLATE_IDS.has(b.template) ? b.template : null,
          at: new Date().toISOString(),
        });
        d.generations.length = Math.min(d.generations.length, 200);
        break;
      }
      case 'code_view': if (!bot) { d.totals.codeViews++; day.codeViews++; } break;
      case 'save': if (!bot) d.totals.saves++; break;
      case 'template':
        if (!bot && TEMPLATE_IDS.has(b.id)) { d.totals.templateUses++; bump(d.counters.templates, b.id); }
        break;
      case 'affiliate_click':
        if (!bot && AFFILIATE_IDS.includes(b.id)) {
          d.totals.affiliateClicks = (d.totals.affiliateClicks || 0) + 1;
          bump(d.counters.affiliates, b.id);
        }
        break;
      case 'tutorial':
        if (!bot) b.action === 'done' ? d.totals.tutorialDone++ : d.totals.tutorialSkipped++;
        break;
      default:
        return res.status(400).json({ error: 'Evento desconocido.' });
    }
    db.save();
    res.status(204).end();
  });

  // ---------------- Leads: "¿te falta alguna app?" ----------------
  router.post('/requests', requestLimiter, (req, res) => {
    const b = req.body || {};
    // Honeypot: campo invisible que solo rellenan los bots. Fingimos éxito.
    if (str(b.website, 100)) return res.json({ status: 'ok' });

    const appName = str(b.appName, 120);
    const email = str(b.email, 200).toLowerCase();
    if (!appName) return res.status(400).json({ error: 'Indica qué aplicación te falta.' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'El correo no parece válido.' });
    if (b.consent !== true) return res.status(400).json({ error: 'Necesitamos tu consentimiento para contactarte.' });

    const d = db.data;
    const dup = d.appRequests.find(r => r.email === email && r.appName.toLowerCase() === appName.toLowerCase());
    if (!dup) {
      d.appRequests.unshift({
        id: crypto.randomUUID(),
        appName,
        email,
        notes: str(b.notes, 500),
        os: OS_IDS.includes(b.os) ? b.os : 'windows',
        status: 'pending',
        consentAt: new Date().toISOString(),
        timestamp: new Date().toISOString(),
      });
      d.appRequests.length = Math.min(d.appRequests.length, 5000);
      d.totals.requests++; dayBucket(d).requests++;
      db.save();
    }
    res.json({ status: 'ok' });
  });

  // ---------------- Panel privado ----------------
  const auth = requireAdmin(adminToken);

  router.post('/admin/login', loginLimiter, auth, (req, res) => res.json({ status: 'ok' }));

  router.get('/admin/stats', adminLimiter, auth, (req, res) => {
    const d = db.data;
    res.set('Cache-Control', 'no-store');
    res.json({
      createdAt: d.createdAt,
      totals: d.totals,
      byOS: d.byOS,
      daily: d.daily,
      counters: d.counters,
      recentGenerations: d.generations.slice(0, 30),
      appRequests: d.appRequests,
    });
  });

  router.patch('/admin/requests/:id', adminLimiter, auth, (req, res) => {
    const r = db.data.appRequests.find(x => x.id === req.params.id);
    if (!r) return res.status(404).json({ error: 'No encontrada.' });
    if (['pending', 'contacted', 'done'].includes(req.body?.status)) r.status = req.body.status;
    db.save();
    res.json(r);
  });

  router.delete('/admin/requests/:id', adminLimiter, auth, (req, res) => {
    const list = db.data.appRequests;
    const i = list.findIndex(x => x.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'No encontrada.' });
    list.splice(i, 1);
    db.save();
    res.status(204).end();
  });

  router.use((req, res) => res.status(404).json({ error: 'No encontrado.' }));
  return router;
}
