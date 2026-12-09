// Tests de integración de la API (servidor en memoria + carpeta temporal). `npm test`.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.js';

const TOKEN = 'test-token-1234567890';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
let server, base, db, dir;

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aw-test-'));
  // Datos en formato v1 para probar la migración.
  fs.writeFileSync(path.join(dir, 'stats.json'), JSON.stringify({
    metrics: { realVisits: 6, botVisits: 4, totalPageViews: 17, generationsTotal: 5, generationsByOS: { windows: 5 } },
    visitors: { s1: { ip: '1.2.3.4', ua: 'x' } },
    generations: [], appRequests: [
      { id: 'old', appName: 'Figma', email: 'a@b.com', os: 'windows', timestamp: new Date().toISOString() },
      { id: 'ancient', appName: 'Vieja', email: 'v@b.com', os: 'windows', timestamp: new Date(Date.now() - 2 * 365 * 86_400_000).toISOString() },
    ],
  }));
  ({ app: server, db } = createApp({ dataDir: dir, adminToken: TOKEN, trustProxy: 0 }));
  server = server.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { db.flushNow(); server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const browser = { 'User-Agent': UA, 'Accept-Language': 'es-ES', 'Content-Type': 'application/json' };
const post = (p, body, headers = browser) => fetch(base + p, { method: 'POST', headers, body: JSON.stringify(body) });
const admin = (p, opts = {}) => fetch(`${base}/api/admin${p}`, { ...opts, headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' } });

test('healthz y cabeceras de seguridad', async () => {
  const r = await fetch(`${base}/healthz`);
  assert.equal(await r.text(), 'ok');
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(r.headers.get('x-powered-by'), null);
});

test('migra v1 → v2 y descarta IPs', () => {
  assert.equal(db.data.version, 2);
  assert.equal(db.data.totals.humanVisits, 6);
  assert.equal(db.data.byOS.windows, 5);
  assert.equal(db.data.visitors, undefined);
});

test('RGPD: borra los leads con más de 12 meses y conserva los recientes', () => {
  const ids = db.data.appRequests.map(r => r.id);
  assert.ok(ids.includes('old'));
  assert.ok(!ids.includes('ancient'));
});

test('el panel exige token válido (el endpoint público antiguo ya no existe)', async () => {
  assert.equal((await fetch(`${base}/api/stats`)).status, 404);
  assert.equal((await fetch(`${base}/api/admin/stats`)).status, 401);
  assert.equal((await fetch(`${base}/api/admin/stats`, { headers: { Authorization: 'Bearer nope' } })).status, 401);
  assert.equal((await admin('/stats')).status, 200);
});

test('tracking: humanos deduplicados por sesión y bots filtrados', async () => {
  const before = { ...db.data.totals };
  await post('/api/track/event', { type: 'view', sid: 's1' });
  await post('/api/track/event', { type: 'engaged', sid: 's1', ref: 'https://www.google.com/search?q=x', lang: 'es-ES' });
  await post('/api/track/event', { type: 'engaged', sid: 's1' });
  await post('/api/track/event', { type: 'view', sid: 'b' }, { 'User-Agent': 'curl/8', 'Content-Type': 'application/json' });
  await post('/api/track/event', { type: 'engaged', sid: 'b2' }, { 'User-Agent': 'curl/8', 'Content-Type': 'application/json' });
  assert.equal(db.data.totals.humanVisits, before.humanVisits + 1);
  assert.equal(db.data.totals.botVisits, before.botVisits + 1);
  assert.equal(db.data.counters.referrers['google.com'], 1);
});

test('generate: solo guarda dominios públicos e ids conocidos', async () => {
  const r = await post('/api/track/event', {
    type: 'generate', os: 'linux', appIds: ['vscode', 'evil'], browsers: ['chrome', 'x'], template: 'dev',
    urls: ['https://github.com/me/private?token=x', 'http://localhost:3000', 'http://192.168.1.1'],
  });
  assert.equal(r.status, 204);
  assert.deepEqual(db.data.counters.domains, { 'github.com': 1 });
  assert.deepEqual(db.data.counters.apps, { vscode: 1 });
  assert.equal(db.data.generations[0].template, 'dev');
});

test('entradas inválidas → 400 sin stack trace', async () => {
  assert.equal((await post('/api/track/event', { type: 'hack' })).status, 400);
  const bad = await fetch(`${base}/api/track/event`, { method: 'POST', headers: browser, body: '{bad' });
  assert.equal(bad.status, 400);
  assert.deepEqual(await bad.json(), { error: 'Petición inválida.' });
});

test('leads: validación, honeypot, gestión y rate limit', async () => {
  assert.equal((await post('/api/requests', { appName: 'X', email: 'no', consent: true })).status, 400);
  assert.equal((await post('/api/requests', { appName: 'X', email: 'a@b.com' })).status, 400);
  const n = db.data.appRequests.length;
  await post('/api/requests', { appName: 'Bot', email: 'bot@b.com', consent: true, website: 'spam' });
  assert.equal(db.data.appRequests.length, n, 'honeypot no guarda');
  assert.equal((await post('/api/requests', { appName: 'Blender', email: 'z@b.com', consent: true, notes: `  ${'x'.repeat(600)}` })).status, 200);
  assert.equal(db.data.appRequests[0].notes.length, 500, 'el comentario se guarda recortado a 500');
  const id = db.data.appRequests[0].id;
  assert.equal((await (await admin(`/requests/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'done' }) })).json()).status, 'done');
  assert.equal((await admin(`/requests/${id}`, { method: 'DELETE' })).status, 204);
  // 5 peticiones por 15 min: ya hemos hecho 4.
  await post('/api/requests', { appName: 'A', email: 'y@b.com', consent: true });
  assert.equal((await post('/api/requests', { appName: 'B', email: 'y@b.com', consent: true })).status, 429);
});

test('la escritura a disco es atómica y legible', () => {
  db.flushNow();
  const saved = JSON.parse(fs.readFileSync(path.join(dir, 'stats.json'), 'utf-8'));
  assert.equal(saved.version, 2);
  assert.ok(!fs.existsSync(path.join(dir, 'stats.json.tmp')));
});
