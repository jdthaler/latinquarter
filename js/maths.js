// maths.js: the maths page's hidden tables, shuffled and put in order, and what
// each group acts on.

import { ALL, Z2, commutes } from './groups.js';
import { random, shuffle } from './puzzle.js';
import { standing, tile } from './lines.js';
import { light } from './mode.js';
import { object } from './object.js';
import { picture } from './picture.js';
import { store } from './store.js';

const $ = (id) => document.getElementById(id);
const { motion } = store.settings;
light();

const all = [Z2, ...ALL];
const still = !motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
let g = all.find((x) => x.id === 'S3'), ordered = false, rows, cols;
let thing, state, run = 0;   // what it acts on, the element it has come to, and its animation

function show(group) {
  g = group; ordered = false;
  const { n } = g, rnd = random(g.id), r = [...Array(n).keys()];
  rows = shuffle(r, rnd); cols = shuffle(r, rnd);
  $('table').parentElement.style.setProperty('--n', n);
  $('table').innerHTML = rows.flatMap((a) => cols.map((b) => `<span class="cell">${tile(g.table[a][b] + 1)}</span>`)).join('');
  for (const b of $('groups').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.id === g.id);
  thing = object(g); state = 0;
  $('moves').innerHTML = thing.moves.map((name) => { const m = g.names.indexOf(name); return `<button type="button" data-m="${m}" aria-label="Do ${name}">${standing(m + 1, name)}</button>`; }).join('');
  cancelAnimationFrame(run);
  $('object').innerHTML = thing.draw(0, 0, 0);
  $('sum').innerHTML = named(0); $('sum-words').textContent = '';
  caption();
}
const named = (x) => standing(x + 1, g.names[x]);

/** Move `el` in from where `rect` is. */
function fly(el, rect, delay, duration) {
  const to = el.getBoundingClientRect(), x = rect.x + rect.width / 2 - to.x - to.width / 2, y = rect.y + rect.height / 2 - to.y - to.height / 2;
  el.animate([{ transform: `translate(${x}px, ${y}px) scale(${rect.width / to.width})` }, { transform: 'none' }], { delay, duration, fill: 'backwards', easing: 'cubic-bezier(.4, 0, .2, 1)' });
}

/** Do basic element m after whatever has been done so far, and show where that is in
 *  the table: where the row of m meets the column of the other. A product is done from
 *  right to left, so what there was slides to the back of the sum, m comes down from its
 *  button to multiply it from the left, the object moves, and then there is the result. */
function act(m) {
  const from = state, draw = thing.draw, had = $('sum').lastElementChild.getBoundingClientRect(), key = $('moves').querySelector(`[data-m="${m}"]`).getBoundingClientRect();
  state = g.table[m][from];
  $('sum').innerHTML = `${named(m)}<b>·</b>${named(from)}<b>=</b>${named(state)}`;
  $('sum-words').textContent = `${g.names[m]} after ${g.names[from]} is ${g.names[state]}`;
  const mark = (found) => [...$('table').children].forEach((c, i) => { const r = rows[(i / g.n) | 0] === m, k = cols[i % g.n] === from; c.className = `cell${r && k && found ? ' selected' : r || k ? ' line' : ''}`; });
  cancelAnimationFrame(run);
  const end = () => { $('object').innerHTML = draw(state, 0, 0); mark(true); };
  if (still) return end();
  const [b, dot, a, equals, result] = $('sum').children, wait = 620, turn = 800, show = (el, delay) => el.animate([{ opacity: 0, scale: .5 }, { opacity: 1, scale: 1 }], { delay, duration: 220, fill: 'backwards', easing: 'ease-out' });
  fly(a, had, 0, 380); fly(b, key, 240, 380); show(dot, 300); show(equals, wait + turn - 180); show(result, wait + turn - 60);
  mark(false);
  const start = performance.now() + wait;
  const frame = (now) => {
    const t = Math.max(0, now - start) / turn;
    if (t >= 1) return end();
    $('object').innerHTML = draw(from, m, t * t * (3 - 2 * t));
    run = requestAnimationFrame(frame);
  };
  frame(start - wait);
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

$('groups').innerHTML = [['Order doesn’t matter', true], ['Order matters', false]].map(([title, kind]) => `<h3>${title}</h3><div>${all.filter((x) => commutes(x) === kind).map((x) => `<button type="button" data-id="${x.id}" aria-label="${x.name}, ${x.n} by ${x.n}">${x.name}</button>`).join('')}</div>`).join('');
$('groups').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(all.find((x) => x.id === b.dataset.id)); });
$('order').addEventListener('click', order);
$('moves').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act(+b.dataset.m); });
/** From a solved puzzle the address names its group, as in #D4: show that one, put it
 *  in order, and go straight to it. */
function arrive() {
  let name = '';
  try { name = decodeURIComponent(location.hash.slice(1)); } catch { /* not an address of ours */ }
  const asked = all.find((x) => x.id === name);
  show(asked || g);
  if (!asked) return;
  order();
  $('groups').parentElement.scrollIntoView();
}
addEventListener('hashchange', arrive);
arrive();

// Two tables in order, each with two rectangles that have the same first corner and the
// same two beside it, but with one on its side: where order doesn't matter their last
// corners are the same, and where it does they aren't.
for (const [id, from, to] of [['C6', [0, 1, 12, 13], [21, 23, 27, 29]], ['S3', [0, 1, 18, 19], [28, 26, 22, 20]]]) {
  const x = all.find((y) => y.id === id);
  $(`mirror-${id}`).innerHTML = picture(x.n, x.table.flat().map((v) => v + 1), { from, to, face: (v) => standing(v, x.names[v - 1]) });
}
