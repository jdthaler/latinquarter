// The groups, the generator, the hints and the names of puzzles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL, GROUPS, SIZES, groupById } from '../js/groups.js';
import { pack, unpack, samePosition } from '../js/moves.js';
import { make, orders, solve, hint, conflicts, board, parse, fresh, LEVELS } from '../js/puzzle.js';
import { settle, RULES } from '../js/robot.js';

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

test('every element has a name, and the names multiply as they should', () => {
  assert.equal(ALL.length, 22);
  for (const g of ALL) { assert.equal(g.names.length, g.n, g.id); assert.equal(new Set(g.names).size, g.n, g.id); }
  const is = (n, id, a, b, c) => { const { names, table } = groupById(n, id), at = (x) => { assert.ok(names.includes(x), `${id} ${x}`); return names.indexOf(x); }; assert.equal(names[table[at(a)][at(b)]], c, `${id}: ${a}·${b}`); };
  is(7, 'C7', 'R⁵', 'R⁴', 'R²'); is(12, 'C12', 'R¹¹', 'R¹¹', 'R¹⁰'); is(4, 'V4', 'A', 'AB', 'B'); is(8, 'C2^3', 'AC', 'BC', 'AB'); is(8, 'C4xC2', 'R³S', 'R²S', 'R'); is(9, 'C3xC3', 'RS²', 'R²S²', 'S');
  is(8, 'Q8', 'i', 'j', 'k'); is(8, 'Q8', 'j', 'i', '−k'); is(8, 'Q8', 'k', 'k', '−1');
  for (const [n, id, last] of [[6, 'S3', 'R²'], [8, 'D4', 'R³'], [10, 'D5', 'R⁴'], [12, 'D6', 'R⁵']]) { is(n, id, 'F', 'R', 'FR'); is(n, id, 'F', 'F', 'I'); is(n, id, 'R', 'F', `F${last}`); }
  is(12, 'A4', '2143', '3412', '4321'); is(12, 'A4', '1342', '1342', '1423'); is(12, 'Dic3', 'S', 'R', 'R²S'); is(12, 'Dic3', 'R', 'S', 'RS');
  for (const g of ALL) assert.equal(g.names[0], g.id === 'Q8' ? '1' : 'I', g.id);
});

test('the robot only fills in what is right, whatever its rules and whenever it starts', () => {
  const all = Object.keys(RULES);
  for (const n of SIZES) for (const s of ['r1', 'r2']) {
    const p = make(n, 'medium', s), say = `${n} ${s}`, full = (m, g) => g.map((v, i) => v || m.get(i)?.v || 0);
    for (const rules of [['only'], ['place'], ['corner'], ['only', 'place'], all]) {
      const at = settle(n, p.givens, p.givens, rules);
      for (const [i, step] of at) { assert.equal(step.v, p.solution[i], `${say} ${rules} ${i}`); assert.ok(rules.includes(step.kind), `${say}: ${step.kind} isn't in ${rules}`); assert.ok(!p.givens[i]); }
      const end = full(at, p.givens).every(Boolean);
      if (rules === all) assert.ok(end, `${say}: all the rules didn't finish it`);
      else if (n > 4 && !rules.includes('corner')) assert.ok(!end, `${say}: rows and columns finished it`);
      // a move added, or there from the start, comes to the same
      const open = p.givens.findIndex((v, i) => !v && !at.has(i));
      if (open < 0) continue;
      const more = p.givens.with(open, p.solution[open]);
      assert.deepEqual(full(settle(n, p.givens, more, rules, at), more), full(settle(n, p.givens, more, rules), more), `${say} ${rules}`);
      // after a mistake it still never repeats a symbol itself
      const wrong = p.givens.with(open, (p.solution[open] % n) + 1), had = conflicts(n, wrong, false), then = full(settle(n, p.givens, wrong, rules), wrong);
      if (!had.size) for (const i of conflicts(n, then, false)) assert.ok(board(n).lines.some((l) => l.includes(i) && l.includes(open)), `${say} ${rules}: a repeat away from the mistake`);
    }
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

test('a corner hint says how its rectangles are flipped, and only flips when it has to', () => {
  const flip = { '': (q) => q, across: ([a, b, c, d]) => [b, a, d, c], down: ([a, b, c, d]) => [c, d, a, b], both: ([a, b, c, d]) => [d, c, b, a] };
  let flipped = 0, all = 0;
  for (const n of [5, 7, 9]) for (const s of range(4)) {
    const p = make(n, 'medium', `flip ${s}`), g = [...p.givens], { rects } = board(n);
    while (g.includes(0)) {
      const h = hint(n, g);
      if (h.kind === 'corner') {
        // the corners as they lie on the page: top left, top right, bottom left, bottom right
        const seen = (r) => [...r].sort((i, j) => i - j), to = seen(h.to), from = flip[h.flipped](seen(h.from).map((i) => g[i]));
        assert.deepEqual(from, to.map((i) => (i === h.cell ? h.v : g[i])), `${n} ${s}: ${h.flipped}`);
        all++;
        if (h.flipped) {
          flipped++;
          const whole = new Set(rects.filter((r) => r.every((i) => g[i])).map((r) => seen(r).map((i) => g[i]).join()));
          for (const r of rects) if (r.filter((i) => !g[i]).length === 1) for (const v of range(n)) {
            const filled = seen(r).map((i) => g[i] || v + 1).join();
            assert.ok(!whole.has(filled), `${n} ${s}: an unflipped pair was there`);
          }
        }
      }
      g[h.cell] = h.v;
    }
  }
  assert.ok(flipped < all / 2, `${flipped} of ${all}`);
});

test('moves come back as they were saved, and are small', () => {
  const p = make(12, 'easy', 'moves'), line = [{ grid: [...p.givens], hints: 0, selected: -1 }];
  p.givens.forEach((v, i) => { if (!v) line.push({ grid: line.at(-1).grid.with(i, p.solution[i]), hints: line.length, selected: i }); });
  const saved = JSON.stringify(pack(line));
  assert.deepEqual(unpack(JSON.parse(saved), 7), { line, at: 7 });
  assert.ok(saved.length < 3000, `${saved.length} characters for ${line.length} positions`);
  assert.ok(samePosition(line[3], unpack(pack(line), 0).line[3]) && !samePosition(line[3], line[4]));
});

test('moves saved when there were notes still open, without the notes', () => {
  // as 0.5 saved them: a note, a symbol, two more notes, and a symbol undone
  const old = [[[0, 2, 3, 0], {}, 0, -1], [0, 0, [[0, 0, [1]]]], [0, 0, [[0, 1]]], [0, 3, [[3, 0, [4]]]], [0, 3, [[3, 0, [1, 4]]]], [1, 3, [[3, 4]]]];
  const grids = [[0, 2, 3, 0], [1, 2, 3, 0], [1, 2, 3, 4]];
  for (const [was, now] of [[0, 0], [1, 0], [2, 1], [3, 1], [4, 1], [5, 2]]) {
    const { line, at } = unpack(old, was);
    assert.deepEqual(line.map((x) => x.grid), grids); assert.equal(at, now, `position ${was}`); assert.equal(line[2].hints, 1);
  }
});

test('a solved grid in its two orders: 1, 2, 3… and the group’s, with 1 as the identity', () => {
  for (const n of SIZES) for (const s of range(5)) {
    const p = make(n, 'easy', `open ${s}`), { table } = groupById(n, p.group), { sorted, pattern } = orders(p);
    const put = ([rows, cols]) => { const t = []; p.solution.forEach((v, i) => { t[rows[(i / n) | 0] * n + cols[i % n]] = v; }); return t; };
    const a = put(sorted), b = put(pattern), lead = range(n).map((k) => b[k]);
    for (const k of range(n)) { assert.equal(a[k], k + 1); assert.equal(a[k * n], k + 1); assert.equal(b[k * n], lead[k], `${n} ${s}: the first row and column differ`); }
    assert.equal(b[0], 1);
    b.forEach((v, i) => assert.equal(v, lead[table[(i / n) | 0][i % n]], `${n} ${s} ${p.group}`));
  }
});

test('sorted by the first row and column, the table is the same whichever 1 is in the corner', () => {
  for (const n of SIZES) for (const s of ['o1', 'o2']) {
    const { solution: g } = make(n, 'easy', s), tables = new Set();
    g.forEach((v, i) => {
      if (v !== 1) return;
      const r = (i / n) | 0, c = i % n, rows = [], cols = [];
      for (const k of range(n)) { cols[g[r * n + k] - 1] = k; rows[g[k * n + c] - 1] = k; }
      tables.add(rows.flatMap((a) => cols.map((b) => g[a * n + b])).join());
    });
    assert.equal(tables.size, 1, `${n} ${s}`);
    const [t] = [...tables].map((x) => x.split(',').map(Number));
    for (const k of range(n)) { assert.equal(t[k], k + 1); assert.equal(t[k * n], k + 1); }
  }
});

test('mistakes are pointed out', () => {
  const p = make(6, 'easy', 'mistake'), g = [...p.solution];
  g[0] = g[1];
  assert.ok(conflicts(6, g).has(0));
  assert.ok(conflicts(6, g, false).has(0), 'repeats alone');
  // swap two symbols' squares so that rows and columns still work but corners don't: a 2×2 subsquare turned over
  const q = make(6, 'easy', 'swap').solution, n = 6;
  const r = board(n).rects.find(([a, b, c, d]) => q[a] === q[d] && q[b] === q[c]);
  if (r) { const h = [...q]; h[r[0]] = h[r[3]] = q[r[1]]; h[r[1]] = h[r[2]] = q[r[0]]; assert.ok(conflicts(n, h).size > 0); }
  // a symbol that only the corner rule forbids is marked only when asked for
  let only = 0;
  for (const s of range(6)) { const m = make(6, 'easy', `only ${s}`), at = m.givens.indexOf(0); for (const v of range(6)) { const h = [...m.givens]; h[at] = v + 1; if (conflicts(6, h).size && !conflicts(6, h, false).size) only++; } }
  assert.ok(only > 0);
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
