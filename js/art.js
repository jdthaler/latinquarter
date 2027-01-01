// art.js: the symbols. Each of the twelve is a picture, a number or a shape, on
// a 48×48 square. All drawn for this site.

import { LOOKS } from './looks.js';

export const NAMES = {
  pictures: [null, 'croissant', 'cat', 'umbrella', 'street lamp', 'coffee', 'Eiffel Tower', 'fleur-de-lis', 'book', 'sailboat', 'balloon', 'wine glass', 'snail'],
  numbers: [null, '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
  shapes: [null, 'circle', 'square', 'triangle', 'cross', 'diamond', 'hourglass', 'star', 'moon', 'heart', 'two bars', 'arrow', 'four dots'],
};

/** Why each picture is a French one, for How to play. */
export const WHY = [null,
  'Vienna’s crescent roll, brought to Paris by an Austrian baker around 1838. The French made it their own.',
  'Le Chat Noir, the Montmartre cabaret that opened in 1881, and the black cat on its posters.',
  'In 1710 Jean Marius of Paris won the king’s patent for an umbrella that folds.',
  'Paris set about lighting its streets in 1667, one story behind the name City of Light.',
  'Le Procope, a few streets from the Latin Quarter, opened as a café in 1686.',
  'Built for the World’s Fair of 1889, and meant to stand for only twenty years.',
  'The emblem of the kings of France, from the Middle Ages on.',
  'The bouquinistes have sold old books by the Seine since the 1500s. The Latin Quarter itself is named for the Latin its students spoke.',
  'Generations of children have sailed toy ones on the pond in the Luxembourg Garden.',
  'The Montgolfier brothers’ balloon carried the first people to fly free, over Paris in 1783.',
  'Bordeaux, Burgundy, Champagne. A meal with its wines is French heritage, says UNESCO.',
  'Escargots, baked in their shells with garlic and parsley butter, as in Burgundy.',
];

/* ---------- the drawings: f filled, s a stroke, d details in the tile's colour ---------- */

const DRAWN = {
  pictures: [null,
    { f: 'M4 33C2 20 11 10 24 10s22 10 20 23c-.5 4-6 4-8 0-2-5-6-8-12-8s-10 3-12 8c-2 4-7.5 4-8 0z', d: 'M19 11l2 13M29 11l-2 13M10 17l7 9M38 17l-7 9' },
    { f: 'M13 5l6 5h10l6-5v12c0 4-2 7-5 8.5C35 29 37 36 37 44H13c0-8 1-15 5-18.5-3-1.5-5-4.5-5-8.5z', s: 'M37 42c7-1 7-9 4-13', d: 'M19.5 16v3M28.5 16v3' },
    { f: 'M24 6C12 6 4 14 4 25c3-3 7-3 10 0 3-3 7-3 10 0 3-3 7-3 10 0 3-3 7-3 10 0C44 14 36 6 24 6z', s: 'M24 3v4M24 24v14c0 6 8 6 8 0' },
    { f: 'M24 2l8 8H16zM14 12h20l-4 15H18zM22 27h4v14h-4zM15 41h18v4H15z', d: 'M24 15.5v7' },
    { f: 'M7 18h28v10c0 7-5 11-14 11S7 35 7 28zM4 42h34v3H4z', s: 'M35 21c9-1 9 11 0 11M15 13c-3-3 3-5 0-9M26 13c-3-3 3-5 0-9' },
    { f: 'M22.5 2h3l2 15 3.5 11 8 17h-9c-1-6-3-8-6-8s-5 2-6 8H9l8-17 3.5-11z', d: 'M16 29h16M19 18h10' },
    { f: 'M24 2c5 6 7.5 11 7.5 16 0 4.5-2 7.5-4 11h-7c-2-3.5-4-6.5-4-11C16.5 13 19 8 24 2zM30.5 29c0-8.5 3-14 9-14 4.5 0 7.5 3.5 6.5 8-.8 3.5-4.5 4.8-6.5 2.5-1.5 1.5-2 2.5-2.2 3.5zM17.5 29c0-8.5-3-14-9-14C4 15 1 18.5 2 23c.8 3.5 4.5 4.8 6.5 2.5 1.5 1.5 2 2.5 2.2 3.5zM10 31h28v4.5H10zM21 37.5h6c0 3.5-1 6.5-3 9-2-2.5-3-5.5-3-9zM29 37.5h4.5c.3 2.5 2 4 4.5 3.8-2.5 3.7-8.5 2.2-9-3.8zM19 37.5h-4.5c-.3 2.5-2 4-4.5 3.8 2.5 3.7 8.5 2.2 9-3.8z' },
    { f: 'M23 14C17 9 10 9 4 11v26c6-2 13-2 19 3zM25 14c6-5 13-5 19-3v26c-6-2-13-2-19 3z', d: 'M9 18c3-.5 6 0 9 1.5M9 25c3-.5 6 0 9 1.5M39 18c-3-.5-6 0-9 1.5M39 25c-3-.5-6 0-9 1.5' },
    { f: 'M26 3c9 6 14 15 15 26H26zM22 10v19H9c2-8 6-15 13-19zM4 33h40c-2 7-6 11-12 11H16c-6 0-10-4-12-11z' },
    { f: 'M24 2C14 2 7 9 7 18c0 6 5 11 11 15h12c6-4 11-9 11-15C41 9 34 2 24 2zM18 39h12v7H18z', s: 'M19 34l1 5M29 34l-1 5', d: 'M24 4v27M16 6c-3 8-2 17 3 25M32 6c3 8 2 17-3 25' },
    { f: 'M13 4h22c2 14-1 23-9 25v11c5 .4 8 1.7 8 4H14c0-2.3 3-3.6 8-4V29c-8-2-11-11-9-25z', d: 'M15 15h18' },
    { f: 'M19 10a13.5 13.5 0 100 27 13.5 13.5 0 000-27zM3 43c0-2.5 2-3.5 5-3.500h24c2.5 0 3.5-1.5 3.5-4V21c0-5 8.5-5 8.5 0v13c0 6-3.5 9-9 9z', s: 'M37.5 15l-2-7M42 15l2-7', d: 'M19 24c.5-3 5-2 5 1.5 0 4.5-7 6-9.5 1.5-2.5-5 1-10.5 6-10 4 .5 6.5 3.5 6.5 7.5' }],
  shapes: [null, ...['M24 7a17 17 0 100 34 17 17 0 000-34z', 'M8 8h32v32H8zM17 17v14h14V17z', 'M24 6l19 35H5z', 'M18 6h12v12h12v12H30v12H18V30H6V18h12z', 'M24 4l20 20-20 20L4 24z', 'M6 9l18 12L42 9v30L24 27 6 39z',
    'M24 3l6.5 13.5L45 18.5 34.5 29 37 44l-13-7-13 7 2.5-15L3 18.5l14.5-2z', 'M33 5a20 20 0 100 38 16 16 0 010-38z', 'M24 43L7 26C1 19 5 8 13 8c5 0 9 3 11 7 2-4 6-7 11-7 8 0 12 11 6 18z', 'M6 9h36v11H6zM6 28h36v11H6z',
    'M23 7l19 17-19 17V31H5V17h18z', 'M15 6a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM33 6a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM15 25a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM33 25a8.5 8.5 0 100 17 8.5 8.5 0 000-17z'].map((f) => ({ f }))],
};

/* ---------- drawing ---------- */

const made = new Map();

/** The drawing of symbol v (0 for an empty square) as SVG markup. */
export function art(look, set, v) {
  const id = `${look} ${set} ${v}`;
  if (!made.has(id)) made.set(id, draw(look, set, v));
  return made.get(id);
}

function draw(look, set, v) {
  if (!v) return '';
  const { fg, detail } = LOOKS[look].ink[v];
  if (set === 'numbers') return `<svg viewBox="0 0 48 48" aria-hidden="true"><text x="24" y="37" text-anchor="middle" fill="${fg}"${v > 9 ? ' textLength="40" lengthAdjust="spacingAndGlyphs"' : ''}>${v}</text></svg>`;
  const { f, s, d } = DRAWN[set][v];
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${f ? `<path d="${f}" fill="${fg}" fill-rule="evenodd"/>` : ''}${s ? `<path d="${s}" fill="none" stroke="${fg}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ''}${d ? `<path d="${d}" fill="none" stroke="${detail}" stroke-width="2.5" stroke-linecap="round"/>` : ''}</svg>`;
}

/** A whole tile: its colour with the drawing on it. */
export function tile(look, set, v) {
  return `<span class="tile"${v ? ` style="--tile:${LOOKS[look].ink[v].bg}"` : ''}>${art(look, set, v)}</span>`;
}
