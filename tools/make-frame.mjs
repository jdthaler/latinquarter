// make-frame.mjs: the glazed frame around the grid, after the ones that the Métro has
// put around its advertisements since 1922: a moulding of leaves and beads, a scroll
// on each top corner and a palmette in the middle. Draws img/frame, img/ear and
// img/crest, for light and dark: node tools/make-frame.mjs
import fs from 'node:fs';
import { root } from './serve.mjs';

const GLAZE = {
  '': { deep: '#7a5010', ground: '#a87018', mid: '#cf9a30', light: '#e9bd57', shine: '#fbe3a0' },
  '-dark': { deep: '#33220a', ground: '#63430f', mid: '#8f6a24', light: '#b48b3a', shine: '#d9b566' },
};
const range = (n) => Array.from({ length: n }, (_, i) => i);
const svg = (w, h, inside, big = 3) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w * big}" height="${h * big}" viewBox="0 0 ${w} ${h}">${inside}</svg>\n`;

/** One side of the frame, 120 long and 40 deep with its outside on top, cut at the
 *  corners. The middle 40 repeat. */
function side(c, shade) {
  const leaf = (x) => `<path fill="${c.mid}" d="M${x - 8.5} 9.500C${x - 9} 17 ${x - 4} 21 ${x} 27.500 ${x + 4} 21 ${x + 9} 17 ${x + 8.5} 9.500z"/><path fill="${c.light}" d="M${x - 6.300} 9.500C${x - 6.500} 15 ${x - 3} 18 ${x - .8} 22.500V9.500z"/><path stroke="${c.deep}" stroke-width="1" d="M${x} 10.500V24"/>`;
  const dart = (x) => `<path fill="${c.light}" d="M${x - 1.600} 27.500C${x - 1} 21 ${x - 1} 17 ${x} 12.500 ${x + 1} 17 ${x + 1} 21 ${x + 1.600} 27.500z"/>`;
  return `<path fill="${c.mid}" d="M0 0h120v40H0z"/><path fill="${c.shine}" d="M0 1.500h120v2H0z"/><path fill="${c.deep}" d="M0 7.500h120v1H0z"/><path fill="${c.ground}" d="M0 8.500h120v19.500H0z"/>
    ${range(7).map((k) => leaf(k * 20)).join('')}${range(6).map((k) => dart(k * 20 + 10)).join('')}
    <path fill="${c.deep}" d="M0 27.500h120v1H0z"/><path fill="${c.light}" d="M0 28.500h120v1.500H0z"/><path fill="${c.ground}" d="M0 30h120v8H0z"/>
    ${range(16).map((k) => `<circle fill="${c.light}" cx="${k * 8}" cy="34" r="3.100"/><circle fill="${c.shine}" cx="${k * 8 - .8}" cy="33" r="1.100"/>`).join('')}
    <path fill="${c.deep}" d="M0 38h120v2H0z"/>${shade}`;
}
const frame = (c) => svg(120, 120, `<clipPath id="a"><path d="M0 0h120L80 40H40z"/></clipPath>${range(4).map((k) => `<g transform="rotate(${k * 90} 60 60)"><g clip-path="url(#a)">${side(c, `<path opacity="${[0, .07, .14, .04][k]}" d="M0 0h120v40H0z"/>`)}</g></g>`).join('')}
  <path stroke="${c.deep}" stroke-width=".8" d="M0 0l40 40M120 0L80 40M0 120l40-40M120 120L80 80"/>`);

/** A moulded line: dark under it, then the glaze, then where the light catches it. */
const roll = (c, d, w) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="${c.deep}" stroke-width="${w + 2}" d="${d}"/><path stroke="${c.mid}" stroke-width="${w}" d="${d}"/><path stroke="${c.shine}" stroke-width="${w * .22}" d="${d}" transform="translate(${-w * .13} ${-w * .2})"/></g>`;
const boss = (c, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r + 1}" fill="${c.deep}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c.mid}"/><circle cx="${x - r * .18}" cy="${y - r * .2}" r="${r * .62}" fill="${c.light}"/><circle cx="${x - r * .3}" cy="${y - r * .34}" r="${r * .26}" fill="${c.shine}"/>`;
/** A petal from (x, y), so long and half as wide as `wide`, turned by `turn` degrees from upright. */
const petal = (c, x, y, long, wide, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path fill="${c.deep}" d="M0 1C${-wide - 1} ${-long * .35} ${-wide * .8 - 1} ${-long * .85} 0 ${-long - 1.300} ${wide * .8 + 1} ${-long * .85} ${wide + 1} ${-long * .35} 0 1z"/><path fill="${c.mid}" d="M0 0C${-wide} ${-long * .35} ${-wide * .8} ${-long * .85} 0 ${-long} ${wide * .8} ${-long * .85} ${wide} ${-long * .35} 0 0z"/><path fill="${c.light}" d="M0 0C${-wide * .8} ${-long * .35} ${-wide * .65} ${-long * .8} 0 ${-long * .9}z"/></g>`;

/** The scroll on the top left corner. The corner of the frame is at (20, 20). */
const ear = (c) => {
  const arm = `<path fill="${c.ground}" stroke="${c.deep}" d="M20 20H58C50 17 44 8 30 5z"/>${roll(c, 'M58.500 15.500a3 3 0 1 0-3.500 2.500C47 18 43 7.500 31 7.500a6.500 6.500 0 0 0-6.500 6.500', 3.400)}`;
  return svg(64, 64, `<path fill="${c.ground}" stroke="${c.deep}" stroke-width="1.200" stroke-linejoin="round" d="M1 1C14 2 24 3 32 6L20 20 6 32C3 24 2 14 1 1z"/>${arm}<g transform="matrix(0 1 1 0 0 0)">${arm}</g>${petal(c, 19, 19, 21, 4.500, -45)}${petal(c, 18, 17, 15, 3, -18)}${petal(c, 17, 18, 15, 3, -72)}${boss(c, 30.500, 14, 4)}${boss(c, 14, 30.500, 4)}`, 4);
};

/** The palmette, standing on the frame, with a scroll and a rosette on each side. */
const crest = (c) => {
  const rosette = `${range(8).map((k) => petal(c, 79, 52, 11.500, 4.200, k * 45 + 22.500)).join('')}${boss(c, 79, 52, 3.600)}`;
  const half = `<path fill="${c.ground}" stroke="${c.deep}" d="M100 65H8C34 62 44 36 76 35 90 35 97 46 100 60z"/>${petal(c, 62, 62, 17, 4, -62)}${petal(c, 60, 62, 10, 3, -20)}${roll(c, 'M12 55.500a4 4 0 1 0-4 5.500C36 61 44 36.500 77 36.500a15.500 15.500 0 0 1 15.500 15.500', 5)}${rosette}`;
  return svg(200, 68, `${range(7).map((k) => k - 3).sort((a, b) => Math.abs(b) - Math.abs(a)).map((k) => petal(c, 100, 50, 46 - Math.abs(k) * 7, 6.500, k * 21)).join('')}${half}<g transform="matrix(-1 0 0 1 200 0)">${half}</g>
    ${petal(c, 100, 64, 21, 6, 0)}${[46, 39, 32.500, 26.500].map((y, i) => boss(c, 100, y - 6, 2.700 - i * .4)).join('')}<path fill="${c.deep}" d="M0 64h200v4H0z"/><path fill="${c.light}" d="M0 65h200v2H0z"/>`);
};

for (const [name, c] of Object.entries(GLAZE)) for (const [what, draw] of Object.entries({ frame, ear, crest })) {
  fs.writeFileSync(`${root}/img/${what}${name}.svg`, draw(c).replace(/\n\s*/g, '').replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1').replace(/\d+\.\d{3,}/g, (x) => +(+x).toFixed(2)) + '\n');
}
