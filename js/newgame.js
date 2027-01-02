// newgame.js: the New game panel. It looks like Settings, but nothing happens
// to the puzzle on the page until Start, or one of the unfinished ones, is pressed.

import { LINES } from './lines.js';
import { SIZES } from './groups.js';
import { LEVELS, fresh, groupsOf, parse } from './maker.js';
import { drop, store } from './store.js';

const $ = (id) => document.getElementById(id);
let choice = {}, begin = () => {}, here = '', all = false, armed = 0;

/** A level as it is written. Their names are in French. */
export const named = (l) => `<span lang="fr">${l[0].toUpperCase()}${l.slice(1)}</span>`;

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
  on('going', (d) => (d.name ? go(d.name) : twice(d.drop, [d.drop])));
  $('show-all').addEventListener('click', () => { all = true; list(); $('going').querySelector(`li:nth-child(${FEW + 1}) button`).focus(); });
  $('drop-all').addEventListener('click', () => twice('all', going().map(([name]) => name)));
  $('start').addEventListener('click', () => { const { n, level } = made(); go(fresh(n, level, choice.diagonal)); });
}
/** What Start makes: the nearest size that there is of this kind, and for the smallest
 *  ones, which are all easy, the first level. */
function made() {
  const sizes = SIZES.filter((n) => groupsOf(n, !choice.diagonal).length), n = sizes.includes(choice.n) ? choice.n : sizes.find((k) => k > choice.n) || sizes.at(-1);
  return { sizes, n, level: n < 5 ? LEVELS[0] : choice.level };
}
function go(name) { $('new-game').close(); begin(name); }

/* ---------- the unfinished ones ---------- */

const FEW = 3;
/** Every other puzzle that isn't finished, the one played last first. */
const going = () => Object.entries(store.games).filter(([name, g]) => name !== here && !g.done).sort(([, a], [, b]) => b.at - a.at);

/** The last few, or all of them. `sure` is what would go if it were pressed again. */
function list(sure = '') {
  clearTimeout(armed);
  const games = going();
  $('unfinished').hidden = !games.length;
  $('going').innerHTML = games.slice(0, all ? Infinity : FEW).map(([name, g]) => {
    const p = parse(name), size = `${p.n} × ${p.n}`, is = sure === name;
    return `<li><button type="button" data-name="${name}"><b>${size}</b><span>${named(p.level)}${p.diagonal ? '' : ' <svg class="icon" role="img" aria-label="only flipped"><use href="#i-upright"/></svg>'}</span><span class="to-go">${g.grid.filter((v) => !v).length} to go</span></button><button type="button" class="drop" data-drop="${name}"${is ? ' data-sure' : ''} aria-label="${is ? 'Tap again to delete' : 'Delete'} ${size} ${p.level}" title="Delete">${is ? 'Delete' : '<svg class="icon" aria-hidden="true"><use href="#i-delete"/></svg>'}</button></li>`;
  }).join('');
  $('show-all').hidden = all || games.length <= FEW; $('show-all').textContent = `Show all ${games.length}`;
  $('drop-all').hidden = games.length < 2; $('drop-all').textContent = sure === 'all' ? `Tap again to delete all ${games.length}` : `Delete all ${games.length}`;
  $('drop-all').toggleAttribute('data-sure', sure === 'all');
  if (sure) armed = setTimeout(list, 4000);
}
/** Delete these puzzles when it is asked for a second time. */
function twice(what, names) {
  const button = () => (what === 'all' ? $('drop-all') : $('going').querySelector(`[data-drop="${what}"]`)), rows = [...$('going').children], row = rows.indexOf(button().closest('li'));
  if (!button().hasAttribute('data-sure')) { list(what); return button().focus(); }
  drop(names); list();
  // on to the one that has taken its place, or the one before it
  ($('going').children[row] || $('going').lastElementChild)?.querySelector('.drop').focus();
  if (!$('going').children.length) $('start').focus();
}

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
  choice = parse(current);
  $('sizes').innerHTML = SIZES.map((k) => `<button type="button" data-n="${k}" aria-label="${k} by ${k}">${picture(k)}<span>${k} × ${k}</span></button>`).join('');
  here = current; all = false;
  list();
  sync();
  $('new-game').showModal();
  $('new-game').scrollTop = 0;
}
