# AutoWorkspace

Herramienta web que genera un **script nativo** para abrir todo tu entorno de trabajo (webs, apps y carpeta) con un doble clic.

1. Eliges tus webs (cada una en el navegador que quieras) y las apps de tu ordenador.
2. Descargas un archivo ligero: `.bat` (Windows), `.command` (macOS), `.sh` (Linux) o `.py` (multiplataforma).
3. Haces doble clic y se levanta todo.

Sin instalar nada y sin `.exe`: el archivo es texto plano y se puede leer antes de ejecutarlo.

**Para el negocio:** un formulario capta leads («¿te falta alguna app?») y un panel privado (`/admin`) muestra métricas reales, con los bots filtrados.

> Versión actual: **2.0.1** · Cambios: [CHANGELOG.md](CHANGELOG.md) · Seguridad: [SECURITY.md](SECURITY.md) · Despliegue: [docs/DEPLOY.md](docs/DEPLOY.md) · Ramas y releases: [docs/BRANCHING.md](docs/BRANCHING.md) · SEO y afiliados: [docs/SEO.md](docs/SEO.md)

---

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 18 + Vite 6 + Tailwind 3 (iconos: lucide-react) |
| Backend | Node 22 (mín. 20.12) + Express 4 |
| Datos | Un archivo JSON (`stats.json`), escrito de forma atómica |
| Tests | `node:test` nativo, sin dependencias |

## Estructura

```
server/
  index.js        Arranque: lee variables de entorno, escucha y apaga limpio (SIGTERM)
  app.js          Construye la app Express: cabeceras, API y estáticos (dist/)
  routes.js       API: /api/track/event, /api/requests, /api/admin/*
  security.js     Cabeceras CSP, rate limit, auth del panel, detección de bots
  db.js           JSON cacheado en memoria, escritura atómica con debounce, migración v1→v2
src/
  App.jsx                     Constructor: estado de la rutina y layout
  components/builder/         Pasos: LinksStep, AppsStep, OptionsStep, ScriptPanel
  components/admin/           Panel /admin (se carga aparte): AdminDashboard, charts
  components/ui.jsx           Modal accesible, toasts, cabecera de paso
  components/*.jsx            Navbar, TutorialModal, CodeModal, SavedRoutinesModal, RequestAppSection
  data/appsCatalog.js         Apps, navegadores y plantillas (lo usan también el servidor y los tests)
  utils/sanitize.js           Validación de toda la entrada (clave para la seguridad)
  utils/generators.js         Generación de .bat/.command/.sh/.py con escapado según el shell
  utils/analytics.js          Tracking anónimo sin cookies
  utils/storage.js            localStorage seguro, descargas y detección del SO
tests/                        generators.test.js (inyección) y api.test.js (integración)
```

## Desarrollo local

```bash
npm install
cp .env.example .env        # y pon un ADMIN_TOKEN largo
npm run dev:api             # API en :5000 (se recarga sola)
npm run dev                 # web en :3000 (hace de proxy de /api hacia :5000)
```

- Web: http://localhost:3000
- Panel: http://localhost:3000/admin (pide el `ADMIN_TOKEN`)

Producción en local: `npm run build && npm start` → http://localhost:5000

Antes de publicar, ejecuta `npm run check` (tests + build).

## Variables de entorno

| Variable | Por defecto | Descripción |
|---|---|---|
| `ADMIN_TOKEN` | — | Token del panel `/admin`. **Sin él, el panel queda desactivado.** Usa ≥ 24 caracteres aleatorios: `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"` |
| `DATA_DIR` | `./data` | Carpeta de `stats.json`. En Railway, la ruta del Volume. |
| `PORT` | `5000` | Railway la inyecta automáticamente. |
| `SITE_URL` | — | URL pública del entorno (p. ej. `https://autoworkspace.nexonworks.es`). Se usa para la URL canónica, Open Graph y el sitemap. |
| `INDEXABLE` | auto | `true`/`false`. Por defecto, solo es indexable si `RAILWAY_ENVIRONMENT_NAME=production`. |
| `TRUST_PROXY` | `1` | Número de proxies delante (Railway = 1). Se usa para leer bien la IP en el rate limit. |

## Despliegue y entornos

| Entorno | Rama | Railway |
|---|---|---|
| Producción | `main` | entorno *production* |
| QA | `qa` | entorno *qa* |

- Guía completa paso a paso (Railway, Volume, Serverless, subdominio con Cloudflare y problemas frecuentes): **[docs/DEPLOY.md](docs/DEPLOY.md)**
- Ramas, PR, releases y hotfix: **[docs/BRANCHING.md](docs/BRANCHING.md)**
- El CI (`.github/workflows/ci.yml`) ejecuta `npm run check` en cada push y PR a `main`/`qa`. Railway espera a que pase (*Wait for CI*).

### Copias de seguridad

Todos los datos están en `$DATA_DIR/stats.json`. Para copiarlos usa `railway volume` desde el CLI de Railway, o descarga los leads en CSV desde el panel.

## Analítica (qué se mide y cómo)

Es propia y anónima: **sin cookies, sin IPs guardadas y sin servicios de terceros**.

| Evento | Cuándo | Qué se guarda |
|---|---|---|
| `view` | Al cargar la página | Contador. Si el user-agent es de un bot, cuenta como bot. |
| `engaged` | En la primera interacción real (>600 ms) | **Visita humana** (una por sesión de pestaña), origen (solo dominio), idioma, dispositivo, `utm_source` |
| `generate` | Al descargar | SO, nº de webs y apps, ids de apps, navegadores, **dominios** de las webs (nunca la ruta ni la query; se descartan localhost e IPs privadas) |
| `code_view`, `save`, `template`, `tutorial` | Acciones de UI | Contadores |

El panel muestra: KPIs con la variación frente al periodo anterior (7, 30 o 90 días), la conversión (descargas / visitas humanas), las series diarias, el embudo (visita → ver código → descarga → lead), el top de apps, dominios, navegadores, orígenes, dispositivos, plantillas e idiomas, y la gestión de leads (estado, borrado y exportación CSV protegida frente a inyección de fórmulas).

**Detección de bots:** user-agent (crawlers, herramientas HTTP, navegadores headless), ausencia de `Accept-Language`, `navigator.webdriver` y la exigencia de una interacción real para contar como visita humana.

## Privacidad (RGPD)

- El formulario de leads exige un consentimiento explícito, cuya fecha se guarda (`consentAt`). Los leads se pueden borrar desde el panel (derecho de supresión).
- Las rutinas del usuario se guardan solo en su navegador (`localStorage`), nunca en el servidor.
- Política de privacidad en `/privacidad`. El responsable, el email y el plazo de conservación están en `src/content/legal.js`. Los leads se borran solos a los 12 meses.

## Scripts npm

| Comando | Uso |
|---|---|
| `npm run dev` / `npm run dev:api` | Desarrollo (web y API) |
| `npm run build` | Compila el frontend en `dist/` |
| `npm start` | Servidor de producción |
| `npm test` | Tests de seguridad e integración |
| `npm run check` | Tests + build (ejecutar antes de cada release) |

## Versionado

[SemVer](https://semver.org/lang/es/). El proceso de release está en [docs/BRANCHING.md](docs/BRANCHING.md) y la guía de contexto para asistentes de IA en [CLAUDE.md](CLAUDE.md).

## Licencia

[MIT](LICENSE) © 2026 Serhii Turtsanash. Para avisar de un fallo de seguridad, sigue [SECURITY.md](SECURITY.md).
