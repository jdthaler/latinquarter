// robot.js: the robot fills in the squares that its rules settle. Its squares
// are worked out from the player's, never saved with them, so taking a move
// back takes back everything the robot did because of it.

import { board, lineSteps, cornerSteps } from './puzzle.js';

/** The rules it can follow, by the names of their steps in puzzle.js. Each has a
 *  4×4 picture, where a minus is the square the robot fills. */
export const RULES = {
  only: {
    name: 'The only number that fits', about: 'Its row and column already have all the others.',
    picture: [0, 0, 3, 0, 1, 2, -4, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  place: {
    name: 'The only square left for a number', about: 'It can’t go anywhere else in that row or column.',
    picture: [1, 0, 0, 0, 0, 2, -1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  },
  corner: {
    name: 'The fourth corner', about: 'Two rectangles agree at three corners, so they agree at the fourth.',
    picture: [1, 2, 0, 0, 3, 4, 0, 0, 0, 0, 1, 2, 0, 0, 3, -4],
  },
};

/** Fill in `grid` by these rules until nothing more follows, adding each step
 *  to `done`. It never makes a repeat, even when the player has a mistake. */
function run(n, grid, rules, done, diagonal) {
  const { lines } = board(n), at = grid.map((_, i) => lines.filter((l) => l.includes(i)).flat());
  for (let more = true; more;) {
    more = false;
    const fill = (steps) => { for (const s of steps.values()) if (!grid[s.cell] && !at[s.cell].some((i) => grid[i] === s.v)) { grid[s.cell] = s.v; done.set(s.cell, s); more = true; } };
    fill(lineSteps(n, grid, rules));
    if (!more && rules.includes('corner')) fill(cornerSteps(n, grid, diagonal));
  }
}

/** The robot's squares, as a Map from square to step, in the order it fills
 *  them. `played` is the grid with the givens and the player's own symbols. With
 *  `before`, its squares so far, it carries on from there; without, it starts
 *  again from the givens. `diagonal` is the puzzle's. */
export function settle(n, givens, played, rules, before, diagonal = false) {
  const done = new Map([...before || []].filter(([i]) => !played[i])), grid = before ? played.map((v, i) => v || done.get(i)?.v || 0) : [...givens];
  run(n, grid, rules, done, diagonal);
  if (before) return done;
  played.forEach((v, i) => { if (v) { grid[i] = v; done.delete(i); } });
  run(n, grid, rules, done, diagonal);
  return done;
}
