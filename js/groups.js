// groups.js: every group with 3 to 10 elements, as a multiplication table.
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

const clock = (n) => ({
  id: `C${n}`, name: `ℤ${sub(n)}`, called: `a clock with ${n} hours`,
  about: `Number the symbols 0 to ${n - 1}, and every square is its row plus its column, going round again after ${n - 1}.`,
  table: Z(n),
});
function sub(n) { return String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]); }

/** All the groups of each size. */
export const GROUPS = {
  3: [clock(3)],
  4: [clock(4), {
    id: 'V4', name: 'ℤ₂ × ℤ₂', called: 'two light switches', table: Z(2, 2),
    about: 'Each symbol says which of two switches to flip. Doing anything twice undoes it.',
  }],
  5: [clock(5)],
  6: [clock(6), {
    id: 'S3', name: 'S₃', called: 'the symmetries of a triangle', table: D(3),
    about: 'Three turns and three flips of a triangle. Order matters: a turn then a flip isn’t the flip then the turn.',
  }],
  7: [clock(7)],
  8: [clock(8), {
    id: 'C4xC2', name: 'ℤ₄ × ℤ₂', called: 'a four-hour clock and a light switch', table: Z(4, 2),
    about: 'Each symbol turns a four-hour clock and may flip a switch beside it.',
  }, {
    id: 'C2^3', name: 'ℤ₂ × ℤ₂ × ℤ₂', called: 'three light switches', table: Z(2, 2, 2),
    about: 'Each symbol says which of three switches to flip. Doing anything twice undoes it.',
  }, {
    id: 'D4', name: 'D₄', called: 'the symmetries of a square', table: D(4),
    about: 'Four turns and four flips of a square. Order matters.',
  }, {
    id: 'Q8', name: 'Q₈', called: 'the quaternions', table: Q8(),
    about: 'Hamilton’s numbers ±1, ±i, ±j and ±k, where i times j is k but j times i is −k.',
  }],
  9: [clock(9), {
    id: 'C3xC3', name: 'ℤ₃ × ℤ₃', called: 'two three-hour clocks', table: Z(3, 3),
    about: 'Each symbol turns two small clocks, separately.',
  }],
  10: [clock(10), {
    id: 'D5', name: 'D₅', called: 'the symmetries of a pentagon', table: D(5),
    about: 'Five turns and five flips of a pentagon. Order matters.',
  }],
};

export const SIZES = Object.keys(GROUPS).map(Number);
export const groupById = (n, id) => GROUPS[n].find((g) => g.id === id);
