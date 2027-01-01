// moves.js: a game's moves, packed small enough to save after every one of
// them: the first position whole, then only the squares that change.

const same = (a, b) => a.length === b.length && a.every((v, k) => v === b[k]);
export const samePosition = (a, b) => same(a.grid, b.grid);

/** Positions { grid, hints, selected }, oldest first, as plain arrays. */
export function pack(line) {
  const [first] = line;
  return [[first.grid, first.hints, first.selected], ...line.slice(1).map((now, k) => [now.hints, now.selected, now.grid.flatMap((v, i) => (v === line[k].grid[i] ? [] : [[i, v]]))])];
}

/** The positions again, and which of them `at` is. Until 0.5 there were notes:
 *  they came second in the first position and last in each square, and a move
 *  that only changed notes is left out. */
export function unpack([[grid, ...more], ...rest], at) {
  const [hints, selected] = more.slice(-2), line = [{ grid, hints, selected }];
  let here = at;
  rest.forEach(([h, s, squares], k) => {
    const before = line.at(-1), now = { grid: [...before.grid], hints: h, selected: s };
    for (const [i, v] of squares) now.grid[i] = v;
    if (!samePosition(before, now)) line.push(now); else if (k < at) here--;
  });
  return { line, at: here };
}
