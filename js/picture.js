// picture.js: a grid as a picture, with its rectangles: for the guided start, La
// stratégie and Les mathématiques.

import { ASKED, tile } from './lines.js';
import { rectangles } from './rectangles.js';

/** A grid n squares across with these numbers: the two rectangles and how the first is
 *  flipped, the squares with a ?, those of a row or column to look along, those with
 *  the same number, the one just filled, and any other lines. `face` draws a number. */
export function picture(n, grid, { from, to, how, asks = [], line = [], same = [], placed = -1, links = '', face = tile } = {}) {
  const { lines, turns } = rectangles(n, from, to, how), rows = grid.length / n, view = `viewBox="0 0 ${n} ${rows}" preserveAspectRatio="none"`;
  const cells = grid.map((v, i) => `<span class="cell${from?.includes(i) ? ' from' : ''}${to?.includes(i) ? ' to' : ''}${line.includes(i) ? ' line' : ''}${same.includes(i) ? ' same' : ''}${asks.includes(i) ? ' asks' : ''}${i === placed ? ' coming' : ''}">${asks.includes(i) ? ASKED : v ? face(v) : tile(0)}</span>`).join('');
  return `<div class="wall" style="--n:${n}" aria-hidden="true"><div class="board">${cells}</div><svg class="rects" ${view}>${lines}${links}</svg><svg class="turns" ${view}>${turns}</svg></div>`;
}
/** Only these squares of a grid. */
export const only = (grid, cells) => grid.map((v, i) => (cells.includes(i) ? v : 0));
