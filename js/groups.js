// groups.js: every group with 3 to 12 elements, as a multiplication table. (And the
// one with 2, for the maths page.)
//
// A table is an array of rows; entry [a][b] is the element a·b, elements are
// 0 to n-1 and 0 is the identity. A finished Latin Quarter grid is one of
// these tables with its rows, its columns and its symbols each shuffled.

/** The table of a set of elements under a product. */
function table(elements, product) {
  const index = new Map(elements.map((e, i) => [String(e), i]));
  return elements.map((a) => elements.map((b) => index.get(String(product(a, b)))));
}

const range = (n) => Array.from({ length: n }, (_, i) => i);
const mod = (x, n) => ((x % n) + n) % n;

/** Clocks side by side: adding in each, separately. Z(6), Z(4, 2), Z(2, 2, 2)… */
function Z(...sizes) {
  let elements = [[]];
  for (const n of sizes) elements = elements.flatMap((e) => range(n).map((x) => [...e, x]));
  return table(elements, (a, b) => a.map((x, i) => mod(x + b[i], sizes[i])));
}

/** The symmetries of a regular polygon with k sides: k turns, then k flips. */
function D(k) {
  const elements = [0, 1].flatMap((flip) => range(k).map((turn) => [flip, turn]));
  return table(elements, ([f, s], [g, t]) => [(f + g) % 2, mod((g ? -s : s) + t, k)]);
}

/** The quaternions 1, i, j, k and their negatives, as [sign, unit]. */
function Q8() {
  const times = { ij: [1, 'k'], jk: [1, 'i'], ki: [1, 'j'], ji: [-1, 'k'], kj: [-1, 'i'], ik: [-1, 'j'] };
  const elements = [[1, '1'], [-1, '1'], [1, 'i'], [-1, 'i'], [1, 'j'], [-1, 'j'], [1, 'k'], [-1, 'k']];
  return table(elements, ([s, u], [t, v]) => {
    if (u === '1') return [s * t, v];
    if (v === '1') return [s * t, u];
    if (u === v) return [-s * t, '1'];
    const [sign, unit] = times[u + v];
    return [s * t * sign, unit];
  });
}

/** The turns of a tetrahedron, as the even ways to rearrange its corners. */
function corners() {
  const all = range(4).flatMap((a) => range(4).flatMap((b) => range(4).flatMap((c) => range(4).map((d) => [a, b, c, d])))).filter((p) => new Set(p).size === 4);
  const even = (p) => p.flatMap((x, i) => p.slice(i + 1).filter((y) => y < x)).length % 2 === 0;
  return all.filter(even);
}

/** Turns of a triangle and hours of a four-hour clock, each hour of which also flips the
 *  triangle over. */
function Dic3() {
  const elements = range(3).flatMap((a) => range(4).map((b) => [a, b]));
  return table(elements, ([a, b], [c, d]) => [mod(a + (b % 2 ? -c : c), 3), mod(b + d, 4)]);
}

/* What each element is called, in the order of its table: I is the identity, R a
   turn and R² two of them, F a flip, S what goes with R where there are two. */
const power = (x, k) => (k ? x + (k > 1 ? String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]) : '') : '');
const turns = (k) => range(k).map((t) => power('R', t) || 'I'), flips = (k) => range(k).map((t) => `F${power('R', t)}`);
const switches = (n) => range(2 ** n).map((x) => [...'ABC'].slice(0, n).filter((_, i) => (x >> i) & 1).join('') || 'I');
const pairs = (m, n) => range(m).flatMap((a) => range(n).map((b) => power('R', a) + power('S', b) || 'I'));

const clock = (n) => ({
  id: `C${n}`, name: `ℤ${sub(n)}`, called: `a clock with ${n} hours`,
  about: `R turns the clock on by an hour and R² by two. After ${n} hours it is back at I, the identity, where nothing has moved. Each square is its column’s turn and then its row’s.`,
  table: Z(n), names: turns(n),
});
function sub(n) { return String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]); }

/** All the groups of each size. */
export const GROUPS = {
  3: [clock(3)],
  4: [clock(4), {
    id: 'V4', name: 'ℤ₂ × ℤ₂', called: 'two light switches', table: Z(2, 2), names: switches(2),
    about: 'A flips one switch, B the other, AB both, and I neither. Doing anything twice undoes it.',
  }],
  5: [clock(5)],
  6: [clock(6), {
    id: 'S3', name: 'S₃', called: 'the symmetries of a triangle', table: D(3), names: [...turns(3), ...flips(3)],
    about: 'Three turns and three flips of a triangle: R is a turn, F is a flip, and I leaves it alone. Order matters: a turn then a flip isn’t the flip then the turn.',
  }],
  7: [clock(7)],
  8: [clock(8), {
    id: 'C4xC2', name: 'ℤ₄ × ℤ₂', called: 'a four-hour clock and a light switch', table: Z(4, 2), names: pairs(4, 2),
    about: 'R turns a four-hour clock on by an hour, and S flips the switch beside it.',
  }, {
    id: 'C2^3', name: 'ℤ₂ × ℤ₂ × ℤ₂', called: 'three light switches', table: Z(2, 2, 2), names: switches(3),
    about: 'A, B and C each flip a switch, and I flips none. Doing anything twice undoes it.',
  }, {
    id: 'D4', name: 'D₄', called: 'the symmetries of a square', table: D(4), names: [...turns(4), ...flips(4)],
    about: 'Four turns and four flips of a square: R is a quarter turn, F is a flip. Order matters.',
  }, {
    id: 'Q8', name: 'Q₈', called: 'the quaternions', table: Q8(), names: ['1', '−1', 'i', '−i', 'j', '−j', 'k', '−k'],
    about: 'Hamilton’s numbers ±1, ±i, ±j and ±k, where i times j is k but j times i is −k. The identity is 1.',
  }],
  9: [clock(9), {
    id: 'C3xC3', name: 'ℤ₃ × ℤ₃', called: 'two three-hour clocks', table: Z(3, 3), names: pairs(3, 3),
    about: 'R turns one small clock on by an hour, and S the other.',
  }],
  10: [clock(10), {
    id: 'D5', name: 'D₅', called: 'the symmetries of a pentagon', table: D(5), names: [...turns(5), ...flips(5)],
    about: 'Five turns and five flips of a pentagon: R is a turn, F is a flip. Order matters.',
  }],
  11: [clock(11)],
  12: [clock(12), {
    id: 'C6xC2', name: 'ℤ₆ × ℤ₂', called: 'a six-hour clock and a light switch', table: Z(6, 2), names: pairs(6, 2),
    about: 'R turns a six-hour clock on by an hour, and S flips the switch beside it.',
  }, {
    id: 'A4', name: 'A₄', called: 'the turns of a tetrahedron', table: table(corners(), (p, q) => q.map((i) => p[i])), names: corners().map((p, k) => (k ? p.map((x) => x + 1).join('') : 'I')),
    about: 'The twelve ways to pick up a four-sided die and put it back in its place. The digits say where corners 1, 2, 3 and 4 have gone. Order matters.',
  }, {
    id: 'D6', name: 'D₆', called: 'the symmetries of a hexagon', table: D(6), names: [...turns(6), ...flips(6)],
    about: 'Six turns and six flips of a hexagon: R is a turn, F is a flip. Order matters.',
  }, {
    id: 'Dic3', name: 'Dic₃', called: 'a triangle and a four-hour clock, tied together', table: Dic3(), names: pairs(3, 4),
    about: 'R turns the triangle. S flips it over and turns the clock on by an hour, so it takes four to undo: two flips bring the triangle back, but not the clock. Order matters.',
  }],
};

/** And the smallest in which anything happens, which only the maths page has. */
export const Z2 = { id: 'C2', n: 2, name: 'ℤ₂', called: 'a light switch', table: Z(2), names: switches(1), about: 'A flips the switch and I leaves it alone. Doing it twice undoes it. It is too small for a puzzle, but the groups with two or three switches are made of it.' };

export const SIZES = Object.keys(GROUPS).map(Number);
/** Every group, each with its size n. */
export const ALL = SIZES.flatMap((n) => GROUPS[n].map((g) => ({ ...g, n })));
export const groupById = (n, id) => GROUPS[n].find((g) => g.id === id);
/** Whether the order of a product never matters in group g, so that its rectangles can
 *  be flipped along a diagonal too. */
export const commutes = ({ table }) => table.every((row, a) => row.every((x, b) => x === table[b][a]));
