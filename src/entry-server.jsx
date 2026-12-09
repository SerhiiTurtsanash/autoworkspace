// Entrada para el prerender (solo en el build): genera el HTML de la portada sin navegador.
import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App.jsx';

export { FAQ } from './content/faq.js';
export const render = () => renderToString(<App />);
