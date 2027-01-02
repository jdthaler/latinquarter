// What La stratégie says: the examples, the rules of thumb, the practice and the walk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GROUPS, SIZES, commutes } from '../js/groups.js';
import { LESSON, MATCHES, MISSES, SIDEWAYS, TO, TURNS, UNDER, compare, question, sees, walk } from '../js/lessons.js';
import { cornerSteps, flip, lineSteps, make, random } from '../js/puzzle.js';

const range = (n) => [...Array(n).keys()];
const page = fs.readFileSync(new URL('../strategie/index.html', import.meta.url), 'utf8');

test('the examples are what the page calls them', () => {
  const g = LESSON.solution;
  assert.deepEqual([...sees(g, TO), g[TO[3]]], [1, 2, 5, 6]);
  for (const [how, from] of Object.entries(MATCHES)) { assert.deepEqual(compare(g, from, TO), { fits: true, how, from }); assert.equal(g[from[3]], 6); }
  for (const [how, from] of Object.entries(MISSES)) { assert.deepEqual(compare(g, from, TO), { fits: false, how, from }); assert.notEqual(g[from[3]], 6); }
  assert.deepEqual(sees(g, MISSES.side), [2, 1, 5]); assert.equal(sees(g, MISSES.moved)[2], 2); assert.deepEqual(sees(g, MISSES.two), [1, 2, 3]);
  const d = SIDEWAYS.solution;
  assert.deepEqual([...sees(d, UNDER), d[UNDER[3]]], [1, 2, 5, 6]);
  for (const [how, [a, b, c, e]] of Object.entries(TURNS)) { assert.equal(compare(d, [a, c, b, e], UNDER).how, 'side'); assert.deepEqual(compare(d, [a, c, b, e], UNDER, true), { fits: true, how, from: [a, b, c, e] }); assert.equal(d[e], 6); }
  // where diagonal flips are safe without the sign
  assert.deepEqual(SIZES.filter((n) => !GROUPS[n].every(commutes)), [6, 8, 10, 12]);
  // the captions on the partners and on the rows that trade
  const under = (a, b, v) => g[b * 6 + g.slice(a * 6, a * 6 + 6).indexOf(v)];
  for (const [v, w] of [[1, 4], [2, 3], [6, 1], [4, 6], [3, 5], [5, 2]]) { assert.equal(under(0, 2, v), w); assert.equal(under(3, 4, v), w); }
  for (const [v, w] of [[1, 3], [3, 1], [5, 6], [6, 5], [2, 4], [4, 2]]) assert.equal(under(0, 1, v), w);
});

test('partners and rows that trade are so in every grid', () => {
  for (const n of SIZES) for (const s of range(4)) {
    const { solution: g } = make(n, 'easy', `partners ${s}`);
    for (const at of [(r, c) => g[r * n + c], (r, c) => g[c * n + r]]) {
      const pairs = new Map();   // for every two lines, what is under what
      for (const a of range(n)) for (const b of range(n)) if (a !== b) pairs.set(`${a} ${b}`, range(n).reduce((m, c) => { m[at(a, c)] = at(b, c); return m; }, []));
      const all = [...pairs.values()];
      for (const p of all) {
        for (const q of all) if (range(n).some((v) => p[v + 1] === q[v + 1])) assert.deepEqual(p, q);
        if (range(n).some((v) => p[p[v + 1]] === v + 1)) assert.ok(range(n).every((v) => p[p[v + 1]] === v + 1));
      }
    }
  }
});

test('every practice question has the answer it says', () => {
  for (const diagonal of [false, true]) {
    const rnd = random('practice'), kinds = {};
    for (const k of range(500)) {
      const { n, grid, from, to, cell, v, fits, how } = question(k % 15, diagonal, rnd), steps = [lineSteps(n, grid).get(cell), cornerSteps(n, grid, diagonal).get(cell)].filter(Boolean);
      assert.equal(grid[cell], 0); assert.equal(to[3], cell); assert.ok(!from.some((i) => to.includes(i)));
      assert.deepEqual(sees(grid, from).join() === sees(grid, to).join(), fits); if (!fits) assert.deepEqual(compare(grid, from, to, diagonal), { fits, how, from });
      if (fits) { assert.equal(grid[from[3]], v); assert.equal(flip(from, to), how); assert.ok(steps.length); for (const s of steps) assert.equal(s.v, v); } else assert.equal(steps.length, 0, 'something else settles it');
      kinds[how] = (kinds[how] || 0) + 1;
    }
    assert.equal(Object.keys(kinds).length, diagonal ? 10 : 7); for (const k in kinds) assert.ok(kinds[k] > 8, `${k}: ${kinds[k]}`);
  }
});

test('the puzzle that is solved step by step', () => {
  const { n, givens, solution, steps } = walk(), grid = [...givens], kinds = new Set();
  for (const s of steps) {
    assert.equal(s.v, solution[s.cell]);
    if (s.kind === 'corner') { assert.equal(new Set([...sees(grid, s.to), s.v]).size, 4); assert.ok(compare(grid, s.from, s.to).fits); }
    kinds.add(s.kind === 'corner' ? `corner ${flip(s.from, s.to) && 'flipped'}` : s.kind); grid[s.cell] = s.v;
  }
  assert.deepEqual([...kinds].sort(), ['corner ', 'corner flipped', 'only', 'place']);
  // from there on it is all squares that only one number fits
  for (let m; (m = lineSteps(n, grid, ['only'])).size;) for (const s of m.values()) grid[s.cell] = s.v;
  assert.deepEqual(grid, solution);
});

test('the page has a place for every picture', () => {
  for (const id of ['first', 'easy', 'partners', 'trade', 'flips', 'question', 'answers', 'verdict', 'next', 'walk', 'why', 'step', 'back', 'on', ...Object.keys(MATCHES).filter(Boolean).map((k) => `match-${k}`), ...Object.keys(MISSES).map((k) => `miss-${k}`), ...Object.keys(TURNS).map((k) => `turn-${k}`)]) assert.ok(page.includes(`id="${id}"`), id);
});
