// settings.js: the Settings page. It works the way Podium's Appearance page
// does: every choice is a button that previews itself, the chosen one has a
// ring, a tap applies it at once, and "Restore defaults" asks for a second tap.

import { LOOKS, SETS } from './looks.js';
import { tile } from './art.js';
import { store, set, restore } from './store.js';
import { VERSION } from './version.js';

const $ = (id) => document.getElementById(id);
const S = () => store.settings;
let changed = () => {};

/** Put the chosen look on the page. */
export function applyLook() {
  const { look } = S(), root = document.documentElement;
  root.dataset.look = look;
  root.dataset.art = LOOKS[look].art;
  root.dataset.set = S().set;
  root.toggleAttribute('data-still', !S().motion);
  document.querySelector('meta[name="theme-color"]').content = LOOKS[look].theme;
}

const SWITCHES = {
  mistakes: [['rules', 'Broken rules'], ['answer', 'Any mistake'], ['never', 'Never']],
  highlight: [[true, 'On'], [false, 'Off']],
  motion: [[true, 'On'], [false, 'Off']],
};

function build() {
  $('looks').innerHTML = Object.entries(LOOKS).map(([id, l]) =>
    `<button type="button" data-value="${id}"><span class="swatch" data-look="${id}" data-art="${l.art}" aria-hidden="true"><span class="swatch-name">Latin Quarter</span><span class="swatch-tiles"></span></span><span>${l.name}</span></button>`).join('');
  $('sets').innerHTML = Object.entries(SETS).map(([id, name]) =>
    `<button type="button" data-value="${id}"><span class="sample" aria-hidden="true"></span><span>${name}</span></button>`).join('');
  for (const [key, options] of Object.entries(SWITCHES)) {
    $(key).innerHTML = options.map(([v, name]) => `<button type="button" data-value="${v}">${name}</button>`).join('');
  }
  for (const [el, key] of [['looks', 'look'], ['sets', 'set'], ['mistakes', 'mistakes'], ['highlight', 'highlight'], ['motion', 'motion']]) {
    $(el).addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset.value;
      set(key, v === 'true' ? true : v === 'false' ? false : v);
      applyLook(); sync(); changed();
    });
  }
  $('restore').addEventListener('click', () => {
    const b = $('restore');
    if (!b.dataset.armed) {
      b.dataset.armed = '1'; b.textContent = 'Tap again to restore';
      b.timer = setTimeout(disarm, 3000);
      return;
    }
    disarm(); restore(); applyLook(); sync(); changed();
  });
  $('version').textContent = `Version ${VERSION}`;
}
function disarm() { const b = $('restore'); clearTimeout(b.timer); delete b.dataset.armed; b.textContent = 'Restore defaults'; }

/** Each look shows the chosen symbols; each set of symbols shows the chosen look. */
function sync() {
  for (const b of $('looks').children) b.querySelector('.swatch-tiles').innerHTML = [1, 6, 4, 3].map((v) => tile(b.dataset.value, S().set, v)).join('');
  for (const b of $('sets').children) b.querySelector('.sample').innerHTML = [2, 3, 6].map((v) => tile(S().look, b.dataset.value, v)).join('');
  for (const [el, key] of [['looks', 'look'], ['sets', 'set'], ['mistakes', 'mistakes'], ['highlight', 'highlight'], ['motion', 'motion']]) {
    for (const b of $(el).children) b.setAttribute('aria-pressed', b.dataset.value === String(S()[key]));
  }
}

export function openSettings(onChange) {
  if (!$('looks').children.length) build();
  changed = onChange;
  disarm(); sync();
  $('settings').showModal();
  $('settings').scrollTop = 0;
}
