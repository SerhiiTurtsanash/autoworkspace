// Tests de SEO del servidor: robots, sitemap, noindex, 404 reales y URL canónica. `npm test`.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.js';

const SITE = 'https://autoworkspace.example.com';
let dir, prod, qa;

async function start(opts) {
  const { app, db } = createApp({ dataDir: path.join(dir, opts.name), distPath: path.join(dir, 'dist'), trustProxy: 0, ...opts });
  const server = app.listen(0);
  return { db, server, base: `http://127.0.0.1:${server.address().port}` };
}

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aw-seo-'));
  fs.mkdirSync(path.join(dir, 'dist', 'assets'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'dist', 'index.html'),
    '<html><head><link rel="canonical" href="__SITE_URL__/"><meta property="og:image" content="__SITE_URL__/og-image.png"></head><body><div id="root"><h1>Hola</h1></div></body></html>');
  prod = await start({ name: 'prod', siteUrl: SITE, indexable: true });
  qa = await start({ name: 'qa', siteUrl: 'https://autoworkspace-qa.example.com', indexable: false });
});
after(() => {
  for (const s of [prod, qa]) { s.db.flushNow(); s.server.close(); }
  fs.rmSync(dir, { recursive: true, force: true });
});

test('producción: robots permite, enlaza el sitemap y bloquea /admin y /api', async () => {
  const txt = await (await fetch(`${prod.base}/robots.txt`)).text();
  assert.match(txt, /Allow: \//);
  assert.match(txt, /Disallow: \/admin/);
  assert.match(txt, new RegExp(`Sitemap: ${SITE}/sitemap.xml`));
});

test('producción: sitemap con la URL canónica', async () => {
  const r = await fetch(`${prod.base}/sitemap.xml`);
  assert.equal(r.status, 200);
  assert.match(await r.text(), new RegExp(`<loc>${SITE}/</loc>`));
});

test('producción: la portada es indexable y lleva la URL canónica sustituida', async () => {
  const r = await fetch(`${prod.base}/`);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-robots-tag'), null);
  const html = await r.text();
  assert.ok(html.includes(`href="${SITE}/"`) && html.includes(`${SITE}/og-image.png`));
  assert.ok(!html.includes('__SITE_URL__'));
});

test('producción: /admin y /api llevan noindex', async () => {
  assert.match((await fetch(`${prod.base}/admin`)).headers.get('x-robots-tag'), /noindex/);
  assert.match((await fetch(`${prod.base}/api/nada`)).headers.get('x-robots-tag'), /noindex/);
});

test('rutas inexistentes → 404 real (no soft 404); assets inexistentes → 404', async () => {
  assert.equal((await fetch(`${prod.base}/no-existe`)).status, 404);
  assert.equal((await fetch(`${prod.base}/admin/`)).status, 200);
  const privacy = await fetch(`${prod.base}/privacidad`);
  assert.equal(privacy.status, 200);
  assert.match(privacy.headers.get('x-robots-tag'), /noindex/);
  const missing = await fetch(`${prod.base}/assets/nope.js`);
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), 'Not found', 'sin traza ni rutas internas');
  assert.equal((await fetch(`${prod.base}/index.html`, { redirect: 'manual' })).status, 301);
});

test('QA: nada indexable (robots Disallow, noindex, sin sitemap)', async () => {
  assert.match(await (await fetch(`${qa.base}/robots.txt`)).text(), /Disallow: \/\n/);
  assert.match((await fetch(`${qa.base}/`)).headers.get('x-robots-tag'), /noindex/);
  assert.equal((await fetch(`${qa.base}/sitemap.xml`)).status, 404);
});

test('afiliados: solo cuenta ids de la lista blanca', async () => {
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', 'Accept-Language': 'es', 'Content-Type': 'application/json' };
  const send = id => fetch(`${prod.base}/api/track/event`, { method: 'POST', headers, body: JSON.stringify({ type: 'affiliate_click', id }) });
  await send('notion');
  await send('evil');
  assert.deepEqual(prod.db.data.counters.affiliates, { notion: 1 });
  assert.equal(prod.db.data.totals.affiliateClicks, 1);
});
