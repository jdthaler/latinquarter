// store.js: the player's settings and games, kept in this browser only.
//
// The site can be open in several tabs, so nothing here writes back what it
// read long ago: every save first takes in what is stored now, then changes
// its own part of it.

import { ALL } from './groups.js';
import { RULES } from './robot.js';
import { parse } from './maker.js';
import { pack, unpack } from './moves.js';

const KEY = 'latinquarter', MOVES = 'latinquarter moves ';
const DEFAULTS = { mode: 'auto', hints: true, highlight: true, motion: true, rules: ['only', 'place'], speed: 'medium', locks: true, robots: true };
const CHOICES = { mode: ['auto', 'light', 'dark'], hints: [true, false], highlight: [true, false], motion: [true, false], speed: ['slow', 'medium', 'fast', 'once'], locks: [true, false], robots: [true, false] };

let seen = '';   // what was stored when this page last read or wrote it

/** What is saved, without trusting it: anything odd goes back to its default.
 *  Null if there is nothing, or the browser won't say. */
function read() {
  let saved;
  try { saved = JSON.parse(seen = localStorage.getItem(KEY)); } catch { /* private browsing, or not ours */ }
  if (!saved || typeof saved !== 'object') return null;
  const settings = { ...DEFAULTS };
  for (const k in CHOICES) if (CHOICES[k].includes(saved.settings?.[k])) settings[k] = saved.settings[k];
  const rules = saved.settings?.rules;
  if (Array.isArray(rules)) settings.rules = Object.keys(RULES).filter((r) => rules.includes(r));
  return { settings, ...checked(saved), last: parse(saved.last) ? saved.last : '', met: !!saved.met };
}
/** The games and the groups found in something saved, without what can't be right. */
function checked(saved) {
  const games = {};
  for (const [id, g] of Object.entries(saved.games || {})) {
    if (parse(id) && g && Array.isArray(g.grid) && g.grid.length === parse(id).n ** 2 && g.grid.every((v) => Number.isInteger(v) && v >= 0 && v <= parse(id).n)) {
      games[id] = { grid: g.grid, hints: g.hints | 0, time: g.time | 0, done: !!g.done, auto: !!g.auto, point: !!g.point, robot: !!g.robot, corners: !!g.corners, at: +g.at || 0 };
    }
  }
  // the groups found, each with the name of the puzzle it was first found in
  const found = Object.fromEntries(ALL.map((g) => [g.id, saved.found?.[g.id]]).filter(([, name]) => typeof name === 'string'));
  return { games, found };
}

export const store = read() || { settings: { ...DEFAULTS }, games: {}, found: {}, last: '', met: false };

/** Take in what is stored now, make one change to it, and save that. */
function change(act) {
  Object.assign(store, read());
  act();
  // the 80 played last are enough to keep
  const ids = Object.keys(store.games).sort((a, b) => store.games[b].at - store.games[a].at);
  for (const id of ids.slice(80)) delete store.games[id];
  try { localStorage.setItem(KEY, seen = JSON.stringify(store)); } catch { /* the game still works, it just won't be remembered */ }
}

export const set = (key, value) => change(() => { store.settings[key] = value; });
export const restore = () => change(() => { store.settings = { ...DEFAULTS }; });
/** Forget every puzzle played, its moves and the groups found. Settings stay. */
export function forget() {
  change(() => { store.games = {}; store.found = {}; });
  try { for (const k of Object.keys(localStorage)) if (k.startsWith(MOVES)) localStorage.removeItem(k); } catch { /* nothing kept */ }
}
/** Groups found, as { group id: puzzle }. One found before keeps its first puzzle. */
export const find = (groups) => change(() => { store.found = { ...groups, ...store.found }; });
export const meet = () => change(() => { store.met = true; });

/** The puzzle now on the page. Moves of games no longer kept go. */
export function opened(id) {
  change(() => { store.last = id; });
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(MOVES) && k !== MOVES + id && !store.games[k.slice(MOVES.length)]) localStorage.removeItem(k);
  } catch { /* nothing to tidy */ }
}

/** Save a game, or forget it if `game` is null, with all its moves: positions
 *  from the first to the last, and which of them is on the page. */
export function saveGame(id, game, line, at) {
  try {
    if (line.length > 1) localStorage.setItem(MOVES + id, JSON.stringify({ at, line: pack(line) }));
    else localStorage.removeItem(MOVES + id);
  } catch { /* undo won't outlast the page */ }
  change(() => { if (game) store.games[id] = game; else delete store.games[id]; store.last = id; });
}
/** Forget these puzzles, with their moves. */
export function drop(ids) {
  change(() => { for (const id of ids) delete store.games[id]; });
  try { for (const id of ids) localStorage.removeItem(MOVES + id); } catch { /* nothing kept */ }
}
export function savedMoves(id) {
  try { const { at, line } = JSON.parse(localStorage.getItem(MOVES + id)); return { at, line: unpack(line) }; } catch { return null; }
}

/** Everything that is saved, with every game's moves, as text for a file. */
export function copy() {
  const moves = {};
  try { for (const k of Object.keys(localStorage)) if (k.startsWith(MOVES)) moves[k.slice(MOVES.length)] = JSON.parse(localStorage.getItem(k)); } catch { /* without them, then */ }
  Object.assign(store, read());
  return JSON.stringify({ 'latin quarter': 1, games: store.games, found: store.found, moves });
}
/** Take in a copy: games that aren't here or are older here, and groups not found yet.
 *  Settings stay. Returns how many of each, or null if it isn't a copy of ours. */
export function takeIn(text) {
  let saved;
  try { saved = JSON.parse(text); } catch { return null; }
  if (!saved || saved['latin quarter'] !== 1) return null;
  const { games, found } = checked(saved), took = { games: 0, found: 0 };
  change(() => {
    for (const [id, g] of Object.entries(games)) {
      if (store.games[id]?.at >= g.at) continue;
      store.games[id] = g; took.games++;
      try { if (saved.moves?.[id]) localStorage.setItem(MOVES + id, JSON.stringify(saved.moves[id])); else localStorage.removeItem(MOVES + id); } catch { /* without its moves, then */ }
    }
    for (const [g, id] of Object.entries(found)) if (!store.found[g]) { store.found = { ...store.found, [g]: id }; took.found++; }
  });
  return took;
}

/** Take in what is stored, if it isn't what this page last read or wrote. */
export function lookAgain() {
  try { if (localStorage.getItem(KEY) === seen) return false; } catch { return false; }
  Object.assign(store, read());
  return true;
}
/** Call back when another tab has saved something. */
export function onOtherTab(act) {
  addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { Object.assign(store, read()); act(); } });
}
