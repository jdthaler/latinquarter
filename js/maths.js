// maths.js: the maths page's hidden tables, shuffled and put in order.

import { GROUPS } from './groups.js';
import { random, shuffle } from './puzzle.js';
import { LOOKS } from './looks.js';
import { tile } from './art.js';
import { store } from './store.js';
import { edges } from './edges.js';

const $ = (id) => document.getElementById(id);
const { look, set, motion } = store.settings;
document.documentElement.dataset.look = look;
document.querySelector('meta[name="theme-color"]').content = LOOKS[look].theme;

const all = Object.entries(GROUPS).flatMap(([n, gs]) => gs.map((g) => ({ ...g, n: +n })));
const still = !motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
let g = all.find((x) => x.id === 'S3'), ordered = false, rows, cols;

function show(group) {
  g = group; ordered = false;
  edges($('table').parentElement, null);
  const { n } = g, rnd = random(g.id), r = [...Array(n).keys()];
  rows = shuffle(r, rnd); cols = shuffle(r, rnd);
  $('table').parentElement.style.setProperty('--n', n);
  $('table').innerHTML = rows.flatMap((a) => cols.map((b) => `<span class="cell">${tile(look, set, g.table[a][b] + 1)}</span>`)).join('');
  for (const b of $('groups').children) b.setAttribute('aria-pressed', b.dataset.id === g.id);
  caption();
}
function caption() {
  $('caption').textContent = `${g.name}, ${g.called}. ${g.about}`;
  $('order').textContent = ordered ? 'Shuffle' : 'Put it in order';
}
function order() {
  ordered = !ordered;
  const { n } = g;
  $('table').classList.toggle('sliding', !still);
  [...$('table').children].forEach((c, i) => {
    c.style.setProperty('--dy', ordered ? rows[(i / n) | 0] - ((i / n) | 0) : 0);
    c.style.setProperty('--dx', ordered ? cols[i % n] - (i % n) : 0);
  });
  edges($('table').parentElement, ordered ? g.names : null);
  caption();
}

$('groups').innerHTML = all.map((x) => `<button type="button" data-id="${x.id}" aria-label="${x.name}, ${x.n} by ${x.n}">${x.name}</button>`).join('');
$('groups').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(all.find((x) => x.id === b.dataset.id)); });
$('order').addEventListener('click', order);
show(g);
