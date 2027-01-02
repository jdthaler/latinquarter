// maker.js: how puzzles are made, and their names. A level says what a person has to do,
// and not how many numbers are given, so that it means the same at every size:
//
//   facile      every matching rectangle is the same way round
//   moyen       one or more has to be flipped or turned (at 12×12 now and then none), and where you are stuck at least
//               one empty square in 8 can be filled in
//   difficile   more of them, one of them on its side where that is allowed, and one
//               empty square in 16
//   diabolique  as few numbers as there can be
//
// A puzzle is drawn from its name, so any change to how this uses random numbers changes
// every shared link and saved game. A test holds some of them fixed.

import { board, lineSteps, random, shuffle } from './puzzle.js';
import { GROUPS, SIZES, commutes, groupById } from './groups.js';

/* `most` is the hardest match it may take: 0 is the same way round, and then as RANK and
   `side` below. `corners` is how many fourth corners it may take, as a share of the
   squares, `one in` how far apart those are, and `flips` and `sides` how many at least
   have to be flipped, and laid on their side. */
const ASKS = {
  facile: { most: 0, corners: [0.03, 1 / 16], oneIn: 4, flips: 0, sides: 0 },
  moyen: { most: 4, corners: [0.08, 1 / 6], oneIn: 8, flips: 1, sides: 0 },
  difficile: { most: 4, corners: [0.14, 2 / 7], oneIn: 16, flips: 2, sides: 1 },
  diabolique: { most: 4, corners: [0.17, 1], oneIn: Infinity, flips: 2, sides: 1 },
};
const MORE = 0.35;   // by how much the limit on corners grows with each size from 10×10, where flips are rarer
export const LEVELS = Object.keys(ASKS);

/* A rectangle's way round is two bits: is its second corner right of its first, and its
   third below it? Two that differ by these bits are the same, flipped across, flipped
   down, or both. On its side the second and third corners change places: then it is
   flipped along a diagonal, or has made a quarter turn. */
const RANK = [0, 1, 1, 2];
const side = (from, to) => (((from >> 1) & 1) === (to & 1) === ((from & 1) === ((to >> 1) & 1)) ? 3 : 4);

/** Solve as a person would: every square that rows and columns settle, and only when
 *  there is none a fourth corner, one at a time and the easiest to see first. Returns
 *  null if that isn't enough, or takes more than `ask` allows, and otherwise how many
 *  corners it took, how many of those had to be flipped and how many laid on their side,
 *  how rare they were at the rarest (one empty square in `oneIn`), and `effort`, the sum
 *  of that over them all. It keeps track of the rectangles as squares fill up, which is
 *  many times faster than looking through them all again each time. */
export function person(n, givens, { most = 4, sideways = true, corners = Infinity, oneIn = Infinity } = {}) {
  const m = n + 1, grid = new Array(n * n).fill(0), known = new Uint8Array(m ** 3 * 4), waiting = new Map(), here = new Map(), hardest = sideways ? most : Math.min(most, 2);
  let left = n * n;
  const settle = (cell, v, rank) => { if (rank <= hardest && !(here.get(cell)?.[1] <= rank)) here.set(cell, [v, rank]); };
  // the corner d of a b c is empty: is there a whole rectangle like it?
  const look = (a, b, c, d, way) => {
    const va = grid[a], vb = grid[b], vc = grid[c], k = ((va * m + vb) * m + vc) * 4;
    for (let w = 0; w < 4; w++) if (known[k + w]) settle(d, known[k + w], RANK[way ^ w]);
    if (hardest > 2) { const q = ((va * m + vc) * m + vb) * 4; for (let w = 0; w < 4; w++) if (known[q + w]) settle(d, known[q + w], side(w, way)); }
    if (waiting.has(k)) waiting.get(k).push(d, way); else waiting.set(k, [d, way]);
  };
  // a b c d is whole: is there one like it that waits for its d?
  const learn = (a, b, c, d, way) => {
    const va = grid[a], vb = grid[b], vc = grid[c], v = grid[d], k = ((va * m + vb) * m + vc) * 4;
    if (known[k + way]) return;
    known[k + way] = v;
    const same = waiting.get(k), turned = hardest > 2 && waiting.get(((va * m + vc) * m + vb) * 4);
    if (same) for (let i = 0; i < same.length; i += 2) if (!grid[same[i]]) settle(same[i], v, RANK[way ^ same[i + 1]]);
    if (turned) for (let i = 0; i < turned.length; i += 2) if (!grid[turned[i]]) settle(turned[i], v, side(way, turned[i + 1]));
  };
  const fill = (i, v) => {
    grid[i] = v; left--; here.delete(i);
    const y = (i / n) | 0, x = i % n;
    for (let X = 0; X < n; X++) for (let Y = 0; Y < n; Y++) {
      if (X === x || Y === y) continue;
      const b = y * n + X, c = Y * n + x, d = Y * n + X, empty = !grid[b] + !grid[c] + !grid[d], way = (x < X) + (y < Y) * 2;
      if (empty === 0) { learn(i, b, c, d, way); learn(b, i, d, c, way ^ 1); learn(c, d, i, b, way ^ 2); learn(d, c, b, i, way ^ 3); }
      else if (empty === 1) { if (!grid[d]) look(i, b, c, d, way); else if (!grid[c]) look(b, i, d, c, way ^ 1); else look(c, d, i, b, way ^ 2); }
    }
  };
  // as far as rows and columns go by themselves, the rectangles don't matter yet
  const start = [...givens];
  for (let easy; (easy = lineSteps(n, start)).size;) for (const s of easy.values()) start[s.cell] = s.v;
  if (start.includes(0)) start.forEach((v, i) => { if (v) fill(i, v); }); else left = 0;
  const took = { corners: 0, flips: 0, sides: 0, oneIn: 0, effort: 0 };
  while (left) {
    const easy = lineSteps(n, grid);
    if (easy.size) { for (const s of easy.values()) fill(s.cell, s.v); continue; }
    if (!here.size) return null;
    const rare = left / here.size;
    took.corners++; took.oneIn = Math.max(took.oneIn, rare); took.effort += rare;
    if (took.corners > corners || took.oneIn > oneIn) return null;
    let cell = -1, rank = 9, v = 0;
    for (const [i, [w, r]] of here) if (r < rank || (r === rank && i < cell)) { cell = i; rank = r; v = w; }
    took.flips += rank > 0; took.sides += rank > 2;
    fill(cell, v);
  }
  return took;
}

/** The groups a kind of puzzle hides: those in which the order of a product doesn't
 *  matter, where a rectangle can be turned any way, or those in which it does. */
export const groupsOf = (n, upright) => GROUPS[n].filter((g) => commutes(g) !== upright);

/** A puzzle: { n, level, seed, diagonal, group, givens, solution, rows, cols, symbols }.
 *  With `diagonal` a rectangle can be any way round, and without it is of the advanced
 *  kind. The last three say how the group's table was shuffled. It always solves by the
 *  steps in puzzle.js, so it has one solution and never needs a guess. */
export function make(n, level, seed, diagonal = true) {
  const ask = ASKS[level], squares = n * n, upright = !diagonal;
  // small grids have less room: 5×5 takes two or three corners at the most, and 6×6 about six
  const least = n < 5 ? 0 : Math.min(n === 5 ? (level === 'facile' ? 1 : 2) : n === 6 ? 5 : Infinity, Math.max(1, Math.round(ask.corners[0] * squares)));
  const limits = { most: ask.most, sideways: diagonal, corners: Math.max(1, Math.round(ask.corners[1] * squares * (n > 9 && ask.flips ? 1 + (n - 9) * MORE : 1))), oneIn: ask.oneIn };
  const flips = n < 5 ? 0 : n === 5 ? Math.min(1, ask.flips) : ask.flips, sides = upright || n < 6 ? 0 : ask.sides;
  let nearest = null;
  for (let attempt = 0; attempt < (n > 10 ? 5 : 12); attempt++) {
    const rnd = random(`latin quarter 2 ${upright ? 'upright ' : ''}${n} ${level} ${seed} ${attempt}`), groups = groupsOf(n, upright), group = groups[Math.floor(rnd() * groups.length)], r = [...Array(n).keys()];
    const rows = shuffle(r, rnd), cols = shuffle(r, rnd), symbols = shuffle(r, rnd).map((v) => v + 1), solution = rows.flatMap((a) => cols.map((b) => symbols[group.table[a][b]]));
    // take away every number that it can do without and still be of its level
    const givens = [...solution];
    let took = person(n, givens, limits);
    for (const i of shuffle(givens.keys(), rnd)) {
      givens[i] = 0;
      const now = person(n, givens, limits);
      if (now) took = now; else givens[i] = solution[i];
    }
    const short = Math.max(0, least - took.corners) + 3 * Math.max(0, flips - took.flips) + 3 * Math.max(0, sides - took.sides);
    // the hardest level at the smallest sizes is the hardest of them all
    const last = level === 'diabolique' && n < 7;
    if (!nearest || short < nearest.short || (last && short === nearest.short && took.effort > nearest.effort)) nearest = { short, effort: took.effort, puzzle: { n, level, seed: String(seed), diagonal, group: group.id, givens, solution, rows, cols, symbols } };
    if (!short && !last) break;
  }
  return nearest.puzzle;
}

/** How to unshuffle a solved grid back into its group's table: where every row goes,
 *  where every column goes, and what every number stands for, by number. */
export function unshuffle({ n, group, rows, cols, symbols }) {
  const { names } = groupById(n, group), stands = [''];
  symbols.forEach((v, k) => { stands[v] = names[k]; });
  return { rows, cols, stands };
}

/** A puzzle from its name, such as 7-moyen-abc, which is also its address after the #,
 *  or null. With a u, as in 8u-moyen-abc, it is of the advanced kind, which only some
 *  sizes have. */
export function parse(name) {
  const [, n, upright, level, seed] = /^(\d+)(u?)-([a-z]+)-([a-z0-9]{1,16})$/.exec(name) || [];
  if (!SIZES.includes(+n) || !LEVELS.includes(level) || !groupsOf(+n, !!upright).length) return null;
  return { n: +n, level, seed, diagonal: !upright };
}
export const fresh = (n, level, diagonal = true) => `${n}${diagonal ? '' : 'u'}-${level}-${Math.floor(Math.random() * 36 ** 6).toString(36)}`;
