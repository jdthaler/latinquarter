// app.js: the page. The puzzle is in puzzle.js, the drawings in art.js, the
// looks in looks.js and css/looks.css, and what is remembered in store.js.

import { make, hint, flip, conflicts, board, parse, fresh } from './puzzle.js';
import { groupById } from './groups.js';
import { edges } from './edges.js';
import { LOOKS } from './looks.js';
import { tile, NAMES, WHY } from './art.js';
import { store, set, find, meet, opened as nowOpen, saveGame, savedMoves, onOtherTab } from './store.js';
import { samePosition } from './moves.js';
import { openSettings, applyLook } from './settings.js';
import { openNewGame } from './newgame.js';
import { openStats, foundCount } from './stats.js';
import { dragging } from './drag.js';
import { settle } from './robot.js';
import { VERSION } from './version.js';

const $ = (id) => document.getElementById(id), eraser = $('erase');
const say = (text) => { const m = $('msg'); if (m.textContent !== text) m.textContent = text; if (text && !G?.done) m.scrollIntoView({ block: 'nearest' }); };
const still = () => !store.settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;

let P;                 // the puzzle being played
let G;                 // its saved game: { grid, hints, time, done, auto, robot, at }, where auto
                       // is the robot being on, and robot its having helped
let grid;              // the squares as they stand: G.grid, and what the robot filled in
let filled = new Map();   // the robot's squares, each with the step that settled it
let marked = 0;           // how many squares are pointed out
let coming = new Map();   // those it has just filled, in order, while they arrive
let id;                // its name in the store and the address: 7-medium-abc
let selected = -1;     // the picked square, or -1
let held = 0;          // the picked symbol, ERASER, or 0
const ERASER = -1;
let last = -1;         // the square last picked or filled, where the arrow keys carry on from
let shown = null, wrong = new Set(), undone = [], redone = [];
let opened = 0;        // a solved grid: 0 as it was, 1 in the order of the symbols, 2 in the group's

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
  resume();
}

/** Show this puzzle as it was saved, with its moves to undo and redo. */
function resume() {
  const saved = store.games[id];
  // a saved game only fits if it has the same givens
  G = saved && saved.grid.length === P.n ** 2 && P.givens.every((v, i) => !v || saved.grid[i] === v) ? saved
    : { grid: [...P.givens], hints: 0, time: 0, done: false, auto: false, robot: false, at: 0 };
  const moves = savedMoves(id), here = moves?.line[moves.at], fits = here && samePosition(here, G);
  undone = fits ? moves.line.slice(0, moves.at) : [];
  redone = fits ? moves.line.slice(moves.at + 1).reverse() : [];
  selected = last = -1; held = 0; shown = null; wrong.clear(); opened = 0; placed = null;
  edges(wall(), null);
  work(true);
  coming.clear();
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
  // the symbols and the eraser, in one row or two
  $('keys').style.setProperty('--across', n <= 7 ? n + 1 : Math.ceil((n + 1) / 2));
  document.documentElement.dataset.rows = n <= 7 ? 1 : 2;
  document.documentElement.dataset.size = n;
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
  }), eraser);
  // the rose window has a petal for every symbol
  const petals = Array.from({ length: n }, (_, k) => `<path data-v="${k + 1}" transform="rotate(${(360 * k) / n} 260 150) translate(260 128) scale(${Math.min(1.25, 6.2 / n)} 1)" d="M0 0C-24-20-24-50 0-62 24-50 24-20 0 0z"/>`);
  $('petals').innerHTML = petals.join('');
}

export function draw() {
  const { look, set, highlight, mistakes, point, rules } = store.settings, { n } = P;
  const bad = G.done || !point ? new Set() : mistakes === 'answer' ? new Set(grid.flatMap((v, i) => (v && v !== P.solution[i] && !filled.has(i) ? [i] : []))) : conflicts(n, grid, mistakes === 'both');
  marked = bad.size;
  const same = highlight && !G.done && (held || grid[selected]);
  [...$('board').children].forEach((c, i) => {
    const v = grid[i], given = !!P.givens[i];
    const face = `${look}${set}${v}`;
    if (c.dataset.face !== face) {
      c.dataset.face = face;
      c.innerHTML = tile(look, set, v);
    }
    const isBad = bad.has(i) || wrong.has(i);
    c.className = ['cell', v ? (given ? 'given' : filled.has(i) ? 'auto' : 'mine') : 'empty', coming.has(i) && 'coming', i === selected && !G.done && 'selected', same && v === same && i !== selected && 'same',
      shown?.from?.includes(i) && 'from', shown?.to?.includes(i) && 'to', shown?.line?.includes(i) && 'line', isBad && 'bad'].filter(Boolean).join(' ');
    c.style.setProperty('--wait', coming.get(i) ?? 0);
    c.tabIndex = i === Math.max(0, selected < 0 ? last : selected) ? 0 : -1;
    c.setAttribute('aria-label', `Row ${((i / n) | 0) + 1}, column ${(i % n) + 1}, ${v ? names()[v] : 'empty'}${given ? ', given' : filled.has(i) ? ', by the robot' : ''}${isBad ? ', breaks a rule' : ''}`);
  });
  eraser.setAttribute('aria-pressed', held === ERASER);
  $('keys').querySelectorAll('[data-v]').forEach((c, k) => {
    const v = k + 1, left = n - grid.filter((x) => x === v).length;
    if (c.dataset.face !== look + set) { c.dataset.face = look + set; c.innerHTML = tile(look, set, v); }
    c.classList.toggle('finished', left <= 0);
    c.setAttribute('aria-pressed', v === held);
    c.setAttribute('aria-label', `${names()[v]}, ${left > 0 ? `${left} to place` : 'all placed'}`);
  });
  for (const p of $('petals').children) {
    const v = +p.dataset.v;
    p.style.fill = LOOKS.glass.ink[v].flat;
    p.classList.toggle('lit', grid.filter((x, i) => x === v && x === P.solution[i]).length === n);
  }
  drawRectangles();
  $('robot').setAttribute('aria-pressed', G.auto);
  $('point').setAttribute('aria-pressed', point);
  $('robot').hidden = !rules.length;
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

/* ---------- the robot ---------- */

/** Work out what the robot fills in. After a symbol is added it carries on from
 *  where it was; after anything else it starts `again`. */
function work(again) {
  const before = filled, { rules } = store.settings;
  G.auto &&= rules.length > 0;
  filled = G.auto && !G.done ? settle(P.n, P.givens, G.grid, rules, again ? null : filled) : new Map();
  grid = G.grid.map((v, i) => v || filled.get(i)?.v || 0);
  const now = still() ? [] : [...filled.keys()].filter((i) => before.get(i)?.v !== filled.get(i).v), gap = Math.min(60, 1400 / now.length);
  if (!now.length) return;
  coming = new Map(now.map((i, k) => [i, `${Math.round(k * gap)}ms`]));
  const these = coming;
  setTimeout(() => { if (coming === these) { coming = new Map(); for (const c of $('board').children) c.classList.remove('coming'); } }, now.length * gap + 400);
}
const solved = () => grid.every((v, i) => v === P.solution[i]);

/** Turn the robot on or off for this puzzle; every new one starts with it off.
 *  Its squares stay when it goes, as the player's. */
function toggleRobot() {
  const on = !G.auto;
  if (G.done || !store.settings.rules.length) return;
  const stay = !on && filled.size;
  if (stay) { remember(); G.grid = grid; G.robot = true; }
  G.auto = on;
  shown = null; wrong.clear(); selected = -1;
  work(true);
  keep();
  if (!on) { greet(); return draw(); }
  refresh();
  if (!G.done) say(filled.size ? `The robot filled in ${filled.size} ${filled.size === 1 ? 'square' : 'squares'}. Its rules are in Settings.` : 'The robot is on, and nothing follows by its rules yet. They are in Settings.');
}

/** Draw again after the robot or its rules have changed. If that finishes the
 *  puzzle, it can be undone like a move. */
function refresh() {
  work(true);
  if (!G.done && solved()) { remember(); finish(); } else draw();
}

/** Why the robot filled square i. */
function explain(i, who = 'The robot') {
  const s = filled.get(i), { lines } = board(P.n);
  if (s.kind === 'corner') { shown = { from: s.from, to: s.to }; return say(`${who}: ${corners({ ...s, flipped: flip(s.from, s.to) })}, so the fourth is ${the(s.v)}.`); }
  if (s.kind === 'only') { shown = { line: lines.filter((l) => l.includes(i)).flat() }; return say(`${who}: only ${the(s.v)} fits here.`); }
  shown = { line: lines[(s.line === 'row' ? 0 : P.n) + s.number - 1] };
  say(`${who}: only this square in ${s.line} ${s.number} could take ${the(s.v)}.`);
}

/* ---------- playing ---------- */

/** Save the game, unless there is nothing in it yet, and its moves. */
function keep() { G.at = Date.now(); saveGame(id, untouched(G) ? null : G, [...undone, snapshot(), ...[...redone].reverse()], undone.length); }
const snapshot = () => ({ grid: [...G.grid], hints: G.hints, selected });
const untouched = ({ grid }) => grid.every((v, i) => v === P.givens[i]);
function remember() { undone.push(snapshot()); if (undone.length > 1000) undone.shift(); redone = []; }

/* A square and a symbol make a move, whichever is picked first. A symbol picked
   first stays in hand for one square after another, until it is pressed again,
   and so does the eraser. A square picked first is let go after the move, except
   from a keyboard. */

/** Pick square i, or none with -1. */
function select(i) { selected = i; if (i >= 0) last = i; wrong.clear(); if (shown && !shown.cells?.includes(i)) shown = null; if (!shown) greet(); if (filled.has(i)) explain(i); draw(); }

/** A square was pressed. With a symbol in hand it goes there, or is taken away
 *  if it was there already. The eraser clears the square. */
function pickSquare(i) {
  if (!held || G.done) return select(i);
  put(i, held === ERASER ? 0 : held, -1);
}
/** The eraser was pressed: clear the picked square, or keep it in hand. */
function erase() {
  if (G.done) return;
  if (selected >= 0) return put(selected, 0);
  held = held === ERASER ? 0 : ERASER;
  shown = null; wrong.clear();
  greet(); draw();
}
/** A symbol was pressed. */
function pickSymbol(v, keyboard) {
  if (G.done) return;
  if (selected >= 0) return put(selected, v, keyboard ? selected : -1);
  held = held === v ? 0 : v;
  shown = null; wrong.clear();
  greet(); draw();
}
/** A symbol was dragged to square i. That never takes one away. */
function add(i, v) {
  held = 0;
  if (grid[i] !== v) put(i, v, -1); else select(-1);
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
  if (P.givens[i]) return say('That one was there at the start. Pick another square.');
  if (filled.has(i)) return say('The robot filled that one in. Turn the robot off to change it.');
  if (!v && !G.grid[i]) return;
  last = i;
  remember();
  const before = G.grid[i];
  G.grid[i] = v === before ? 0 : v;
  selected = next; shown = null; wrong.clear();
  work(before !== 0);
  finish();
  // erased, and the robot's rules fill it in again
  if (!G.grid[i] && filled.has(i)) { explain(i, 'The robot filled it in again'); draw(); }
}

function finish() {
  if (solved()) {
    if (filled.size) { G.grid = [...grid]; G.robot = true; filled = new Map(); }
    G.done = true; held = 0; selected = -1;
    keep();
    if (!store.found?.[P.group]) find({ [P.group]: id });
    draw();
    say('Solved!');
    $('board').classList.add('cheer');
    setTimeout(() => $('board').classList.remove('cheer'), 900);
    return;
  }
  keep(); greet();
  if (!grid.includes(0)) say(`The grid is full, but something is off.${store.settings.hints ? ' Hint will show you where.' : ''}`);
  draw();
}

/** Go back so many moves, or forward with a number above 0. Infinity goes all
 *  the way: back to the givens, even if a reload has forgotten the moves. */
function travel(by) {
  const line = [...undone, snapshot(), ...[...redone].reverse()];
  let at = undone.length;
  if (by === -Infinity && !untouched(line[0])) { line.unshift({ grid: [...P.givens], hints: 0, selected: -1 }); at++; }
  const to = Math.max(0, Math.min(line.length - 1, at + by));
  if (to === at) return;
  undone = line.slice(0, to); redone = line.slice(to + 1).reverse();
  const u = line[to];
  G.grid = u.grid; G.hints = untouched(u) ? 0 : Math.max(G.hints, u.hints); G.robot &&= !untouched(u);
  if (!Number.isFinite(by)) held = 0;
  selected = Number.isFinite(by) && !held ? u.selected : -1; shown = null; wrong.clear();
  if (G.done) { G.done = false; opened = 0; edges(wall(), null); arrange(); }
  work(true);
  // going back past where the robot finished the puzzle turns it off, or it would do so again
  if (by < 0 && filled.size && solved()) { G.auto = false; work(true); }
  finish();
}
const undo = () => travel(-1), redo = () => travel(1);

/** What a corner step says, up to its conclusion. */
function corners({ flipped }) {
  const [first, second] = LOOKS[store.settings.look].rings, turn = { across: 'left to right', down: 'top to bottom', both: 'both ways' }[flipped];
  return `${turn ? `Flip the ${first} rectangle ${turn}, and it agrees with the ${second} one` : `The ${second} rectangle agrees with the ${first} one`} at three corners`;
}

/** The first press shows where to look and why; the second fills it in. */
function help() {
  if (G.done || !store.settings.hints) return;
  if (shown?.cells) {
    const { cell, v } = shown;
    remember();
    selected = cell; held = 0; G.hints++; shown = null;
    G.grid[cell] = v;
    work();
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
  const h = hint(P.n, grid);
  if (!h) return;
  selected = h.cell; held = 0;
  if (h.kind === 'corner') {
    shown = { ...h, cells: [...h.from, ...h.to] };
    say(`${corners(h)}. What does that make the fourth?`);
  } else {
    const line = h.kind === 'place' ? board(P.n).lines[(h.line === 'row' ? 0 : P.n) + h.number - 1] : board(P.n).lines.filter((l) => l.includes(h.cell)).flat();
    shown = { ...h, line, cells: line };
    say(h.kind === 'place' ? `Only one square in ${h.line} ${h.number} can take ${the(h.v)}.` : 'Only one symbol is missing from both this row and this column.');
  }
  draw();
}

/* ---------- after solving: the table the grid was hiding ---------- */

/** With what help it was solved. */
function how() {
  const hints = G.hints && `${G.hints} ${G.hints === 1 ? 'hint' : 'hints'}`;
  return hints || G.robot ? ` with ${[G.robot && 'the robot', hints].filter(Boolean).join(' and ')}` : ' without hints';
}

function drawReveal() {
  const g = groupById(P.n, P.group);
  $('reveal-title').textContent = `Solved${how()}!`;
  $('reveal-group').textContent = opened ? `This is ${g.name}: ${g.called}.` : 'This grid is hiding something. Put its rows and columns in order to see it.';
  $('reveal-about').textContent = ['', 'The first row and column are in order, which makes this a multiplication table: each square is the symbol its row starts with times the one its column starts with.', g.about][opened];
  $('reveal-found').textContent = opened ? `${store.found?.[P.group] === id ? 'A new one! ' : ''}You have found ${foundCount()} groups.` : '';
  $('open').textContent = ['Unshuffle', 'Show the pattern', 'Shuffle it back'][opened];
}

/** Where each row and column goes. In order, the top row stays at the top, the
 *  columns are sorted by it, and then the rows by the first column. Whichever row
 *  is used, the table is the same one. The group's own order shows its pattern. */
function order() {
  const { n, rows, cols, solution } = P;
  if (opened === 2) return [rows, cols];
  const r = [...Array(n).keys()], first = solution.indexOf(1);
  return opened ? [r.map((k) => solution[k * n + first] - 1), r.map((k) => solution[k] - 1)] : [r, r];
}

/** Slide every square to its place: into order columns first, then into the
 *  pattern rows first, and straight back. */
let placed = null;     // where the rows and columns are now
async function arrange() {
  const cells = [...$('board').children], { n } = P, r = [...Array(n).keys()], stage = opened, [rows, cols] = order(), was = placed || [r, r];
  const put = (row, col) => {
    placed = [row, col];
    cells.forEach((c, i) => { c.style.setProperty('--dy', row[(i / n) | 0] - ((i / n) | 0)); c.style.setProperty('--dx', col[i % n] - (i % n)); });
  };
  $('board').classList.toggle('sliding', !still());
  if (stage && !still()) {
    if (stage === 1) put(was[0], cols); else put(rows, was[1]);
    await new Promise((f) => setTimeout(f, 1100));
    if (opened !== stage) return;
  }
  put(rows, cols);
}

async function toggleOpen() {
  opened = (opened + 1) % 3;
  const stage = opened;
  drawReveal();
  edges(wall(), null);
  await arrange();
  if (stage === 2 && opened === 2) edges(wall(), groupById(P.n, P.group).names);
}

async function share() {
  const url = `${location.origin}${location.pathname}#${id}`;
  const text = `Latin Quarter, ${P.n} × ${P.n} ${P.level}: solved${how()}.`;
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
const dragged = dragging($('keys'), $('board'), { size: () => P.n, face: (v) => tile(store.settings.look, store.settings.set, v), can: (i) => i >= 0 && !P.givens[i] && !filled.has(i), drop: add });
on('keys', 'v', (v) => { if (v && !dragged()) pickSymbol(+v); });
$('open-new').addEventListener('click', () => openNewGame(id, open));
$('open-stats').addEventListener('click', () => openStats(P, { ...G, grid }, filled.size));
$('undo').addEventListener('click', undo);
$('redo').addEventListener('click', redo);
eraser.addEventListener('click', erase);
/** The magnifying glass: point out what Settings says, or not. */
function togglePoint() {
  if (G.done) return;
  set('point', !store.settings.point);
  greet(); draw();
  if (store.settings.point && !marked) say({ repeats: 'Nothing repeats.', both: 'Both rules hold so far.', answer: 'No mistakes so far.' }[store.settings.mistakes]);
}
$('point').addEventListener('click', togglePoint);
$('robot').addEventListener('click', toggleRobot);
$('hint').addEventListener('click', help);
$('undo-all').addEventListener('click', () => travel(-Infinity));
$('redo-all').addEventListener('click', () => travel(Infinity));
$('open').addEventListener('click', toggleOpen);
$('share').addEventListener('click', share);
$('open-help').addEventListener('click', openHelp);
$('open-settings').addEventListener('click', () => openSettings(() => { if (!store.settings.hints && shown) { shown = null; greet(); } refresh(); }));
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
  else if (e.key === 'Backspace' || e.key === 'Delete') erase();
  else if (e.key === 'h') help();
  else if (e.key === 'r') toggleRobot();
  else if (e.key === 'p') togglePoint();
  else if (e.key === 'u') undo();
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== id) open(h); });
// the site open in another tab: show its look here too, and its moves if it is
// the same puzzle
onOtherTab(() => {
  applyLook();
  if (store.games[id]?.at > G.at) resume(); else refresh();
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
