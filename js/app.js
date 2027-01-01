// app.js: the page. The puzzle is in puzzle.js, the drawings in art.js, the
// looks in looks.js and css/looks.css, and what is remembered in store.js.

import { make, hint, conflicts, board, parse, fresh } from './puzzle.js';
import { groupById } from './groups.js';
import { edges } from './edges.js';
import { LOOKS } from './looks.js';
import { tile, NAMES, WHY } from './art.js';
import { store, find, meet, opened as nowOpen, saveGame, savedMoves, onOtherTab } from './store.js';
import { samePosition } from './moves.js';
import { openSettings, applyLook } from './settings.js';
import { openNewGame } from './newgame.js';
import { openStats, foundCount } from './stats.js';
import { dragging } from './drag.js';
import { VERSION } from './version.js';

const $ = (id) => document.getElementById(id);
const say = (text) => { const m = $('msg'); if (m.textContent !== text) m.textContent = text; if (text && !G?.done) m.scrollIntoView({ block: 'nearest' }); };
const still = () => !store.settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;

let P;                 // the puzzle being played
let G;                 // its saved game: { grid, notes, hints, time, done, at }
let id;                // its name in the store and the address: 7-medium-abc
let selected = -1;     // the picked square, or -1
let held = 0;          // the picked symbol, or 0
let last = -1;         // the square last picked or filled, where the arrow keys carry on from
let noting = false, shown = null, wrong = new Set(), undone = [], redone = [], opened = false;

/* ---------- which puzzle ---------- */

/** Open a puzzle by name. Without one, go back to the last, or on a first
 *  visit start with a size where the corner rule matters from early on. */
function open(name) {
  if (!parse(name)) name = store.last || fresh(6, 'medium');
  const { n, level, seed } = parse(name);
  id = name;
  P = make(n, level, seed);
  nowOpen(id);
  history.replaceState(null, '', `${location.pathname}${location.search}#${id}`);
  noting = false;
  resume();
}

/** Show this puzzle as it was saved, with its moves to undo and redo. */
function resume() {
  const saved = store.games[id];
  // a saved game only fits if it has the same givens
  G = saved && saved.grid.length === P.n ** 2 && P.givens.every((v, i) => !v || saved.grid[i] === v) ? saved
    : { grid: [...P.givens], notes: {}, hints: 0, time: 0, done: false, at: 0 };
  const moves = savedMoves(id), here = moves?.line[moves.at], fits = here && samePosition(here, G);
  undone = fits ? moves.line.slice(0, moves.at) : [];
  redone = fits ? moves.line.slice(moves.at + 1).reverse() : [];
  selected = last = -1; held = 0; shown = null; wrong.clear(); opened = false;
  edges(wall(), null);
  buildBoard();
  draw();
  greet();
}
const wall = () => $('board').parentElement;

function greet() {
  if (G.done) return say('You solved this one.');
  say('');
}

/* ---------- drawing ---------- */

const names = () => NAMES[store.settings.set];
const the = (v) => (store.settings.set === 'numbers' ? names()[v] : `the ${names()[v]}`);

function buildBoard() {
  const { n } = P, b = $('board');
  document.documentElement.style.setProperty('--n', n);
  $('keys').style.setProperty('--across', n <= 7 ? n : Math.ceil(n / 2));
  document.documentElement.dataset.rows = n <= 7 ? 1 : 2;
  document.documentElement.dataset.size = n;
  // notes: every symbol has its own place in a square, this many across and down
  const across = n <= 4 ? 2 : n <= 9 ? 3 : 4;
  document.documentElement.dataset.across = across;
  document.documentElement.style.setProperty('--down', Math.ceil(n / across));
  b.replaceChildren(...G.grid.map((_, i) => {
    const c = document.createElement('button');
    c.type = 'button';
    c.dataset.i = i;
    return c;
  }));
  $('keys').replaceChildren(...Array.from({ length: n }, (_, k) => {
    const c = document.createElement('button');
    c.type = 'button';
    c.dataset.v = k + 1;
    return c;
  }));
  // the rose window has a petal for every symbol
  const petals = Array.from({ length: n }, (_, k) => `<path data-v="${k + 1}" transform="rotate(${(360 * k) / n} 260 150) translate(260 128) scale(${Math.min(1.25, 6.2 / n)} 1)" d="M0 0C-24-20-24-50 0-62 24-50 24-20 0 0z"/>`);
  $('petals').innerHTML = petals.join('');
}

export function draw() {
  const { look, set, highlight, mistakes } = store.settings, { n } = P, grid = G.grid;
  const bad = G.done ? new Set() : mistakes === 'repeats' || mistakes === 'both' ? conflicts(n, grid, mistakes === 'both') : mistakes === 'answer' ? new Set(grid.flatMap((v, i) => (v && v !== P.solution[i] ? [i] : []))) : new Set();
  const across = +document.documentElement.dataset.across, marked = selected >= 0 && !grid[selected] && G.notes[selected] || [];
  const same = highlight && !G.done && (held || grid[selected]);
  [...$('board').children].forEach((c, i) => {
    const v = grid[i], given = !!P.givens[i], notes = !v && G.notes[i]?.length ? G.notes[i] : null;
    const face = `${look}${set}${v}${notes || ''}`;
    if (c.dataset.face !== face) {
      c.dataset.face = face;
      c.innerHTML = tile(look, set, v) + (notes ? `<span class="notes">${notes.map((m) => `<i style="grid-area:${Math.ceil(m / across)}/${((m - 1) % across) + 1}">${tile(look, set, m)}</i>`).join('')}</span>` : '');
    }
    const isBad = bad.has(i) || wrong.has(i);
    c.className = ['cell', v ? (given ? 'given' : 'mine') : 'empty', i === selected && !G.done && 'selected', same && v === same && i !== selected && 'same',
      shown?.from?.includes(i) && 'from', shown?.to?.includes(i) && 'to', shown?.line?.includes(i) && 'line', isBad && 'bad'].filter(Boolean).join(' ');
    c.tabIndex = i === Math.max(0, selected < 0 ? last : selected) ? 0 : -1;
    c.setAttribute('aria-label', `Row ${((i / n) | 0) + 1}, column ${(i % n) + 1}, ${v ? names()[v] : notes ? `could be ${notes.map((m) => names()[m]).join(' or ')}` : 'empty'}${given ? ', given' : ''}${isBad ? ', breaks a rule' : ''}`);
  });
  [...$('keys').children].forEach((c, k) => {
    const v = k + 1, left = n - grid.filter((x) => x === v).length;
    if (c.dataset.face !== look + set) { c.dataset.face = look + set; c.innerHTML = tile(look, set, v); }
    c.classList.toggle('finished', left <= 0);
    c.classList.toggle('noted', marked.includes(v));
    c.setAttribute('aria-pressed', v === held);
    c.setAttribute('aria-label', `${names()[v]}, ${left > 0 ? `${left} to place` : 'all placed'}${marked.includes(v) ? ', noted' : ''}`);
  });
  for (const p of $('petals').children) {
    const v = +p.dataset.v;
    p.style.fill = LOOKS.glass.ink[v].flat;
    p.classList.toggle('lit', grid.filter((x, i) => x === v && x === P.solution[i]).length === n);
  }
  drawRectangles();
  $('notes').setAttribute('aria-pressed', noting);
  $('hint').hidden = !store.settings.hints;
  for (const [b, can] of [['undo-all', !untouched(G)], ['undo', undone.length], ['redo', redone.length], ['redo-all', redone.length]]) $(b).toggleAttribute('disabled', !can);
  $('reveal').hidden = !G.done;
  $('keys').hidden = $('tools').hidden = G.done;
  document.documentElement.toggleAttribute('data-done', G.done);
  if (G.done) drawReveal();
}

/** The two rectangles of a hint, drawn through the middle of their corners. */
function drawRectangles() {
  const { n } = P, svg = $('rects');
  svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
  const box = (r, cls) => {
    const xs = r.map((i) => (i % n) + 0.5), ys = r.map((i) => ((i / n) | 0) + 0.5), x = Math.min(...xs), y = Math.min(...ys);
    return `<rect class="${cls}" x="${x}" y="${y}" width="${Math.max(...xs) - x}" height="${Math.max(...ys) - y}"/>`;
  };
  svg.innerHTML = shown?.from ? box(shown.from, 'from') + box(shown.to, 'to') : '';
}

/* ---------- playing ---------- */

/** Save the game, unless there is nothing in it yet, and its moves. */
function keep() { G.at = Date.now(); saveGame(id, untouched(G) ? null : G, [...undone, snapshot(), ...[...redone].reverse()], undone.length); }
const snapshot = () => ({ grid: [...G.grid], notes: structuredClone(G.notes), hints: G.hints, selected });
const untouched = ({ grid, notes }) => !Object.keys(notes).length && grid.every((v, i) => v === P.givens[i]);
function remember() { undone.push(snapshot()); if (undone.length > 1000) undone.shift(); redone = []; }

/* A square and a symbol make a move, whichever is picked first. After it both
   are let go, so the next tap can be either; from a keyboard, and for notes,
   the square stays picked. */

/** Pick square i, or none with -1. */
function select(i) { selected = i; if (i >= 0) last = i; wrong.clear(); if (shown && !shown.cells?.includes(i)) shown = null; if (!shown) greet(); draw(); }

/** A square was pressed. With notes on, the symbol stays in hand for the next
 *  square, a second press takes its note away, and a filled square is left alone. */
function pickSquare(i) {
  if (!held || G.done) return select(i);
  if (!noting) add(i, held); else if (!G.grid[i]) put(i, held, -1);
}
/** A symbol was pressed. */
function pickSymbol(v, keyboard) {
  if (G.done) return;
  if (selected >= 0) return put(selected, v, keyboard || (noting && !G.grid[selected]) ? selected : -1);
  held = held === v ? 0 : v;
  shown = null; wrong.clear();
  greet(); draw();
}
/** A symbol brought to square i, by hand or dragged. It never takes one away. */
function add(i, v) {
  if (G.grid[i] !== v && !(noting && G.notes[i]?.includes(v))) return put(i, v, -1);
  held = 0; select(-1);
}
function letGo() {
  if (G.done || (selected < 0 && !held)) return;
  if ($('board').contains(document.activeElement)) document.activeElement.blur();
  held = 0; select(-1);
}

/** Make the move, or take the symbol away if it is there already or is 0.
 *  `next` is the square to have picked afterwards. */
function put(i, v, next = i) {
  if (G.done) return;
  if (i < 0) return say('Pick a square to erase.');
  if (P.givens[i]) return say('That one was there at the start. Pick another square.');
  if (v && noting && !G.grid[i]) {
    last = i;
    remember();
    const now = new Set(G.notes[i]);
    if (!now.delete(v)) now.add(v);
    if (now.size) G.notes[i] = [...now].sort((a, b) => a - b); else delete G.notes[i];
    selected = next;
    keep(); greet(); draw();
    return;
  }
  if (!v && !G.grid[i] && !G.notes[i]) return;
  last = i;
  remember();
  G.grid[i] = v === G.grid[i] ? 0 : v;
  delete G.notes[i];
  // a placed symbol is crossed off the notes in its row and column
  if (G.grid[i]) for (const line of board(P.n).lines) if (line.includes(i)) for (const j of line) {
    if (G.notes[j]?.includes(v)) { G.notes[j] = G.notes[j].filter((m) => m !== v); if (!G.notes[j].length) delete G.notes[j]; }
  }
  held = 0; selected = next; shown = null; wrong.clear();
  finish();
}

function finish() {
  if (G.grid.every((v, i) => v === P.solution[i])) {
    G.done = true;
    keep();
    if (!store.found?.[P.group]) find({ [P.group]: id });
    draw();
    say('Solved!');
    $('board').classList.add('cheer');
    setTimeout(() => $('board').classList.remove('cheer'), 900);
    return;
  }
  keep(); greet();
  if (!G.grid.includes(0)) say(`The grid is full, but something is off.${store.settings.hints ? ' Hint will show you where.' : ''}`);
  draw();
}

/** Go back so many moves, or forward with a number above 0. Infinity goes all
 *  the way: back to the givens, even if a reload has forgotten the moves. */
function travel(by) {
  const line = [...undone, snapshot(), ...[...redone].reverse()];
  let at = undone.length;
  if (by === -Infinity && !untouched(line[0])) { line.unshift({ grid: [...P.givens], notes: {}, hints: 0, selected: -1 }); at++; }
  const to = Math.max(0, Math.min(line.length - 1, at + by));
  if (to === at) return;
  undone = line.slice(0, to); redone = line.slice(to + 1).reverse();
  const u = line[to];
  G.grid = u.grid; G.notes = u.notes; G.hints = untouched(u) ? 0 : Math.max(G.hints, u.hints);
  selected = Number.isFinite(by) ? u.selected : -1; held = 0; shown = null; wrong.clear();
  if (G.done) { G.done = false; opened = false; edges(wall(), null); arrange(false); }
  finish();
}
const undo = () => travel(-1), redo = () => travel(1);

/** The first press shows where to look and why; the second fills it in. */
function help() {
  if (G.done || !store.settings.hints) return;
  if (shown?.cells) {
    const { cell, v } = shown;
    remember();
    selected = cell; held = 0; noting = false; G.hints++; shown = null;
    G.grid[cell] = v; delete G.notes[cell];
    finish();
    if (!G.done) say(`There: ${the(v)}.`);
    return;
  }
  const off = G.grid.flatMap((v, i) => (v && v !== P.solution[i] ? [i] : []));
  if (off.length) {
    wrong = new Set(off); selected = off[0]; held = 0;
    say(off.length === 1 ? 'This square isn’t right.' : `${off.length} squares aren’t right.`);
    draw();
    return;
  }
  const h = hint(P.n, G.grid);
  if (!h) return;
  selected = h.cell; held = 0;
  const [first, second] = LOOKS[store.settings.look].rings;
  if (h.kind === 'corner') {
    shown = { ...h, cells: [...h.from, ...h.to] };
    const turn = { across: 'left to right', down: 'top to bottom', both: 'both ways' }[h.flipped];
    say(`${turn ? `Flip the ${first} rectangle ${turn}, and it agrees with the ${second} one` : `The ${second} rectangle agrees with the ${first} one`} at three corners. What does that make the fourth?`);
  } else {
    const line = h.kind === 'place' ? board(P.n).lines[(h.line === 'row' ? 0 : P.n) + h.number - 1] : board(P.n).lines.filter((l) => l.includes(h.cell)).flat();
    shown = { ...h, line, cells: line };
    say(h.kind === 'place' ? `Only one square in ${h.line} ${h.number} can take ${the(h.v)}.` : 'Only one symbol is missing from both this row and this column.');
  }
  draw();
}

/* ---------- after solving: the table the grid was hiding ---------- */

function drawReveal() {
  const g = groupById(P.n, P.group);
  $('reveal-title').textContent = `Solved${G.hints ? ` with ${G.hints} ${G.hints === 1 ? 'hint' : 'hints'}` : ' without hints'}!`;
  $('reveal-group').textContent = opened ? `This is ${g.name}: ${g.called}.` : 'This grid is hiding something. Put its rows and columns in order to see it.';
  $('reveal-about').textContent = opened ? g.about : '';
  $('reveal-found').textContent = opened ? `${store.found?.[P.group] === id ? 'A new one! ' : ''}You have found ${foundCount()} groups.` : '';
  $('open').textContent = opened ? 'Shuffle it back' : 'Unshuffle';
}

/** Slide every square to its place in the group's table, rows first. */
async function arrange(open) {
  const cells = [...$('board').children], { n } = P;
  const row = P.rows.map((g) => g), col = P.cols.map((g) => g);   // where each row and column belongs
  const put = (rowsToo, colsToo) => cells.forEach((c, i) => {
    const r = (i / n) | 0, k = i % n;
    c.style.setProperty('--dy', rowsToo ? row[r] - r : 0);
    c.style.setProperty('--dx', colsToo ? col[k] - k : 0);
  });
  $('board').classList.toggle('sliding', !still());
  if (open && !still()) { put(true, false); await new Promise((f) => setTimeout(f, 1100)); if (!opened) return; }
  put(open, open);
}

async function toggleOpen() {
  opened = !opened;
  drawReveal();
  if (!opened) edges(wall(), null);
  await arrange(opened);
  if (opened) edges(wall(), groupById(P.n, P.group).names);
}

async function share() {
  const url = `${location.origin}${location.pathname}#${id}`;
  const text = `Latin Quarter, ${P.n} × ${P.n} ${P.level}: solved ${G.hints ? `with ${G.hints} ${G.hints === 1 ? 'hint' : 'hints'}` : 'without hints'}.`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url });
    await navigator.clipboard.writeText(`${text} ${url}`);
    $('share').textContent = 'Copied'; say('Copied. Paste it anywhere.');
    setTimeout(() => { $('share').textContent = 'Share'; }, 2500);
  } catch (e) { if (e.name !== 'AbortError') $('reveal-about').textContent = `${text} ${url}`; }
}

/* ---------- how to play ---------- */

function drawHelp() {
  const { look, set } = store.settings, t = (v) => tile(look, set, v);
  const demo = (cells) => `<div class="demo" aria-hidden="true">${cells.map((c) => `<span class="cell ${c[1] || ''}">${c[0] === '?' ? `${t(0)}<b>?</b>` : t(c[0])}</span>`).join('')}</div>`;
  $('demo-line').innerHTML = `<div class="demo row" aria-hidden="true">${[3, 1, 5, 2, 4].map((v) => `<span class="cell">${t(v)}</span>`).join('')}</div>`;
  $('demo-corner').innerHTML = demo([[1, 'from'], [5, 'from'], [0], [0], [2, 'from'], [4, 'from'], [0], [0], [0], [1, 'to'], [0], [5, 'to'], [0], [2, 'to'], [0], ['?', 'to']]);
  $('symbols').innerHTML = WHY.slice(1).map((why, k) => { const name = NAMES.pictures[k + 1]; return `<li><span class="cell" aria-hidden="true">${tile(look, 'pictures', k + 1)}</span><span><b>${name[0].toUpperCase()}${name.slice(1)}.</b> ${why}</span></li>`; }).join('');
  $('backgrounds').innerHTML = Object.entries(LOOKS).map(([id, l]) => `<li><span class="swatch" data-look="${id}" aria-hidden="true"><span class="swatch-tiles">${tile(id, 'pictures', 6)}${tile(id, 'pictures', 1)}</span></span><span><b>${l.name}.</b> ${l.about}</span></li>`).join('');
  $('demo-answer').innerHTML = `The fourth corner has to be ${the(4)}.`;
}
function openHelp() { drawHelp(); $('version').textContent = `Version ${VERSION}`; $('help').showModal(); $('help').scrollTop = 0; meet(); }

/* ---------- starting up ---------- */

const on = (el, pick, act) => $(el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) act(b.dataset[pick], b); });
on('board', 'i', (i) => pickSquare(+i));
const dragged = dragging($('keys'), $('board'), { size: () => P.n, face: (v) => tile(store.settings.look, store.settings.set, v), can: (i) => i >= 0 && !P.givens[i], drop: add });
on('keys', 'v', (v) => { if (!dragged()) pickSymbol(+v); });
$('open-new').addEventListener('click', () => openNewGame(id, open));
$('open-stats').addEventListener('click', () => openStats(P, G));
$('undo').addEventListener('click', undo);
$('redo').addEventListener('click', redo);
$('erase').addEventListener('click', () => put(selected, 0));
/** Notes on or off. A symbol in hand for notes is put down with them. */
function toggleNotes() { noting = !noting; if (!noting) held = 0; greet(); draw(); }
$('notes').addEventListener('click', toggleNotes);
$('hint').addEventListener('click', help);
$('undo-all').addEventListener('click', () => travel(-Infinity));
$('redo-all').addEventListener('click', () => travel(Infinity));
$('open').addEventListener('click', toggleOpen);
$('share').addEventListener('click', share);
$('open-help').addEventListener('click', openHelp);
$('open-settings').addEventListener('click', () => openSettings(() => { if (!store.settings.hints && shown) { shown = null; greet(); } draw(); }));
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
}

// a press anywhere else on the page lets go of the picked square or symbol. (A press and
// a release, not a click: Safari on a phone sends no click for a bare page.)
let press = null;
document.addEventListener('pointerdown', (e) => { press = e.button ? null : [e.clientX, e.clientY]; });
document.addEventListener('pointerup', (e) => {
  const still = press && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 10;
  press = null;
  if (still && !e.target.closest('#board, .keys, .acts, button, a, dialog')) letGo();
});

const KEYS = [...'1234567890-='];   // the top row of a keyboard, for 1 to 12
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.altKey) return;
  const key = e.key.toLowerCase(), back = key === 'z' && !e.shiftKey, again = key === 'y' || (key === 'z' && e.shiftKey);
  if (back || again) { e.preventDefault(); return back ? undo() : redo(); }
  if (G.done || e.metaKey || e.ctrlKey) return;
  const { n } = P, by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key];
  if (e.key === 'Escape') letGo();
  else if (by) {
    const at = selected < 0 ? last : selected, to = at < 0 ? 0 : at + by;
    const fits = to >= 0 && to < n * n && (at < 0 || Math.abs(by) === n || ((to / n) | 0) === ((at / n) | 0)), go = fits ? to : at;
    select(go); $('board').children[go].focus();
    e.preventDefault();
  } else if (KEYS.includes(e.key)) { const v = KEYS.indexOf(e.key) + 1; if (v <= n) pickSymbol(v, true); }
  else if (e.key === 'Backspace' || e.key === 'Delete') put(selected, 0);
  else if (e.key === 'h') help();
  else if (e.key === 'n') toggleNotes();
  else if (e.key === 'u') undo();
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== id) open(h); });
// the site open in another tab: show its look here too, and its moves if it is
// the same puzzle
onOtherTab(() => {
  applyLook();
  if (store.games[id]?.at > G.at) resume(); else draw();
});

// time spent: while the page is in view, nothing covers it and the puzzle is under way
let counted = 0;
setInterval(() => { if (!document.hidden && !G.done && G.at && !document.querySelector('dialog[open]')) { G.time = (G.time || 0) + 1; counted++; } }, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden && counted && !G.done) { counted = 0; keep(); } });

applyLook();
open(location.hash.slice(1));
if (!store.met) openHelp();
// puzzles solved before groups were kept count too
if (!store.found) setTimeout(() => find(Object.fromEntries(Object.entries(store.games).filter(([, g]) => g.done).map(([name]) => { const { n, level, seed } = parse(name); return [make(n, level, seed).group, name]; }))), 300);

// offline: see sw.js. Not on a computer's own test server, unless asked for.
if ('serviceWorker' in navigator && (!/^(localhost|127\.|\[::1\])/.test(location.hostname) || location.search === '?sw')) {
  navigator.serviceWorker.register('sw.js').then((r) => {
    const update = () => r.waiting?.postMessage('update');
    update();
    document.addEventListener('visibilitychange', () => { if (document.hidden) update(); });
  }).catch(() => { /* the page works without it */ });
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
}
