// puzzle.js: a grid's rectangles, the steps that solve it, and hints. The puzzles
// themselves come from maker.js.
//
// A grid is an array of n×n numbers read row by row: 1 to n, or 0 for an empty
// square. The two rules are that no number repeats in a row or column, and the
// corner rule: whenever two rectangles agree at three corners, they agree at the
// fourth. A rectangle can be any way round, flipped or turned on its side. In the
// advanced kind of puzzle it can only be flipped left-right or up-down, and there a
// puzzle's `diagonal` is false.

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

/** A rectangle laid on its side: its second and third corners change places. */
export const aside = ([a, b, c, d]) => [a, c, b, d];

/** Every square the corner rule settles at once: Map square → step. In a step each
 *  corner of `from` has the number of the same one in `to`. Without `diagonal` a
 *  rectangle on its side doesn't count. */
export function cornerSteps(n, grid, diagonal = true) {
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
export function hint(n, grid, diagonal = true) {
  return lineHint(n, grid) || cornerHint(n, grid, diagonal);
}
