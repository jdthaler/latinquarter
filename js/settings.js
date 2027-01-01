// settings.js: the Settings page. It works the way Podium's Appearance page
// does: every choice is a button that previews itself, the chosen one has a
// ring, a tap applies it at once, and "Restore defaults" asks for a second tap.

import { tile } from './lines.js';
import { KINDS } from './mistakes.js';
import { light } from './mode.js';
import { RULES } from './robot.js';
import { store, set, restore } from './store.js';

const $ = (id) => document.getElementById(id);
const S = () => store.settings;
let changed = () => {};

/** A little of the station, by day or by night. */
const swatch = (mode) => `<span class="swatch" data-mode="${mode}"><i></i><span>${[1, 2, 3].map(tile).join('')}</span></span>`;
const MODES = { auto: ['Automatic', swatch('light') + swatch('dark')], light: ['Light', swatch('light')], dark: ['Dark', swatch('dark')] };

const SWITCHES = {
  speed: [['slow', 'Slow'], ['medium', 'Medium'], ['fast', 'Fast'], ['once', 'At once']],
  hints: [[true, 'On'], [false, 'Off']],
  highlight: [[true, 'On'], [false, 'Off']],
  locks: [[true, 'On'], [false, 'Off']],
  robots: [[true, 'On'], [false, 'Off']],
  motion: [[true, 'On'], [false, 'Off']],
};

/** Lists of which any number can be chosen: the robot's rules, and the mistakes the
 *  magnifying glass points out. A minus in a picture is a square it is about. */
const LISTS = { rules: [RULES, 'filling'], points: [KINDS, 'bad'] };

function build() {
  $('mode').innerHTML = Object.entries(MODES).map(([id, [name, picture]]) =>
    `<button type="button" data-value="${id}"><span class="both" aria-hidden="true">${picture}</span><span>${name}</span></button>`).join('');
  for (const [key, options] of Object.entries(SWITCHES)) {
    $(key).innerHTML = options.map(([v, name]) => `<button type="button" data-value="${v}">${name}</button>`).join('');
  }
  for (const key of ['mode', ...Object.keys(SWITCHES)]) {
    $(key).addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset.value;
      set(key, v === 'true' ? true : v === 'false' ? false : v);
      light(); sync(); changed();
    });
  }
  for (const [key, [list, mark]] of Object.entries(LISTS)) {
    $(key).innerHTML = Object.entries(list).map(([id, r]) =>
      `<button type="button" data-id="${id}"><span class="rule-picture" aria-hidden="true">${r.picture.map((v) => `<span class="cell${v < 0 ? ` ${mark}` : ''}">${tile(Math.abs(v))}</span>`).join('')}</span><span><b>${r.name}</b> ${r.about}</span><svg class="icon" aria-hidden="true"><use href="#i-done"/></svg></button>`).join('');
    $(key).addEventListener('click', (e) => {
      const id = e.target.closest('button')?.dataset.id;
      if (!id) return;
      set(key, Object.keys(list).filter((r) => S()[key].includes(r) !== (r === id)));
      sync(); changed();
    });
  }
  $('restore').addEventListener('click', () => {
    const b = $('restore');
    if (!b.dataset.armed) {
      b.dataset.armed = '1'; b.textContent = 'Tap again to restore';
      b.timer = setTimeout(disarm, 3000);
      return;
    }
    disarm(); restore(); light(); sync(); changed();
  });
}
function disarm() { const b = $('restore'); clearTimeout(b.timer); delete b.dataset.armed; b.textContent = 'Restore defaults'; }

/** Show what is chosen. */
function sync() {
  for (const key in LISTS) for (const b of $(key).children) b.setAttribute('aria-pressed', S()[key].includes(b.dataset.id));
  const { rules, points } = S();
  $('rules-note').textContent = !rules.length ? 'With no rules there is no robot button.'
    : rules.length === Object.keys(RULES).length ? 'With all three it can finish any puzzle by itself.'
      : rules.includes('corner') ? '' : 'The fourth corners are left to you.';
  $('points-note').textContent = points.length ? '' : 'With none of these there is no magnifying glass.';
  for (const key of ['mode', ...Object.keys(SWITCHES)]) {
    for (const b of $(key).children) b.setAttribute('aria-pressed', b.dataset.value === String(S()[key]));
  }
}

export function openSettings(onChange) {
  if (!$('mode').children.length) build();
  changed = onChange;
  disarm(); sync();
  $('settings').showModal();
  $('settings').scrollTop = 0;
}
