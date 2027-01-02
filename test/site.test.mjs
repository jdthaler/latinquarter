// The site's files: versions in step, everything there offline, the colours right.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../js/version.js';
import { LINES, tile } from '../js/lines.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const sw = read('sw.js'), ASSETS = [...sw.slice(sw.indexOf('ASSETS = ['), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('the version is the same everywhere', () => {
  assert.match(VERSION, /^\d+\.\d+\.\d+$/);
  assert.equal(JSON.parse(read('package.json')).version, VERSION);
  assert.equal(/const CACHE = '([^']+)'/.exec(sw)[1], `latinquarter-${VERSION}`);
  assert.match(read('CHANGELOG.md'), new RegExp(`^## ${VERSION.replaceAll('.', '\\.')} `, 'm'));
});

test('everything a page loads is there, and there offline', () => {
  const used = new Set(['manifest.webmanifest']);
  const add = (from, u) => { if (!/^(https?:|mailto:|data:|#)/.test(u)) used.add(path.posix.normalize(path.posix.join(path.posix.dirname(from), u))); };
  for (const f of ['index.html', 'maths/index.html', 'strategie/index.html']) {
    used.add(f);
    for (const [, u] of read(f).matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const [file, place] = u.split('#'), to = file.endsWith('/') ? `${file}index.html` : file || path.posix.basename(f);
      if (/^(https?|mailto):/.test(u)) continue;
      add(f, to);
      if (place) assert.ok(read(path.posix.join(path.posix.dirname(f), to)).includes(`id="${place}"`), `nothing in ${to} is called ${place}`);
    }
  }
  for (const f of fs.readdirSync(path.join(root, 'css'))) for (const m of read(`css/${f}`).matchAll(/url\('([^']+)'\)/g)) add(`css/${f}`, m[1]);
  for (const f of fs.readdirSync(path.join(root, 'js'))) { used.add(`js/${f}`); for (const m of read(`js/${f}`).matchAll(/from '(\.[^']+)'/g)) add(`js/${f}`, m[1]); }
  for (const i of JSON.parse(read('manifest.webmanifest')).icons) used.add(i.src);
  for (const f of used) { assert.ok(fs.existsSync(path.join(root, f)), `${f} is missing`); assert.ok(ASSETS.includes(f), `${f} isn't in sw.js`); }
  for (const f of ASSETS) assert.ok(fs.existsSync(path.join(root, f)), `${f} is in sw.js but missing`);
});

const range13 = Array.from({ length: 13 }, (_, v) => v);
const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('the numbers have the colours of Métro lines 1 to 12, and stand out from them', () => {
  // RATP's own: bouton d'or, azur, olive, parme, orange, menthe, rose, lilas, acacia, ocre, marron, sapin
  assert.deepEqual(LINES.slice(1).map(([colour]) => colour), ['#ffcd00', '#003ca6', '#837902', '#cf009e', '#ff7e2e', '#6eca97', '#fa9aba', '#e19bdf', '#b6bd00', '#c9910d', '#704b1c', '#007852']);
  LINES.forEach((line, v) => { if (line) { const c = contrast(...line); assert.ok(c >= 3, `${v}: ${c.toFixed(2)} to 1`); } });
  assert.equal(new Set(range13.map(tile)).size, 13);
});

test('light and dark set the same things', () => {
  const css = read('css/metro.css'), sets = (mode) => [...css.slice(css.indexOf(`[data-mode='${mode}'] {`)).split('}')[0].matchAll(/(--[\w-]+):/g)].map((m) => m[1]).sort();
  assert.ok(sets('light').length > 20);
  assert.deepEqual(sets('light'), sets('dark'));
});

