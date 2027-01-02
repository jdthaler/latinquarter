// tour.js: the guided start, which a first visit opens: four squares of one small grid,
// one for the first rule and three for the second. What it shows is in lessons.js.

import { TOUR } from './lessons.js';
import { tile } from './lines.js';
import { flip } from './puzzle.js';
import { picture } from './picture.js';

const $ = (id) => document.getElementById(id), { n, start, solution, steps } = TOUR;
let at = 0, grid, play = () => {};

function show(filled = false) {
  const s = steps[at];
  $('tour-step').textContent = s ? `${at + 1} of ${steps.length}` : '';
  $('tour-keys').hidden = !s || filled; $('tour-next').hidden = !!s && !filled;
  $('tour-next').textContent = s ? 'Next' : 'Play';
  if (!s) { $('tour-grid').innerHTML = picture(n, solution); $('tour-say').innerHTML = TOUR.end; $('tour-next').focus({ preventScroll: true }); return; }
  $('tour-grid').innerHTML = picture(n, grid, { from: s.from, to: s.to, how: s.from && flip(s.from, s.to), line: s.line, asks: filled ? [] : [s.cell], placed: filled ? s.cell : -1 });
  $('tour-say').innerHTML = filled ? `<b class="yes">Yes, ${solution[s.cell]}.</b> ${s.yes}` : s.ask;
  if (filled) $('tour-next').focus({ preventScroll: true });
}
function answer(v) {
  const s = steps[at];
  if (v !== solution[s.cell]) { $('tour-say').innerHTML = `<b class="no">Not ${v}.</b> ${s.no}`; return; }
  grid[s.cell] = v;
  show(true);
}

/** Opens at the beginning. `onPlay` is for when it has been gone through to the end. */
export function openTour(onPlay) {
  if (!$('tour-keys').children.length) {
    $('tour-keys').innerHTML = Array.from({ length: n }, (_, k) => `<button type="button" class="number" data-v="${k + 1}" aria-label="${k + 1}">${tile(k + 1)}</button>`).join('');
    $('tour-keys').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) answer(+b.dataset.v); });
    $('tour-next').addEventListener('click', () => { if (at < steps.length) { at++; show(); } else { $('tour').close(); play(); } });
  }
  play = onPlay; at = 0; grid = [...start];
  show();
  $('tour').showModal();
  $('tour').scrollTop = 0;
}
