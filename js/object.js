// object.js: what each group acts on, for the maths page: a clock, a triangle,
// light switches and so on. An object is { moves, draw, note }. `moves` are the basic
// elements, from which the group makes all the others, and draw(s, m, u) is the
// object as element s leaves it, with move m done on top as far as u, from 0 to 1.
// A product g·h is h first and then g, as usual, so that leaves it as m·s does.
// `note` is anything about the drawing that the group's own words don't say.

import { LINES, standing } from './lines.js';

const TURN = 2 * Math.PI, range = (n) => Array.from({ length: n }, (_, i) => i), mix = (a, b, u) => a + (b - a) * u;
const at = (cx, cy, r, turn) => [cx + r * Math.sin(turn * TURN), cy - r * Math.cos(turn * TURN)];
const text = (x, y, size, words, more = '') => `<text x="${x}" y="${y + size * .34}" font-size="${size}" text-anchor="middle" ${more}>${words}</text>`;

/* ---------- clocks and switches ---------- */

/** A clock of n hours, with its hand at `hour`, which need not be a whole one. */
function clock(cx, cy, r, n, hour, name = '') {
  const [x, y] = at(cx, cy, r - 15, hour / n);
  return `<circle class="face" cx="${cx}" cy="${cy}" r="${r}"/>${range(n).map((k) => { const [a, b] = at(cx, cy, r - 7, k / n); return `<circle class="hour" cx="${a}" cy="${b}" r="2.600"/>`; }).join('')}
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
/** A clock of a hours and then one of b, or a switch. */
const pair = (a, b) => ({
  moves: ['R', 'S'],
  draw: (s, m, u) => {
    const x = Math.floor(s / b) + (m === b ? u : 0), y = s % b;
    return clock(68, 84, 44, a, x, 'R') + (b === 2 ? lightSwitch(176, 84, toggled(y, m === 1, u), 'S') : clock(174, 84, 44, b, y + (m === 1 ? u : 0), 'S'));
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

/** A polygon of k sides: R turns it clockwise and F flips it about the dashed line.
 *  FR² is two turns and then the flip. */
const shape = (k, size) => range(k).map((i) => { const [x, y] = at(0, 0, size, i / k); return [x, -y, 0]; });
const turned = (p, part) => spin(p, Z, -part), flipped = (p, part = 1) => spin(p, Y, part / 2);
function polygon(k) {
  const home = shape(k, 72);
  return {
    moves: ['R', 'F'],
    draw: (s, m, u) => {
      const now = home.map((p) => turned(p, (s % k) / k)).map((p) => (s >= k ? flipped(p) : p)).map((p) => (m === 1 ? turned(p, u / k) : m === k ? flipped(p, u) : p));
      return `<path class="axis" d="M120 3V187"/>${sheet(now)}${corners(now)}`;
    },
  };
}
/** A triangle and a four-hour clock, tied together: R turns the one, and S flips it and
 *  turns the other on by an hour. R²S³ is three S and then two R. */
function tied() {
  const home = shape(3, 50);
  return {
    moves: ['R', 'S'],
    draw: (s, m, u) => {
      const x = s >> 2, y = s % 4, now = home.map((p) => (y % 2 ? flipped(p) : p)).map((p) => turned(p, x / 3)).map((p) => (m === 4 ? turned(p, u / 3) : m === 1 ? flipped(p, u) : p));
      return `<g transform="translate(-54 6)"><path class="axis" d="M120 22V162"/>${sheet(now)}${corners(now)}</g>${clock(180, 101, 42, 4, y + (m === 1 ? u : 0))}`;
    },
  };
}

/** A tetrahedron, of which `names` says where each corner has gone. */
function tetrahedron({ names }) {
  // at the top, on the left, on the right and in front, seen from a little above
  const low = [-1 / 3, 1 / 3, 0].map((t) => [Math.sin(t * TURN) * .943, -1 / 3, Math.cos(t * TURN) * .943]);
  const home = [[0, 1, 0], ...low].map((p) => spin(spin(p, Y, .03), [1, 0, 0], .05).map((x) => x * 80)), moves = ['1342', '2143'];
  const places = (s) => (s ? [...names[s]].map((d) => d - 1) : [0, 1, 2, 3]);   // where each corner goes
  // move m takes what is in place i to place q[i]: about which axis is that, and how far?
  const turn = (m) => {
    const q = places(m), still = q.findIndex((x, i) => x === i), moved = still === 0 ? 1 : 0, axis = still < 0 ? home[0].map((x, j) => x + home[q[0]][j]) : home[still], unit = axis.map((x) => x / Math.hypot(...axis));
    const lands = (part) => Math.hypot(...spin(home[moved], unit, part).map((x, j) => x - home[q[moved]][j])) < 1;
    return [unit, [1 / 2, 1 / 3, -1 / 3].find(lands)];
  };
  return {
    moves,
    note: 'Place 1 is the top, 2 the left, 3 the right and 4 the front.',
    draw: (s, m, u) => {
      const now = places(s).map((place) => home[place]);
      const p = m ? now.map((x) => { const [axis, part] = turn(m); return spin(x, axis, part * u); }) : now;
      const sides = [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]].map((f) => [f, f.reduce((t, c) => t + p[c][2], 0)]).sort((a, b) => a[1] - b[1]);
      return sides.map(([f]) => `<path class="side" d="M${f.map((c) => see(p[c])).join('L')}Z"/>`).join('') + corners(p);
    },
  };
}

/** The quaternions, as a Métro map of four stations. i goes along one line, between 1 and
 *  i and between j and k, and j along the other, between 1 and j and between k and i. Each
 *  stretch has an arrow, and going against it changes the sign. One of the four points
 *  the other way from the one across from it, which is all that makes ij and ji differ. */
function map({ table, names }) {
  const I = names.indexOf('i'), J = names.indexOf('j'), K = names.indexOf('k'), PLACE = { 0: [58, 34], [I]: [182, 34], [J]: [58, 156], [K]: [182, 156] };
  const plus = (s) => s - (s % 2), put = (s) => PLACE[plus(s)];   // −x comes after x in the table
  const line = ([from, to, m]) => {
    const [a, b] = PLACE[from], [x, y] = PLACE[to];
    return `<path d="M${a} ${b}L${x} ${y}" stroke="${LINES[m + 1][0]}"/><path class="to" d="M-7-9L5 0l-12 9" transform="translate(${(a + x) / 2} ${(b + y) / 2}) rotate(${(Math.atan2(y - b, x - a) / TURN) * 360})" stroke="${LINES[m + 1][0]}"/>`;
  };
  const lines = [[0, I, I], [J, K, I], [0, J, J], [K, I, J]].map(line).join('');
  const stations = Object.entries(PLACE).map(([s, [x, y]]) => `<circle class="corner" cx="${x}" cy="${y}" r="14"/>${text(x, y, 17, names[s])}`).join('');
  return {
    moves: ['i', 'j'],
    note: 'Here they are as a Métro map: i takes you along one line and j along the other, and going against an arrow changes the sign. So i and i again is −1. And j and then i is k, but i and then j is −k.',
    draw: (s, m, u) => {
      const end = m ? table[m][s] : s, [a, b] = put(s), [x, y] = put(end), now = u < .5 ? s : end, turning = s % 2 === end % 2 ? 1 : Math.abs(Math.cos(u * Math.PI));
      return `<g class="metro">${lines}</g>${stations}<g transform="translate(${mix(a, x, u)} ${mix(b, y, u)}) scale(${Math.max(.02, turning)} 1)"><circle class="train" r="22"/><g transform="translate(-19 -19) scale(${19 / 24})">${standing(now + 1, names[now], true)}</g></g>`;
    },
  };
}

/** What group g acts on. */
export function object(g) {
  if (g.id === 'Q8') return map(g);
  if (g.id === 'A4') return tetrahedron(g);
  if (['C2', 'V4', 'C2^3'].includes(g.id)) return switches(Math.log2(g.n));
  if (g.id === 'Dic3') return tied();
  const two = /^C(\d)xC(\d)$/.exec(g.id);
  return two ? pair(+two[1], +two[2]) : g.names.includes('F') ? polygon(g.n / 2) : oneClock(g);
}
