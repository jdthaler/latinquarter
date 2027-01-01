// lines.js: the numbers 1 to 12 as the Métro's lines 1 to 12, each a circle in
// the line's colour with its number, as on the signs.

/** For each line, the colour RATP gives it and the colour of its number, which
 *  is white or dark as on the line's signs and stands out from the circle by at
 *  least 3 to 1 (test/site.test.mjs). */
const DARK = '#25222b', WHITE = '#ffffff';
export const LINES = [null,
  ['#ffcd00', DARK],    // 1, bouton d’or
  ['#003ca6', WHITE],   // 2, azur
  ['#837902', WHITE],   // 3, olive
  ['#cf009e', WHITE],   // 4, parme
  ['#ff7e2e', DARK],    // 5, orange
  ['#6eca97', DARK],    // 6, menthe
  ['#fa9aba', DARK],    // 7, rose
  ['#e19bdf', DARK],    // 8, lilas
  ['#b6bd00', DARK],    // 9, acacia
  ['#c9910d', DARK],    // 10, ocre
  ['#704b1c', WHITE],   // 11, marron
  ['#007852', WHITE],   // 12, sapin
];

const draw = (v) => {
  const [colour, ink] = LINES[v], number = v > 9 ? `y="35.2" font-size="33.4" textLength="35" lengthAdjust="spacingAndGlyphs"` : 'y="37.700" font-size="41"';
  return `<span class="tile" style="--tile:${colour}"><svg viewBox="0 0 48 48" aria-hidden="true"><text x="24" ${number} text-anchor="middle" fill="${ink}">${v}</text></svg></span>`;
};
const TILES = LINES.map((l, v) => (l ? draw(v) : '<span class="tile"></span>'));

/** Number v in its circle, or an empty square's ring for 0. */
export const tile = (v) => TILES[v];

/** The small marks in the corner of a square: a lock on a number that was there at
 *  the start, and a robot's head on one that the robot put there. Each is drawn
 *  first in the panel's colour, a little larger, so that it stands clear of the
 *  circle. */
const mark = (shape) => `<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><g class="clear">${shape}</g>${shape}</svg>`;
export const LOCK = mark('<path class="open" d="M7.500 12V8a4.500 4.500 0 0 1 9 0v4"/><rect x="4" y="11" width="16" height="11" rx="2.500"/>');
export const ROBOT = mark('<path class="open" d="M12 8V3.500"/><path fill-rule="evenodd" d="M6.500 7.500h11A3.500 3.500 0 0 1 21 11v7.500a3.500 3.500 0 0 1-3.500 3.500h-11A3.500 3.500 0 0 1 3 18.500V11a3.500 3.500 0 0 1 3.500-3.500zM8.500 12.200a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM15.500 12.200a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>');
