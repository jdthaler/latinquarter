// The site's files: versions in step, everything there offline, every look complete.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../js/version.js';
import { LOOKS, SETS } from '../js/looks.js';
import { NAMES, art } from '../js/art.js';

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
  for (const f of ['index.html', 'maths/index.html']) {
    used.add(f);
    for (const m of read(f).matchAll(/\b(?:href|src)="([^"]+)"/g)) if (!m[1].endsWith('/')) add(f, m[1]);
  }
  for (const f of fs.readdirSync(path.join(root, 'css'))) for (const m of read(`css/${f}`).matchAll(/url\('([^']+)'\)/g)) add(`css/${f}`, m[1]);
  for (const f of fs.readdirSync(path.join(root, 'js'))) { used.add(`js/${f}`); for (const m of read(`js/${f}`).matchAll(/from '(\.[^']+)'/g)) add(`js/${f}`, m[1]); }
  for (const i of JSON.parse(read('manifest.webmanifest')).icons) used.add(i.src);
  for (const f of used) { assert.ok(fs.existsSync(path.join(root, f)), `${f} is missing`); assert.ok(ASSETS.includes(f), `${f} isn't in sw.js`); }
  for (const f of ASSETS) assert.ok(fs.existsSync(path.join(root, f)), `${f} is in sw.js but missing`);
});

const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('every look has twelve colours, and every drawing stands out from its tile', () => {
  for (const [id, l] of Object.entries(LOOKS)) {
    assert.equal(l.ink.length, 13, id);
    assert.ok(read('css/looks.css').includes(`[data-look='${id}'] {`), id);
    for (let v = 1; v <= 12; v++) {
      const ground = l.ink[v].flat || l.ink[v].bg, c = contrast(ground, l.ink[v].fg);
      assert.ok(c >= 3, `${id} ${v}: ${c.toFixed(2)} to 1`);
    }
    assert.equal(new Set(l.ink.slice(1).map((k) => k.bg)).size, 12, id);
  }
});

test('every symbol is drawn in every set and look', () => {
  for (const set of Object.keys(SETS)) {
    assert.equal(new Set(NAMES[set].slice(1)).size, 12);
    for (const look of Object.keys(LOOKS)) {
      const all = Array.from({ length: 12 }, (_, k) => art(look, set, k + 1));
      assert.equal(new Set(all).size, 12, `${look} ${set}`);
      for (const a of all) assert.ok(!/undefined|NaN/.test(a), `${look} ${set}`);
    }
  }
});
