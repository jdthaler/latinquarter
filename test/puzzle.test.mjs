// The groups, the generator, the hints and the names of puzzles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALL, GROUPS, SIZES, Z2, commutes, groupById } from '../js/groups.js';
import { LEVELS as NOW, groupsOf, person } from '../js/maker.js';
import { pack, unpack, samePosition } from '../js/moves.js';
import { make, unshuffle, solve, hint, cornerSteps, lineSteps, flip as flipOf, board, parse, fresh, OLD_LEVELS as LEVELS } from '../js/puzzle.js';
import { object } from '../js/object.js';
import { settle, RULES } from '../js/robot.js';

const range = (n) => [...Array(n).keys()];

/** Squares with the same number as another in their row or column. */
function repeats(n, grid) {
  return new Set(board(n).lines.flatMap((l) => l.filter((i) => grid[i] && l.some((j) => j !== i && grid[j] === grid[i]))));
}
/** Fourth corners that differ though the other three agree, also on their side. */
function brokenCorners(n, grid, diagonal = false) {
  const bad = new Set(), seen = new Map();
  for (const r of board(n).rects) for (const key of [[0, 1, 2], ...(diagonal ? [[0, 2, 1]] : [])].map((k) => k.map((c) => grid[r[c]]).join())) {
    if (!r.every((i) => grid[i])) continue;
    const before = seen.get(key) || r;
    seen.set(key, before);
    if (grid[before[3]] !== grid[r[3]]) { bad.add(before[3]); bad.add(r[3]); }
  }
  return bad;
}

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
      const wrong = p.givens.with(open, (p.solution[open] % n) + 1), had = repeats(n, wrong), then = full(settle(n, p.givens, wrong, rules), wrong);
      if (!had.size) for (const i of repeats(n, then)) assert.ok(board(n).lines.some((l) => l.includes(i) && l.includes(open)), `${say} ${rules}: a repeat away from the mistake`);
    }
  }
});

/** The kinds there are at a size: any way round, and the advanced one. */
const kinds = (n) => [true, false].filter((diagonal) => groupsOf(n, !diagonal).length);

/** Every grid that keeps both rules and has these givens, up to a limit,
 *  found without any of the code being tested. */
function answers(n, givens, diagonal = false, limit = 2) {
  const g = [...givens], found = [];
  const fits = () => {
    const seen = new Map();
    for (const a of range(n)) for (const b of range(n)) for (const c of range(n)) for (const d of range(n)) {
      if (a === b || c === d) continue;
      const [p, q, r, s] = [g[a * n + c], g[a * n + d], g[b * n + c], g[b * n + d]];
      if (!p || !q || !r || !s) continue;
      for (const k of diagonal ? [`${p} ${q} ${r}`, `${p} ${r} ${q}`] : [`${p} ${q} ${r}`]) {
        if (seen.has(k) && seen.get(k) !== s) return false;
        seen.set(k, s);
      }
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

test('and so have the ones made now, of both kinds', () => {
  for (const [n, count] of [[3, 3], [4, 3], [5, 6], [6, 3]]) for (const level of NOW) for (const diagonal of kinds(n)) for (const s of range(count)) {
    const p = make(n, level, `one ${s}`, diagonal);
    assert.deepEqual(answers(n, p.givens, diagonal), [p.solution.join()], `${n} ${level} ${s} ${diagonal}`);
  }
});

test('a level asks the same at every size, and every puzzle is of its kind and solves without a guess', () => {
  const ask = { facile: { oneIn: 4, flips: [0, 0], sides: 0 }, moyen: { oneIn: 8, flips: [1, 99], sides: 99 }, difficile: { oneIn: 16, flips: [1, 99], sides: 99 }, diabolique: { oneIn: 999, flips: [1, 99], sides: 99 } };
  assert.deepEqual(ALL.filter((g) => !commutes(g)).map((g) => g.id), ['S3', 'D4', 'Q8', 'D5', 'A4', 'D6', 'Dic3']);
  assert.deepEqual(SIZES.filter((n) => kinds(n).length > 1), [6, 8, 10, 12]);
  const effort = {}, seen = new Set();
  for (const n of SIZES) for (const diagonal of kinds(n)) for (const level of NOW) for (const s of range(n > 9 ? 2 : n > 8 ? 4 : 10)) {
    const p = make(n, level, s, diagonal), say = `${n} ${diagonal} ${level} ${s}`, done = solve(n, p.givens, { diagonal }), took = person(n, p.givens, { sideways: diagonal });
    assert.ok(done.solved, say); assert.deepEqual(done.grid, p.solution, say); assert.equal(p.diagonal, diagonal);
    assert.equal(commutes(groupById(n, p.group)), diagonal, say); seen.add(p.group);
    assert.equal(repeats(n, p.solution).size + brokenCorners(n, p.solution, diagonal).size, 0, say);
    if (!diagonal) assert.ok(brokenCorners(n, p.solution, true).size, say);
    if (n < 5) continue;
    assert.ok(!solve(n, p.givens, { corners: false }).solved, `${say} doesn’t need the corner rule`);
    const { oneIn, flips: [few, many], sides } = ask[level];
    assert.ok(took && took.oneIn <= oneIn && took.flips >= few && took.flips <= many && took.sides <= sides, `${say}: ${JSON.stringify(took)}`);
    ((effort[`${n} ${diagonal}`] ||= {})[level] ||= []).push(took.effort);
  }
  assert.equal(seen.size, 22);
  // and each is harder than the one before it
  for (const [n, by] of Object.entries(effort)) { const mean = NOW.map((l) => by[l].reduce((a, b) => a + b, 0) / by[l].length); for (const k of [1, 2, 3]) assert.ok(mean[k] > mean[k - 1], `${n}: ${mean}`); }
});

test('the hint is the easiest square there is, and only a fourth corner when it has to be', () => {
  for (const [n, level, diagonal] of [[4, 'facile', true], [5, 'diabolique', true], [6, 'moyen', false], [7, 'difficile', true], [9, 'moyen', true], [12, 'difficile', false]]) for (const s of range(n > 8 ? 1 : 4)) {
    const p = make(n, level, `first ${s}`, diagonal), g = [...p.givens]; let corners = 0;
    while (g.includes(0)) {
      const h = hint(n, g, diagonal);
      assert.ok(h, 'stuck'); assert.equal(h.v, p.solution[h.cell]);
      if (h.kind === 'corner') { corners++; assert.equal(lineSteps(n, g).size, 0, `${n} ${level} ${s}: a corner, though there is an easier one`); }
      g[h.cell] = h.v;
    }
    assert.ok(corners || n < 5);
  }
});

test('the older puzzles with diagonal flips have one answer, need a diagonal flip, and keep to commutative groups', () => {
  for (const [n, count] of [[3, 4], [4, 4], [5, 5], [6, 3]]) for (const level of LEVELS) for (const s of range(count)) {
    const p = make(n, level, `one ${s}`, true);
    assert.deepEqual(answers(n, p.givens, true), [p.solution.join()], `${n} ${level} ${s}`);
  }
  const seen = new Set();
  for (const n of SIZES) for (const level of LEVELS) for (const s of range(n > 8 ? 4 : 10)) {
    const p = make(n, level, s, true), say = `${n}d ${level} ${s}`, done = solve(n, p.givens, { diagonal: true });
    assert.ok(done.solved, say); assert.deepEqual(done.grid, p.solution); assert.ok(p.diagonal);
    if (n > 4) assert.ok(!solve(n, p.givens).solved, `${say} doesn’t need a diagonal flip`);
    assert.ok(commutes(groupById(n, p.group)), say); seen.add(p.group);
    assert.equal(brokenCorners(n, p.solution, true).size, 0);
  }
  assert.ok(seen.size >= 13, [...seen].join());
  // a grid that isn't commutative breaks the rule that way, and only that way
  for (const s of range(20)) { const p = make(6, 'easy', `s3 ${s}`); assert.equal(brokenCorners(6, p.solution).size, 0); assert.equal(brokenCorners(6, p.solution, true).size > 0, p.group === 'S3'); }
});

test('with diagonal flips the hints and the robot are right, and the arrows say how', () => {
  // what each does to the corners: top left, top right, bottom left, bottom right
  const moves = { '': ([a, b, c, d]) => [a, b, c, d], across: ([a, b, c, d]) => [b, a, d, c], down: ([a, b, c, d]) => [c, d, a, b], both: ([a, b, c, d]) => [d, c, b, a],
    rising: ([a, b, c, d]) => [a, c, b, d], falling: ([a, b, c, d]) => [d, b, c, a], right: ([a, b, c, d]) => [c, a, d, b], left: ([a, b, c, d]) => [b, d, a, c] }, used = {};
  const lie = (r) => [...r].sort((i, j) => i - j);
  for (const n of [5, 6, 7, 8]) for (const s of range(12)) {
    const p = make(n, 'hard', `turn ${s}`, true), g = [...p.givens];
    while (g.includes(0)) {
      for (const h of [hint(n, g, true), ...cornerSteps(n, g, true).values()]) {
        assert.ok(h, 'stuck'); assert.equal(h.v, p.solution[h.cell]);
        if (h.kind !== 'corner') continue;
        const how = flipOf(h.from, h.to); used[how] = (used[how] || 0) + 1;
        assert.deepEqual(h.from.slice(0, 3).map((i) => g[i]), h.to.slice(0, 3).map((i) => g[i]));
        assert.deepEqual(moves[how](lie(h.from).map((i) => g[i])), lie(h.to).map((i) => (i === h.cell ? h.v : g[i])), `${n} ${s}: ${how}`);
      }
      const h = hint(n, g, true); g[h.cell] = h.v;
    }
    const at = settle(n, p.givens, p.givens, Object.keys(RULES), null, true);
    assert.deepEqual(p.givens.map((v, i) => v || at.get(i)?.v), p.solution);
    assert.ok(p.givens.some((v, i) => !v && !settle(n, p.givens, p.givens, Object.keys(RULES)).has(i)), 'finished without a diagonal flip');
  }
  for (const how in moves) assert.ok(used[how] > 5, `${how || 'not flipped'}: ${used[how]}`);
});

test('every size and level solves without a guess, and keeps the rules', () => {
  for (const n of SIZES) for (const level of LEVELS) for (const s of range(n > 8 ? 4 : 10)) {
    const p = make(n, level, s), done = solve(n, p.givens);
    assert.ok(done.solved, `${n} ${level} ${s}`);
    assert.deepEqual(done.grid, p.solution);
    assert.equal(repeats(n, p.solution).size + brokenCorners(n, p.solution).size, 0);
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

test('unshuffled, a solved grid is its group’s table, with each number as what it stands for', () => {
  for (const n of SIZES) for (const s of range(5)) {
    const p = make(n, 'easy', `open ${s}`), { table, names } = groupById(n, p.group), { rows, cols, stands } = unshuffle(p), t = [];
    p.solution.forEach((v, i) => { t[rows[(i / n) | 0] * n + cols[i % n]] = stands[v]; });
    t.forEach((name, i) => assert.equal(name, names[table[(i / n) | 0][i % n]], `${n} ${s} ${p.group}`));
    // so the first row and the first column are the elements in order, from the identity
    for (const k of range(n)) { assert.equal(t[k], names[k]); assert.equal(t[k * n], names[k]); }
    if (p.group === `C${n}`) assert.deepEqual(t.slice(0, 3), ['I', 'R', 'R²']);
  }
});

test('what a group acts on moves as its table says', () => {
  // where the numbered corners, the hands, the switches, the lamps and the train are in a drawing
  const places = (s) => [...s.matchAll(/translate\(([-\d.]+) ([-\d.]+)\)"><circle class="corner" r="13"\/><text[^>]*>(\d)/g)].map(([, x, y, k]) => `${k} ${Math.round(x)} ${Math.round(y)}`)
    .concat([...s.matchAll(/<(?:path|circle) class="(?:hand|knob|lit)"[^>]*>/g)].map(([x]) => x.replace(/-?\d+\.?\d*(e-?\d+)?/g, (v) => (Math.round(v * 10) / 10 || 0))))
    .concat([...s.matchAll(/translate\((\S+) (\S+)\) scale\(1 1\)"><circle class="train".*?<text[^>]*>(.*?)<\/text>/g)].map(([, x, y, name]) => `${name} ${x} ${y}`)).sort().join();
  for (const g of [Z2, ...ALL]) {
    const { moves, draw } = object(g), seen = new Set([0]), made = new Set(range(g.n).map((s) => places(draw(s, 0, 0))));
    assert.equal(made.size, g.n, `${g.id}: two elements look the same`);
    for (const s of seen) for (const name of moves) {
      // a product is read from the right: s first, and then the move
      const m = g.names.indexOf(name), to = g.table[m][s];
      assert.ok(m > 0, `${g.id} has no ${name}`);
      assert.equal(places(draw(s, m, 1)), places(draw(to, 0, 0)), `${g.id}: ${name} after ${g.names[s]}`);
      seen.add(to);
    }
    assert.equal(seen.size, g.n, `${g.id}: its moves don’t reach everything`);
  }
});

test('on the map of the quaternions, going against an arrow changes the sign', () => {
  const { table, names } = groupById(8, 'Q8'), is = (m, s) => names[table[names.indexOf(m)][names.indexOf(s)]];
  for (const [m, from, to] of [['i', '1', 'i'], ['i', 'j', 'k'], ['j', '1', 'j'], ['j', 'k', 'i']]) { assert.equal(is(m, from), to); assert.equal(is(m, to), `−${from}`); }
});

test('two rectangles of the maths page, one on its side', () => {
  const code = fs.readFileSync(new URL('../js/maths.js', import.meta.url), 'utf8'), [, list] = /for \(const \[id, from, to\] of (\[\[.*?\]\]\])\)/.exec(code);
  for (const [id, from, to] of JSON.parse(list.replaceAll("'", '"'))) {
    const g = ALL.find((x) => x.id === id), cell = (i) => g.names[g.table[(i / g.n) | 0][i % g.n]], [a, b, c, d] = from.map(cell), [p, q, r, s] = to.map(cell);
    assert.deepEqual([a, b, c], [p, r, q]); assert.equal(a, 'I'); assert.equal(d === s, commutes(g));
    assert.deepEqual([b, c, d, s], { C6: ['R', 'R²', 'R³', 'R³'], S3: ['R', 'F', 'FR', 'FR²'] }[id]);
    for (const x of [from, to]) { assert.equal((x[0] / g.n) | 0, (x[1] / g.n) | 0); assert.equal(x[0] % g.n, x[2] % g.n); assert.equal(x[3] - x[2], x[1] - x[0]); }
  }
});

test('the counts on the maths page', () => {
  /** How many ways a group can be matched with itself: where its generators can go. */
  const matchings = ({ table: t }, n) => {
    const reach = (gens) => { const s = new Set([0]); for (const a of s) for (const b of gens) s.add(t[a][b]); return s; }, gens = [];
    for (const x of range(n)) if (!reach(gens).has(x)) gens.push(x);
    const fits = (to) => { const m = new Map([[0, 0]]); for (const [a, b] of m) for (const [k, x] of gens.entries()) { const c = t[a][x], d = t[b][to[k]]; if (!m.has(c)) m.set(c, d); else if (m.get(c) !== d) return false; } return new Set(m.values()).size === n; };
    let all = [[]]; for (const _ of gens) all = all.flatMap((a) => range(n).map((x) => [...a, x]));
    return all.filter(fits).length;
  };
  const fact = (n) => range(n).reduce((f, k) => f * BigInt(k + 1), 1n);
  // Latin squares: McKay and Wanless 2005, and for 12 McKay and Rogoyski's estimate of 1.62 × 10⁴⁴ in reduced form
  const grids = [2n, 12n, 576n, 161280n, 812851200n, 61479419904000n, 108776032459082956800n, 5524751496156892842531225600n, 9982437658213039871725064756920320000n, 776966836171770144107444346734230682311065600000n, 162n * 10n ** 42n * fact(12) * fact(11)];
  const shown = (x, digits) => { const v = Number(x); if (v < 1e9) return Math.round(v).toLocaleString('en-US'); const [a, b] = v.toExponential(digits).split('e+'); return `${a} × 10<sup>${b}</sup>`; };
  const page = fs.readFileSync(new URL('../maths/index.html', import.meta.url), 'utf8'), rows = [...page.slice(page.indexOf('<tbody id="counts">')).split('</tbody>')[0].matchAll(/<tr>(.*?)<\/tr>/g)].map(([, r]) => [...r.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((c) => c[1]));
  assert.equal(rows.length, 11);
  [2, ...SIZES].forEach((n, k) => {
    const keep = (GROUPS[n] || [Z2]).reduce((sum, g) => sum + fact(n) * fact(n - 1) ** 2n / BigInt(matchings(g, n)), 0n), about = n === 12 ? 'about ' : '', one = Number(grids[k]) / Number(keep);
    assert.deepEqual(rows[k], [`${n} × ${n}`, about + shown(grids[k], +(n < 12)), shown(keep, 1), about + shown(one, +(n < 12))]);
  });
});

test('a name always leads to the same puzzle', () => {
  assert.deepEqual(parse('7-hard-abc'), { n: 7, level: 'hard', seed: 'abc', diagonal: false });
  assert.deepEqual(parse('12d-easy-a1'), { n: 12, level: 'easy', seed: 'a1', diagonal: true });
  for (const odd of ['', '2-easy-a', '13-easy-a', '7-odd-a', '7-hard-', '7-hard-A!', '2027-01-01']) assert.equal(parse(odd), null, odd);
  assert.deepEqual(parse('7-moyen-abc'), { n: 7, level: 'moyen', seed: 'abc', diagonal: true });
  assert.deepEqual(parse('8u-diabolique-abc'), { n: 8, level: 'diabolique', seed: 'abc', diagonal: false });
  for (const odd of ['7u-moyen-a', '3u-facile-a', '6u-hard-a', '6d-moyen-a']) assert.equal(parse(odd), null, odd);   // there are none
  for (const n of SIZES) for (const level of NOW) for (const d of kinds(n)) { const q = parse(fresh(n, level, d)); assert.deepEqual([q.n, q.level, q.diagonal], [n, level, d]); }
  // If this fails, the generator changed, and with it every shared link and
  // saved game. Change it only on purpose.
  const mark = (p) => `${p.group} ${p.givens.map((v) => v || '.').join('')}`;
  assert.equal(mark(make(7, 'medium', 'daily 2027-01-01')), 'C7 .3.1.4.....2......4....4...556.7..41.2.7...1.4..2');
  assert.equal(mark(make(7, 'medium', 'fixed', true)), 'C7 .6714255.2.................36753......2....1..7..');
  assert.equal(mark(make(6, 'medium', 'daily 2027-07-14')), 'C6 ..4....42.56.6.42..2...14.3.....5...');
  assert.equal(mark(make(7, 'moyen', 'fixed')), 'C7 7...6.2..41......4.....7.4....37....2..3...7.6...');
  assert.equal(mark(make(8, 'difficile', 'fixed', false)), 'D4 ...62..74......5.2...7......8.5.13.4....3...4......3.12.7..2....');
  assert.equal(mark(make(5, 'diabolique', 'fixed')), 'C5 .3.........5.1.3......12.');
  assert.equal(mark(make(10, 'facile', 'fixed')), 'C10 ......3.9.8.4..7.5...4.2.......73..5..81..10.3...544.7..1.6.5..857.....16..9...3...598..10..526...1..10');
});
