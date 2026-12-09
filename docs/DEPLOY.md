# Despliegue: Railway + subdominio (Cloudflare)

Producción y QA son dos **entornos** del mismo proyecto de Railway. Cada uno escucha una rama (ver [BRANCHING.md](BRANCHING.md)).

| Entorno | Rama | Dominio | Variables propias |
|---|---|---|---|
| production | `main` | `autoworkspace.<tudominio>` | `ADMIN_TOKEN` (A), Volume propio |
| qa | `qa` | `autoworkspace-qa.<tudominio>` | `ADMIN_TOKEN` (B, distinto), Volume propio |

> **¿Por qué `autoworkspace-qa` y no `qa.autoworkspace`?** El certificado gratuito de Cloudflare (Universal SSL) solo cubre **un nivel** de subdominio (`*.tudominio.com`). `qa.autoworkspace.tudominio.com` daría un error de SSL con el proxy activado.

---

## 1. Railway: servicio de producción

1. *New Project → Deploy from GitHub repo* → `autoworkspace`.
2. Servicio → **Settings**:
   - *Source → Branch*: `main`.
   - *Source → Wait for CI*: **ON** (solo despliega si pasa el CI de GitHub).
   - *Build / Deploy*: no toques nada; lo configura [`railway.json`](../railway.json) (`npm run build`, `npm start`, healthcheck en `/healthz`).
3. **Variables:**
   ```
   ADMIN_TOKEN=<aleatorio, ≥24 caracteres>
   DATA_DIR=/data
   TRUST_PROXY=2        # 2 con el proxy de Cloudflare (nube naranja); 1 sin Cloudflare
   SITE_URL=https://autoworkspace.nexonworks.es   # en QA: https://autoworkspace-qa.nexonworks.es
   ```
   Para generar el token: `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"`
   **No definas `PORT`**: Railway la inyecta.
4. **Volume:** `Ctrl/Cmd+K` → *Add Volume* → servicio → mount path **`/data`**.
5. **Serverless** (dormir sin tráfico): *Settings → Serverless* → ON (opcional en producción).
6. *Deploy*. En *Deployments → View logs* debe aparecer:
   `[server] AutoWorkspace en http://localhost:XXXX (datos: /data/stats.json)`

## 2. Railway: entorno QA

1. Selector de entorno (arriba, *production*) → **New Environment** → `qa` → *Duplicate production*.
2. En `qa` → servicio → *Settings → Source → Branch*: **`qa`**.
3. Variables: **otro** `ADMIN_TOKEN`. El resto, igual.
4. Comprueba que tiene **su propio Volume** en `/data`. Si no, créalo.
5. **Serverless: ON.**

## 3. Subdominio con Cloudflare

> Guía detallada, menú a menú, y la solución de errores: **[CLOUDFLARE.md](CLOUDFLARE.md)**. Abajo, el resumen.

Repite estos pasos para cada entorno: el de producción con `autoworkspace`, el de QA con `autoworkspace-qa`.

1. **Railway** → entorno → servicio → *Settings → Networking → Custom Domain* → escribe `autoworkspace.tudominio.com`.
   - Si pide **puerto**, elige el que muestra Railway (el `PORT` que inyecta; suele ser 8080).
   - Railway te muestra un **CNAME** (destino `xxxx.up.railway.app`) y a veces un **TXT** de verificación (`_railway-verify…`).
2. **Cloudflare** → tu dominio → *DNS → Records → Add record*:
   | Tipo | Nombre | Contenido | Proxy |
   |---|---|---|---|
   | CNAME | `autoworkspace` | `xxxx.up.railway.app` (el de Railway) | **DNS only (gris)** al principio |
   | TXT | el que dé Railway | el valor que dé Railway | — |
3. Espera a que Railway marque el dominio como ✅ y emita el certificado (de 1 a 15 min).
4. Ya verificado, cambia el CNAME a **Proxied (nube naranja)**.
5. Cloudflare → *SSL/TLS → Overview* → **Full (strict)**. Nunca *Flexible*, porque provoca un bucle de redirecciones.
6. **Desactiva lo que inyecta scripts**, porque lo bloquea la CSP y la página sale en negro:
   - *Speed → Optimization → Content Optimization*: **Rocket Loader OFF**.
   - *Scrape Shield*: **Email Address Obfuscation OFF**.
   - *Analytics → Web Analytics*: sin inyección automática. *Zaraz*: OFF.
7. Con el proxy naranja, `TRUST_PROXY=2` en Railway (paso 1.3).

### Proteger QA y el panel (recomendado)

*Cloudflare Zero Trust → Access → Applications → Add → Self-hosted* (gratis hasta 50 usuarios):
- `autoworkspace-qa.tudominio.com` (todo): política *Allow → Emails → tu email*.
- `autoworkspace.tudominio.com/admin` y `autoworkspace.tudominio.com/api/admin`: la misma política.

Así nadie ajeno ve QA, y el panel tiene dos capas: Cloudflare Access + `ADMIN_TOKEN`.

---

## 4. Checklist después de cada deploy

- [ ] `https://<dominio>/healthz` → `ok`
- [ ] La web se ve (no en negro), aparece el tutorial y puedes añadir una web y una app
- [ ] Descarga y ejecuta el script de tu SO
- [ ] Envía una petición en «¿Te falta alguna app?»
- [ ] `/admin` con el token del entorno: aparece la petición y el CSV se descarga
- [ ] *Redeploy* en Railway y el lead sigue ahí (el Volume funciona)
- [ ] Solo QA: al rato sin visitas se duerme y despierta al entrar

## 5. Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| Build: `vite: not found` | No se instalaron las devDependencies | Corregido en 2.0.1: las herramientas de build están en `dependencies` |
| Deploy: `bad option: --env-file-if-exists` / healthcheck falla | Node < 22.9 | Corregido en 2.0.1 (`.node-version` = 22 y el `.env` se carga desde el código) |
| *Application failed to respond* | El puerto del dominio no coincide | *Networking*: el dominio debe apuntar al puerto que usa la app (el `PORT` inyectado) |
| Página en negro en local o en Railway | Error de JS | Ahora sale un mensaje con el error (ErrorBoundary). Mira también F12 → Console |
| Página en negro solo con Cloudflare | Rocket Loader o scripts inyectados contra la CSP | Paso 3.6 |
| `ERR_TOO_MANY_REDIRECTS` | SSL en *Flexible* | *Full (strict)* |
| Error SSL en `qa.autoworkspace…` | Subdominio de 2 niveles | Usa `autoworkspace-qa…` |
| Usuarios reciben 429 | `TRUST_PROXY` mal (todos comparten la IP de Cloudflare) | `TRUST_PROXY=2` con el proxy naranja |
| `/admin` responde «Panel desactivado» | Falta `ADMIN_TOKEN` | Defínela en las variables del entorno |
| Se pierden leads al redeployar | No hay Volume o `DATA_DIR` ≠ mount path | Volume en `/data` y `DATA_DIR=/data` |

Logs: Railway → entorno → servicio → *Deployments* → deploy → **Build Logs** / **Deploy Logs**.
Rollback: *Deployments* → deploy anterior → **Redeploy**.
