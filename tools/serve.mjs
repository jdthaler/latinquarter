// serve.mjs: the site on a free port, and a browser, for the two tools here.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };

export function serve() {
  const server = http.createServer((q, r) => {
    let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!f.startsWith(root)) return r.writeHead(403).end();
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) return r.writeHead(404).end();
    r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }).end(fs.readFileSync(f));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.close(); server.closeAllConnections(); } })));
}

/** Chromium: Playwright's own, or the one CHROME names. With BROWSER=webkit, Safari's
 *  engine instead. */
export const WEBKIT = process.env.BROWSER === 'webkit';
export async function browser() {
  const { chromium, webkit } = createRequire(path.join(root, 'tools/'))('playwright');
  if (WEBKIT) return webkit.launch();
  return chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.CHROME ? ['--no-sandbox'] : [] });
}
