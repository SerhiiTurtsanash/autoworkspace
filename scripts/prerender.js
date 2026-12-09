// Prerender (se ejecuta en `npm run build`):
// 1. Renderiza la portada con React en Node e inyecta el HTML en dist/index.html
//    → Google, Bing y las previsualizaciones de redes ven el texto sin ejecutar JavaScript.
// 2. Añade los datos estructurados (JSON-LD): SoftwareApplication + FAQPage.
// __SITE_URL__ lo sustituye el servidor en cada respuesta (dominio de producción o de QA).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const indexFile = path.join(root, 'dist', 'index.html');
const ssrDir = path.join(root, 'dist-ssr');

const { render, FAQ } = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href);
const appHtml = render();
if (!appHtml.includes('<h1')) throw new Error('[prerender] El HTML no contiene <h1>: algo falló al renderizar.');

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'AutoWorkspace',
    url: '__SITE_URL__/',
    description: 'Genera un script que abre tus webs (cada una en su navegador y en tu orden), tus programas y tu carpeta de trabajo con un doble clic.',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Windows, macOS, Linux',
    inLanguage: 'es',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  },
];
// "<" escapado: el JSON nunca puede cerrar la etiqueta <script>.
const ldTag = `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`;

let html = fs.readFileSync(indexFile, 'utf-8');
if (!html.includes('<div id="root"></div>')) throw new Error('[prerender] No encuentro <div id="root"></div> en dist/index.html');
html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`).replace('</head>', `  ${ldTag}\n  </head>`);
fs.writeFileSync(indexFile, html);
fs.rmSync(ssrDir, { recursive: true, force: true });

console.log(`[prerender] OK: ${(appHtml.length / 1024).toFixed(1)} KB de HTML + JSON-LD (${FAQ.length} preguntas)`);
