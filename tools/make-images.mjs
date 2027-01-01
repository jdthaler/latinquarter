// make-images.mjs: the icons and the picture that shows with a shared link,
// from the site's own numbers. Run it after changing js/lines.js: npm run images
import { serve, browser, root } from './serve.mjs';
import { LOCK, tile } from '../js/lines.js';
import { make } from '../js/puzzle.js';

const STYLE = `<base href="BASE"><link rel="stylesheet" href="css/fonts.css"><link rel="stylesheet" href="css/game.css"><link rel="stylesheet" href="css/metro.css"><style>html,body{margin:0;background:none}
.badge{width:512px;height:512px;background:#1a2472;display:grid;grid-template-columns:1fr 1fr;gap:5.5%}.badge .tile{aspect-ratio:1}.badge .open{background:none;box-shadow:inset 0 0 0 22px #fff}
.link{text-decoration:none;width:1200px;height:630px;margin:0;padding:0 58px;border-radius:0;background:var(--wall) 50% 0/150px;display:grid;grid-template-columns:520px 1fr;gap:58px;align-items:center}
.link .frame{grid-area:auto;align-self:center;margin:30px 0 0;--border:28px;--mat:14px}.link .crest{display:block}.link .wall{--n:6}.link .board{--gap:12px}.link .sign{padding:26px 10px 14px;text-align:center;border-radius:9px;box-shadow:inset 0 0 0 7px var(--plaque),inset 0 0 0 10px var(--plaque-line),var(--lift)}.link .sign h1{font-size:72px}
.link p.say{font-size:34px;line-height:1.32;margin-top:30px;background:#fff;padding:24px 28px 20px;border-radius:12px;box-shadow:var(--lift)}</style>`;
// three corners, and the fourth to find
const icon = (pad) => `<div class="badge" style="padding:${pad}px">${[1, 4, 6].map(tile).join('')}<span class="tile open"></span></div>`;
const p = make(6, 'medium', 'card');
const some = p.givens.map((v, i) => v || ((i * 7) % 3 ? p.solution[i] : 0));
const card = `<div class="link"><div class="frame"><i class="crest"></i><div class="wall"><div class="board">${some.map((v, i) => `<span class="cell">${tile(v)}${p.givens[i] ? LOCK : ''}</span>`).join('')}</div></div></div>
<div><div class="sign"><h1>Latin Quarter</h1></div><p class="say">A logic puzzle. When two rectangles agree at three corners, they agree at the fourth.</p></div></div>`;

const site = await serve(), b = await browser();
async function shoot(html, w, h, file, scale = 1) {
  const g = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await g.goto(site.url + '404.html');
  await g.setContent(`<!doctype html><html data-mode="light">${STYLE.replace('BASE', site.url)}${html}</html>`);
  await g.evaluate(() => document.fonts.ready); await g.waitForTimeout(200);
  await g.screenshot({ path: `${root}/icons/${file}`, clip: { x: 0, y: 0, width: w, height: h } });
  await g.close();
}
await shoot(icon(60), 512, 512, 'icon-512.png');
await shoot(icon(108), 512, 512, 'icon-maskable-512.png');
for (const s of [192, 180, 64]) await shoot(`<div style="zoom:${s / 512}">${icon(s === 64 ? 34 : 60)}</div>`, s, s, `icon-${s}.png`);
await shoot(card, 1200, 630, 'preview.png');
await b.close(); site.close();
