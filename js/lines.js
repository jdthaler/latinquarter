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

/* The numbers' outlines, and a question mark's, from Hind in a 48×48 square. Drawn
   as shapes, they are centred by eye and look the same in every browser.
   tools/make-numbers.py makes them. */
const SHAPES = [null,
  'M17.46 19.72V14.37L24.87 10H29.41V38H24.32V15.57Z',
  'M22.04 33.59H33.22V38H14.94V33.89Q19.95 30.34 23.58 26.29Q27.22 22.24 27.22 18.99Q27.22 16.85 25.98 15.65Q24.74 14.45 22.39 14.45Q18.83 14.45 15.58 17.11V12.1Q16.99 11.03 19.09 10.34Q21.19 9.66 23.28 9.66Q27.39 9.66 29.99 11.91Q32.58 14.15 32.58 18.22Q32.58 25.84 22.04 33.59Z',
  'M16.55 16.08V11.24Q19.46 9.66 22.67 9.66Q27.08 9.66 29.59 11.8Q32.09 13.94 32.09 17.28Q32.09 22.12 27.68 23.87Q30.08 24.47 31.41 26.12Q32.73 27.77 32.73 30.29Q32.73 33.8 30.14 36.01Q27.55 38.21 22.89 38.21Q18.56 38.21 15.52 36.8V31.79Q18.86 33.59 22.54 33.59Q24.86 33.59 26.16 32.5Q27.47 31.41 27.47 29.69Q27.47 25.97 21.43 25.97H19.8V21.65H21.43Q23.7 21.65 25.24 20.66Q26.78 19.68 26.78 17.88Q26.78 14.28 22.37 14.28Q19.46 14.28 16.55 16.08Z',
  'M17.93 27.3H25.3V13.21ZM34.12 27.3V31.71H30.43V38H25.3V31.71H12.84V27.3L22.17 9.96H30.43V27.3Z',
  'M21.39 14.37V20.53Q22.63 20.28 23.79 20.28Q28.28 20.28 30.75 22.59Q33.21 24.9 33.21 28.88Q33.21 33.16 30.38 35.73Q27.56 38.3 22.46 38.3Q18.05 38.3 15.06 36.8V31.88Q17.88 33.59 21.61 33.59Q27.9 33.59 27.9 28.75Q27.9 26.87 26.55 25.8Q25.2 24.73 22.72 24.73Q19.47 24.73 16.34 26.18V9.96H31.41V14.37Z',
  'M24.23 34.06Q26.16 34.06 27.29 32.67Q28.43 31.28 28.43 28.97Q28.43 26.87 27.31 25.63Q26.2 24.39 24.27 24.39Q21.49 24.39 19.22 26.74Q19.48 30.51 20.83 32.28Q22.18 34.06 24.23 34.06ZM31.59 10.04V14.88Q29.92 14.02 27.74 14.02Q24.32 14.02 22.18 16.34Q20.04 18.65 19.44 22.29Q22 19.93 25.52 19.93Q29.24 19.93 31.49 22.37Q33.74 24.81 33.74 28.92Q33.74 33.16 31.17 35.92Q28.6 38.69 24.19 38.69Q19.18 38.69 16.57 35.02Q13.96 31.36 13.96 25.24Q13.96 18.13 17.68 13.75Q21.41 9.36 27.4 9.36Q29.71 9.36 31.59 10.04Z',
  'M15.41 9.96H34.03V14.41L22.9 38H17.42L28.6 14.41H15.41Z',
  'M23.95 34.19Q26.26 34.19 27.46 33.03Q28.66 31.88 28.66 30.25Q28.66 28.54 27.44 27.38Q26.22 26.23 23.95 26.23Q21.68 26.27 20.52 27.49Q19.37 28.71 19.37 30.42Q19.37 32.01 20.52 33.1Q21.68 34.19 23.95 34.19ZM23.91 13.77Q21.94 13.77 20.89 14.9Q19.84 16.04 19.84 17.66Q19.84 19.59 21.04 20.62Q22.24 21.65 24.04 21.65Q25.79 21.65 26.97 20.62Q28.15 19.59 28.15 17.66Q28.15 15.95 27.16 14.86Q26.18 13.77 23.91 13.77ZM29.47 23.83Q33.84 25.54 33.84 30.38Q33.84 33.98 31.06 36.18Q28.27 38.39 23.91 38.39Q19.54 38.39 16.86 36.29Q14.19 34.19 14.19 30.59Q14.19 25.88 18.6 23.96Q14.62 21.94 14.62 17.75Q14.62 13.9 17.29 11.73Q19.97 9.57 23.91 9.57Q28.02 9.57 30.67 11.63Q33.33 13.68 33.33 17.75Q33.33 21.82 29.47 23.83Z',
  'M24.07 23.87Q27.02 23.87 28.82 21.6Q28.65 18.01 27.39 16.14Q26.13 14.28 23.98 14.28Q22.02 14.28 20.84 15.57Q19.66 16.85 19.66 19.08Q19.66 21.26 20.86 22.57Q22.06 23.87 24.07 23.87ZM16.06 37.53V32.61Q18.29 33.63 20.6 33.63Q27.62 33.63 28.65 26.01Q26.72 28.15 22.79 28.15Q19.15 28.15 16.75 25.69Q14.35 23.23 14.35 19.16Q14.35 15.05 16.88 12.33Q19.4 9.61 23.73 9.61Q28.65 9.61 31.31 13.19Q33.96 16.76 33.96 22.67Q33.96 30.34 30.56 34.34Q27.15 38.34 21.07 38.34Q18.29 38.34 16.06 37.53Z',
  'M9.12 20.33V15.74L15.47 12H19.36V36H14.99V16.77ZM21.63 23.89Q21.63 18.2 23.87 14.88Q26.11 11.56 30.22 11.56Q34.37 11.56 36.62 14.88Q38.88 18.2 38.88 23.89Q38.88 29.54 36.66 32.92Q34.44 36.29 30.22 36.29Q26.11 36.29 23.87 32.92Q21.63 29.54 21.63 23.89ZM30.22 32.29Q32.2 32.29 33.28 30.13Q34.37 27.96 34.37 23.89Q34.37 19.82 33.25 17.69Q32.13 15.56 30.22 15.56Q28.35 15.56 27.25 17.71Q26.15 19.85 26.15 23.89Q26.15 27.93 27.23 30.11Q28.31 32.29 30.22 32.29Z',
  'M12.62 20.33V15.74L18.97 12H22.86V36H18.5V16.77ZM25.14 20.33V15.74L31.49 12H35.38V36H31.01V16.77Z',
  'M9.91 20.33V15.74L16.26 12H20.15V36H15.78V16.77ZM28.51 32.22H38.09V36H22.42V32.48Q26.72 29.43 29.83 25.96Q32.95 22.5 32.95 19.71Q32.95 17.87 31.89 16.84Q30.83 15.82 28.81 15.82Q25.76 15.82 22.97 18.09V13.8Q24.18 12.88 25.98 12.29Q27.78 11.71 29.58 11.71Q33.1 11.71 35.32 13.63Q37.54 15.56 37.54 19.05Q37.54 25.58 28.51 32.22Z',
];
const QUESTION = 'M16.87 16.85V12.13Q19.46 10.77 23.24 10.77Q27.1 10.77 29.48 12.78Q31.86 14.79 31.86 18.28Q31.86 20.13 31.12 21.61Q30.38 23.09 29.25 23.95Q28.12 24.81 26.93 25.26Q25.74 25.71 24.63 25.8L24.55 29.57H19.99L19.87 23.13Q26.81 23.13 26.81 18.78Q26.81 17.05 25.74 16.03Q24.67 15 22.58 15Q19.71 15 16.87 16.85ZM18.97 35.86Q18.97 34.5 19.89 33.56Q20.82 32.61 22.21 32.61Q23.57 32.61 24.51 33.56Q25.45 34.5 25.45 35.86Q25.45 37.25 24.51 38.18Q23.57 39.1 22.21 39.1Q20.82 39.1 19.89 38.18Q18.97 37.25 18.97 35.86Z';

const svg = (inside) => `<svg viewBox="0 0 48 48" aria-hidden="true">${inside}</svg>`;
const TILES = LINES.map((l, v) => (l ? `<span class="tile" style="--tile:${l[0]}">${svg(`<path fill="${l[1]}" d="${SHAPES[v]}"/>`)}</span>` : `<span class="tile ring">${svg('<circle cx="24" cy="24" r="22"/>')}</span>`));

/** Number v in its circle, or an empty square's ring for 0. */
export const tile = (v) => TILES[v];
/** Number v's circle with what it stands for in the group written on it instead,
 *  such as I, R or FR². The raised digits are set here, as Hind has only three.
 *  `bare` is for putting it in another drawing. */
export function standing(v, name, bare = false) {
  const wide = [...name].reduce((w, c) => w + (UP.includes(c) ? .33 : c === 'I' || c === 'i' || c === 'j' ? .28 : .56), 0), size = Math.min(31, 36 / wide);
  const parts = name.match(new RegExp(`[${UP}]+|[^${UP}]+`, 'g')).map((p) => (UP.includes(p[0]) ? `<tspan dy="${(size * -.3).toFixed(1)}" font-size="${(size * .62).toFixed(1)}">${[...p].map((c) => UP.indexOf(c)).join('')}</tspan><tspan dy="${(size * .3).toFixed(1)}">\u200b</tspan>` : `<tspan>${p}</tspan>`)).join('');
  const words = `<text x="24" y="${(24 + size * .34).toFixed(1)}" font-size="${size.toFixed(1)}" text-anchor="middle" fill="${LINES[v][1]}">${parts}</text>`;
  return bare ? `<circle cx="24" cy="24" r="24" fill="${LINES[v][0]}"/>${words}` : `<span class="tile" style="--tile:${LINES[v][0]}">${svg(words)}</span>`;
}
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** The ring of the square that a hint is about. */
export const ASKED = `<span class="tile ring">${svg(`<circle cx="24" cy="24" r="22"/><path d="${QUESTION}"/>`)}</span>`;

/** The small marks in the corner of a square: a lock on a number that was there at
 *  the start, and a robot's head on one that the robot put there. Each is drawn
 *  first in the panel's colour, a little larger, so that it stands clear of the
 *  circle. */
const mark = (shape) => `<svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><g class="clear">${shape}</g>${shape}</svg>`;
export const LOCK = mark('<path class="open" d="M7.500 12V8a4.500 4.500 0 0 1 9 0v4"/><rect x="4" y="11" width="16" height="11" rx="2.500"/>');
export const ROBOT = mark('<path class="open" d="M12 8V3.500"/><path fill-rule="evenodd" d="M6.500 7.500h11A3.500 3.500 0 0 1 21 11v7.500a3.500 3.500 0 0 1-3.500 3.500h-11A3.500 3.500 0 0 1 3 18.500V11a3.500 3.500 0 0 1 3.500-3.500zM8.500 12.200a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM15.500 12.200a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>');
