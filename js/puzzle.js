// puzzle.js: making puzzles, solving them as a person would, and hints.
//
// A grid is an array of n×n numbers read row by row: 1 to n, or 0 for an empty
// square. The two rules are that no number repeats in a row or column, and the
// corner rule: whenever two rectangles agree at three corners (the same
// symbols in the same places, or both flipped left-right or up-down), they
// agree at the fourth.

import { GROUPS } from './groups.js';

/* ---------- random numbers that a seed repeats ---------- */

/** A random number generator from any text: the same text, the same numbers. */
export function random(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rnd) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- the board's lines and rectangles ---------- */

const boards = new Map();

/** Rows and columns, and every rectangle [a, b, c, d] with each corner taking
 *  its turn as d: a is opposite d, b is in a's row, c is in a's column. */
export function board(n) {
  if (!boards.has(n)) {
    const r = [...Array(n).keys()];
    const lines = [...r.map((i) => r.map((j) => i * n + j)), ...r.map((i) => r.map((j) => j * n + i))];
    const rects = [];
    for (const y of r) for (const Y of r) if (y !== Y) for (const x of r) for (const X of r) {
      if (x !== X) rects.push([y * n + x, y * n + X, Y * n + x, Y * n + X]);
    }
    boards.set(n, { lines, rects });
  }
  return boards.get(n);
}

/* ---------- solving as a person would ---------- */

/** What each empty square can still be, as bits, by rows and columns alone. */
function candidates(n, grid) {
  const all = (1 << n) - 1, row = new Int32Array(n), col = new Int32Array(n);
  grid.forEach((v, i) => { if (v) { row[(i / n) | 0] |= 1 << (v - 1); col[i % n] |= 1 << (v - 1); } });
  return grid.map((v, i) => (v ? 0 : all & ~row[(i / n) | 0] & ~col[i % n]));
}
const single = (bits) => bits && !(bits & (bits - 1)) ? 32 - Math.clz32(bits) : 0;

/** Every square the rows and columns settle at once: Map square → step. */
function lineSteps(n, grid) {
  const can = candidates(n, grid), found = new Map();
  can.forEach((bits, i) => { const v = single(bits); if (v) found.set(i, { kind: 'only', cell: i, v }); });
  board(n).lines.forEach((line, k) => {
    for (let v = 1; v <= n; v++) {
      const at = line.filter((i) => (can[i] >> (v - 1)) & 1);
      if (at.length === 1 && !found.has(at[0])) {
        found.set(at[0], { kind: 'place', cell: at[0], v, line: k < n ? 'row' : 'column', number: (k % n) + 1 });
      }
    }
  });
  return found;
}

/** Every square the corner rule settles at once: Map square → step. */
function cornerSteps(n, grid) {
  const { rects } = board(n), known = new Int32Array((n + 1) ** 3).fill(-1), found = new Map();
  const key = (r) => (grid[r[0]] * (n + 1) + grid[r[1]]) * (n + 1) + grid[r[2]];
  rects.forEach((r, i) => { if (grid[r[0]] && grid[r[1]] && grid[r[2]] && grid[r[3]]) known[key(r)] = i; });
  for (const r of rects) {
    if (grid[r[3]] || !grid[r[0]] || !grid[r[1]] || !grid[r[2]] || found.has(r[3])) continue;
    const match = known[key(r)];
    if (match >= 0) found.set(r[3], { kind: 'corner', cell: r[3], v: grid[rects[match][3]], from: rects[match], to: r });
  }
  return found;
}

/** Solve by these steps alone. Rows and columns are used up before corners.
 *  Returns the grid as far as it goes, with the rounds it took. */
export function solve(n, givens, { corners = true } = {}) {
  const grid = [...givens];
  let left = grid.filter((v) => !v).length, rounds = 0, cornerCount = 0, narrowest = Infinity;
  while (left) {
    let steps = lineSteps(n, grid);
    const here = steps.size;
    if (corners && !steps.size) { steps = cornerSteps(n, grid); cornerCount += steps.size; }
    if (!steps.size) break;
    narrowest = Math.min(narrowest, here || steps.size);
    rounds++;
    for (const s of steps.values()) { grid[s.cell] = s.v; left--; }
  }
  return { grid, solved: !left, rounds, corners: cornerCount, narrowest };
}

/** A next step for this grid, which must have no mistakes. A corner step
 *  first when there is one: it is the rule worth learning. */
export function hint(n, grid) {
  const pick = (m) => m.values().next().value;
  return pick(cornerSteps(n, grid)) || pick(lineSteps(n, grid)) || null;
}

/* ---------- making a puzzle ---------- */

export const LEVELS = ['easy', 'medium', 'hard'];

/** A puzzle: { n, level, seed, group, givens, solution, rows, cols, symbols }.
 *  The last three say how the group's table was shuffled. It always solves by
 *  the steps above, so it has one solution and never needs a guess. */
export function make(n, level, seed) {
  for (let attempt = 0; ; attempt++) {
    const puzzle = draw(n, level, seed, random(`latin quarter ${n} ${level} ${seed}${attempt ? ` again ${attempt}` : ''}`));
    if (n < 5 || !solve(n, puzzle.givens, { corners: false }).solved) return puzzle;
  }
}

function draw(n, level, seed, rnd) {
  const groups = GROUPS[n], group = groups[Math.floor(rnd() * groups.length)], r = [...Array(n).keys()];
  const rows = shuffle(r, rnd), cols = shuffle(r, rnd), symbols = shuffle(r, rnd).map((v) => v + 1);
  const solution = rows.flatMap((a) => cols.map((b) => symbols[group.table[a][b]]));
  // take away every given that isn't needed…
  const givens = [...solution], order = shuffle(givens.keys(), rnd);
  for (const i of order) {
    const v = givens[i];
    givens[i] = 0;
    if (!solve(n, givens).solved) givens[i] = v;
  }
  // …then put some back for the gentler levels, each where it opens up most,
  // but never so many that rows and columns alone would do: from 5×5 up, every
  // puzzle needs the corner rule. (At 4×4 they always do: every Latin square
  // that small obeys it.)
  const extra = { easy: Math.round(n * 1.1), medium: Math.round(n * 0.5), hard: 0 }[level];
  for (let k = 0; k < extra; k++) {
    const some = shuffle([...givens.keys()].filter((i) => !givens[i]), rnd).slice(0, 8);
    let best = null;
    for (const i of some) {
      const g = [...givens];
      g[i] = solution[i];
      if (n > 4 && solve(n, g, { corners: false }).solved) continue;
      const s = solve(n, g), score = s.rounds * 4 + s.corners - Math.min(s.narrowest, 6);
      if (!best || score < best.score) best = { i, score };
    }
    if (!best) break;
    givens[best.i] = solution[best.i];
  }
  return { n, level, seed: String(seed), group: group.id, givens, solution, rows, cols, symbols };
}

/** Squares that break a rule as the grid stands: repeats in a line, and
 *  rectangles that agree at three corners but not the fourth. */
export function conflicts(n, grid) {
  const bad = new Set(), { lines, rects } = board(n);
  for (const line of lines) {
    const at = {};
    for (const i of line) if (grid[i]) (at[grid[i]] ||= []).push(i);
    for (const same of Object.values(at)) if (same.length > 1) same.forEach((i) => bad.add(i));
  }
  const seen = new Map();
  for (const r of rects) {
    if (!r.every((i) => grid[i])) continue;
    const key = `${grid[r[0]]},${grid[r[1]]},${grid[r[2]]}`, before = seen.get(key);
    if (!before) seen.set(key, r);
    else if (grid[before[3]] !== grid[r[3]]) { bad.add(before[3]); bad.add(r[3]); }
  }
  return bad;
}

/* ---------- the daily puzzle ---------- */

/** Size and level for each day of the week, Sunday first. */
export const WEEK = [[8, 'medium'], [5, 'easy'], [6, 'easy'], [6, 'medium'], [6, 'hard'], [7, 'medium'], [7, 'hard']];

/** A date in the player's own time zone, as 2027-01-01. */
export const dayOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dateOf = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const FIRST_DAY = '2027-01-01';

/** That day's puzzle: the same for everyone. */
export function daily(day) {
  const [n, level] = WEEK[dateOf(day).getDay()];
  return make(n, level, `daily ${day}`);
}
export const numberOf = (day) => Math.round((dateOf(day) - dateOf(FIRST_DAY)) / 864e5) + 1;
