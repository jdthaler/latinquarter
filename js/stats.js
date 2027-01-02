// stats.js: the This puzzle panel. How far along the puzzle is, what is left to
// place, and the groups found so far.

import { ALL, SIZES, commutes } from './groups.js';
import { tile } from './lines.js';
import { named } from './newgame.js';
import { store } from './store.js';

const $ = (id) => document.getElementById(id);
const clock = (s) => (s < 3600 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`);

export const foundCount = () => `${Object.keys(store.found || {}).length} of ${ALL.length}`;

/** `P` is the puzzle and `G` its game, as in app.js, with the grid as it stands.
 *  `filled` is how much of that is the robot's, and `group` one to tell about. */
export function openStats(P, G, filled, group) {
  const { n } = P, empty = P.givens.filter((v) => !v).length, left = G.grid.filter((v) => !v).length;
  $('facts').innerHTML = [['Size', `${n} × ${n}`], ['Level', named(P.level)], ['Filled in', `${empty - left} of ${empty}`], ['Time', clock(G.time || 0)], ['Hints', G.hints], ...(filled ? [['By the robot', filled]] : []), ['Rectangles', P.diagonal ? 'Any way round' : 'Only flipped']]
    .map(([what, value]) => `<div><dt>${what}</dt><dd>${value}</dd></div>`).join('');
  $('left').style.setProperty('--across', n <= 7 ? n : Math.ceil(n / 2));
  $('left').innerHTML = P.symbols.map((_, k) => {
    const v = k + 1, more = n - G.grid.filter((x) => x === v).length;
    return `<li${more > 0 ? '' : ' class="finished"'} aria-label="${v}: ${more > 0 ? `${more} to place` : 'all placed'}"><span class="cell" aria-hidden="true">${tile(v)}</span><span aria-hidden="true">${more > 0 ? more : '✓'}</span></li>`;
  }).join('');
  const found = store.found || {};
  $('found-count').textContent = foundCount();
  const list = (flipped) => SIZES.filter((size) => ALL.some((g) => g.n === size && commutes(g) !== flipped)).map((size) => `<li><b>${size} × ${size}</b><span>${ALL.filter((g) => g.n === size && commutes(g) !== flipped).map((g) => (found[g.id] ? `<button type="button" data-group="${g.id}" aria-pressed="false">${g.name}</button>` : '<i role="img" aria-label="not found yet">?</i>')).join('')}</span></li>`).join('');
  $('found').innerHTML = `<h4>Any way round</h4><ul class="found">${list(false)}</ul><h4>Only flipped</h4><ul class="found">${list(true)}</ul>`;
  $('found-about').textContent = Object.keys(found).length ? 'Press one to see what it is.' : 'Solve a puzzle to find the group hiding in it. It counts if the robot did none of the fourth corners.';
  if (G.done && G.corners && !found[P.group]) $('found-about').textContent = 'The robot did some of this puzzle’s fourth corners, so its group doesn’t count yet.';
  const tell = (b) => {
    for (const o of $('found').querySelectorAll('button')) o.setAttribute('aria-pressed', o === b);
    const g = ALL.find((x) => x.id === b.dataset.group);
    $('found-about').textContent = `${g.name}: ${g.called}. ${g.about}`;
  };
  $('found').onclick = (e) => { const b = e.target.closest('button'); if (b) tell(b); };
  $('stats').showModal();
  $('stats').scrollTop = 0;
  const b = group && $('found').querySelector(`[data-group="${group}"]`);
  if (b) { tell(b); b.focus({ preventScroll: true }); $('found-card').scrollIntoView(); }
}
