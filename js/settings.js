// settings.js: the Settings page. It works the way Podium's Appearance page
// does: every choice is a button that previews itself, the chosen one has a
// ring, and a tap applies it at once. What is only on or off is a switch. The
// two buttons at the end, which can't be taken back, ask for a second tap.

import { LOCK, ROBOT, tile } from './lines.js';
import { light } from './mode.js';
import { RULES } from './robot.js';
import { store, set, restore, forget, copy, takeIn } from './store.js';

const $ = (id) => document.getElementById(id);
const S = () => store.settings;
let changed = () => {}, cleared = () => {};

/** A little of the station, by day or by night. */
const swatch = (mode) => `<span class="swatch" data-mode="${mode}"><i></i><span>${[1, 2, 3].map(tile).join('')}</span></span>`;
const MODES = { auto: ['Automatic', swatch('light') + swatch('dark')], light: ['Light', swatch('light')], dark: ['Dark', swatch('dark')] };

const SPEEDS = { slow: 'Slow', medium: 'Medium', fast: 'Fast', once: 'At once' };
const SWITCHES = ['hints', 'highlight', 'locks', 'robots', 'motion'];
/** The buttons at the end: what each is called, what it asks before it does it, and that. */
const RESETS = {
  restore: ['Restore default settings', 'Tap again to restore', () => { restore(); light(); sync(); changed(); }],
  forget: ['Clear history', 'Tap again to clear all puzzles and groups found', () => { forget(); cleared(); }],
};

function build() {
  $('mode').innerHTML = Object.entries(MODES).map(([id, [name, picture]]) =>
    `<button type="button" data-value="${id}"><span class="both" aria-hidden="true">${picture}</span><span>${name}</span></button>`).join('');
  $('speed').innerHTML = Object.entries(SPEEDS).map(([v, name]) => `<button type="button" data-value="${v}">${name}</button>`).join('');
  const apply = (key, v) => { set(key, v); light(); sync(); changed(); };
  for (const key of ['mode', 'speed']) $(key).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) apply(key, b.dataset.value); });
  for (const key of SWITCHES) $(key).addEventListener('click', () => apply(key, !S()[key]));
  $('rules').innerHTML = Object.entries(RULES).map(([id, r]) =>
    `<button type="button" data-id="${id}"><span class="rule-picture" aria-hidden="true">${r.picture.map((v) => `<span class="cell${v < 0 ? ' filling' : ''}">${tile(Math.abs(v))}</span>`).join('')}</span><span><b>${r.name}</b> ${r.about}</span><svg class="icon" aria-hidden="true"><use href="#i-done"/></svg></button>`).join('');
  $('rules').addEventListener('click', (e) => {
    const id = e.target.closest('button')?.dataset.id;
    if (!id) return;
    set('rules', Object.keys(RULES).filter((r) => S().rules.includes(r) !== (r === id)));
    sync(); changed();
  });
  for (const [key, mark] of [['locks', LOCK], ['robots', ROBOT]]) $(key).querySelector('span').insertAdjacentHTML('beforeend', mark);
  $('copy').addEventListener('click', keepCopy);
  $('load').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', async () => {
    const [file] = $('file').files, took = file && takeIn(await file.text());
    $('file').value = '';
    if (!file) return;
    const count = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;
    $('copy-note').textContent = !took ? 'That file isn’t a copy of Latin Quarter’s puzzles.' : took.games || took.found ? `Loaded ${count(took.games, 'puzzle')} and ${count(took.found, 'group')}.` : 'Everything in it was here already.';
    if (took) cleared();
  });
  for (const [id, [, ask, act]] of Object.entries(RESETS)) {
    $(id).addEventListener('click', () => {
      const sure = $(id).dataset.armed;
      disarm();
      if (sure) return act();
      $(id).dataset.armed = '1'; $(id).textContent = ask;
      armed = setTimeout(disarm, 4000);
    });
  }
}
/** A copy as a file: on a phone or tablet through its share sheet, where it can be
 *  saved to Files, and elsewhere as a download. */
async function keepCopy() {
  const file = new File([copy()], `latin-quarter-${new Date().toLocaleDateString('sv')}.json`, { type: 'application/json' });
  $('copy-note').textContent = '';
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  $('copy-note').textContent = `Saved as ${file.name}.`;
}
let armed = 0;
function disarm() {
  clearTimeout(armed);
  for (const [id, [name]] of Object.entries(RESETS)) { delete $(id).dataset.armed; $(id).textContent = name; }
}

/** Show what is chosen. */
function sync() {
  const { rules } = S();
  for (const b of $('rules').children) b.setAttribute('aria-pressed', rules.includes(b.dataset.id));
  $('rules-note').textContent = !rules.length ? 'With no rules there is no robot button.'
    : rules.length === Object.keys(RULES).length ? 'With all three it can finish any puzzle by itself. A group only counts as found if the robot did none of the fourth corners.'
      : rules.includes('corner') ? 'A group only counts as found if the robot did none of the fourth corners.' : 'The fourth corners are left to you.';
  for (const key of ['mode', 'speed']) for (const b of $(key).children) b.setAttribute('aria-pressed', b.dataset.value === S()[key]);
  for (const key of SWITCHES) $(key).setAttribute('aria-checked', S()[key]);
}

/** `onChange` is called after a setting changes, and `onClear` when the history is gone. */
export function openSettings(onChange, onClear) {
  if (!$('mode').children.length) build();
  changed = onChange; cleared = onClear;
  $('copy-note').textContent = '';
  disarm(); sync();
  $('settings').showModal();
  $('settings').scrollTop = 0;
}
