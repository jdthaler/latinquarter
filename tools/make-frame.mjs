// make-frame.mjs: the glazed frame around the grid, after the ones that the Métro has
// put around its advertisements since 1922: a moulding of leaves and beads. Draws
// img/frame for light and dark: node tools/make-frame.mjs
import fs from 'node:fs';
import { root } from './serve.mjs';

const GLAZE = {
  '': { deep: '#7a5010', ground: '#a87018', mid: '#cf9a30', light: '#e9bd57', shine: '#fbe3a0' },
  '-dark': { deep: '#33220a', ground: '#63430f', mid: '#8f6a24', light: '#b48b3a', shine: '#d9b566' },
};
const range = (n) => Array.from({ length: n }, (_, i) => i);
const svg = (w, h, inside) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="${h * 3}" viewBox="0 0 ${w} ${h}">${inside}</svg>\n`;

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

for (const [name, c] of Object.entries(GLAZE)) {
  fs.writeFileSync(`${root}/img/frame${name}.svg`, frame(c).replace(/\n\s*/g, '').replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1').replace(/\d+\.\d{3,}/g, (x) => +(+x).toFixed(2)) + '\n');
}
