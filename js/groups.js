// groups.js: every group with 3 to 12 elements, as a multiplication table.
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

/** A three-hour clock and a four-hour clock, whose odd hours turn the first one round. */
function Dic3() {
  const elements = range(3).flatMap((a) => range(4).map((b) => [a, b]));
  return table(elements, ([a, b], [c, d]) => [mod(a + (b % 2 ? -c : c), 3), mod(b + d, 4)]);
}

/* What each element is called, in the order of its table. */
const power = (k) => ['', '', '²', '³', '⁴', '⁵'][k];
const turns = (k) => range(k).map((t) => (t ? `r${power(t)}` : '1')), flips = (k) => range(k).map((t) => (t ? `fr${power(t)}` : 'f'));
const switches = (n) => range(2 ** n).map((x) => [...'ABC'].slice(0, n).filter((_, i) => (x >> (n - 1 - i)) & 1).join('') || '–');
const pairs = (m, n, name) => range(m).flatMap((a) => range(n).map((b) => name(a, b)));

const clock = (n) => ({
  id: `C${n}`, name: `ℤ${sub(n)}`, called: `a clock with ${n} hours`,
  about: `Renumber the symbols 0 to ${n - 1} as they come in the first row, and every square is its row plus its column, going round again after ${n - 1}.`,
  table: Z(n), names: range(n).map(String),
});
function sub(n) { return String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]); }

/** All the groups of each size. */
export const GROUPS = {
  3: [clock(3)],
  4: [clock(4), {
    id: 'V4', name: 'ℤ₂ × ℤ₂', called: 'two light switches', table: Z(2, 2), names: switches(2),
    about: 'Each symbol says which of two switches, A and B, to flip. Doing anything twice undoes it.',
  }],
  5: [clock(5)],
  6: [clock(6), {
    id: 'S3', name: 'S₃', called: 'the symmetries of a triangle', table: D(3), names: [...turns(3), ...flips(3)],
    about: 'Three turns and three flips of a triangle: r is a turn, f is a flip. Order matters: a turn then a flip isn’t the flip then the turn.',
  }],
  7: [clock(7)],
  8: [clock(8), {
    id: 'C4xC2', name: 'ℤ₄ × ℤ₂', called: 'a four-hour clock and a light switch', table: Z(4, 2), names: pairs(4, 2, (a, b) => a + (b ? '′' : '')),
    about: 'Each symbol turns a four-hour clock, and one marked ′ flips the switch beside it too.',
  }, {
    id: 'C2^3', name: 'ℤ₂ × ℤ₂ × ℤ₂', called: 'three light switches', table: Z(2, 2, 2), names: switches(3),
    about: 'Each symbol says which of three switches, A, B and C, to flip. Doing anything twice undoes it.',
  }, {
    id: 'D4', name: 'D₄', called: 'the symmetries of a square', table: D(4), names: [...turns(4), ...flips(4)],
    about: 'Four turns and four flips of a square: r is a quarter turn, f is a flip. Order matters.',
  }, {
    id: 'Q8', name: 'Q₈', called: 'the quaternions', table: Q8(), names: ['1', '−1', 'i', '−i', 'j', '−j', 'k', '−k'],
    about: 'Hamilton’s numbers ±1, ±i, ±j and ±k, where i times j is k but j times i is −k.',
  }],
  9: [clock(9), {
    id: 'C3xC3', name: 'ℤ₃ × ℤ₃', called: 'two three-hour clocks', table: Z(3, 3), names: pairs(3, 3, (a, b) => `${a}${b}`),
    about: 'Each symbol turns two small clocks separately, and has a digit for each.',
  }],
  10: [clock(10), {
    id: 'D5', name: 'D₅', called: 'the symmetries of a pentagon', table: D(5), names: [...turns(5), ...flips(5)],
    about: 'Five turns and five flips of a pentagon: r is a turn, f is a flip. Order matters.',
  }],
  11: [clock(11)],
  12: [clock(12), {
    id: 'C6xC2', name: 'ℤ₆ × ℤ₂', called: 'a six-hour clock and a light switch', table: Z(6, 2), names: pairs(6, 2, (a, b) => a + (b ? '′' : '')),
    about: 'Each symbol turns a six-hour clock, and one marked ′ flips the switch beside it too.',
  }, {
    id: 'A4', name: 'A₄', called: 'the turns of a tetrahedron', table: table(corners(), (p, q) => q.map((i) => p[i])), names: corners().map((p) => p.map((x) => x + 1).join('')),
    about: 'The twelve ways to pick up a four-sided die and put it back in its place. The digits say which corner goes where. Order matters.',
  }, {
    id: 'D6', name: 'D₆', called: 'the symmetries of a hexagon', table: D(6), names: [...turns(6), ...flips(6)],
    about: 'Six turns and six flips of a hexagon: r is a turn, f is a flip. Order matters.',
  }, {
    id: 'Dic3', name: 'Dic₃', called: 'two tangled clocks', table: Dic3(), names: pairs(3, 4, (a, b) => `${a}${b}`),
    about: 'A three-hour clock and a four-hour clock, with a digit for each. At an odd hour on the second, the first runs backwards, so order matters.',
  }],
};

export const SIZES = Object.keys(GROUPS).map(Number);
/** Every group, each with its size n. */
export const ALL = SIZES.flatMap((n) => GROUPS[n].map((g) => ({ ...g, n })));
export const groupById = (n, id) => GROUPS[n].find((g) => g.id === id);
