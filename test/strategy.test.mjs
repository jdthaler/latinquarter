// What La stratégie says: the examples, the rules of thumb, the practice and the walk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GROUPS, SIZES, commutes } from '../js/groups.js';
import { FAMILY, LESSON, MATCHES, MISSES, TO, TOUR, UPRIGHT, compare, question, sees, walk } from '../js/lessons.js';
import { LEVELS, groupsOf, make, person } from '../js/maker.js';
import { aside, board, cornerSteps, flip, lineSteps, random } from '../js/puzzle.js';

const range = (n) => [...Array(n).keys()];
const page = fs.readFileSync(new URL('../strategie/index.html', import.meta.url), 'utf8');

/** What two squares see, when it doesn't matter which is in the row. */
const either = (grid, r) => { const [a, b, c] = sees(grid, r); return [c, ...[a, b].sort()].join(); };
/** No repeats, and no two rectangles that agree at three corners only. */
function keeps(n, grid, upright) {
  const seen = new Map();
  return board(n).lines.every((l) => new Set(l.map((i) => grid[i])).size === n) && board(n).rects.every((r) => (upright ? [r] : [r, aside(r)]).every((q) => { const k = q.slice(0, 3).map((i) => grid[i]).join(), v = grid[r[3]]; if (!seen.has(k)) seen.set(k, v); return seen.get(k) === v; }));
}

test('the guided start: each answer follows from what is there, and the words are true', () => {
  const { n, solution, start, steps } = TOUR, grid = [...start];
  assert.ok(keeps(n, solution)); start.forEach((v, i) => assert.ok(!v || v === solution[i]));
  steps.forEach(({ cell, line, from, to, ask }, k) => {
    assert.equal(grid[cell], 0);
    if (line) { assert.equal(line.filter((i) => !grid[i]).join(), String(cell)); assert.equal(lineSteps(n, grid).get(cell).v, solution[cell]); }
    else {
      assert.equal(to[3], cell); assert.ok(from.every((i) => grid[i])); assert.ok(to.slice(0, 3).every((i) => grid[i]));
      assert.deepEqual([...sees(grid, from), grid[from[3]]], [...sees(grid, to), solution[cell]]);
      assert.ok(compare(solution, from, to).fits); assert.equal(flip(from, to), ['', 'across', 'rising'][k - 1]);
      assert.ok(!lineSteps(n, grid).has(cell), 'rows and columns would do');
      // the numbers named are at the corners that match
      const named = [...ask.matchAll(/\b[1-5]\b/g)].map(([v]) => +v), three = new Set(sees(grid, to)); assert.ok(named.length > 2); for (const v of named) assert.ok(three.has(v), `${v} in step ${k + 1}`);
    }
    grid[cell] = solution[cell];
  });
  // the two rectangles of a step never have the same shape, nor are they in each other's way
  const box = (r) => { const x = r.map((i) => i % n), y = r.map((i) => (i / n) | 0); return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]; }, shape = ([x, X, y, Y]) => [X - x, Y - y].sort().join();
  for (const { from, to } of steps.slice(1)) { const a = box(from), b = box(to); assert.notEqual(shape(a), shape(b)); assert.ok(a[1] < b[0] || b[1] < a[0] || a[3] < b[2] || b[3] < a[2]); }
});

test('the examples are what the page calls them', () => {
  const g = LESSON.solution, u = UPRIGHT.solution;
  assert.ok(keeps(6, g)); assert.ok(keeps(6, u, true) && !keeps(6, u));
  assert.deepEqual([...sees(g, TO), g[TO[3]]], [1, 2, 5, 6]);
  for (const [how, from] of Object.entries(MATCHES)) { assert.deepEqual(compare(g, from, TO), { fits: true, how, from }); assert.equal(g[from[3]], 6); }
  for (const [how, from] of Object.entries(MISSES)) { assert.deepEqual(compare(g, from, TO), { fits: false, how, from }); assert.equal(g[from[3]], 4); }
  assert.equal(sees(g, MISSES.moved)[2], 2); assert.deepEqual(sees(g, MISSES.two), [1, 2, 3]);
  // where the captions say the 1 and the 2 are: [row, column] from the 6
  const from6 = (how, v) => { const r = MATCHES[how], i = r.find((x) => g[x] === v), six = r[3]; return [Math.sign(((i / 6) | 0) - ((six / 6) | 0)), Math.sign((i % 6) - (six % 6))]; };
  assert.deepEqual([from6('', 1), from6('across', 1)], [[0, -1], [0, 1]]); assert.deepEqual(from6('down', 2), [1, 0]); assert.equal(from6('falling', 2)[0], 0); assert.equal(from6('falling', 1)[1], 0);
  // the family of pairs
  const pair = ([a, b, c, d]) => [[g[a], g[d]].sort().join(''), [g[b], g[c]].sort().join('')].sort();
  assert.deepEqual(FAMILY.map(pair), [['12', '56'], ['34', '56'], ['12', '34']]); assert.ok(page.includes(`They are all one family, and the ? is ${g[FAMILY[2][3]]}.`));
  // the advanced kind
  assert.deepEqual([...sees(u, UPRIGHT.to), u[UPRIGHT.to[3]]], [1, 2, 5, 6]); assert.deepEqual([...sees(u, UPRIGHT.side), u[UPRIGHT.side[3]]], [2, 1, 5, 4]); assert.equal(compare(u, UPRIGHT.side, UPRIGHT.to, true).how, 'side');
  assert.deepEqual(SIZES.filter((n) => !GROUPS[n].every(commutes)), [6, 8, 10, 12]);
  // the captions on the partners and on the rows that trade
  const under = (a, b, v) => g[b * 6 + g.slice(a * 6, a * 6 + 6).indexOf(v)];
  for (const [v, w] of [[1, 3], [2, 1], [3, 6], [4, 2], [5, 4], [6, 5]]) { assert.equal(under(0, 2, v), w); assert.equal(under(3, 4, v), w); }
  for (const [v, w] of [[1, 5], [5, 1], [2, 6], [6, 2], [3, 4], [4, 3]]) assert.equal(under(0, 1, v), w);
});

test('numbers pair off in families, with one left over at the odd sizes', () => {
  for (const n of SIZES) for (const s of range(3)) {
    const { solution: g } = make(n, 'facile', `families ${s}`), partner = new Map();   // from one diagonal to what goes with each number
    const join = (a, b, c, d) => { const k = [a, d].sort((x, y) => x - y).join(), m = partner.get(k) || partner.set(k, new Map()).get(k); for (const [x, y] of [[a, d], [d, a], [b, c], [c, b]]) { assert.equal(m.get(x) ?? y, y); m.set(x, y); } };
    for (const r of board(n).rects) join(...r.map((i) => g[i]));
    const families = new Set();
    for (const m of partner.values()) { if (m.size === n) { const own = [...m].filter(([x, y]) => x === y).length; if (n % 2) assert.equal(own, 1); families.add([...m].sort(([x], [y]) => x - y).join(' ')); } }
    assert.equal(families.size, n, `${n}`);
  }
});

test('what the page says about the levels', () => {
  const mean = (level) => range(40).reduce((t, s) => t + person(6, make(6, level, `says ${s}`).givens).corners, 0) / 40;
  assert.ok(Math.abs(mean('facile') - 2) < .5, `facile ${mean('facile')}`); assert.ok(Math.abs(mean('difficile') - 6) < .7, `difficile ${mean('difficile')}`);
  for (const level of LEVELS) assert.ok(page.includes(`<b lang="fr">${level[0].toUpperCase()}${level.slice(1)}.</b>`), level);
});

test('partners and rows that trade are so in every grid', () => {
  for (const n of SIZES) for (const s of range(4)) {
    const { solution: g, diagonal } = make(n, s % 2 && groupsOf(n, true).length ? 'moyen' : 'facile', `partners ${s}`, !(s % 2 && groupsOf(n, true).length)), rows = (r, c) => g[r * n + c], columns = (r, c) => g[c * n + r];
    // any way round, two rows and two columns can be partners too
    for (const ways of diagonal ? [[rows], [columns], [rows, columns]] : [[rows], [columns]]) {
      const pairs = new Map();   // for every two lines, what is under what
      for (const at of ways) for (const a of range(n)) for (const b of range(n)) if (a !== b) pairs.set(`${ways.indexOf(at)} ${a} ${b}`, range(n).reduce((m, c) => { m[at(a, c)] = at(b, c); return m; }, []));
      const all = [...pairs.values()];
      for (const p of all) {
        for (const q of all) if (range(n).some((v) => p[v + 1] === q[v + 1])) assert.deepEqual(p, q);
        if (range(n).some((v) => p[p[v + 1]] === v + 1)) assert.ok(range(n).every((v) => p[p[v + 1]] === v + 1));
      }
    }
  }
});

test('every practice question has the answer it says', () => {
  for (const upright of [false, true]) {
    const rnd = random('practice'), kinds = {};
    for (const k of range(500)) {
      const { n, grid, from, to, cell, v, fits, how } = question(k % 15, upright, rnd), steps = [lineSteps(n, grid).get(cell), cornerSteps(n, grid, !upright).get(cell)].filter(Boolean);
      assert.equal(grid[cell], 0); assert.equal(to[3], cell); assert.ok(!from.some((i) => to.includes(i)));
      assert.equal(fits ? sees(grid, from).join() === sees(grid, to).join() : (upright ? sees(grid, from).join() === sees(grid, to).join() : either(grid, from) === either(grid, to)), fits); if (!fits) assert.deepEqual(compare(grid, from, to, upright), { fits, how, from });
      if (fits) { assert.equal(grid[from[3]], v); assert.equal(flip(from, to), how); assert.ok(steps.length); for (const s of steps) assert.equal(s.v, v); } else assert.equal(steps.length, 0, 'something else settles it');
      kinds[how] = (kinds[how] || 0) + 1;
    }
    assert.equal(Object.keys(kinds).length, upright ? 7 : 10); for (const k in kinds) assert.ok(kinds[k] > 8, `${k}: ${kinds[k]}`);
  }
});

test('the puzzle that is solved step by step', () => {
  const { n, givens, solution, steps } = walk(), grid = [...givens], kinds = new Set();
  for (const s of steps) {
    assert.equal(s.v, solution[s.cell]);
    if (s.kind === 'corner') { assert.equal(new Set([...sees(grid, s.to), s.v]).size, 4); assert.ok(compare(grid, s.from, s.to).fits); assert.equal(lineSteps(n, grid).size, 0); }
    kinds.add(s.kind === 'corner' ? `corner ${flip(s.from, s.to) && 'flipped'}` : s.kind); grid[s.cell] = s.v;
  }
  assert.deepEqual([...kinds].sort(), ['corner ', 'corner flipped', 'only', 'place']);
  // from there on it needs no corners
  for (let m; (m = lineSteps(n, grid)).size;) for (const s of m.values()) grid[s.cell] = s.v;
  assert.deepEqual(grid, solution);
});

test('the page has a place for every picture', () => {
  assert.equal((page.match(/id="match-/g) || []).length, Object.keys(MATCHES).length - 1);
  for (const id of ['first', 'easy', 'partners', 'trade', 'family-one', 'family-two', 'family-three', 'upright', 'kinds', 'pairs', 'advanced', 'question', 'answers', 'verdict', 'next', 'walk', 'why', 'step', 'back', 'on', ...Object.keys(MATCHES).filter(Boolean).map((k) => `match-${k}`), ...Object.keys(MISSES).map((k) => `miss-${k}`)]) assert.ok(page.includes(`id="${id}"`), id);
});
