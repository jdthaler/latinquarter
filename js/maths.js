// maths.js: the maths page's hidden tables, shuffled and put in order, and what
// each group acts on.

import { GROUPS } from './groups.js';
import { random, shuffle } from './puzzle.js';
import { standing, tile } from './lines.js';
import { light } from './mode.js';
import { object } from './object.js';
import { store } from './store.js';

const $ = (id) => document.getElementById(id);
const { motion } = store.settings;
light();

const all = Object.entries(GROUPS).flatMap(([n, gs]) => gs.map((g) => ({ ...g, n: +n })));
const still = !motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
let g = all.find((x) => x.id === 'S3'), ordered = false, rows, cols;
let thing, state, run = 0;   // what it acts on, the element it has come to, and its animation

function show(group) {
  g = group; ordered = false;
  const { n } = g, rnd = random(g.id), r = [...Array(n).keys()];
  rows = shuffle(r, rnd); cols = shuffle(r, rnd);
  $('table').parentElement.style.setProperty('--n', n);
  $('table').innerHTML = rows.flatMap((a) => cols.map((b) => `<span class="cell">${tile(g.table[a][b] + 1)}</span>`)).join('');
  for (const b of $('groups').children) b.setAttribute('aria-pressed', b.dataset.id === g.id);
  thing = object(g); state = 0;
  $('moves').innerHTML = thing.moves.map((name) => { const m = g.names.indexOf(name); return `<button type="button" data-m="${m}" aria-label="Do ${name}">${standing(m + 1, name)}</button>`; }).join('');
  cancelAnimationFrame(run);
  $('object').innerHTML = thing.draw(0, 0, 0);
  $('sum').innerHTML = named(0); $('sum-words').textContent = '';
  caption();
}
const named = (x) => standing(x + 1, g.names[x]);

/** Do basic element m after whatever has been done so far, and show where that is in
 *  the table: where the row of the one meets the column of the other. */
function act(m) {
  const from = state, draw = thing.draw, start = performance.now();
  state = g.table[from][m];
  $('sum').innerHTML = `${named(from)}<b>·</b>${named(m)}<b>=</b>${named(state)}`;
  $('sum-words').textContent = `${g.names[from]} then ${g.names[m]} is ${g.names[state]}`;
  [...$('table').children].forEach((c, i) => { const r = rows[(i / g.n) | 0] === from, k = cols[i % g.n] === m; c.className = `cell${r && k ? ' selected' : r || k ? ' line' : ''}`; });
  cancelAnimationFrame(run);
  const frame = (now) => {
    const t = Math.min(1, Math.max(0, now - start) / 800);
    if (t < 1 && !still) { $('object').innerHTML = draw(from, m, t * t * (3 - 2 * t)); run = requestAnimationFrame(frame); } else $('object').innerHTML = draw(state, 0, 0);
  };
  frame(start);
}
function caption() {
  $('caption').textContent = `${g.name}, ${g.called}. ${g.about} ${thing.note || ''}`.trim();
  $('order').textContent = ordered ? 'Shuffle' : 'Put it in order';
}
/** Slide the rows and columns into order, and turn each number into what it stands
 *  for, or put it all back. */
async function order() {
  const now = ordered = !ordered, { n } = g, here = g, cells = [...$('table').children], wait = (ms) => (still ? 0 : new Promise((f) => setTimeout(f, ms)));
  const turn = () => {
    $('table').classList.toggle('turning', !still);
    cells.forEach((c, i) => { const v = g.table[rows[(i / n) | 0]][cols[i % n]]; c.innerHTML = now ? standing(v + 1, g.names[v]) : tile(v + 1); });
  };
  caption();
  if (!now) { turn(); await wait(450); }
  if (ordered !== now || g !== here) return;
  $('table').classList.toggle('sliding', !still);
  cells.forEach((c, i) => {
    c.style.setProperty('--dy', now ? rows[(i / n) | 0] - ((i / n) | 0) : 0);
    c.style.setProperty('--dx', now ? cols[i % n] - (i % n) : 0);
  });
  if (!now) return;
  await wait(1000);
  if (ordered === now && g === here) turn();
}

$('groups').innerHTML = all.map((x) => `<button type="button" data-id="${x.id}" aria-label="${x.name}, ${x.n} by ${x.n}">${x.name}</button>`).join('');
$('groups').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(all.find((x) => x.id === b.dataset.id)); });
$('order').addEventListener('click', order);
$('moves').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act(+b.dataset.m); });
show(g);
