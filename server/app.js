// Construye la app Express (sin escuchar en un puerto) → reutilizable en tests.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createDb } from './db.js';
import { createRouter } from './routes.js';
import { securityHeaders } from './security.js';

// Rutas que existen en la SPA. Cualquier otra devuelve 404 real (evita "soft 404" en Google).
const SPA_ROUTES = new Set(['/', '/admin', '/privacidad']);
// Rutas válidas pero que no deben salir en Google.
const NOINDEX_ROUTES = ['/admin', '/api', '/privacidad'];
const SAFE_HOST = /^[a-z0-9.-]+(:\d+)?$/i;

/**
 * @param {object} o
 * @param {string} o.siteUrl   URL pública canónica (p. ej. https://autoworkspace.nexonworks.es). Si falta, se usa el host de la petición.
 * @param {boolean} o.indexable  false → robots.txt "Disallow: /" y X-Robots-Tag: noindex en todo (QA, local).
 */
export function createApp({ dataDir, adminToken = '', distPath, trustProxy = 1, siteUrl = '', indexable = false }) {
  const db = createDb(dataDir);
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy); // Railway pone 1 proxy delante (2 con Cloudflare)
  app.use(securityHeaders);

  // SEO: nada fuera de producción se indexa; el panel y la API nunca.
  app.use((req, res, next) => {
    if (!indexable || NOINDEX_ROUTES.some(r => req.path.startsWith(r))) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  const origin = req => {
    if (siteUrl) return siteUrl.replace(/\/+$/, '');
    const host = req.get('host') || 'localhost';
    return `${req.protocol}://${SAFE_HOST.test(host) ? host : 'localhost'}`;
  };

  // Healthcheck: no toca la base de datos ni genera tráfico saliente (compatible con el modo "sleep").
  app.get('/healthz', (req, res) => res.type('text').send('ok'));

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(indexable
      ? `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${origin(req)}/sitemap.xml\n`
      : 'User-agent: *\nDisallow: /\n');
  });

  app.use('/api', express.json({ limit: '16kb' }), createRouter({ db, adminToken }));

  // JSON mal formado u otros errores → respuesta limpia sin stack trace.
  app.use('/api', (err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
      return res.status(400).json({ error: 'Petición inválida.' });
    }
    console.error('[api]', err);
    res.status(500).json({ error: 'Error interno.' });
  });

  const indexFile = distPath && path.join(distPath, 'index.html');
  if (indexFile && fs.existsSync(indexFile)) {
    const template = fs.readFileSync(indexFile, 'utf-8');
    const lastmod = fs.statSync(indexFile).mtime.toISOString().slice(0, 10);
    const renderIndex = req => template.replaceAll('__SITE_URL__', origin(req));

    app.get('/sitemap.xml', (req, res) => {
      if (!indexable) return res.status(404).type('text').send('Not found');
      res.type('application/xml').send(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + `  <url><loc>${origin(req)}/</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n`
        + '</urlset>\n');
    });

    // index.html nunca se sirve "en crudo" (lleva __SITE_URL__ sin sustituir).
    app.get('/index.html', (req, res) => res.redirect(301, '/'));

    // Los assets llevan hash en el nombre → caché larga.
    app.use('/assets', express.static(path.join(distPath, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
    app.use(express.static(distPath, { index: false, maxAge: '1d' }));

    app.get('*', (req, res) => {
      const p = req.path.replace(/\/+$/, '') || '/';
      res.status(SPA_ROUTES.has(p) ? 200 : 404)
        .set('Cache-Control', 'no-cache')
        .type('html')
        .send(renderIndex(req));
    });
  }

  // Errores finales (p. ej. un asset inexistente): sin trazas ni rutas internas en la respuesta.
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error('[server]', err);
    res.status(status).type('text').send(status === 404 ? 'Not found' : 'Error');
  });

  return { app, db };
}
