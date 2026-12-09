# Changelog

Formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versionado [SemVer](https://semver.org/lang/es/).
Entradas cortas: una línea por cambio, agrupadas por tipo (Añadido, Cambiado, Corregido, Seguridad, Eliminado).

## [Sin publicar]
### Añadido
- Orden de las pestañas: se reordenan arrastrando el asa ⋮⋮ (ratón y táctil) o con ↑/↓ desde el teclado. La fila arrastrada se «levanta» y sigue al puntero, las demás se deslizan y el cambio se aplica al soltar. Cada web es una tarjeta con su número de posición.
- Formulario de leads: caja de «Comentario» opcional (hasta 500 caracteres), visible en el panel bajo el nombre de la app.
- «Ver código» (Windows): consejo para crear el .bat sin el aviso de Windows (copiar y pegar en el Bloc de notas).

- SEO: prerender de la portada en el build, JSON-LD (`SoftwareApplication` + `FAQPage`), URL canónica, Open Graph y Twitter con imagen 1200×630, `robots.txt` y `sitemap.xml` dinámicos, `noindex` en QA, `/admin` y `/api`, 404 reales, `apple-touch-icon` y `manifest`. Variables `SITE_URL` e `INDEXABLE`.
- Secciones «Cómo funciona» y «Preguntas frecuentes» (`src/content/faq.js`).
- Afiliados: bloque «Completa tu setup» tras descargar (oculto hasta configurar enlaces en `src/content/affiliates.js`), con `rel="sponsored"`, aviso legal y conteo de clics en el panel.
- `docs/SEO.md`: Search Console, Bing y gestión de afiliados.

- Política de privacidad en `/privacidad` (RGPD), enlazada en el pie de página y en el formulario de leads. Responsable y email en `src/content/legal.js`.
- Repositorio público con licencia MIT (`LICENSE`).
- README para el público: enlace a la web, captura, ejemplo de script generado y por qué es seguro. La parte técnica pasa a «Para desarrolladores».

### Seguridad
- RGPD: los leads con más de 12 meses se borran automáticamente (al arrancar y cada 24 h).
- Gestor de errores final: un asset inexistente ya no devuelve la traza ni las rutas internas del servidor.

### Cambiado
- «Cómo usarlo» en Windows explica el aviso real («Publicador desconocido» → Ejecutar y desmarcar «Preguntar siempre») en lugar de SmartScreen.

### Corregido
- Los scripts respetan el orden elegido: en Linux las pestañas de un mismo navegador van en un solo comando (antes se abrían en paralelo y podían desordenarse); en el navegador predeterminado (Windows, Linux y Python) hay una pausa breve tras la primera URL para que el navegador arranque.

## [2.0.1] - 2026-11-30
### Corregido
- **Build roto en Railway:** `.gitignore` tenía `data/`, que ignoraba también `src/data/` → `appsCatalog.js` nunca se subió. Ahora solo se ignora `/data/` (raíz).
- Deploy en Railway: el arranque usaba `--env-file-if-exists` (Node ≥ 22.9) y fallaba con versiones anteriores; ahora `.env` se carga desde el código y `.node-version` fija Node 22.
- Build en Railway: las herramientas de build (Vite, Tailwind…) pasan a `dependencies` para que estén aunque no se instalen las devDependencies.
- Las rutinas guardadas por la v1 o corruptas en localStorage se validan al cargar.

### Añadido
- ErrorBoundary: si algo falla al renderizar, se muestra el error con un botón para reiniciar en vez de una pantalla en negro.
- CI en GitHub Actions (`npm run check` en push/PR a `main` y `qa`).
- `docs/DEPLOY.md` (Railway, QA, problemas frecuentes), `docs/CLOUDFLARE.md` (subdominio, SSL, Access) y `docs/BRANCHING.md` (ramas, releases, hotfix).

## [2.0.0] - 2026-11-30
Versión lista para publicación (MVP en Railway).

### Seguridad
- El panel se autentica en el servidor con `ADMIN_TOKEN` (antes, un PIN `1234` comprobado en el navegador).
- Eliminado `GET /api/stats`, que era público y exponía los emails de los leads.
- Corregida la inyección de comandos en los scripts generados: la entrada se valida (`sanitize.js`) y se escapa según el shell.
- Rate limit por IP (tracking, leads y panel), límite de 16 kB por petición, honeypot anti-spam y validación de email.
- Cabeceras CSP, X-Frame-Options, nosniff, Referrer-Policy y HSTS. Eliminados CORS abierto y `x-powered-by`.
- No se guardan IPs ni user-agents (la migración borra los antiguos). El CSV exportado neutraliza fórmulas.
- Fuentes del sistema en lugar de Google Fonts: cero peticiones a terceros.

### Añadido
- Tutorial de 3 pasos en la primera visita (se reabre con «?»).
- Analítica v2: series diarias, embudo, conversión, comparación con el periodo anterior, top de apps, dominios, navegadores, orígenes, dispositivos, idiomas y plantillas.
- Gestión de leads: estado (pendiente/contactado/hecho), borrado y consentimiento RGPD.
- Autoguardado del borrador, detección automática del SO, Python como cuarta opción de SO y barra de descarga fija en móvil.
- `railway.json`, `/healthz` y apagado limpio con SIGTERM (compatible con Serverless/sleep).
- Tests (`npm test`): inyección en los generadores e integración de la API.
- `CLAUDE.md`, `SECURITY.md`, `.env.example` y `.gitignore`.

### Cambiado
- Interfaz rediseñada: hero breve, 3 pasos numerados y un panel lateral fijo con la acción principal.
- El servidor se divide en `server/{index,app,routes,security,db}.js`. La base de datos se cachea en memoria y se escribe de forma atómica.
- El panel `/admin` se carga aparte (no aumenta el bundle público).

### Corregido
- Linux: el comando de terminal (`& ||`) era inválido.
- Windows: `start` sin título vacío podía tomar la URL como título de la ventana. Los `%` de las URLs se rompían en `.bat`.
- Python: los ids de apps se pasaban a `os.system` sin validar.

### Eliminado
- La dependencia `cors`, `AdminModal.jsx` (sin uso), `TemplatesBar.jsx` y `useTracker.js`.

## [1.0.0] - 2026-11-30
- Primera versión: constructor de rutinas, generadores .bat/.command/.sh/.py, formulario de leads y panel con PIN.
