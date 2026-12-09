// Recomendaciones con enlace de afiliado.
// - Pon tu enlace en `url`. Las entradas con `url` vacía NO se muestran (hoy no se ve ninguna).
// - Solo se enseñan después de descargar, en el bloque «Completa tu setup», con aviso de afiliado.
// - NUNCA se meten en el script descargado (eso sería cookie stuffing: prohibido y destruye la confianza).
// - `match`: se priorizan si el usuario eligió esas apps o esa plantilla; si no hay coincidencias, se usan las genéricas.
export const AFFILIATES = [
  {
    id: 'notion',
    name: 'Notion',
    pitch: 'Apuntes, tareas y documentos en un solo sitio.',
    url: '', // alta: programa de afiliados de Notion
    match: { apps: ['notion'], templates: ['study', 'dev'] },
  },
  {
    id: 'tradingview',
    name: 'TradingView',
    pitch: 'Más gráficos por pestaña, alertas y datos en tiempo real.',
    url: '', // alta: programa de partners de TradingView
    match: { apps: ['tradingview'], templates: ['trading'] },
  },
  {
    id: '1password',
    name: '1Password',
    pitch: 'Tus contraseñas a mano en todos tus navegadores.',
    url: '', // alta: programa de afiliados de 1Password
    match: { generic: true },
  },
];

const active = () => AFFILIATES.filter(a => a.url);

/** Hasta `max` recomendaciones relevantes para la rutina actual. */
export function pickAffiliates({ selectedApps = [], template = null }, max = 2) {
  const list = active();
  const relevant = list.filter(a =>
    a.match.apps?.some(id => selectedApps.includes(id)) || (template && a.match.templates?.includes(template)));
  const generic = list.filter(a => a.match.generic && !relevant.includes(a));
  return [...relevant, ...generic].slice(0, max);
}

export const AFFILIATE_IDS = AFFILIATES.map(a => a.id);
