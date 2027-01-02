// mistakes.js: what the magnifying glass can point out.

import { repeats, brokenCorners } from './puzzle.js';

/** The kinds of mistake. Each has a 4×4 picture, where a minus is a square that
 *  is pointed out. */
export const KINDS = {
  repeat: {
    name: 'Repeats', about: 'The same number twice in a row or column.',
    picture: [0, 0, 0, 0, -2, 0, 3, -2, 0, 0, 0, 0, 0, 1, 0, 0],
  },
  corner: {
    name: 'Broken corners', about: 'Two rectangles agree at three corners, but not at the fourth.',
    picture: [1, 2, 0, 0, 3, -4, 0, 0, 0, 0, 1, 2, 0, 0, 3, -1],
  },
  answer: {
    name: 'Wrong numbers', about: 'Not the number that belongs there, even if no rule is broken yet.',
    picture: [0, 1, 0, 0, 0, 0, 0, 2, -3, 0, 0, 0, 0, 0, 4, 0],
  },
};

/** The squares of `grid` with a mistake of these kinds. The robot's squares are
 *  never wrong themselves, only because of one of the player's. */
export function mistakes({ n, solution, diagonal }, grid, kinds, robots) {
  const bad = new Set();
  if (kinds.includes('repeat')) for (const i of repeats(n, grid)) bad.add(i);
  if (kinds.includes('corner')) for (const i of brokenCorners(n, grid, diagonal)) bad.add(i);
  if (kinds.includes('answer')) grid.forEach((v, i) => { if (v && v !== solution[i] && !robots.has(i)) bad.add(i); });
  return bad;
}
