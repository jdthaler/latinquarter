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
  'M16.92 19.72V14.37L24.33 10H28.87V38H23.77V15.57Z',
  'M21.61 33.59H32.79V38H14.51V33.89Q19.52 30.34 23.16 26.29Q26.79 22.24 26.79 18.99Q26.79 16.85 25.55 15.65Q24.31 14.45 21.96 14.45Q18.4 14.45 15.15 17.11V12.1Q16.56 11.03 18.66 10.34Q20.76 9.66 22.86 9.66Q26.97 9.66 29.56 11.91Q32.15 14.15 32.15 18.22Q32.15 25.84 21.61 33.59Z',
  'M15.83 16.08V11.24Q18.75 9.66 21.96 9.66Q26.37 9.66 28.87 11.8Q31.38 13.94 31.38 17.28Q31.38 22.12 26.97 23.87Q29.36 24.47 30.69 26.12Q32.02 27.77 32.02 30.29Q32.02 33.8 29.43 36.01Q26.84 38.21 22.17 38.21Q17.85 38.21 14.81 36.8V31.79Q18.15 33.59 21.83 33.59Q24.14 33.59 25.45 32.5Q26.75 31.41 26.75 29.69Q26.75 25.97 20.71 25.97H19.09V21.65H20.71Q22.98 21.65 24.52 20.66Q26.07 19.68 26.07 17.88Q26.07 14.28 21.66 14.28Q18.75 14.28 15.83 16.08Z',
  'M18.08 27.3H25.45V13.21ZM34.27 27.3V31.71H30.58V38H25.45V31.71H12.99V27.3L22.32 9.96H30.58V27.3Z',
  'M21.36 14.37V20.53Q22.6 20.28 23.75 20.28Q28.25 20.28 30.71 22.59Q33.17 24.9 33.17 28.88Q33.17 33.16 30.35 35.73Q27.52 38.3 22.43 38.3Q18.02 38.3 15.02 36.8V31.88Q17.85 33.59 21.57 33.59Q27.86 33.59 27.86 28.75Q27.86 26.87 26.52 25.8Q25.17 24.73 22.68 24.73Q19.43 24.73 16.3 26.18V9.96H31.37V14.37Z',
  'M24.58 34.06Q26.51 34.06 27.64 32.67Q28.78 31.28 28.78 28.97Q28.78 26.87 27.66 25.63Q26.55 24.39 24.62 24.39Q21.84 24.39 19.57 26.74Q19.83 30.51 21.18 32.28Q22.53 34.06 24.58 34.06ZM31.95 10.04V14.88Q30.28 14.02 28.09 14.02Q24.67 14.02 22.53 16.34Q20.39 18.65 19.79 22.29Q22.36 19.93 25.87 19.93Q29.59 19.93 31.84 22.37Q34.09 24.81 34.09 28.92Q34.09 33.16 31.52 35.92Q28.95 38.69 24.54 38.69Q19.53 38.69 16.92 35.02Q14.31 31.36 14.31 25.24Q14.31 18.13 18.03 13.75Q21.76 9.36 27.75 9.36Q30.06 9.36 31.95 10.04Z',
  'M14.38 9.96H33V14.41L21.87 38H16.39L27.57 14.41H14.38Z',
  'M23.94 34.19Q26.26 34.19 27.46 33.03Q28.65 31.88 28.65 30.25Q28.65 28.54 27.43 27.38Q26.21 26.23 23.94 26.23Q21.68 26.27 20.52 27.49Q19.36 28.71 19.36 30.42Q19.36 32.01 20.52 33.1Q21.68 34.19 23.94 34.19ZM23.9 13.77Q21.93 13.77 20.88 14.9Q19.83 16.04 19.83 17.66Q19.83 19.59 21.03 20.62Q22.23 21.65 24.03 21.65Q25.79 21.65 26.96 20.62Q28.14 19.59 28.14 17.66Q28.14 15.95 27.16 14.86Q26.17 13.77 23.9 13.77ZM29.47 23.83Q33.83 25.54 33.83 30.38Q33.83 33.98 31.05 36.18Q28.27 38.39 23.9 38.39Q19.53 38.39 16.86 36.29Q14.18 34.19 14.18 30.59Q14.18 25.88 18.59 23.96Q14.61 21.94 14.61 17.75Q14.61 13.9 17.29 11.73Q19.96 9.57 23.9 9.57Q28.01 9.57 30.67 11.63Q33.32 13.68 33.32 17.75Q33.32 21.82 29.47 23.83Z',
  'M23.73 23.87Q26.69 23.87 28.49 21.6Q28.32 18.01 27.05 16.14Q25.79 14.28 23.65 14.28Q21.68 14.28 20.5 15.57Q19.32 16.85 19.32 19.08Q19.32 21.26 20.52 22.57Q21.72 23.87 23.73 23.87ZM15.73 37.53V32.61Q17.95 33.63 20.27 33.63Q27.29 33.63 28.32 26.01Q26.39 28.15 22.45 28.15Q18.81 28.15 16.41 25.69Q14.02 23.23 14.02 19.16Q14.02 15.05 16.54 12.33Q19.07 9.61 23.39 9.61Q28.32 9.61 30.97 13.19Q33.62 16.76 33.62 22.67Q33.62 30.34 30.22 34.34Q26.82 38.34 20.74 38.34Q17.95 38.34 15.73 37.53Z',
  'M9.12 20.33V15.74L15.47 12H19.36V36H14.99V16.77ZM21.63 23.89Q21.63 18.2 23.87 14.88Q26.11 11.56 30.22 11.56Q34.37 11.56 36.62 14.88Q38.88 18.2 38.88 23.89Q38.88 29.54 36.66 32.92Q34.44 36.29 30.22 36.29Q26.11 36.29 23.87 32.92Q21.63 29.54 21.63 23.89ZM30.22 32.29Q32.2 32.29 33.28 30.13Q34.37 27.96 34.37 23.89Q34.37 19.82 33.25 17.69Q32.13 15.56 30.22 15.56Q28.35 15.56 27.25 17.71Q26.15 19.85 26.15 23.89Q26.15 27.93 27.23 30.11Q28.31 32.29 30.22 32.29Z',
  'M12.62 20.33V15.74L18.97 12H22.86V36H18.5V16.77ZM25.14 20.33V15.74L31.49 12H35.38V36H31.01V16.77Z',
  'M9.91 20.33V15.74L16.26 12H20.15V36H15.78V16.77ZM28.51 32.22H38.09V36H22.42V32.48Q26.72 29.43 29.83 25.96Q32.95 22.5 32.95 19.71Q32.95 17.87 31.89 16.84Q30.83 15.82 28.81 15.82Q25.76 15.82 22.97 18.09V13.8Q24.18 12.88 25.98 12.29Q27.78 11.71 29.58 11.71Q33.1 11.71 35.32 13.63Q37.54 15.56 37.54 19.05Q37.54 25.58 28.51 32.22Z',
];
const QUESTION = 'M16.48 15.5V10.78Q19.07 9.43 22.85 9.43Q26.71 9.43 29.09 11.44Q31.47 13.45 31.47 16.94Q31.47 18.79 30.73 20.26Q29.99 21.74 28.86 22.6Q27.73 23.47 26.54 23.92Q25.35 24.37 24.24 24.45L24.16 28.23H19.6L19.48 21.78Q26.42 21.78 26.42 17.43Q26.42 15.71 25.35 14.68Q24.28 13.65 22.19 13.65Q19.32 13.65 16.48 15.5ZM18.58 34.51Q18.58 33.16 19.5 32.21Q20.43 31.27 21.82 31.27Q23.18 31.27 24.12 32.21Q25.06 33.16 25.06 34.51Q25.06 35.91 24.12 36.83Q23.18 37.75 21.82 37.75Q20.43 37.75 19.5 36.83Q18.58 35.91 18.58 34.51Z';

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
