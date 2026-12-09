// Tests de seguridad de los generadores: `npm test` (node:test, sin dependencias).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeConfig, sanitizeUrl } from '../src/utils/sanitize.js';
import { GENERATORS } from '../src/utils/generators.js';

const MALICIOUS = {
  title: 'Rutina" & calc & echo "\r\nshutdown /s',
  links: [
    { url: 'https://example.com/" & calc & "', browser: 'chrome' },
    { url: "https://example.com/'; rm -rf ~; echo '", browser: 'firefox' },
    { url: 'javascript:alert(1)', browser: 'default' },
    { url: 'file:///C:/Windows/System32/calc.exe', browser: 'default' },
    { url: 'https://ok.com/?a=1&b=2%20x', browser: 'evil-browser' },
  ],
  selectedApps: ['vscode', 'calc & del', '__proto__'],
  customApps: [{ name: 'X & del C:\\', path: 'C:\\App\\a.exe" & calc & "\r\ncalc' }],
  delaySeconds: '3 & calc',
  folderPath: '$(touch /tmp/pwned)`id`"\ncalc',
};

test('sanitizeUrl solo acepta http/https', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('file:///etc/passwd'), '');
  assert.equal(sanitizeUrl('https://user:pass@x.com'), '');
  assert.equal(sanitizeUrl('github.com'), 'https://github.com/');
  assert.ok(!sanitizeUrl('https://x.com/"a\'b`c').match(/["'`]/));
});

test('sanitizeConfig descarta ids, navegadores y delays inválidos', () => {
  const c = sanitizeConfig(MALICIOUS);
  assert.deepEqual(c.selectedApps, ['vscode']);
  assert.equal(c.links.length, 3);
  assert.equal(c.links[2].browser, 'default');
  assert.equal(c.delaySeconds, 3);
  assert.ok(!/[\r\n"&]/.test(c.title));
});

// El orden elegido por el usuario se respeta dentro de cada navegador.
const ORDERED = {
  title: 'Orden',
  links: [
    { url: 'https://a.com/', browser: 'chrome' },
    { url: 'https://b.com/', browser: 'default' },
    { url: 'https://c.com/', browser: 'chrome' },
    { url: 'https://d.com/', browser: 'default' },
    { url: 'https://e.com/', browser: 'default' },
  ],
};
for (const [os, { fn }] of Object.entries(GENERATORS)) {
  test(`${os}: respeta el orden de las pestañas`, () => {
    const out = fn(ORDERED);
    const pos = h => out.indexOf(`https://${h}.com/`);
    assert.ok(['a', 'b', 'c', 'd', 'e'].every(h => pos(h) !== -1), 'están todas');
    assert.ok(pos('a') < pos('c'), 'chrome: a antes que c');
    assert.ok(pos('b') < pos('d') && pos('d') < pos('e'), 'predeterminado: b, d, e');
    // invertir el orden en la config invierte el orden en el script
    const rev = fn({ ...ORDERED, links: [...ORDERED.links].reverse() });
    assert.ok(rev.indexOf('https://e.com/') < rev.indexOf('https://b.com/'));
  });
}

for (const [os, { fn }] of Object.entries(GENERATORS)) {
  test(`${os}: ningún valor rompe el entrecomillado ni añade líneas`, () => {
    const out = fn(MALICIOUS);
    const clean = fn({ ...MALICIOUS, title: 'T', links: [], customApps: [], folderPath: '' });
    const lines = out.split(/\r?\n/).map(l => l.trim());
    assert.ok(!lines.some(l => /^(shutdown|calc|rm |del )/i.test(l)), 'ningún valor debe crear una línea de comando propia');
    assert.ok(!out.includes('javascript:') && !out.includes('file:'), 'protocolos peligrosos filtrados');
    // Ninguna línea puede contener comillas dobles desbalanceadas (excepto python, que usa JSON).
    if (os === 'windows') {
      for (const line of out.split('\r\n')) {
        assert.equal((line.match(/"/g) || []).length % 2, 0, `comillas desbalanceadas: ${line}`);
      }
      assert.ok(out.includes('b=2%%20x'), 'el % debe duplicarse en .bat');
    }
    if (os === 'macos' || os === 'linux') {
      assert.ok(!/(^|[^'])\$\(touch/.test(out.replace(/'[^']*'/g, "''")), 'sin sustitución de comandos fuera de comillas simples');
    }
    assert.ok(out.length > clean.length);
  });
}
