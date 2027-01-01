// settings.js: the Settings page. It works the way Podium's Appearance page
// does: every choice is a button that previews itself, the chosen one has a
// ring, a tap applies it at once, and "Restore defaults" asks for a second tap.

import { tile } from './lines.js';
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
  mistakes: [['repeats', 'Repeats'], ['both', 'Both rules'], ['answer', 'Any mistake']],
  highlight: [[true, 'On'], [false, 'Off']],
  marks: [[true, 'On'], [false, 'Off']],
  motion: [[true, 'On'], [false, 'Off']],
};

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
  $('rules').innerHTML = Object.entries(RULES).map(([id, r]) =>
    `<button type="button" data-rule="${id}"><span class="rule-picture" aria-hidden="true">${r.picture.map((v) => `<span class="cell${v < 0 ? ' filling' : ''}">${tile(Math.abs(v))}</span>`).join('')}</span><span><b>${r.name}</b> ${r.about}</span><svg class="icon" aria-hidden="true"><use href="#i-done"/></svg></button>`).join('');
  $('rules').addEventListener('click', (e) => {
    const id = e.target.closest('button')?.dataset.rule;
    if (!id) return;
    set('rules', Object.keys(RULES).filter((r) => S().rules.includes(r) !== (r === id)));
    sync(); changed();
  });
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
  for (const b of $('rules').children) b.setAttribute('aria-pressed', S().rules.includes(b.dataset.rule));
  const { rules } = S();
  $('rules-note').textContent = !rules.length ? 'With no rules there is no robot button.'
    : rules.length === Object.keys(RULES).length ? 'With all three it can finish any puzzle by itself.'
      : rules.includes('corner') ? '' : 'The fourth corners are left to you.';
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
