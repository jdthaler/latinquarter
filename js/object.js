// object.js: what each group acts on, for the maths page: a clock, a triangle,
// light switches and so on. An object is { moves, draw, note }. `moves` are the basic
// elements, from which the group makes all the others, and draw(s, m, u) is the
// object as element s leaves it, with move m done on top as far as u, from 0 to 1.
// `note` is anything about the drawing that the group's own words don't say.

import { standing } from './lines.js';

const TURN = 2 * Math.PI, range = (n) => Array.from({ length: n }, (_, i) => i), mix = (a, b, u) => a + (b - a) * u;
const at = (cx, cy, r, turn) => [cx + r * Math.sin(turn * TURN), cy - r * Math.cos(turn * TURN)];
const text = (x, y, size, words, more = '') => `<text x="${x}" y="${y + size * .34}" font-size="${size}" text-anchor="middle" ${more}>${words}</text>`;

/* ---------- clocks and switches ---------- */

/** A clock of n hours, with its hand at `hour`, which need not be a whole one. */
function clock(cx, cy, r, n, hour, name = '', back = false) {
  const [x, y] = at(cx, cy, r - 15, hour / n), [hx, hy] = at(cx, cy, r + 13, (back ? -.32 : .32) / 2), [tx, ty] = at(cx, cy, r + 13, 0), s = back ? -1 : 1;
  const way = name ? `<path class="way" d="M${tx} ${ty}A${r + 13} ${r + 13} 0 0 ${back ? 0 : 1} ${hx} ${hy}m${-7 * s} -5.500l${7 * s} 5.500 ${-8.500 * s} 2"/>` : '';
  return `<circle class="face" cx="${cx}" cy="${cy}" r="${r}"/>${range(n).map((k) => { const [a, b] = at(cx, cy, r - 7, k / n); return `<circle class="hour" cx="${a}" cy="${b}" r="2.600"/>`; }).join('')}${way}
    <path class="hand" d="M${cx} ${cy}L${x} ${y}"/><circle class="hub" cx="${cx}" cy="${cy}" r="5"/>${name ? text(cx, cy + r + 20, 17, name) : ''}`;
}
/** A light switch that is as far on as `on`, and its lamp. */
function lightSwitch(cx, cy, on, name) {
  return `<circle class="lamp" cx="${cx}" cy="${cy - 46}" r="15"/><circle class="lit" cx="${cx}" cy="${cy - 46}" r="15" opacity="${on}"/>
    <rect class="track" x="${cx - 15}" y="${cy - 21}" width="30" height="54" rx="15"/><circle class="knob" cx="${cx}" cy="${mix(cy + 18, cy - 6, on)}" r="11"/>${text(cx, cy + 53, 17, name)}`;
}
const toggled = (on, pressed, u) => (pressed ? mix(+on, +!on, u) : +on);

/* A clock by itself has the elements for its hours. */
const oneClock = (g) => ({
  moves: ['R'],
  draw: (s, m, u) => `<circle class="face" cx="120" cy="95" r="52"/>${(() => { const [x, y] = at(120, 95, 46, (s + u) / g.n); return `<path class="hand" d="M120 95L${x} ${y}"/>`; })()}<circle class="hub" cx="120" cy="95" r="6"/>
    ${range(g.n).map((k) => { const [x, y] = at(120, 95, 75, k / g.n), r = g.n > 9 ? 16 : 18; return `<g transform="translate(${x - r} ${y - r}) scale(${r / 24})">${standing(k + 1, g.names[k], true)}</g>`; }).join('')}`,
});
const switches = (count) => ({
  moves: [...'ABC'].slice(0, count),
  draw: (s, m, u) => range(count).map((k) => lightSwitch(120 + (k - (count - 1) / 2) * 62, 92, toggled((s >> k) & 1, m === 1 << k, u), 'ABC'[k])).join(''),
});
/** A clock of a hours and then one of b, or a switch. `tangled` if the first runs
 *  backwards at the odd hours of the second. */
const pair = (a, b, tangled) => ({
  moves: ['R', 'S'],
  note: tangled ? 'The arrow beside each clock is the way it will go next.' : '',
  draw: (s, m, u) => {
    const x = Math.floor(s / b), y = s % b, back = tangled && y % 2 === 1, hour = x + (m === b ? (back ? -u : u) : 0);
    return clock(68, 84, 44, a, hour, 'R', back) + (b === 2 ? lightSwitch(176, 84, toggled(y, m === 1, u), 'S') : clock(174, 84, 44, b, y + (m === 1 ? u : 0), 'S'));
  },
});

/* ---------- things that turn in space ---------- */

const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
/** Point p turned by so much of a turn about an axis of length 1. */
function spin(p, [x, y, z], part) {
  const c = Math.cos(part * TURN), s = Math.sin(part * TURN), d = dot(p, [x, y, z]) * (1 - c);
  return [p[0] * c + (y * p[2] - z * p[1]) * s + x * d, p[1] * c + (z * p[0] - x * p[2]) * s + y * d, p[2] * c + (x * p[1] - y * p[0]) * s + z * d];
}
const see = ([x, y]) => `${(120 + x).toFixed(2)} ${(95 - y).toFixed(2)}`;
/** Numbered corners, the nearest on top. */
const corners = (points) => points.map((p, k) => [p, k]).sort(([p], [q]) => p[2] - q[2]).map(([p, k]) => `<g transform="translate(${see(p)})"><circle class="corner" r="13"/>${text(0, 0, 17, k + 1)}</g>`).join('');
/** A flat shape between its corners, one colour in front and another behind. */
const sheet = (points) => {
  const [a, b, c] = points, front = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
  return `<path class="${front ? 'front' : 'behind'}" d="M${points.map(see).join('L')}Z"/>`;
};
const Y = [0, 1, 0], Z = [0, 0, 1];

/** A polygon of k sides: R turns it clockwise and F flips it about the dashed line. */
function polygon(k) {
  const home = range(k).map((i) => { const [x, y] = at(0, 0, 72, i / k); return [x, -y, 0]; });
  return {
    moves: ['R', 'F'],
    draw: (s, m, u) => {
      const now = home.map((p) => spin(s >= k ? spin(p, Y, .5) : p, Z, -(s % k) / k)).map((p) => (m === 1 ? spin(p, Z, -u / k) : m === k ? spin(p, Y, u / 2) : p));
      return `<path class="axis" d="M120 3V187"/>${sheet(now)}${corners(now)}`;
    },
  };
}

/** A tetrahedron, of which `names` says which corner is now in each place. */
function tetrahedron({ names }) {
  // at the top, on the left, on the right and in front, seen from a little above
  const low = [-1 / 3, 1 / 3, 0].map((t) => [Math.sin(t * TURN) * .943, -1 / 3, Math.cos(t * TURN) * .943]);
  const home = [[0, 1, 0], ...low].map((p) => spin(spin(p, Y, .03), [1, 0, 0], .05).map((x) => x * 80)), moves = ['1342', '2143'];
  const places = (s) => (s ? [...names[s]].map((d) => d - 1) : [0, 1, 2, 3]);
  // move m takes what is in place q[i] to place i: about which axis is that, and how far?
  const turn = (m) => {
    const q = places(m), still = q.findIndex((x, i) => x === i), moved = still === 0 ? 1 : 0, axis = still < 0 ? home[0].map((x, j) => x + home[q[0]][j]) : home[still], unit = axis.map((x) => x / Math.hypot(...axis));
    const lands = (part) => Math.hypot(...spin(home[q[moved]], unit, part).map((x, j) => x - home[moved][j])) < 1;
    return [unit, [1 / 2, 1 / 3, -1 / 3].find(lands)];
  };
  return {
    moves,
    note: 'Here the digits are the corners now at the top, on the left, on the right and in front.',
    draw: (s, m, u) => {
      const now = []; places(s).forEach((c, place) => { now[c] = home[place]; });
      const p = m ? now.map((x) => { const [axis, part] = turn(m); return spin(x, axis, part * u); }) : now;
      const sides = [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]].map((f) => [f, f.reduce((t, c) => t + p[c][2], 0)]).sort((a, b) => a[1] - b[1]);
      return sides.map(([f]) => `<path class="side" d="M${f.map((c) => see(p[c])).join('L')}Z"/>`).join('') + corners(p);
    },
  };
}

/** A card hanging from a ribbon. i, j and k each turn it half-way about one of its
 *  own axes, and the ribbon counts half-twists: none for 1, one for i, j and k, two
 *  for −1 and three for −i, −j and −k. Four come undone. */
function card() {
  const home = [[-52, 33, 0], [52, 33, 0], [52, -33, 0], [-52, -33, 0]], AXES = [null, [1, 0, 0], Y, Z];
  const twists = (s) => (s % 2 ? 2 : 0) + (s > 1 ? 1 : 0), lower = (p) => [p[0], p[1] - 42, p[2]];
  return {
    moves: ['i', 'j', 'k'],
    note: 'Here each of i, j and k turns a card half-way about one of its own axes. Two half-turns bring the card back, but leave a full twist in its ribbon: that is −1. Four undo everything.',
    draw: (s, m, u) => {
      const unit = s >> 1, axis = AXES[m >> 1], own = axis && (unit ? spin(axis, AXES[unit], .5) : axis);
      const now = home.map((p) => (unit ? spin(p, AXES[unit], .5) : p)).map((p) => (own ? spin(p, own, u / 2) : p)).map(lower);
      const from = twists(s), to = m ? twists(Q8[s][m]) : from, h = from === 3 && to === 0 ? (u < .7 ? mix(3, 4, u / .7) : mix(4, 0, (u - .7) / .3)) : mix(from, to, u);
      const top = 12, end = 103, steps = 60, wide = (t) => 15 * Math.cos(Math.PI * h * t), last = wide(1), piece = (w, v, y, z) => `<path class="${w + v > 0 ? 'ribbon' : 'ribbon under'}" d="M${120 - w} ${y}H${120 + w}L${120 + v} ${z}H${120 - v}Z"/>`;
      const ribbon = range(steps).map((i) => piece(wide(i / steps), wide((i + 1) / steps), mix(top, end, i / steps), mix(top, end, (i + 1) / steps))).join('') + piece(last, last, end, 137);
      return `${ribbon}<path class="bar" d="M92 10H148"/>${sheet(now)}${corners(now)}`;
    },
  };
}
let Q8;

/** What group g acts on. */
export function object(g) {
  if (g.id === 'Q8') { Q8 = g.table; return card(); }
  if (g.id === 'A4') return tetrahedron(g);
  if (g.id === 'V4' || g.id === 'C2^3') return switches(g.n === 4 ? 2 : 3);
  if (g.id === 'Dic3') return pair(3, 4, true);
  const two = /^C(\d)xC(\d)$/.exec(g.id);
  return two ? pair(+two[1], +two[2]) : g.names.includes('F') ? polygon(g.n / 2) : oneClock(g);
}
