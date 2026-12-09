// Seguridad HTTP: cabeceras, rate limit en memoria, auth del panel y detección de bots.
import crypto from 'node:crypto';

// --- Cabeceras de seguridad (equivalente ligero a helmet, sin dependencias) ---
export function securityHeaders(req, res, next) {
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
}

// --- Rate limit (ventana fija por IP). Suficiente para 1 instancia; con varias, usar Redis. ---
export function rateLimit({ windowMs, max, name }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  }, windowMs).unref();

  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset < now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader('Retry-After', Math.ceil((entry.reset - now) / 1000));
      return res.status(429).json({ error: 'Demasiadas peticiones. Inténtalo más tarde.', limiter: name });
    }
    next();
  };
}

// --- Auth del panel: token en variable de entorno, comparación en tiempo constante ---
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function requireAdmin(adminToken) {
  return (req, res, next) => {
    if (!adminToken) {
      return res.status(503).json({ error: 'Panel desactivado: define ADMIN_TOKEN en el servidor.' });
    }
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token || !safeEqual(token, adminToken)) {
      return res.status(401).json({ error: 'No autorizado.' });
    }
    next();
  };
}

// --- Detección de bots ---
const BOT_UA = /bot|crawl|spider|slurp|mediapartners|bingpreview|yandex|baidu|duckduck|ahrefs|semrush|dotbot|petalbot|bytespider|gptbot|claudebot|ccbot|facebookexternalhit|whatsapp|telegrambot|discordbot|slackbot|preview|curl|wget|python|httpclient|okhttp|go-http|java\/|axios|node-fetch|puppeteer|playwright|headless|selenium|phantomjs|postman|lighthouse|pingdom|uptime|monitor/i;

export function isBotRequest(req) {
  const ua = req.get('user-agent') || '';
  if (!ua || ua.length < 20) return true;
  if (BOT_UA.test(ua)) return true;
  if (!req.get('accept-language')) return true; // los navegadores reales siempre la envían
  return false;
}

export function deviceFromUA(ua = '') {
  if (/ipad|tablet/i.test(ua)) return 'tablet';
  if (/mobi|android|iphone/i.test(ua)) return 'mobile';
  return 'desktop';
}
