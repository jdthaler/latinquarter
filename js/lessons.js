// lessons.js: what La stratégie shows, worked out from real grids, without the page.

import { GROUPS, commutes } from './groups.js';
import { aside, board, cornerSteps, flip, hint, lineSteps, make, shuffle } from './puzzle.js';

/** The examples are all from this one grid. */
export const LESSON = make(6, 'easy', 'lesson612');
/** The rectangle with the square to fill, and others to hold it against. The first
 *  four match, each a different way round, and the other three nearly do. */
export const TO = [29, 28, 35, 34];
export const MATCHES = { '': [2, 0, 20, 18], across: [9, 11, 15, 17], down: [22, 21, 4, 3], both: [13, 14, 7, 8] };
export const MISSES = { side: [9, 7, 21, 19], moved: [14, 13, 20, 19], two: [1, 0, 7, 6] };

/** The same for diagonal flips, from a puzzle that has them: each corner of these
 *  rectangles is in the place of the one it matches. */
export const SIDEWAYS = make(6, 'easy', 'turn151', true);
export const UNDER = [4, 5, 10, 11];
export const TURNS = { rising: [13, 19, 15, 21], right: [18, 12, 20, 14] };

/** What a rectangle's last corner sees: the number along its row, the one along its
 *  column and the one diagonally across. Two corners that see the same are the same. */
export const sees = (grid, [d, c, r]) => [grid[r], grid[c], grid[d]];
const same = (a, b) => a.every((x, i) => x === b[i]);

/** In which way `from` fails to match `to`, or how it has to be flipped if it does, and
 *  then with its corners in the places of those they match. */
export function compare(grid, from, to, diagonal = false) {
  const a = sees(grid, from), b = sees(grid, to), turned = same([a[1], a[0], a[2]], b);
  if (same(a, b)) return { fits: true, how: flip(from, to), from };
  if (turned && diagonal) return { fits: true, how: flip(aside(from), to), from: aside(from) };
  return { fits: false, how: turned ? 'side' : same([...a].sort(), [...b].sort()) ? 'moved' : 'two', from };
}

/* ---------- practice ---------- */

/** A question: a grid with little in it and one square to fill, or to leave. `from` is
 *  the rectangle to hold against it, which fits or only nearly, and `more` is how many
 *  other numbers are there. With a near miss nothing else settles the square either. */
export function question(more = 0, diagonal = false, rnd = Math.random) {
  const near = diagonal ? ['moved', 'two'] : ['side', 'moved', 'two'], wanted = ['', 'across', 'down', 'both', ...(diagonal ? ['rising', 'falling', 'right', 'left', ...near] : []), ...near];
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  for (;;) {
    const n = pick([5, 6, 6]), { table } = pick(diagonal ? GROUPS[n].filter(commutes) : GROUPS[n]), r = [...Array(n).keys()], rows = shuffle(r, rnd), cols = shuffle(r, rnd), symbols = shuffle(r, rnd);
    const solution = rows.flatMap((a) => cols.map((b) => symbols[table[a][b]] + 1)), want = pick(wanted), { rects } = board(n);
    const to = pick(rects), cell = to[3], apart = (from) => !from.some((i) => to.includes(i));
    if (new Set([...sees(solution, to), solution[cell]]).size < 4) continue;
    const ones = rects.map((r) => compare(solution, r, to, diagonal)).filter(({ fits, how, from }) => {
      if (!apart(from)) return false;
      const [a, b] = [sees(solution, from), sees(solution, to)];
      return how === want && (fits || (solution[from[3]] !== solution[cell] && (how !== 'two' || a.filter((x, i) => x === b[i]).length === 2)));
    });
    if (!ones.length) continue;
    const { from, fits } = pick(ones), grid = solution.map((v, i) => (i !== cell && (from.includes(i) || to.includes(i)) ? v : 0));
    const settled = () => lineSteps(n, grid).has(cell) || cornerSteps(n, grid, diagonal).has(cell);
    if (!fits && settled()) continue;
    for (const i of shuffle([...grid.keys()].filter((i) => !grid[i] && i !== cell), rnd).slice(0, more)) { grid[i] = solution[i]; if (!fits && settled()) grid[i] = 0; }
    return { n, grid, from, to, cell, v: solution[cell], fits, how: want, diagonal };
  }
}

/* ---------- one puzzle, step by step ---------- */

/** A small puzzle and its steps, the easy rules first, up to the last that needs a
 *  corner. After that it is all easy. */
export function walk() {
  const puzzle = make(5, 'hard', 'walk455'), { n } = puzzle, grid = [...puzzle.givens], steps = [];
  for (let s; (s = lineSteps(n, grid).values().next().value || hint(n, grid));) { steps.push(s); grid[s.cell] = s.v; }
  return { ...puzzle, steps: steps.slice(0, steps.findLastIndex((s) => s.kind === 'corner') + 1) };
}
