// moves.js: a game's moves, packed small enough to save after every one of
// them: the first position whole, then only the squares that change.

const same = (a, b) => a.length === b.length && a.every((v, k) => v === b[k]);
export const samePosition = (a, b) => same(a.grid, b.grid);

/** Positions { grid, hints, selected }, oldest first, as plain arrays. */
export function pack(line) {
  const [first] = line;
  return [[first.grid, first.hints, first.selected], ...line.slice(1).map((now, k) => [now.hints, now.selected, now.grid.flatMap((v, i) => (v === line[k].grid[i] ? [] : [[i, v]]))])];
}

/** The positions again. */
export function unpack([[grid, hints, selected], ...rest]) {
  const line = [{ grid, hints, selected }];
  for (const [h, s, squares] of rest) {
    const now = [...line.at(-1).grid];
    for (const [i, v] of squares) now[i] = v;
    line.push({ grid: now, hints: h, selected: s });
  }
  return line;
}
