// newgame.js: the New game panel. It looks like Settings, but nothing happens
// to the puzzle on the page until Start, or one of the unfinished ones, is pressed.

import { LINES } from './lines.js';
import { SIZES } from './groups.js';
import { LEVELS, parse, fresh } from './puzzle.js';
import { store } from './store.js';

const $ = (id) => document.getElementById(id);
let choice = {}, begin = () => {};

/** A small finished grid. */
function picture(n) {
  const squares = Array.from({ length: n * n }, (_, i) => { const r = (i / n) | 0, c = i % n, [colour] = LINES[((r + c) % n) + 1]; return `<circle cx="${c + 0.5}" cy="${r + 0.5}" r=".44" fill="${colour}"/>`; });
  return `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true">${squares.join('')}</svg>`;
}

function build() {
  $('levels').innerHTML = LEVELS.map((l) => `<button type="button" data-level="${l}">${l[0].toUpperCase()}${l.slice(1)}</button>`).join('');
  const on = (el, act) => $(el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act(b.dataset); });
  on('sizes', (d) => { choice.n = +d.n; sync(); });
  on('levels', (d) => { choice.level = d.level; sync(); });
  on('flips', (d) => { choice.diagonal = d.diagonal === 'true'; sync(); });
  on('going', (d) => go(d.name));
  $('start').addEventListener('click', () => go(fresh(choice.n, choice.level, choice.diagonal)));
}
function go(name) { $('new-game').close(); begin(name); }

function sync() {
  for (const b of $('sizes').children) b.setAttribute('aria-pressed', +b.dataset.n === choice.n);
  for (const b of $('levels').children) b.setAttribute('aria-pressed', b.dataset.level === choice.level);
  for (const b of $('flips').children) b.setAttribute('aria-pressed', b.dataset.diagonal === String(choice.diagonal));
}

/** Opens with the size, the level and the flips of the puzzle on the page already chosen. */
export function openNewGame(current, onBegin) {
  if (!$('levels').children.length) build();
  begin = onBegin;
  const { n, level, diagonal } = parse(current);
  choice = { n, level, diagonal };
  $('sizes').innerHTML = SIZES.map((k) => `<button type="button" data-n="${k}" aria-label="${k} by ${k}">${picture(k)}<span>${k} × ${k}</span></button>`).join('');
  const going = Object.entries(store.games).filter(([name, g]) => name !== current && !g.done).sort(([, a], [, b]) => b.at - a.at).slice(0, 3);
  $('unfinished').hidden = !going.length;
  $('going').innerHTML = going.map(([name, g]) => { const p = parse(name); return `<button type="button" data-name="${name}" title="${g.grid.filter((v) => !v).length} to go"><b>${p.n} × ${p.n}</b><span>${p.level}${p.diagonal ? ' <svg class="icon" role="img" aria-label="with diagonal flips"><use href="#i-diagonal"/></svg>' : ''}</span></button>`; }).join('');
  sync();
  $('new-game').showModal();
  $('new-game').scrollTop = 0;
}
