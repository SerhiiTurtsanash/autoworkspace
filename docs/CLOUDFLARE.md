# Cloudflare paso a paso

Objetivo: servir la app en tu subdominio a través de Cloudflare, con HTTPS, protección anti-bots y QA y el panel cerrados al público.

| Entorno | Subdominio | Railway |
|---|---|---|
| Producción | `autoworkspace.tudominio.com` | entorno *production* (rama `main`) |
| QA | `autoworkspace-qa.tudominio.com` | entorno *qa* (rama `qa`) |

Sustituye `tudominio.com` por tu dominio en toda la guía.

**Cómo funciona:**

```
Visitante ──HTTPS──▶ Cloudflare (CDN, WAF, Access) ──HTTPS──▶ Railway (proxy) ──▶ app Node
```

Hay **dos proxies** delante de la app. Por eso hace falta `TRUST_PROXY=2` (paso 6).

---

## Paso 0. ¿Tu dominio ya está en Cloudflare?

Entra en dash.cloudflare.com. Si tu dominio aparece en la lista con estado **Active**, salta al paso 1.

Si no aparece:
1. **Add a domain** → escribe `tudominio.com` → plan **Free** → *Continue*.
2. Cloudflare importa los registros DNS actuales. **Revisa que estén todos**, sobre todo los `MX` del correo, o dejarás de recibir emails.
3. Cloudflare te da **2 nameservers** (p. ej. `ana.ns.cloudflare.com`, `bob.ns.cloudflare.com`).
4. En el registrador donde compraste el dominio (GoDaddy, Namecheap, IONOS, DonDominio…), busca *Nameservers / DNS servers*, sustituye los actuales por los 2 de Cloudflare y guarda.
5. Espera a que Cloudflare marque el dominio como **Active**. Suele tardar minutos, aunque puede llegar a 24 h. Te avisa por email.

> Si **no quieres** mover el dominio a Cloudflare, puedes crear el CNAME del paso 2 en tu proveedor actual y saltarte los pasos 3 a 8. Funciona igual, pero sin la protección de Cloudflare.

## Paso 1. Pedir el dominio en Railway

Haz esto primero: Railway te da el valor que necesitas en Cloudflare.

1. Railway → proyecto → selector de entorno arriba → **production**.
2. Clic en el servicio → **Settings → Networking → Custom Domain**.
3. Escribe `autoworkspace.tudominio.com` → *Add*.
4. Si pregunta el **puerto**, elige el que propone Railway (el que usa la app; suele ser `8080`).
5. Railway te muestra los registros que debes crear. **Déjalo abierto:**
   - un **CNAME**, con un destino del tipo `abc123.up.railway.app`;
   - a veces también un **TXT** de verificación (nombre `_railway-verify.autoworkspace` o similar).

Repite lo mismo en el entorno **qa** con `autoworkspace-qa.tudominio.com`.

## Paso 2. Crear los registros DNS en Cloudflare

Cloudflare → tu dominio → menú izquierdo **DNS → Records → Add record**.

**Producción:**

| Campo | Valor |
|---|---|
| Type | `CNAME` |
| Name | `autoworkspace` (solo el subdominio; Cloudflare añade `.tudominio.com`) |
| Target | el destino que te dio Railway (`abc123.up.railway.app`) |
| Proxy status | **DNS only** (nube **gris**) ← por ahora |
| TTL | Auto |

→ *Save*.

Si Railway te dio un **TXT**: *Add record* → Type `TXT` → Name y Content **exactamente** como los muestra Railway → *Save*.

**QA:** lo mismo con Name `autoworkspace-qa` y el destino que te dio Railway en el entorno qa.

> **¿Por qué la nube gris al principio?** Railway tiene que comprobar que el dominio apunta a él y emitir el certificado HTTPS (Let's Encrypt). Con el proxy naranja activo, a veces esa comprobación falla.

> **¿Por qué `autoworkspace-qa` y no `qa.autoworkspace`?** El certificado gratuito de Cloudflare cubre `*.tudominio.com` (un solo nivel). Un subdominio de dos niveles daría un error de SSL con la nube naranja.

## Paso 3. Esperar la verificación

En Railway (*Settings → Networking*), el dominio pasa de ⏳ a ✅. Tarda de 1 a 15 minutos.

Compruébalo abriendo `https://autoworkspace.tudominio.com/healthz`: debe responder `ok`. Si no carga, espera un poco más o revisa que el Target del CNAME esté copiado exacto.

## Paso 4. Activar el proxy (nube naranja)

Cloudflare → **DNS → Records** → en cada CNAME (`autoworkspace` y `autoworkspace-qa`) → *Edit* → **Proxy status: Proxied** (nube **naranja**) → *Save*.

No actives el proxy en los registros TXT; no hace falta.

## Paso 5. Configurar SSL/TLS

Menú **SSL/TLS**:

1. **Overview** → modo de cifrado **Full (strict)**.
   - *Flexible* provoca un bucle de redirecciones (`ERR_TOO_MANY_REDIRECTS`).
   - Si ves el **error 526**, pon **Full** temporalmente y vuelve a *Full (strict)* cuando Railway tenga su certificado.
2. **Edge Certificates**:
   - **Always Use HTTPS**: ON.
   - **Minimum TLS Version**: TLS 1.2.
   - **Automatic HTTPS Rewrites**: ON.
   - **HSTS**: **no lo actives aquí**; la app ya envía su propia cabecera HSTS.

## Paso 6. Variable en Railway: `TRUST_PROXY=2`

Railway → **cada entorno** (production y qa) → servicio → **Variables** → `TRUST_PROXY` = `2` → se redespliega solo.

**Por qué:** la app limita las peticiones por IP del visitante. Con `1`, la app cree que la IP del visitante es la de Cloudflare: todos los usuarios comparten límite y empiezan a recibir errores 429. Con `2`, lee la IP real.

## Paso 7. Desactivar lo que inyecta scripts (importante)

La app tiene una política de seguridad (CSP) que **solo permite scripts propios**. Si Cloudflare inyecta los suyos, el navegador los bloquea y la página puede salir **en negro**.

| Dónde | Ajuste | Valor |
|---|---|---|
| **Speed → Optimization → Content Optimization** | Rocket Loader | **OFF** |
| **Scrape Shield** | Email Address Obfuscation | **OFF** |
| **Analytics & Logs → Web Analytics** | Si aparece tu dominio con *automatic setup* | Desactiva la inyección automática |
| **Zaraz** | — | Sin activar |

> La analítica ya la hace la propia app (panel `/admin`), sin cookies. No necesitas la de Cloudflare.

## Paso 8. Seguridad (recomendado)

### 8.1 Bot Fight Mode
**Security → Bots → Bot Fight Mode: ON.** Frena bots conocidos antes de que lleguen a la app, así que las métricas salen más limpias y hay menos spam.

### 8.2 Límite extra para el formulario de leads (opcional)
**Security → WAF → Rate limiting rules → Create rule** (el plan gratis incluye 1):
- Name: `Leads`
- *If incoming requests match*: Field `URI Path` · Operator `equals` · Value `/api/requests`
- *With the same characteristics*: IP
- *When rate exceeds*: `5` requests per `10 seconds`
- *Then*: Block, durante 10 s
- *Deploy*

### 8.3 Cerrar QA y el panel con Cloudflare Access (muy recomendado)
Así **solo tú** puedes entrar a QA y a `/admin`, aunque alguien adivine la URL. Cloudflare te pide el email y te envía un código de un solo uso.

1. Cloudflare → menú izquierdo **Zero Trust** (la primera vez: elige un nombre de equipo, p. ej. `autoworkspace`, y el plan **Free**; puede pedir tarjeta, pero no cobra hasta 50 usuarios).
2. **Settings → Authentication → Login methods**: comprueba que está **One-time PIN**.
3. **Access → Applications → Add an application → Self-hosted**.

**Aplicación 1, QA entero:**
- Application name: `AutoWorkspace QA`
- Session duration: `24 hours`
- *Add public hostname*: Subdomain `autoworkspace-qa` · Domain `tudominio.com` · Path (vacío)
- *Next* → **Policy**: name `Solo yo` · Action **Allow** · Include → **Emails** → tu email
- *Next* → *Save*

**Aplicación 2, panel de producción:**
- Application name: `AutoWorkspace Admin`
- Hostnames (añade dos):
  - Subdomain `autoworkspace` · Domain `tudominio.com` · Path `admin`
  - Subdomain `autoworkspace` · Domain `tudominio.com` · Path `api/admin`
- La misma política `Solo yo` → *Save*

Prueba en una ventana de incógnito:
- `https://autoworkspace-qa.tudominio.com` → debe pedirte el email.
- `https://autoworkspace.tudominio.com` → la web pública se abre **sin** pedir nada.
- `https://autoworkspace.tudominio.com/admin` → pide el email y después el `ADMIN_TOKEN` de la app.

## Paso 9. Comprobación final

En el navegador o la terminal:

```bash
curl -sI https://autoworkspace.tudominio.com/healthz
```

Debe incluir:
- `HTTP/2 200`
- `server: cloudflare` y una línea `cf-ray: ...` → pasa por Cloudflare ✅
- `content-security-policy: ...` → las cabeceras de la app llegan ✅

Y en el navegador:
- [ ] La web carga (no en negro) y el candado HTTPS está bien.
- [ ] Descargas un script.
- [ ] Envías una petición de app y aparece en `/admin`.
- [ ] QA pide login de Cloudflare.

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `ERR_TOO_MANY_REDIRECTS` | SSL en *Flexible* | Paso 5 → *Full (strict)* |
| Error 526 | Railway aún no tiene su certificado | *Full* temporalmente; vuelve a *strict* después |
| Error 1000/1014, o Railway no verifica | El proxy naranja durante la verificación | Nube gris (paso 2), espera el ✅ y vuelve a naranja |
| Error SSL en QA | Subdominio de 2 niveles | Usa `autoworkspace-qa` |
| Página en negro solo con Cloudflare | Rocket Loader o scripts inyectados | Paso 7 |
| Los usuarios reciben «Demasiadas peticiones» | `TRUST_PROXY` en 1 | Paso 6 → `2` |
| Ves una versión vieja tras un deploy | Caché del navegador o de Cloudflare | *Caching → Configuration → Purge Everything* |
| *Application failed to respond* (página de Railway) | Puerto del dominio incorrecto | Railway → Networking → edita el dominio → puerto correcto |
| La primera visita tarda unos segundos | Serverless despertando el servicio | Es normal |
