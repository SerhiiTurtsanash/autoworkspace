# AutoWorkspace — contexto para IA

Lee esto primero; evita explorar el repo entero. Versión: ver `package.json` · Historial: `CHANGELOG.md`.

## Qué es
Web (React + Vite + Tailwind) que genera scripts .bat/.command/.sh/.py para abrir webs y apps. Backend Express mínimo para la analítica anónima, los leads y el panel `/admin`. Datos en un JSON (`$DATA_DIR/stats.json`). Despliegue en Railway con Volume y Serverless (sleep).

## Mapa (dónde tocar)
- Nueva app en el catálogo → `src/data/appsCatalog.js` (POPULAR_APPS). El comando debe ser una constante.
- Lógica de los scripts → `src/utils/generators.js`. Toda la entrada pasa antes por `src/utils/sanitize.js`.
- UI del constructor → `src/App.jsx` (estado `cfg`) y `src/components/builder/*`.
- Primitivas de UI → `src/components/ui.jsx` (Modal, useToast, StepHeader). Clases `.card .btn-primary .btn-secondary .btn-ghost .input .label .chip .icon-btn` en `src/index.css`.
- Nuevo evento de analítica → cliente: `track(type, payload)` en `src/utils/analytics.js`; servidor: `case` en `server/routes.js` (lista blanca); panel: `src/components/admin/AdminDashboard.jsx`.
- Esquema de datos → `server/db.js` (`emptyDb`, `migrate`). Si cambia la forma, sube `SCHEMA_VERSION` y migra.
- Seguridad HTTP → `server/security.js`.
- Responsable, email de contacto y plazo de conservación de leads → `src/content/legal.js` (lo usan `PrivacyPage.jsx` y `server/routes.js`). Si cambia lo que se recoge, actualiza `/privacidad`.
- Textos de las FAQ y «Cómo funciona» → `src/content/faq.js`. Afiliados → `src/content/affiliates.js` (si `url` está vacía, no se muestra).
- SEO (robots, sitemap, noindex, 404, `__SITE_URL__`) → `server/app.js`. Prerender y JSON-LD → `scripts/prerender.js`. Guía: `docs/SEO.md`.
- Todo lo que se renderiza en la portada debe funcionar sin `window` ni `navigator` (el prerender corre en Node).

## Reglas
- Nunca interpolar datos del usuario en un script sin `sanitizeConfig` + el escapado del shell (batUrl/batPath/shQ/shPath/JSON).
- El servidor valida todo con listas blancas; no confiar en el cliente.
- No añadir peticiones a terceros (CDNs, fuentes, analítica): rompen la CSP, la privacidad y el sleep de Railway.
- Textos de UI en español y breves. Tema oscuro slate + acento emerald.
- Sin dependencias nuevas salvo que sea imprescindible.
- Después de cambiar algo: `npm test`, y `npm run build` si tocaste el frontend. Añade una entrada en `CHANGELOG.md` (Sin publicar).

## Ramas y despliegue
`main` = producción, `qa` = QA (dos entornos de Railway). Trabaja en `feat/*` o `fix/*` desde `qa`; nunca hagas commit directo en `main`. Detalle: `docs/BRANCHING.md` (ramas y releases) y `docs/DEPLOY.md` (Railway y dominio). Léelos solo si la tarea va de eso.

## No leer (ruido / tokens)
`node_modules/`, `dist/`, `package-lock.json`, `data/` (bloqueados en `.claude/settings.json`).

## Comandos
`npm run dev` (web :3000) · `npm run dev:api` (API :5000) · `npm test` · `npm run check` · `npm start`
