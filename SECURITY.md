# Seguridad

## Reportar una vulnerabilidad

No abras un issue público. Escribe a **serhiiturtsanash@gmail.com** con los pasos para reproducirla. Respondo en un plazo de 7 días.

## Modelo de amenazas

| Activo | Riesgo | Mitigación |
|---|---|---|
| **Ordenador del usuario** (ejecuta el script) | Una rutina importada o compartida con valores maliciosos (`" & del …`, saltos de línea, `$(…)`) inyecta comandos | Toda configuración pasa por `sanitizeConfig()`: URLs solo http/https, sin comillas ni caracteres de control, ids de apps y navegadores en lista blanca, delay acotado. Después, escapado por shell: `.bat` entre comillas con `%%`, sh con comillas simples, Python con literales JSON. Los comandos de apps son constantes del catálogo. Tests: `tests/generators.test.js`. |
| **Emails de los leads** | Lectura sin permiso | Solo `/api/admin/*`, con `Authorization: Bearer <ADMIN_TOKEN>`, comparación en tiempo constante y rate limit (10 intentos de login cada 15 min por IP). Sin token configurado, el panel queda desactivado (503). |
| **Disponibilidad y disco** | Spam en el formulario o el tracking | Rate limit por IP, `express.json({ limit: '16kb' })`, honeypot, deduplicación de leads, contadores acotados (300 claves → «otros»), histórico acotado (400 días, 200 generaciones, 5000 leads). |
| **Integridad de las métricas** | Bots que inflan las visitas | Visita humana = interacción real + user-agent de navegador + `Accept-Language` + sin `webdriver`, y una por sesión. |
| **Privacidad** | Datos personales innecesarios | No se guardan IPs ni user-agents. Solo se guarda el dominio de las URLs (nunca la ruta ni la query; se descartan hosts privados). Consentimiento explícito en los leads, política en `/privacidad` y borrado automático de los leads a los 12 meses. |
| **Navegador del visitante** | XSS / clickjacking | React escapa todo el texto (no hay `dangerouslySetInnerHTML`). CSP `script-src 'self'`, `frame-ancestors 'none'`, nosniff y COOP. |
| **Exportación CSV** | Inyección de fórmulas en Excel | Las celdas que empiezan por `= + - @` se prefijan con `'`. |
| **Archivo de datos** | Corrupción al escribir o caer el servidor | Escritura atómica (tmp + rename) y volcado en SIGTERM. Un archivo corrupto se aparta como `.corrupt-<ts>` y no se sobrescribe. |

## Limitaciones conocidas (aceptadas para el MVP)

- El rate limit vive en memoria: vale para **1 instancia**. Para escalar horizontalmente, usar Redis.
- La deduplicación de visitas humanas vive en memoria: tras reiniciar o despertar del sleep, una sesión abierta puede contar una vez más.
- El token del panel se guarda en `sessionStorage`. Un XSS podría leerlo, aunque la CSP lo mitiga. Para varios administradores, pasar a cookie `HttpOnly` + `SameSite=Strict`.
- El `ADMIN_TOKEN` se rota cambiando la variable en Railway (no hay sesiones que invalidar).
- Windows SmartScreen o macOS Gatekeeper pueden avisar al ejecutar el script: es lo normal con un archivo descargado, y por eso se muestra el código antes.

## Checklist antes de cada release

- [ ] `npm run check` en verde.
- [ ] `ADMIN_TOKEN` de ≥ 24 caracteres aleatorios definido en Railway.
- [ ] Volume montado y `DATA_DIR` apuntando a él.
- [ ] `npm audit --omit=dev` sin vulnerabilidades altas.
- [ ] Si se añade una app al catálogo: su comando es una constante y no interpola datos del usuario.

## Reportar un problema

Escribe al email de contacto del proyecto (añádelo aquí antes del lanzamiento).
