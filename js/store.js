// store.js: the player's settings and games, kept in this browser only.

import { LOOKS, SETS } from './looks.js';
import { parse } from './puzzle.js';

const KEY = 'latinquarter';
const DEFAULTS = { look: 'plaques', set: 'pictures', hints: true, mistakes: 'rules', highlight: true, motion: true };
const CHOICES = { look: Object.keys(LOOKS), set: Object.keys(SETS), mistakes: ['rules', 'answer', 'never'], hints: [true, false], highlight: [true, false], motion: [true, false] };

/** What was saved, without trusting it: anything odd goes back to its default. */
function read() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private browsing, or not ours */ }
  const settings = { ...DEFAULTS };
  for (const k in CHOICES) if (CHOICES[k].includes(saved.settings?.[k])) settings[k] = saved.settings[k];
  const games = {};
  for (const [id, g] of Object.entries(saved.games || {})) {
    if (parse(id) && g && Array.isArray(g.grid) && g.grid.every(Number.isInteger)) {
      games[id] = { grid: g.grid, notes: g.notes && typeof g.notes === 'object' ? g.notes : {}, hints: g.hints | 0, done: !!g.done, at: +g.at || 0 };
    }
  }
  return { settings, games, last: parse(saved.last) ? saved.last : '', met: !!saved.met };
}

export const store = read();

export function save() {
  // old games don't need to be kept for ever
  const ids = Object.keys(store.games).sort((a, b) => store.games[b].at - store.games[a].at);
  for (const id of ids.slice(80)) delete store.games[id];
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* the game still works, it just won't be remembered */ }
}

export function set(key, value) { store.settings[key] = value; save(); }
export function restore() { store.settings = { ...DEFAULTS }; save(); }
