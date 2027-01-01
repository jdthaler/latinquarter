// The groups, the generator, the hints and the names of puzzles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, SIZES, groupById } from '../js/groups.js';
import { make, solve, hint, conflicts, board, parse, fresh, LEVELS } from '../js/puzzle.js';

const range = (n) => [...Array(n).keys()];

test('every table is a group, and no two of a size are the same one', () => {
  const count = { 3: 1, 4: 2, 5: 1, 6: 2, 7: 1, 8: 5, 9: 2, 10: 2, 11: 1, 12: 5 };   // how many groups there are
  for (const [n, groups] of Object.entries(GROUPS)) {
    assert.equal(groups.length, count[n], `groups of size ${n}`);
    const kinds = groups.map(({ id, table: t }) => {
      const r = range(+n);
      for (const a of r) {
        assert.equal(t[0][a], a, id); assert.equal(t[a][0], a, id);
        assert.equal(new Set(t[a]).size, +n, id);
        for (const b of r) for (const c of r) assert.equal(t[a][t[b][c]], t[t[a][b]][c], `${id} isn't associative`);
      }
      // how often each element returns to the start, and whether order matters: enough to tell these apart
      const order = (a) => { let k = 1, x = a; while (x) { x = t[x][a]; k++; } return k; };
      return JSON.stringify([r.map(order).sort((x, y) => x - y), r.every((a) => r.every((b) => t[a][b] === t[b][a]))]);
    });
    assert.equal(new Set(kinds).size, groups.length, `two groups of size ${n} look alike`);
  }
});

/** Every grid that keeps both rules and has these givens, up to a limit,
 *  found without any of the code being tested. */
function answers(n, givens, limit = 2) {
  const g = [...givens], found = [];
  const fits = () => {
    const seen = new Map();
    for (const a of range(n)) for (const b of range(n)) for (const c of range(n)) for (const d of range(n)) {
      if (a === b || c === d) continue;
      const [p, q, r, s] = [g[a * n + c], g[a * n + d], g[b * n + c], g[b * n + d]];
      if (!p || !q || !r || !s) continue;
      const k = `${p} ${q} ${r}`;
      if (seen.has(k) && seen.get(k) !== s) return false;
      seen.set(k, s);
    }
    return true;
  };
  (function rec() {
    if (found.length >= limit) return;
    let best = -1, options = null;
    for (const i of range(n * n)) {
      if (g[i]) continue;
      const o = range(n).map((v) => v + 1).filter((v) => range(n).every((k) => g[((i / n) | 0) * n + k] !== v && g[k * n + (i % n)] !== v));
      if (!options || o.length < options.length) { best = i; options = o; }
    }
    if (best < 0) { found.push(g.join()); return; }
    for (const v of options) { g[best] = v; if (fits()) rec(); }
    g[best] = 0;
  })();
  return found;
}

test('puzzles have exactly one answer (checked by brute force)', () => {
  for (const [n, count] of [[3, 6], [4, 6], [5, 6], [6, 3]]) for (const level of LEVELS) for (const s of range(count)) {
    const p = make(n, level, `one ${s}`);
    assert.deepEqual(answers(n, p.givens), [p.solution.join()], `${n} ${level} ${s}`);
  }
});

test('every size and level solves without a guess, and keeps the rules', () => {
  for (const n of SIZES) for (const level of LEVELS) for (const s of range(n > 8 ? 4 : 10)) {
    const p = make(n, level, s), done = solve(n, p.givens);
    assert.ok(done.solved, `${n} ${level} ${s}`);
    assert.deepEqual(done.grid, p.solution);
    assert.equal(conflicts(n, p.solution).size, 0);
    assert.ok(p.givens.every((v, i) => !v || v === p.solution[i]));
  }
});

test('from 5×5 up, every puzzle needs the corner rule', () => {
  for (const n of SIZES.filter((k) => k > 4)) for (const level of LEVELS) for (const s of range(n > 8 ? 4 : 15)) {
    assert.ok(!solve(n, make(n, level, s).givens, { corners: false }).solved, `${n} ${level} ${s}`);
  }
});

test('harder levels give less to start with', () => {
  for (const n of [5, 6, 7, 8]) {
    const given = LEVELS.map((l) => range(12).reduce((sum, s) => sum + make(n, l, s).givens.filter(Boolean).length, 0));
    assert.ok(given[0] > given[1] && given[1] > given[2], `${n}: ${given}`);
  }
});

test('following the hints from the start solves a puzzle, and each reason is true', () => {
  for (const [n, level] of [[3, 'hard'], [4, 'hard'], [6, 'hard'], [8, 'medium'], [10, 'hard'], [12, 'hard']]) {
    const p = make(n, level, 'hints'), g = [...p.givens];
    while (g.includes(0)) {
      const h = hint(n, g);
      assert.ok(h, `${n} ${level} got stuck`);
      assert.equal(h.v, p.solution[h.cell]);
      if (h.kind === 'corner') {
        assert.deepEqual(h.from.slice(0, 3).map((i) => g[i]), h.to.slice(0, 3).map((i) => g[i]));
        assert.equal(g[h.from[3]], h.v); assert.equal(h.to[3], h.cell); assert.equal(g[h.cell], 0);
      } else {
        const mine = board(n).lines.filter((l) => l.includes(h.cell)), around = new Set(mine.flat().map((i) => g[i]));
        if (h.kind === 'only') assert.equal(range(n).filter((v) => !around.has(v + 1)).length, 1);
        else {
          const line = board(n).lines[(h.line === 'row' ? 0 : n) + h.number - 1];
          const places = line.filter((i) => !g[i] && !board(n).lines.some((l) => l.includes(i) && l.some((j) => g[j] === h.v)));
          assert.deepEqual(places, [h.cell]);
        }
      }
      g[h.cell] = h.v;
    }
  }
});

test('putting rows and columns in order shows the group’s table', () => {
  for (const n of [3, 4, 6, 8, 10, 11, 12]) for (const s of range(5)) {
    const p = make(n, 'medium', `open ${s}`), t = groupById(n, p.group).table, placed = [];
    p.solution.forEach((v, i) => { placed[p.rows[(i / n) | 0] * n + p.cols[i % n]] = v; });
    placed.forEach((v, i) => assert.equal(v, p.symbols[t[(i / n) | 0][i % n]]));
  }
});

test('mistakes are pointed out', () => {
  const p = make(6, 'easy', 'mistake'), g = [...p.solution];
  g[0] = g[1];
  assert.ok(conflicts(6, g).has(0));
  // swap two symbols' squares so that rows and columns still work but corners don't: a 2×2 subsquare turned over
  const q = make(6, 'easy', 'swap').solution, n = 6;
  const r = board(n).rects.find(([a, b, c, d]) => q[a] === q[d] && q[b] === q[c]);
  if (r) { const h = [...q]; h[r[0]] = h[r[3]] = q[r[1]]; h[r[1]] = h[r[2]] = q[r[0]]; assert.ok(conflicts(n, h).size > 0); }
});

test('a name always leads to the same puzzle', () => {
  assert.deepEqual(parse('7-hard-abc'), { n: 7, level: 'hard', seed: 'abc' });
  for (const odd of ['', '2-easy-a', '13-easy-a', '7-odd-a', '7-hard-', '7-hard-A!', '2027-01-01']) assert.equal(parse(odd), null, odd);
  for (const n of SIZES) for (const level of LEVELS) assert.ok(parse(fresh(n, level)), `${n} ${level}`);
  // If this fails, the generator changed, and with it every shared link and
  // saved game. Change it only on purpose.
  const mark = (p) => `${p.group} ${p.givens.map((v) => v || '.').join('')}`;
  assert.equal(mark(make(7, 'medium', 'daily 2027-01-01')), 'C7 .3.1.4.....2......4....4...556.7..41.2.7...1.4..2');
  assert.equal(mark(make(6, 'medium', 'daily 2027-07-14')), 'C6 ..4....42.56.6.42..2...14.3.....5...');
});
