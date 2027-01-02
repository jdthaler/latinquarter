// newgame.js: the New game panel. It looks like Settings, but nothing happens
// to the puzzle on the page until Start, or one of the unfinished ones, is pressed.

import { LINES } from './lines.js';
import { SIZES } from './groups.js';
import { LEVELS, groupsOf } from './maker.js';
import { OLD_LEVELS, parse, fresh } from './puzzle.js';
import { store } from './store.js';

const $ = (id) => document.getElementById(id);
let choice = {}, begin = () => {};

/** A level as it is written: the newer ones are in French. */
export const named = (l) => `<span${LEVELS.includes(l) ? ' lang="fr"' : ''}>${l[0].toUpperCase()}${l.slice(1)}</span>`;

/** A small finished grid. */
function picture(n) {
  const squares = Array.from({ length: n * n }, (_, i) => { const r = (i / n) | 0, c = i % n, [colour] = LINES[((r + c) % n) + 1]; return `<circle cx="${c + 0.5}" cy="${r + 0.5}" r=".44" fill="${colour}"/>`; });
  return `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true">${squares.join('')}</svg>`;
}

function build() {
  $('levels').innerHTML = LEVELS.map((l) => `<button type="button" data-level="${l}">${named(l)}</button>`).join('');
  const on = (el, act) => $(el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) act(b.dataset); });
  on('kind', (d) => { choice.diagonal = d.diagonal === 'true'; sync(); });
  on('sizes', (d) => { choice.n = +d.n; sync(); });
  on('levels', (d) => { choice.level = d.level; sync(); });
  on('going', (d) => go(d.name));
  $('start').addEventListener('click', () => { const { n, level } = made(); go(fresh(n, level, choice.diagonal)); });
}
/** What Start makes: the nearest size that there is of this kind, and for the smallest
 *  ones, which are all easy, the first level. */
function made() {
  const sizes = SIZES.filter((n) => groupsOf(n, !choice.diagonal).length), n = sizes.includes(choice.n) ? choice.n : sizes.find((k) => k > choice.n) || sizes.at(-1);
  return { sizes, n, level: n < 5 ? LEVELS[0] : choice.level };
}
function go(name) { $('new-game').close(); begin(name); }

function sync() {
  const { sizes, n, level } = made();
  for (const b of $('kind').children) b.setAttribute('aria-pressed', b.dataset.diagonal === String(choice.diagonal));
  for (const b of $('sizes').children) { b.hidden = !sizes.includes(+b.dataset.n); b.setAttribute('aria-pressed', +b.dataset.n === n); }
  for (const b of $('levels').children) { b.disabled = n < 5 && b.dataset.level !== level; b.setAttribute('aria-pressed', b.dataset.level === level); }
}

/** Opens with the kind, the size and the level of the puzzle on the page already chosen. */
export function openNewGame(current, onBegin) {
  if (!$('levels').children.length) build();
  begin = onBegin;
  const { n, level, diagonal } = parse(current), old = OLD_LEVELS.indexOf(level);
  // an older puzzle that isn't of the first kind could have hidden any group, at any size
  choice = { n, level: LEVELS[old] || level, diagonal: diagonal || (old >= 0 && !groupsOf(n, true).length) };
  $('sizes').innerHTML = SIZES.map((k) => `<button type="button" data-n="${k}" aria-label="${k} by ${k}">${picture(k)}<span>${k} × ${k}</span></button>`).join('');
  const going = Object.entries(store.games).filter(([name, g]) => name !== current && !g.done).sort(([, a], [, b]) => b.at - a.at).slice(0, 3);
  $('unfinished').hidden = !going.length;
  $('going').innerHTML = going.map(([name, g]) => { const p = parse(name); return `<button type="button" data-name="${name}" title="${g.grid.filter((v) => !v).length} to go"><b>${p.n} × ${p.n}</b><span>${named(p.level)}${p.diagonal ? '' : ' <svg class="icon" role="img" aria-label="only flipped"><use href="#i-upright"/></svg>'}</span></button>`; }).join('');
  sync();
  $('new-game').showModal();
  $('new-game').scrollTop = 0;
}
