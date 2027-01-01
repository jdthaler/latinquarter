// moves.js: a game's moves, packed small enough to save after every one of
// them: the first position whole, then only the squares that change.

const same = (a = [], b = []) => a.length === b.length && a.every((v, k) => v === b[k]);

/** Positions { grid, notes, hints, selected }, oldest first, as plain arrays. */
export function pack(line) {
  const [first] = line;
  return [[first.grid, first.notes, first.hints, first.selected], ...line.slice(1).map((now, k) => {
    const before = line[k], squares = [];
    now.grid.forEach((v, i) => { if (v !== before.grid[i] || !same(now.notes[i], before.notes[i])) squares.push(now.notes[i] ? [i, v, now.notes[i]] : [i, v]); });
    return [now.hints, now.selected, squares];
  })];
}

export function unpack([[grid, notes, hints, selected], ...rest]) {
  const line = [{ grid, notes, hints, selected }];
  for (const [h, s, squares] of rest) {
    const before = line.at(-1), now = { grid: [...before.grid], notes: { ...before.notes }, hints: h, selected: s };
    for (const [i, v, marks] of squares) { now.grid[i] = v; if (marks) now.notes[i] = marks; else delete now.notes[i]; }
    line.push(now);
  }
  return line;
}

export const samePosition = (a, b) => same(a.grid, b.grid) && a.grid.every((_, i) => same(a.notes[i], b.notes[i]));
