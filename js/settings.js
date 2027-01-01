// settings.js: the Settings page. It works the way Podium's Appearance page
// does: every choice is a button that previews itself, the chosen one has a
// ring, a tap applies it at once, and "Restore defaults" asks for a second tap.

import { LOOKS, SETS } from './looks.js';
import { tile } from './art.js';
import { RULES } from './robot.js';
import { store, set, restore } from './store.js';

const $ = (id) => document.getElementById(id);
const S = () => store.settings;
let changed = () => {};

/** Put the chosen look on the page. */
export function applyLook() {
  const { look } = S(), root = document.documentElement;
  root.dataset.look = look;
  root.dataset.set = S().set;
  root.toggleAttribute('data-still', !S().motion);
  document.querySelector('meta[name="theme-color"]').content = LOOKS[look].theme;
}

const SWITCHES = {
  hints: [[true, 'On'], [false, 'Off']],
  mistakes: [['repeats', 'Repeats'], ['both', 'Both rules'], ['answer', 'Any mistake'], ['never', 'Nothing']],
  highlight: [[true, 'On'], [false, 'Off']],
  motion: [[true, 'On'], [false, 'Off']],
};

function build() {
  $('looks').innerHTML = Object.entries(LOOKS).map(([id, l]) =>
    `<button type="button" data-value="${id}"><span class="swatch" data-look="${id}" aria-hidden="true"><span class="swatch-name">Latin Quarter</span><span class="swatch-tiles"></span></span><span>${l.name}</span></button>`).join('');
  $('sets').innerHTML = Object.entries(SETS).map(([id, name]) =>
    `<button type="button" data-value="${id}"><span class="sample" aria-hidden="true"></span><span>${name}</span></button>`).join('');
  for (const [key, options] of Object.entries(SWITCHES)) {
    $(key).innerHTML = options.map(([v, name]) => `<button type="button" data-value="${v}">${name}</button>`).join('');
  }
  for (const [el, key] of [['looks', 'look'], ['sets', 'set'], ['hints', 'hints'], ['mistakes', 'mistakes'], ['highlight', 'highlight'], ['motion', 'motion']]) {
    $(el).addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const v = b.dataset.value;
      set(key, v === 'true' ? true : v === 'false' ? false : v);
      applyLook(); sync(); changed();
    });
  }
  $('rules').innerHTML = Object.entries(RULES).map(([id, r]) =>
    `<button type="button" data-rule="${id}"><span class="rule-picture" aria-hidden="true"></span><span><b>${r.name}</b> ${r.about}</span><svg class="icon" aria-hidden="true"><use href="#i-done"/></svg></button>`).join('');
  $('rules').addEventListener('click', (e) => {
    const id = e.target.closest('button')?.dataset.rule;
    if (!id) return;
    set('rules', Object.keys(RULES).filter((r) => S().rules.includes(r) !== (r === id)));
    if (!S().rules.length) set('robot', false);
    sync(); changed();
  });
  $('restore').addEventListener('click', () => {
    const b = $('restore');
    if (!b.dataset.armed) {
      b.dataset.armed = '1'; b.textContent = 'Tap again to restore';
      b.timer = setTimeout(disarm, 3000);
      return;
    }
    disarm(); restore(); applyLook(); sync(); changed();
  });
}
function disarm() { const b = $('restore'); clearTimeout(b.timer); delete b.dataset.armed; b.textContent = 'Restore defaults'; }

/** Each look shows the chosen symbols; each set of symbols shows the chosen look. */
function sync() {
  for (const b of $('looks').children) b.querySelector('.swatch-tiles').innerHTML = [1, 6, 4, 3].map((v) => tile(b.dataset.value, S().set, v)).join('');
  for (const b of $('sets').children) b.querySelector('.sample').innerHTML = [2, 3, 6].map((v) => tile(S().look, b.dataset.value, v)).join('');
  for (const b of $('rules').children) {
    b.setAttribute('aria-pressed', S().rules.includes(b.dataset.rule));
    b.querySelector('.rule-picture').innerHTML = RULES[b.dataset.rule].picture.map((v) => `<span class="cell${v < 0 ? ' filling' : ''}">${tile(S().look, S().set, Math.abs(v))}</span>`).join('');
  }
  const { rules } = S();
  $('rules-note').textContent = !rules.length ? 'With no rules there is no robot button.'
    : rules.length === Object.keys(RULES).length ? 'With all three it can finish any puzzle by itself.'
      : rules.includes('corner') ? '' : 'The fourth corners are left to you.';
  for (const [el, key] of [['looks', 'look'], ['sets', 'set'], ['hints', 'hints'], ['mistakes', 'mistakes'], ['highlight', 'highlight'], ['motion', 'motion']]) {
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
