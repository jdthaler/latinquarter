// lessons.js: what the guided start and La stratégie show, without the page. The grids
// are written out, and a test holds the words of both to them.

import { aside, board, cornerSteps, flip, hint, lineSteps, shuffle } from './puzzle.js';
import { groupsOf, make } from './maker.js';

const numbers = (text) => [...text.replace(/\D/g, '')].map(Number);

/* ---------- the guided start ---------- */

/** Four squares of one grid. In each step `from` is the rectangle to hold against `to`,
 *  each of its corners in the place of the one it matches. The two never have the same
 *  shape, so that nobody takes the shape for part of the rule. */
export const TOUR = {
  n: 5,
  solution: numbers('25314 42153 13245 34521 51432'),
  start: numbers('00300 42003 00005 34021 51000'),
  steps: [
    { cell: 17, line: [15, 16, 17, 18, 19], ask: 'Every row and every column has each number from 1 to 5 once. This row has one to go. What is the <b>?</b>', no: 'Look along the row. That number is already there.', yes: 'That is the first rule: no repeats.' },
    { cell: 4, from: [20, 21, 15, 16], to: [17, 19, 2, 4], ask: 'Now the second rule. One rectangle is small and one is tall, but three corners match: 3, 5 and 1. So the fourth does too. What is the <b>?</b>', no: 'Look at the same corner of the orange rectangle.', yes: 'That is the fourth corner. A rectangle can be any size and any shape, anywhere in the grid. Only its corners count.' },
    { cell: 10, from: [15, 16, 20, 21], to: [9, 5, 14, 10], ask: 'It still works when a rectangle is flipped. This long one has its 3, 4 and 5 the other way round, left to right. What is the <b>?</b>', no: 'Flip the orange rectangle in your mind, so that its 3, 4 and 5 are where they are in the blue one.', yes: 'In both rectangles 3 is at one end of a diagonal, and so 1 is at the other.' },
    { cell: 13, from: [21, 6, 20, 5], to: [19, 18, 14, 13], ask: 'And when it is on its side. In both of these, 2 and 5 are across from each other, and 1 is at another corner. What is across from the 1?', no: 'Look at what is across from the 1 in the orange rectangle.', yes: 'That is the quickest way to check: what is across stays across, whatever the shape and however you turn it.' },
  ],
  end: '<b>That is all there is to it.</b> Every puzzle can be solved with these two rules, and you never have to guess.',
};

/* ---------- the examples ---------- */

/** They are all from this one grid. */
export const LESSON = { n: 6, solution: numbers('523461 164325 416253 352614 641532 235146') };
/** The rectangle with the square to fill, and others to hold against it, each corner in
 *  the place of the one it matches. They match, each a different way round, but for the
 *  last two, which nearly do. */
export const TO = [0, 1, 6, 7];
export const MATCHES = { '': [27, 29, 33, 35], across: [16, 15, 22, 21], down: [19, 20, 13, 14], both: [32, 30, 26, 24], falling: [27, 15, 26, 14], right: [32, 20, 33, 21] };
export const MISSES = { moved: [20, 19, 26, 25], two: [28, 29, 22, 23] };
/** A family of pairs: 5 and 6 are across from each other in the first two of these, and
 *  so what is across in the one goes with what is across in the other, as in the third. */
export const FAMILY = [[1, 0, 7, 6], [9, 11, 21, 23], [5, 17, 3, 15]];

/** For the advanced kind: a grid in which a rectangle on its side says nothing. */
export const UPRIGHT = { n: 6, solution: numbers('235614 416532 352146 641253 164325 523461'), to: [29, 28, 35, 34], side: [9, 7, 21, 19] };

/** What a rectangle's last corner sees: the number along its row, the one along its
 *  column and the one across from it. Two corners that see the same are the same, and
 *  but for the advanced kind the first two can change places. */
export const sees = (grid, [d, c, r]) => [grid[r], grid[c], grid[d]];
const same = (a, b) => a.every((x, i) => x === b[i]);

/** In which way `from` fails to match `to`, or how it has to be flipped if it does, and
 *  then with its corners in the places of those they match. */
export function compare(grid, from, to, upright = false) {
  const a = sees(grid, from), b = sees(grid, to), turned = same([a[1], a[0], a[2]], b);
  if (same(a, b)) return { fits: true, how: flip(from, to), from };
  if (turned && !upright) return { fits: true, how: flip(aside(from), to), from: aside(from) };
  return { fits: false, how: turned ? 'side' : same([...a].sort(), [...b].sort()) ? 'moved' : 'two', from };
}

/* ---------- practice ---------- */

/** A question: a grid with little in it and one square to fill, or to leave. `from` is
 *  the rectangle to hold against it, which fits or only nearly, and `more` is how many
 *  other numbers are there. With a near miss nothing else settles the square either. */
export function question(more = 0, upright = false, rnd = Math.random) {
  const near = upright ? ['side', 'moved', 'two'] : ['moved', 'two'], wanted = ['', 'across', 'down', 'both', ...(upright ? [] : ['rising', 'falling', 'right', 'left', ...near]), ...near];
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  for (;;) {
    const n = upright ? 6 : pick([5, 6, 6]), { table } = pick(groupsOf(n, upright)), r = [...Array(n).keys()], rows = shuffle(r, rnd), cols = shuffle(r, rnd), symbols = shuffle(r, rnd);
    const solution = rows.flatMap((a) => cols.map((b) => symbols[table[a][b]] + 1)), want = pick(wanted), { rects } = board(n);
    const to = pick(rects), cell = to[3], apart = (from) => !from.some((i) => to.includes(i));
    if (new Set([...sees(solution, to), solution[cell]]).size < 4) continue;
    const ones = rects.map((r) => compare(solution, r, to, upright)).filter(({ fits, how, from }) => {
      if (!apart(from)) return false;
      const a = sees(solution, from), b = sees(solution, to), two = (x) => x.filter((v, i) => v === b[i]).length === 2;
      return how === want && (fits || (solution[from[3]] !== solution[cell] && (how !== 'two' || two(a) || (!upright && two([a[1], a[0], a[2]])))));
    });
    if (!ones.length) continue;
    const { from, fits } = pick(ones), grid = solution.map((v, i) => (i !== cell && (from.includes(i) || to.includes(i)) ? v : 0));
    const settled = () => lineSteps(n, grid).has(cell) || cornerSteps(n, grid, !upright).has(cell);
    if (!fits && settled()) continue;
    for (const i of shuffle([...grid.keys()].filter((i) => !grid[i] && i !== cell), rnd).slice(0, more)) { grid[i] = solution[i]; if (!fits && settled()) grid[i] = 0; }
    return { n, grid, from, to, cell, v: solution[cell], fits, how: want, upright };
  }
}

/* ---------- one puzzle, step by step ---------- */

/** A small puzzle and its steps, the easy ones first, up to the last that needs a
 *  corner. After that it is all easy. */
export function walk(puzzle = make(5, 'moyen', 'walk403')) {
  const { n } = puzzle, grid = [...puzzle.givens], steps = [];
  for (let s; (s = hint(n, grid));) { steps.push(s); grid[s.cell] = s.v; }
  return { ...puzzle, steps: steps.slice(0, steps.findLastIndex((s) => s.kind === 'corner') + 1) };
}
