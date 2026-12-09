# AutoWorkspace

**Abre todo tu entorno de trabajo con un doble clic.** Webs, apps y carpeta del proyecto, cada cosa en su sitio y en tu orden.

### 👉 Pruébalo: **[autoworkspace.nexonworks.es](https://autoworkspace.nexonworks.es)**

[![AutoWorkspace](public/og-image.png)](https://autoworkspace.nexonworks.es)

Gratis, sin registro y sin instalar nada. La web genera un **script de texto plano** que puedes leer antes de ejecutarlo: `.bat` (Windows), `.command` (macOS), `.sh` (Linux) o `.py` (multiplataforma). Sin `.exe`.

---

## Cómo funciona

1. **Elige tus webs** (Gmail, GitHub, Notion…), cada una en el navegador que quieras. Arrástralas para ordenar las pestañas.
2. **Añade apps** de tu ordenador (del catálogo o con su ruta) y, si quieres, la carpeta de tu proyecto.
3. **Descarga el script** y haz doble clic. Todo se abre solo.

También puedes empezar desde una plantilla y ajustarla.

### Ejemplo: lo que descargas

Dos webs en Chrome y la carpeta del proyecto, en Windows:

```bat
@echo off
chcp 65001 >nul
:: ==============================================
:: AutoWorkspace - Mi entorno
:: Script de texto plano: puedes leerlo y editarlo.
:: ==============================================
title Mi entorno
echo [AutoWorkspace] Iniciando Mi entorno...

:: --- Webs (en el orden elegido) ---
start "" chrome "https://mail.google.com/" "https://github.com/"

:: --- Carpeta ---
start "" explorer "C:\Users\tu\Proyectos\web"

echo [OK] Entorno listo.
timeout /t 2 >nul
exit
```

Nada oculto: son los mismos comandos que escribirías a mano.

## Por qué es seguro

- **Ves el código antes de descargarlo** («Ver código»).
- **Lo que escribes se valida y se escapa** antes de entrar en el script: solo URLs `http/https`, sin comillas ni caracteres de control. Una rutina manipulada no puede inyectar comandos. Hay tests que lo prueban.
- **Los comandos de las apps son fijos** y vienen del catálogo; nunca se generan a partir de lo que escribe el usuario.
- **Tus rutinas se quedan en tu navegador** (`localStorage`). El servidor no las ve.
- **Analítica propia y anónima:** sin cookies, sin guardar IPs y sin servicios de terceros.

Más detalle en [SECURITY.md](SECURITY.md) y en la [política de privacidad](https://autoworkspace.nexonworks.es/privacidad).

> **Aviso de Windows:** al abrir un `.bat` descargado, Windows puede mostrar «Publicador desconocido». Es normal con cualquier script descargado. Pulsa «Ejecutar» y desmarca «Preguntar siempre»; solo pasa la primera vez.

## ¿Te falta una app?

Pídela en el formulario del final de la [web](https://autoworkspace.nexonworks.es) o abre un issue.

---

## Para desarrolladores

> Versión: **2.0.1** · [CHANGELOG](CHANGELOG.md) · [Despliegue](docs/DEPLOY.md) · [Ramas y releases](docs/BRANCHING.md) · [SEO](docs/SEO.md) · Contexto para asistentes de IA: [CLAUDE.md](CLAUDE.md)

### Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 18 + Vite 6 + Tailwind 3 (iconos: lucide-react), portada prerenderizada en el build |
| Backend | Node 22 (mín. 20.12) + Express 4 |
| Datos | Un archivo JSON (`stats.json`) con escritura atómica |
| Tests | `node:test` nativo, sin dependencias |
| Despliegue | Railway (Serverless: se duerme sin tráfico) detrás de Cloudflare |

### Desarrollo local

```bash
npm install
cp .env.example .env        # y pon un ADMIN_TOKEN largo
npm run dev:api             # API en :5000 (se recarga sola)
npm run dev                 # web en :3000 (proxy de /api hacia :5000)
```

- Web: http://localhost:3000 · Panel de métricas: http://localhost:3000/admin (pide el `ADMIN_TOKEN`)
- Producción en local: `npm run build && npm start` → http://localhost:5000
- Antes de cada release: `npm run check` (tests + build)

### Estructura

```
server/
  index.js        Arranque: variables de entorno, escucha y apagado limpio (SIGTERM)
  app.js          App Express: cabeceras, robots/sitemap, noindex, 404 y estáticos (dist/)
  routes.js       API: /api/track/event, /api/requests, /api/admin/*
  security.js     CSP, rate limit, auth del panel, detección de bots
  db.js           JSON cacheado en memoria, escritura atómica con debounce, migraciones
src/
  App.jsx                 Constructor: estado de la rutina, layout y rutas
  components/builder/     Pasos: LinksStep, AppsStep, OptionsStep, ScriptPanel
  components/admin/       Panel /admin (se carga aparte)
  components/*.jsx        Navbar, tutorial, modales, FAQ, formulario, privacidad
  content/                Textos: FAQ, aviso legal y afiliados
  data/appsCatalog.js     Apps, navegadores y plantillas (lo usan también el servidor y los tests)
  utils/sanitize.js       Validación de toda la entrada (clave para la seguridad)
  utils/generators.js     Generación de .bat/.command/.sh/.py con escapado según el shell
  utils/analytics.js      Tracking anónimo sin cookies
scripts/prerender.js      Prerender de la portada y JSON-LD
tests/                    Inyección en scripts, API e integración, SEO
```

### Variables de entorno

| Variable | Por defecto | Descripción |
|---|---|---|
| `ADMIN_TOKEN` | — | Token del panel `/admin`. **Sin él, el panel queda desactivado.** Usa ≥ 24 caracteres aleatorios: `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"` |
| `DATA_DIR` | `./data` | Carpeta de `stats.json`. En Railway, la ruta del Volume. |
| `PORT` | `5000` | Railway la inyecta automáticamente. |
| `SITE_URL` | — | URL pública del entorno (p. ej. `https://autoworkspace.nexonworks.es`). Para la URL canónica, Open Graph y el sitemap. |
| `INDEXABLE` | auto | `true`/`false`. Por defecto, solo es indexable si `RAILWAY_ENVIRONMENT_NAME=production`. |
| `TRUST_PROXY` | `1` | Número de proxies delante (Railway = 1, con Cloudflare = 2). Para leer bien la IP en el rate limit. |

### Entornos

| Entorno | Rama | URL |
|---|---|---|
| Producción | `main` | [autoworkspace.nexonworks.es](https://autoworkspace.nexonworks.es) |
| QA | `qa` | privado, no indexado |

Se trabaja en ramas `feat/*` o `fix/*` desde `qa` ([docs/BRANCHING.md](docs/BRANCHING.md)). El CI (`.github/workflows/ci.yml`) ejecuta `npm run check` en cada push y PR a `main` y `qa`, y Railway espera a que pase antes de desplegar. Guía completa de Railway, Volume, Serverless y Cloudflare: [docs/DEPLOY.md](docs/DEPLOY.md).

### Analítica

Es propia y anónima: **sin cookies, sin IPs guardadas y sin servicios de terceros**.

| Evento | Cuándo | Qué se guarda |
|---|---|---|
| `view` | Al cargar la página | Contador (los bots cuentan aparte) |
| `engaged` | En la primera interacción real | **Visita humana** (una por sesión), origen (solo dominio), idioma, dispositivo, `utm_source` |
| `generate` | Al descargar | SO, nº de webs y apps, ids de apps, navegadores y **dominios** de las webs (nunca la ruta ni la query) |
| `code_view`, `save`, `template`, `tutorial` | Acciones de UI | Contadores |

El panel `/admin` muestra KPIs frente al periodo anterior, la conversión, series diarias, el embudo (visita → ver código → descarga → lead), los tops y la gestión de leads con exportación CSV. Los bots se filtran por user-agent, `Accept-Language`, `navigator.webdriver` y la exigencia de una interacción real.

### Privacidad (RGPD)

- El formulario de leads exige consentimiento explícito y guarda su fecha. Los leads se pueden borrar desde el panel y se borran solos a los 12 meses.
- Política en [`/privacidad`](https://autoworkspace.nexonworks.es/privacidad). El responsable, el email y el plazo están en `src/content/legal.js`.

### Scripts npm

| Comando | Uso |
|---|---|
| `npm run dev` / `npm run dev:api` | Desarrollo (web y API) |
| `npm run build` | Compila y prerenderiza el frontend en `dist/` |
| `npm start` | Servidor de producción |
| `npm test` | Tests de seguridad, integración y SEO |
| `npm run check` | Tests + build (antes de cada release) |

## Licencia

[MIT](LICENSE) © 2026 Serhii Turtsanash. Para avisar de un fallo de seguridad, sigue [SECURITY.md](SECURITY.md).
