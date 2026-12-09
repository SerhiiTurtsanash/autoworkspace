// Generadores de scripts nativos. Reglas de seguridad:
// 1. La entrada SIEMPRE pasa por sanitizeConfig() (sin comillas, sin saltos de línea, URLs http/https).
// 2. Cada valor se escapa según el lenguaje destino: batQ / shQ / JSON (Python).
// 3. Los comandos de apps vienen del catálogo (constantes), nunca del usuario.
import { POPULAR_APPS } from '../data/appsCatalog.js';
import { sanitizeConfig } from './sanitize.js';

const appById = id => POPULAR_APPS.find(a => a.id === id);

// --- Escapado por shell ---------------------------------------------------
// Batch: dentro de comillas & | < > ^ son literales; % debe duplicarse en URLs.
const batUrl = u => `"${u.replace(/%/g, '%%')}"`;
const batPath = p => `"${p}"`; // se permiten %VARIABLES% de entorno a propósito
// POSIX sh: comillas simples; ' → '\''. ~/ se traduce a "$HOME"/.
const shQ = s => `'${s.replace(/'/g, `'\\''`)}'`;
const shPath = p => {
  if (p === '~') return '"$HOME"';
  if (p.startsWith('~/')) return `"$HOME"/${shQ(p.slice(2))}`;
  return shQ(p);
};
const py = v => JSON.stringify(v); // un literal JSON es un literal Python válido

function groupByBrowser(links) {
  const groups = new Map();
  for (const { url, browser } of links) {
    if (!groups.has(browser)) groups.set(browser, []);
    groups.get(browser).push(url);
  }
  return groups;
}

const hasLaterSteps = c => c.selectedApps.length || c.customApps.length || c.folderPath;

// --- Windows (.bat) -------------------------------------------------------
const WIN_BROWSER = { chrome: 'chrome', edge: 'msedge', brave: 'brave', opera: 'opera', arc: 'arc' };

export function generateWindowsBatch(input) {
  const c = sanitizeConfig(input);
  const L = [
    '@echo off',
    'chcp 65001 >nul',
    ':: ==============================================',
    `:: AutoWorkspace - ${c.title}`,
    ':: Script de texto plano: puedes leerlo y editarlo.',
    ':: ==============================================',
    `title ${c.title}`,
    `echo [AutoWorkspace] Iniciando ${c.title}...`,
    '',
  ];

  if (c.links.length) {
    // Orden: cada navegador recibe sus URLs en UN comando (las pestañas salen en ese orden).
    L.push(':: --- Webs (en el orden elegido) ---');
    for (const [browser, urls] of groupByBrowser(c.links)) {
      if (browser === 'firefox') {
        L.push(`start "" firefox ${urls.map(u => `-new-tab ${batUrl(u)}`).join(' ')}`);
      } else if (WIN_BROWSER[browser]) {
        L.push(`start "" ${WIN_BROWSER[browser]} ${urls.map(batUrl).join(' ')}`);
      } else {
        // Predeterminado: una URL por comando. Tras la primera, 1 s para que el navegador arranque
        // y no reciba las siguientes desordenadas.
        urls.forEach((u, i) => {
          L.push(`start "" ${batUrl(u)}`);
          if (i === 0 && urls.length > 1) L.push('timeout /t 1 /nobreak >nul');
        });
      }
    }
    L.push('');
  }

  if (c.delaySeconds > 0 && hasLaterSteps(c)) {
    L.push(':: --- Pausa ---', `timeout /t ${c.delaySeconds} /nobreak >nul`, '');
  }

  if (c.selectedApps.length) {
    L.push(':: --- Aplicaciones ---');
    c.selectedApps.forEach(id => {
      const app = appById(id);
      L.push(`echo [*] ${app.name}`, app.commands.windows);
    });
    L.push('');
  }

  if (c.customApps.length) {
    L.push(':: --- Aplicaciones personalizadas ---');
    c.customApps.forEach(a => L.push(`echo [*] ${a.name}`, `start "" ${batPath(a.path)}`));
    L.push('');
  }

  if (c.folderPath) {
    L.push(':: --- Carpeta ---', `start "" explorer ${batPath(c.folderPath)}`, '');
  }

  L.push('echo [OK] Entorno listo.', 'timeout /t 2 >nul', 'exit', '');
  return L.join('\r\n');
}

// --- macOS (.command) -----------------------------------------------------
const MAC_BROWSER = { chrome: 'Google Chrome', brave: 'Brave Browser', firefox: 'Firefox', edge: 'Microsoft Edge', arc: 'Arc', opera: 'Opera' };

export function generateMacOSScript(input) {
  const c = sanitizeConfig(input);
  const L = ['#!/bin/bash', `# AutoWorkspace - ${c.title}`, '# Script de texto plano: puedes leerlo y editarlo.', `echo ${shQ(`Iniciando ${c.title}...`)}`, ''];

  if (c.links.length) {
    L.push('# --- Webs ---');
    for (const [browser, urls] of groupByBrowser(c.links)) {
      const list = urls.map(shQ).join(' ');
      L.push(MAC_BROWSER[browser] ? `open -a ${shQ(MAC_BROWSER[browser])} ${list}` : `open ${list}`);
    }
    L.push('');
  }
  if (c.delaySeconds > 0 && hasLaterSteps(c)) L.push(`sleep ${c.delaySeconds}`, '');
  if (c.selectedApps.length) {
    L.push('# --- Aplicaciones ---', ...c.selectedApps.map(id => appById(id).commands.macos), '');
  }
  if (c.customApps.length) {
    L.push('# --- Aplicaciones personalizadas ---', ...c.customApps.map(a => `open ${shPath(a.path)}`), '');
  }
  if (c.folderPath) L.push('# --- Carpeta ---', `open ${shPath(c.folderPath)}`, '');
  L.push(`echo 'Listo.'`, '');
  return L.join('\n');
}

// --- Linux (.sh) ----------------------------------------------------------
const LINUX_BROWSER = { chrome: 'google-chrome', brave: 'brave-browser', firefox: 'firefox', edge: 'microsoft-edge', opera: 'opera' };

export function generateLinuxScript(input) {
  const c = sanitizeConfig(input);
  const L = ['#!/usr/bin/env bash', `# AutoWorkspace - ${c.title}`, '# Script de texto plano: puedes leerlo y editarlo.', ''];

  if (c.links.length) {
    L.push('# --- Webs (en el orden elegido) ---');
    // Abre una lista con xdg-open respetando el orden: pausa tras la primera (arranque del navegador).
    const xdgSequence = urls => urls.flatMap((u, i) => [
      `xdg-open ${shQ(u)} >/dev/null 2>&1 &`,
      ...(i < urls.length - 1 ? [i === 0 ? 'sleep 1.5' : 'sleep 0.3'] : []),
    ]);
    for (const [browser, urls] of groupByBrowser(c.links)) {
      const bin = LINUX_BROWSER[browser];
      if (bin) {
        // Todas las pestañas del navegador en un solo comando; si no está instalado, xdg-open.
        L.push(`if command -v ${bin} >/dev/null 2>&1; then`,
          `  ${bin} ${urls.map(shQ).join(' ')} >/dev/null 2>&1 &`,
          'else',
          ...xdgSequence(urls).map(l => `  ${l}`),
          'fi');
      } else {
        L.push(...xdgSequence(urls));
      }
    }
    L.push('');
  }
  if (c.delaySeconds > 0 && hasLaterSteps(c)) L.push(`sleep ${c.delaySeconds}`, '');
  if (c.selectedApps.length) {
    L.push('# --- Aplicaciones ---', ...c.selectedApps.map(id => appById(id).commands.linux), '');
  }
  if (c.customApps.length) {
    L.push('# --- Aplicaciones personalizadas ---', ...c.customApps.map(a => `nohup ${shPath(a.path)} >/dev/null 2>&1 &`), '');
  }
  if (c.folderPath) L.push('# --- Carpeta ---', `xdg-open ${shPath(c.folderPath)} >/dev/null 2>&1 &`, '');
  L.push(`echo 'Listo.'`, '');
  return L.join('\n');
}

// --- Python (.py, multiplataforma) -----------------------------------------
export function generatePythonScript(input) {
  const c = sanitizeConfig(input);
  const apps = c.selectedApps.map(id => {
    const a = appById(id);
    return { name: a.name, win: a.commands.windows, mac: a.commands.macos, linux: a.commands.linux };
  });

  return `# -*- coding: utf-8 -*-
# AutoWorkspace - ${c.title}
# Multiplataforma (Windows / macOS / Linux). Requiere Python 3, sin dependencias.
import os, subprocess, sys, time, webbrowser

TITLE = ${py(c.title)}
LINKS = ${py(c.links.map(({ url, browser }) => ({ url, browser })))}
APPS = ${py(apps)}
CUSTOM_PATHS = ${py(c.customApps.map(a => a.path))}
FOLDER = ${py(c.folderPath)}
DELAY = ${c.delaySeconds}

IS_WIN = sys.platform.startswith("win")
IS_MAC = sys.platform == "darwin"
WIN_BROWSERS = {"chrome": "chrome", "edge": "msedge", "brave": "brave", "firefox": "firefox", "opera": "opera"}
MAC_BROWSERS = {"chrome": "Google Chrome", "brave": "Brave Browser", "firefox": "Firefox", "edge": "Microsoft Edge", "arc": "Arc", "opera": "Opera"}
LINUX_BROWSERS = {"chrome": "google-chrome", "brave": "brave-browser", "firefox": "firefox", "edge": "microsoft-edge", "opera": "opera"}


def open_url(url, browser):
    try:
        if IS_WIN and browser in WIN_BROWSERS:
            # La URL va entre comillas para que cmd no interprete & | < > (y nunca contiene ").
            subprocess.Popen('start "" %s "%s"' % (WIN_BROWSERS[browser], url), shell=True)
        elif IS_MAC and browser in MAC_BROWSERS:
            subprocess.Popen(["open", "-a", MAC_BROWSERS[browser], url])
        elif not IS_WIN and not IS_MAC and browser in LINUX_BROWSERS:
            subprocess.Popen([LINUX_BROWSERS[browser], url])
        else:
            webbrowser.open(url)
    except OSError:
        webbrowser.open(url)


def open_path(path):
    path = os.path.expandvars(os.path.expanduser(path))
    if IS_WIN:
        os.startfile(path)
    elif IS_MAC:
        subprocess.Popen(["open", path])
    else:
        subprocess.Popen(["xdg-open", path])


def main():
    print("Iniciando", TITLE)
    # En el orden elegido. Pausa tras la primera para que el navegador arranque y no las desordene.
    for i, link in enumerate(LINKS):
        open_url(link["url"], link["browser"])
        if i < len(LINKS) - 1:
            time.sleep(1.5 if i == 0 else 0.3)
    if DELAY and (APPS or CUSTOM_PATHS or FOLDER):
        time.sleep(DELAY)
    for app in APPS:
        cmd = app["win"] if IS_WIN else app["mac"] if IS_MAC else app["linux"]
        print("[*]", app["name"])
        subprocess.Popen(cmd, shell=True)  # comando fijo del catálogo, no editable por el usuario
    for path in CUSTOM_PATHS + ([FOLDER] if FOLDER else []):
        try:
            open_path(path)
        except OSError as err:
            print("[!] No se pudo abrir", path, err)
    print("Listo.")


if __name__ == "__main__":
    main()
`;
}

export const GENERATORS = {
  windows: { fn: generateWindowsBatch, ext: 'bat', label: '.bat' },
  macos: { fn: generateMacOSScript, ext: 'command', label: '.command' },
  linux: { fn: generateLinuxScript, ext: 'sh', label: '.sh' },
  python: { fn: generatePythonScript, ext: 'py', label: '.py' },
};

/** Instrucciones mínimas para ejecutar el script, por SO. */
export const RUN_STEPS = {
  windows: [
    'Haz doble clic en el archivo .bat.',
    'Si Windows pregunta, pulsa «Ejecutar» y desmarca «Preguntar siempre». Solo pasa la primera vez.',
  ],
  macos: [
    'La primera vez, en Terminal: chmod +x ~/Downloads/*.command',
    'Después, doble clic en el archivo (clic derecho → Abrir si macOS lo bloquea).',
  ],
  linux: [
    'Dale permisos: chmod +x tu_rutina.sh',
    'Ejecútalo con ./tu_rutina.sh o asígnale un atajo de teclado.',
  ],
  python: [
    'Necesitas Python 3 instalado.',
    'Ejecútalo con: python tu_rutina.py (o doble clic en Windows).',
  ],
};
