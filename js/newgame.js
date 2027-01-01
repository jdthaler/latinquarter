// newgame.js: the New game panel. It looks like Settings, but nothing happens
// to the puzzle on the page until Start, or one of the unfinished ones, is pressed.

import { LOOKS } from './looks.js';
import { SIZES } from './groups.js';
import { LEVELS, parse, fresh } from './puzzle.js';
import { store } from './store.js';

const $ = (id) => document.getElementById(id);
const ABOUT = { easy: 'most given', medium: 'fewer given', hard: 'fewest given' };
let choice = {}, begin = () => {};

/** A small finished grid in the look's own colours. */
function picture(n) {
  const { ink } = LOOKS[store.settings.look];
  const squares = Array.from({ length: n * n }, (_, i) => { const r = (i / n) | 0, c = i % n, k = ink[((r + c) % n) + 1]; return `<rect x="${c + 0.06}" y="${r + 0.06}" width=".88" height=".88" fill="${k.flat || k.bg}"/>`; });
  return `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true">${squares.join('')}</svg>`;
}

function build() {
  $('levels').innerHTML = LEVELS.map((l) => `<button type="button" data-level="${l}"><b>${l[0].toUpperCase()}${l.slice(1)}</b><span>${ABOUT[l]}</span></button>`).join('');
  const on = (el, act) => $(el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act(b.dataset); });
  on('sizes', (d) => { choice.n = +d.n; sync(); });
  on('levels', (d) => { choice.level = d.level; sync(); });
  on('going', (d) => go(d.name));
  $('start').addEventListener('click', () => go(fresh(choice.n, choice.level)));
}
function go(name) { $('new-game').close(); begin(name); }

function sync() {
  for (const b of $('sizes').children) b.setAttribute('aria-pressed', +b.dataset.n === choice.n);
  for (const b of $('levels').children) b.setAttribute('aria-pressed', b.dataset.level === choice.level);
}

/** Opens with the size and level of the puzzle on the page already chosen. */
export function openNewGame(current, onBegin) {
  if (!$('levels').children.length) build();
  begin = onBegin;
  const { n, level } = parse(current);
  choice = { n, level };
  $('sizes').innerHTML = SIZES.map((k) => `<button type="button" data-n="${k}" aria-label="${k} by ${k}">${picture(k)}<span>${k} × ${k}</span></button>`).join('');
  const going = Object.entries(store.games).filter(([name, g]) => name !== current && !g.done).sort(([, a], [, b]) => b.at - a.at).slice(0, 3);
  $('unfinished').hidden = !going.length;
  $('going').innerHTML = going.map(([name, g]) => { const p = parse(name); return `<button type="button" data-name="${name}"><b>${p.n} × ${p.n}</b><span>${p.level}, ${g.grid.filter((v) => !v).length} to go</span></button>`; }).join('');
  sync();
  $('new-game').showModal();
  $('new-game').scrollTop = 0;
}
