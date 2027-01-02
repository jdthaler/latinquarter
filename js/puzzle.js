// puzzle.js: a puzzle from its name, the steps that solve it, and hints. The puzzles that
// were made before 0.10 are made here too; maker.js makes the others.
//
// A grid is an array of n×n numbers read row by row: 1 to n, or 0 for an empty
// square. The two rules are that no number repeats in a row or column, and the
// corner rule: whenever two rectangles agree at three corners, they agree at the
// fourth. A rectangle can be any way round, flipped or turned on its side. In the
// advanced kind of puzzle it can only be flipped left-right or up-down, and there a
// puzzle's `diagonal` is false.

import { GROUPS, SIZES, groupById, commutes } from './groups.js';
import { LEVELS, draw as drawNew, groupsOf } from './maker.js';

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

/** Every square the rows and columns settle at once: Map square → step. `kinds`
 *  can leave out a kind of step. */
export function lineSteps(n, grid, kinds = ['only', 'place']) {
  const can = candidates(n, grid), found = new Map();
  if (kinds.includes('only')) can.forEach((bits, i) => { const v = single(bits); if (v) found.set(i, { kind: 'only', cell: i, v }); });
  if (kinds.includes('place')) board(n).lines.forEach((line, k) => {
    for (let v = 1; v <= n; v++) {
      const at = line.filter((i) => (can[i] >> (v - 1)) & 1);
      if (at.length === 1 && !found.has(at[0])) {
        found.set(at[0], { kind: 'place', cell: at[0], v, line: k < n ? 'row' : 'column', number: (k % n) + 1 });
      }
    }
  });
  return found;
}

/** A rectangle as it is when it is flipped along a diagonal: its second and third
 *  corners change places. */
export const aside = ([a, b, c, d]) => [a, c, b, d];

/** Every square the corner rule settles at once: Map square → step. In a step each
 *  corner of `from` has the number of the same one in `to`. With `diagonal`, the
 *  rectangles can be flipped along a diagonal too. */
export function cornerSteps(n, grid, diagonal = false) {
  const { rects } = board(n), known = new Int32Array((n + 1) ** 3).fill(-1), found = new Map();
  const key = (a, b, c) => (grid[a] * (n + 1) + grid[b]) * (n + 1) + grid[c];
  rects.forEach((r, i) => { if (grid[r[0]] && grid[r[1]] && grid[r[2]] && grid[r[3]]) known[key(r[0], r[1], r[2])] = i; });
  for (const r of rects) {
    if (grid[r[3]] || !grid[r[0]] || !grid[r[1]] || !grid[r[2]] || found.has(r[3])) continue;
    const match = known[key(r[0], r[1], r[2])], other = match < 0 && diagonal ? known[key(r[0], r[2], r[1])] : -1;
    if (match >= 0 || other >= 0) { const from = match >= 0 ? rects[match] : aside(rects[other]); found.set(r[3], { kind: 'corner', cell: r[3], v: grid[from[3]], from, to: r }); }
  }
  return found;
}

/** Solve by these steps alone. Rows and columns are used up before corners.
 *  Returns the grid as far as it goes, with the rounds it took. */
export function solve(n, givens, { corners = true, diagonal = false } = {}) {
  const grid = [...givens];
  let left = grid.filter((v) => !v).length, rounds = 0, cornerCount = 0, narrowest = Infinity;
  while (left) {
    let steps = lineSteps(n, grid);
    const here = steps.size;
    if (corners && !steps.size) { steps = cornerSteps(n, grid, diagonal); cornerCount += steps.size; }
    if (!steps.size) break;
    narrowest = Math.min(narrowest, here || steps.size);
    rounds++;
    for (const s of steps.values()) { grid[s.cell] = s.v; left--; }
  }
  return { grid, solved: !left, rounds, corners: cornerCount, narrowest };
}

/** How one rectangle has to be flipped to match another: 'across' is left to
 *  right, 'down' is top to bottom, and '' is not at all. Along a diagonal, it is
 *  'rising' or 'falling' for the corners that change places, and with another flip
 *  as well 'right' or 'left', for a quarter turn. */
export function flip(from, to) {
  // the second corner is in the first one's row, unless the rectangle is on its side
  if (Math.abs(from[1] - from[0]) < Math.abs(from[2] - from[0])) {
    const across = from[0] < from[1] !== to[0] < to[1], down = from[0] < from[2] !== to[0] < to[2];
    return across && down ? 'both' : across ? 'across' : down ? 'down' : '';
  }
  const x = from[0] < from[1] === to[0] < to[1], y = from[0] < from[2] === to[0] < to[2];
  return x && y ? 'rising' : x ? 'left' : y ? 'right' : 'falling';
}

/** The corner step that is easiest to see: two rectangles the same way round
 *  before a flipped pair, then apart before sharing a square, then small ones. */
function cornerHint(n, grid, diagonal) {
  const { rects } = board(n), whole = new Map();
  const key = (r) => `${grid[r[0]]} ${grid[r[1]]} ${grid[r[2]]}`;
  for (const r of rects) if (r.every((i) => grid[i])) { const k = key(r); if (whole.has(k)) whole.get(k).push(r); else whole.set(k, [r]); }
  const size = (r) => Math.abs(r[1] - r[0]) + Math.abs(r[2] - r[0]) / n;
  let best = null, least = Infinity;
  for (const to of rects) {
    if (grid[to[3]] || !grid[to[0]] || !grid[to[1]] || !grid[to[2]]) continue;
    for (const from of [...whole.get(key(to)) || [], ...(diagonal && whole.get(key(aside(to))) || []).map(aside)]) {
      const cost = { '': 0, across: 1, down: 1, both: 2, rising: 3, falling: 3, left: 4, right: 4 }[flip(from, to)] * 1000 + from.some((i) => to.includes(i)) * 100 + size(from) + size(to);
      if (cost < least) { least = cost; best = { kind: 'corner', cell: to[3], v: grid[from[3]], from, to, flipped: flip(from, to) }; }
    }
  }
  return best;
}

/** The easy square that is easiest to see: where the fewest others have to be ruled out. */
function lineHint(n, grid) {
  const { lines } = board(n), empty = lines.map((l) => l.filter((i) => !grid[i]).length);
  let best = null, least = Infinity;
  for (const s of lineSteps(n, grid).values()) {
    const row = empty[(s.cell / n) | 0], column = empty[n + (s.cell % n)], cost = s.kind === 'only' ? Math.min(row, column) * 2 - (row === 1 || column === 1) : empty[(s.line === 'row' ? 0 : n) + s.number - 1] * 2 - 1;
    if (cost < least) { least = cost; best = s; }
  }
  return best;
}

/** The easiest next step for this grid, which must have no mistakes. A fourth corner
 *  is only one when rows and columns have nothing more to say. */
export function hint(n, grid, diagonal = false) {
  return lineHint(n, grid) || cornerHint(n, grid, diagonal);
}

/* ---------- making a puzzle ---------- */

/** What the levels were called before 0.10. Puzzles with these names are made as they
 *  were then, from any group, unless they have a d. */
export const OLD_LEVELS = ['easy', 'medium', 'hard'];

/** A puzzle: { n, level, seed, diagonal, group, givens, solution, rows, cols, symbols }.
 *  The last three say how the group's table was shuffled. It always solves by
 *  the steps above, so it has one solution and never needs a guess. A `diagonal`
 *  puzzle hides a group in which the order of a product doesn't matter, so that
 *  rectangles can be flipped along a diagonal too, and needs that. */
export function make(n, level, seed, diagonal = LEVELS.includes(level)) {
  if (LEVELS.includes(level)) return drawNew(n, level, seed, !diagonal);
  for (let attempt = 0; ; attempt++) {
    const puzzle = draw(n, level, seed, random(`latin quarter ${diagonal ? 'diagonal ' : ''}${n} ${level} ${seed}${attempt ? ` again ${attempt}` : ''}`), diagonal);
    if (n < 5 || !solve(n, puzzle.givens, diagonal ? {} : { corners: false }).solved) return puzzle;
  }
}

function draw(n, level, seed, rnd, diagonal) {
  const without = (g) => solve(n, g, diagonal ? {} : { corners: false }).solved;   // is it too easy to need its rule?
  const groups = diagonal ? GROUPS[n].filter(commutes) : GROUPS[n], group = groups[Math.floor(rnd() * groups.length)], r = [...Array(n).keys()];
  const rows = shuffle(r, rnd), cols = shuffle(r, rnd), symbols = shuffle(r, rnd).map((v) => v + 1);
  const solution = rows.flatMap((a) => cols.map((b) => symbols[group.table[a][b]]));
  // take away every given that isn't needed…
  const givens = [...solution], order = shuffle(givens.keys(), rnd);
  for (const i of order) {
    const v = givens[i];
    givens[i] = 0;
    if (!solve(n, givens, { diagonal }).solved) givens[i] = v;
  }
  // …then put some back for the gentler levels, each where it opens up most,
  // but never so many that rows and columns alone would do: from 5×5 up, every
  // puzzle needs the corner rule. (At 3×3 and 4×4 they always do: every Latin
  // square that small obeys it.)
  const extra = { easy: Math.round(n * 1.1), medium: Math.round(n * 0.5), hard: 0 }[level];
  for (let k = 0; k < extra; k++) {
    const some = shuffle([...givens.keys()].filter((i) => !givens[i]), rnd).slice(0, 8);
    let best = null;
    for (const i of some) {
      const g = [...givens];
      g[i] = solution[i];
      if (n > 4 && without(g)) continue;
      const s = solve(n, g, { diagonal }), score = s.rounds * 4 + s.corners - Math.min(s.narrowest, 6);
      if (!best || score < best.score) best = { i, score };
    }
    if (!best) break;
    givens[best.i] = solution[best.i];
  }
  return { n, level, seed: String(seed), diagonal, group: group.id, givens, solution, rows, cols, symbols };
}

/** How to unshuffle a solved grid back into its group's table: where every row goes,
 *  where every column goes, and what every number stands for, by number. */
export function unshuffle({ n, group, rows, cols, symbols }) {
  const { names } = groupById(n, group), stands = [''];
  symbols.forEach((v, k) => { stands[v] = names[k]; });
  return { rows, cols, stands };
}

/* ---------- a puzzle's name ---------- */

/** A name such as 7-moyen-abc, which is also its address after the #, or null. With a u,
 *  as in 8u-moyen-abc, it is of the advanced kind, which only some sizes have. The older
 *  names are 7-hard-abc, where you can't count on a rectangle on its side, and 7d-hard-abc. */
export function parse(name) {
  const old = /^(\d+)(d?)-(easy|medium|hard)-([a-z0-9]{1,16})$/.exec(name), m = old || /^(\d+)(u?)-(facile|moyen|difficile|diabolique)-([a-z0-9]{1,16})$/.exec(name);
  if (!m || !SIZES.includes(+m[1]) || (!old && !groupsOf(+m[1], !!m[2]).length)) return null;
  return { n: +m[1], level: m[3], seed: m[4], diagonal: old ? !!m[2] : !m[2] };
}
export const fresh = (n, level, diagonal = true) => `${n}${diagonal ? '' : 'u'}-${level}-${Math.floor(Math.random() * 36 ** 6).toString(36)}`;
