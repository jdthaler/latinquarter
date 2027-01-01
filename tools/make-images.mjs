// make-images.mjs: the icons and the picture that shows with a shared link,
// from the site's own tiles. Run it after changing js/art.js: npm run images
import { serve, browser, root } from './serve.mjs';
import { tile } from '../js/art.js';
import { make } from '../js/puzzle.js';

const t = (v) => tile('plaques', 'pictures', v);
const STYLE = `<base href="BASE"><link rel="stylesheet" href="css/fonts.css"><link rel="stylesheet" href="css/game.css"><link rel="stylesheet" href="css/looks.css"><style>html,body{margin:0;background:none}
.icon{width:512px;height:512px;padding:VARpx;background:#1b6b45;display:grid}.in{background:#12377e;border:10px solid #f6f3ea;border-radius:14px;padding:26px;display:grid;grid-template-columns:1fr 1fr;gap:20px}
.in .tile{border-radius:6px}.card{width:1200px;height:630px;background:var(--page);display:grid;grid-template-columns:1fr 520px;gap:50px;align-items:center;padding:0 54px}
.card .frame{align-self:center}.card .sign{padding:8px;border-radius:7px;box-shadow:0 5px 0 #a89878}.card .sign::before{inset:8px;border-width:4px}.card .sign h1{font-size:70px;padding:0 20px 16px}.card .arr{font-size:30px;padding-top:16px}.card p.say{font-size:34px;line-height:1.3;margin-top:34px;background:#f6f1e3;padding:20px 26px;border-radius:5px;box-shadow:0 5px 0 #a89878}</style>`;
const icon = (pad) => `<div class="icon" style="padding:${pad}px"><div class="in">${[1, 6, 7, 10].map(t).join('')}</div></div>`;
const p = make(6, 'medium', 'card');
const full = p.givens.map((v, i) => v || ((i * 7) % 3 ? p.solution[i] : 0));
const card = `<div class="card"><div><div class="sign"><p class="arr">5<sup>e</sup> Arr<sup>t</sup></p><h1>Latin Quarter</h1></div><p class="say">A logic puzzle. When two rectangles agree at three corners, they agree at the fourth.</p></div>
<div class="frame"><div class="wall" style="--n:6"><div class="board">${full.map((v, i) => `<span class="cell ${p.givens[i] ? 'given' : ''}">${t(v)}</span>`).join('')}</div></div></div></div>`;

const site = await serve(), b = await browser();
async function shoot(html, w, h, file, scale = 1) {
  const g = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await g.goto(site.url + '404.html');
  await g.setContent(`<!doctype html><html data-look="plaques">${STYLE.replace('BASE', site.url)}${html}</html>`);
  await g.evaluate(() => document.fonts.ready); await g.waitForTimeout(200);
  await g.screenshot({ path: `${root}/icons/${file}`, clip: { x: 0, y: 0, width: w, height: h } });
  await g.close();
}
await shoot(icon(26), 512, 512, 'icon-512.png');
await shoot(icon(76), 512, 512, 'icon-maskable-512.png');
for (const s of [192, 180, 64]) await shoot(`<div style="zoom:${s / 512}">${icon(26)}</div>`, s, s, `icon-${s}.png`);
await shoot(card, 1200, 630, 'preview.png');
await b.close(); site.close();
