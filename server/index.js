// Punto de entrada: lee la configuración del entorno y arranca el servidor.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// .env solo en local. En Railway las variables vienen del panel y este archivo no existe.
// (No usamos --env-file-if-exists: requiere Node ≥ 22.9 y rompía el arranque en Railway.)
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile) && typeof process.loadEnvFile === 'function') process.loadEnvFile(envFile);
const PORT = Number(process.env.PORT) || 5000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';

if (!ADMIN_TOKEN) {
  console.warn('[server] ADMIN_TOKEN no definido: el panel /admin queda desactivado.');
} else if (ADMIN_TOKEN.length < 16) {
  console.warn('[server] ADMIN_TOKEN es corto (<16 caracteres). Usa uno largo y aleatorio.');
}

// Indexable en Google solo en producción. INDEXABLE=true/false lo fuerza; si no, se deduce de
// RAILWAY_ENVIRONMENT_NAME (variable que pone Railway). En local y en QA → noindex.
const INDEXABLE = process.env.INDEXABLE
  ? process.env.INDEXABLE === 'true'
  : process.env.RAILWAY_ENVIRONMENT_NAME === 'production';
const SITE_URL = (process.env.SITE_URL || '').trim();
if (INDEXABLE && !SITE_URL) console.warn('[server] Define SITE_URL (p. ej. https://autoworkspace.tudominio.com) para la URL canónica y el sitemap.');

const { app, db } = createApp({
  dataDir: process.env.DATA_DIR || path.join(ROOT, 'data'),
  adminToken: ADMIN_TOKEN,
  distPath: path.join(ROOT, 'dist'),
  trustProxy: Number(process.env.TRUST_PROXY ?? 1),
  siteUrl: SITE_URL,
  indexable: INDEXABLE,
});

const server = app.listen(PORT, () => {
  console.log(`[server] AutoWorkspace en http://localhost:${PORT} (datos: ${db.file}, indexable: ${INDEXABLE})`);
});

// Apagado limpio: Railway envía SIGTERM al dormir/redeployar → volcamos datos pendientes.
function shutdown(signal) {
  console.log(`[server] ${signal}: guardando datos y cerrando…`);
  db.flushNow();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
