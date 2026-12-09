# SEO y afiliados

## Qué hace la app (automático)

| Elemento | Dónde | Notas |
|---|---|---|
| **Prerender** | `scripts/prerender.js` (en `npm run build`) | La portada se renderiza en el build: el HTML ya trae todo el texto, sin depender de JavaScript |
| **JSON-LD** | Prerender | `SoftwareApplication` (gratis; Windows, macOS, Linux) + `FAQPage` (desde `src/content/faq.js`) |
| **URL canónica, Open Graph y Twitter** | `index.html` | `__SITE_URL__` lo sustituye el servidor por `SITE_URL` |
| **Imagen para redes** | `public/og-image.png` (1200×630) | Se ve al compartir en WhatsApp, LinkedIn, X… |
| **robots.txt** | `server/app.js` (dinámico) | Producción: permite todo menos `/admin` y `/api`, y enlaza el sitemap. QA y local: `Disallow: /` |
| **sitemap.xml** | `server/app.js` (dinámico) | Solo en producción |
| **noindex** | Cabecera `X-Robots-Tag` | Siempre en `/admin` y `/api`; en todo fuera de producción |
| **404 reales** | `server/app.js` (`SPA_ROUTES`) | Las rutas que no existen devuelven 404 (no un «soft 404») |
| **Iconos / manifest** | `public/` | `apple-touch-icon.png`, `icon-192/512.png`, `manifest.webmanifest` |

**¿Producción o no?** El servidor lo decide así:
- `INDEXABLE=true` o `false`, si está definida.
- Si no, `RAILWAY_ENVIRONMENT_NAME === 'production'` (variable que pone Railway).

### Variables en Railway

| Entorno | `SITE_URL` |
|---|---|
| production | `https://autoworkspace.nexonworks.es` |
| qa | `https://autoworkspace-qa.nexonworks.es` |

Sin `SITE_URL`, se usa el host de cada petición: funciona, pero es mejor fijarla.

### Añadir una página nueva

1. Añade la ruta a `SPA_ROUTES` (`server/app.js`) y gestiónala en `App.jsx`.
2. Añádela al sitemap (`server/app.js`).
3. Si debe salir en Google con su propio texto, extiende el prerender para que la genere.

### Regenerar las imágenes

Están en `public/`. Si cambias la marca, sustituye `og-image.png` (1200×630, menos de 300 KB) y los iconos PNG. No hace falta tocar código.

## Pasos manuales (una sola vez)

### Google Search Console
1. search.google.com/search-console → **Añadir propiedad** → **Dominio** → `nexonworks.es`. Así cubre todos los subdominios.
2. Google te da un registro **TXT**. En Cloudflare → *DNS* → *Add record* → Type `TXT`, Name `@`, Content el valor de Google → Save.
3. Vuelve a Search Console → **Verificar**. Si falla, espera unos minutos.
4. *Sitemaps* → añade `https://autoworkspace.nexonworks.es/sitemap.xml`.
5. *Inspección de URLs* → pega la portada → **Solicitar indexación**.

### Bing Webmaster Tools
bing.com/webmasters → **Importar desde Google Search Console**. Así no repites nada. Bing también alimenta a DuckDuckGo y a ChatGPT Search.

### Comprobar
- Datos estructurados: search.google.com/test/rich-results → tu URL.
- Previsualización al compartir: pega la URL en un chat de WhatsApp o Telegram, o en opengraph.xyz.
- Rendimiento: pagespeed.web.dev.

## Contenido (lo que más posiciona)

- `src/content/faq.js` → preguntas frecuentes visibles + `FAQPage`. Responde a lo que la gente busca: *«abrir varias pestañas al iniciar Windows»*, *«abrir programas al encender el pc»*, *«bat para abrir páginas web»*.
- Siguiente paso recomendado: páginas por plantilla (`/plantillas/programadores`, `/plantillas/estudiar`…) y guías cortas. Cada una puede atacar búsquedas distintas y llevar sus afiliados.

## Afiliados

Configuración en `src/content/affiliates.js`:

```js
{ id: 'notion', name: 'Notion', pitch: '…', url: 'TU_ENLACE_DE_AFILIADO', match: { apps: ['notion'], templates: ['study'] } }
```

- **Con `url` vacía no se muestra.** Hoy no aparece ninguno hasta que pongas tus enlaces.
- Se muestran **después de descargar**, en «Completa tu setup» (máximo 2): primero los relevantes para las apps o la plantilla elegidas, y después los genéricos (`match: { generic: true }`).
- Llevan `rel="sponsored nofollow"` (lo exige Google) y el aviso legal «Enlaces de afiliado…» (LSSI).
- Cada clic se cuenta en el panel (`/admin` → «Clics en afiliados»). El servidor solo acepta ids que estén en el archivo.
- Para añadir uno: crea la entrada con su `id`, rellena `url` → `npm test` → commit.
- **Nunca** se meten en el script descargado ni sustituyen las URLs del usuario.

**Antes de activar el primero:** publica el aviso legal y la política de privacidad (pendiente).
