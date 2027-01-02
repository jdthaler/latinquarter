// app.js: the page. The puzzle is in puzzle.js, the numbers in lines.js, the
// station around them in css/metro.css, and what is remembered in store.js.

import { make, hint, flip, unshuffle, board, parse, fresh } from './puzzle.js';
import { groupById } from './groups.js';
import { ASKED, LINES, LOCK, ROBOT, standing, tile } from './lines.js';
import { store, set, find, meet, opened as nowOpen, saveGame, savedMoves, onOtherTab, lookAgain } from './store.js';
import { samePosition } from './moves.js';
import { openSettings } from './settings.js';
import { light } from './mode.js';
import { openNewGame } from './newgame.js';
import { openStats, foundCount } from './stats.js';
import { dragging } from './drag.js';
import { rectangles } from './rectangles.js';
import { settle } from './robot.js';
import { openTour } from './tour.js';
import { VERSION } from './version.js';

const $ = (id) => document.getElementById(id), eraser = $('erase');
/** The page speaks in symbols. This is the same in words, for a screen reader. */
const say = (text) => { const m = $('msg'); if (m.textContent !== text) m.textContent = text; };
const still = () => !store.settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;

let P;                 // the puzzle being played
let G;                 // its saved game: { grid, hints, time, done, auto, point, robot, corners, at }, where auto
                       // is the robot being on, robot its having helped, and corners its
                       // having done a fourth corner, so that the group isn't the player's find
let grid;              // the squares as they stand: G.grid, and what the robot filled in
let filled = new Map();   // the robot's squares, each with the step that settled it
let waits = false;        // the robot is waiting for a mistake to be put right
let queue = [];           // the steps it has still to take, one at a time
let coming = new Set();   // the squares it has only just filled
let id;                // its name in the store and the address: 7-medium-abc
let selected = -1;     // the picked square, or -1
let held = 0;          // the picked number, ERASER, or 0
const ERASER = -1;
let last = -1;         // the square last picked or filled, where the arrow keys carry on from
let shown = null;      // a hint under way, or why the robot filled a square (see `tell`)
let helped = -1;       // the square of the last hint, so that asking about it again isn't another
let wrong = new Set(), undone = [], redone = [];
let opened = false, stands = null;   // a solved grid unshuffled, and then what each number stands for

/* ---------- which puzzle ---------- */

/** Open a puzzle by name. Without one, go back to the last, or on a first
 *  visit start with a size where the corner rule matters from early on. */
function open(name) {
  if (!parse(name)) name = store.last || fresh(6, 'facile');
  const { n, level, seed, diagonal } = parse(name);
  id = name;
  P = make(n, level, seed, diagonal);
  $('upright').hidden = diagonal;
  nowOpen(id);
  history.replaceState(null, '', `${location.pathname}${location.search}#${id}`);
  resume();
}

/** Show this puzzle as it was saved, with its moves to undo and redo. */
function resume() {
  const saved = store.games[id];
  // a saved game only fits if it has the same givens
  G = saved && saved.grid.length === P.n ** 2 && P.givens.every((v, i) => !v || saved.grid[i] === v) ? saved
    : { grid: [...P.givens], hints: 0, time: 0, done: false, auto: false, point: false, robot: false, corners: false, at: 0 };
  const moves = savedMoves(id), here = moves?.line[moves.at], fits = here && samePosition(here, G);
  undone = fits ? moves.line.slice(0, moves.at) : [];
  redone = fits ? moves.line.slice(moves.at + 1).reverse() : [];
  selected = last = -1; held = 0; helped = -1; shown = null; wrong.clear(); opened = false; stands = null;
  work({ again: true, atOnce: true });
  buildBoard();
  arrange(false);
  draw();
  greet();
  // the page was left while the robot was filling in the last squares
  if (!G.done && solved()) { remember(); finish(); }
}

function greet() {
  if (G.done) return say('You solved this one.');
  say('');
}

/* ---------- drawing ---------- */

function buildBoard() {
  const { n } = P, b = $('board');
  // the size, and how many buttons the numbers and the eraser are, and half of that
  for (const [name, v] of [['--n', n], ['--all', n + 1], ['--half', Math.ceil((n + 1) / 2)]]) document.documentElement.style.setProperty(name, v);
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
    c.innerHTML = tile(k + 1);
    return c;
  }), eraser);
}

export function draw() {
  const { highlight, rules } = store.settings, { n } = P, { to, from, line, like, asks } = tell(shown);
  const bad = mistakes(G.grid), full = !G.done && !grid.includes(0);
  const same = like || (highlight && !G.done && (held || grid[selected]));
  [...$('board').children].forEach((c, i) => {
    const v = grid[i], given = !!P.givens[i];
    const mark = given ? 'lock' : filled.has(i) ? 'robot' : '', face = i === asks ? '?' : `${v} ${stands ? stands[v] : mark}`;
    if (c.dataset.face !== face) { c.dataset.face = face; c.dataset.mark = mark; c.innerHTML = i === asks ? ASKED : stands ? standing(v, stands[v]) : tile(v) + ({ lock: LOCK, robot: ROBOT }[mark] || ''); }
    const isBad = bad.has(i) || wrong.has(i);
    c.className = ['cell', v ? (given ? 'given' : filled.has(i) ? 'auto' : 'mine') : 'empty', coming.has(i) && 'coming', i === selected && i !== asks && !G.done && 'selected', same && v === same && i !== selected && 'same',
      i === asks && 'asks', from?.includes(i) && 'from', to?.includes(i) && 'to', line?.includes(i) && 'line', isBad && 'bad'].filter(Boolean).join(' ');
    c.tabIndex = i === Math.max(0, selected < 0 ? last : selected) ? 0 : -1;
    c.setAttribute('aria-label', `Row ${((i / n) | 0) + 1}, column ${(i % n) + 1}, ${v || 'empty'}${stands ? `, which is ${stands[v]}` : given ? ', given' : filled.has(i) ? ', by the robot' : ''}${isBad ? ', a mistake' : ''}`);
  });
  eraser.setAttribute('aria-pressed', held === ERASER);
  $('keys').querySelectorAll('[data-v]').forEach((c, k) => {
    const v = k + 1, left = n - grid.filter((x) => x === v).length;
    c.classList.toggle('finished', left <= 0);
    c.setAttribute('aria-pressed', v === held);
    c.setAttribute('aria-label', `${v}, ${left > 0 ? `${left} to place` : 'all placed'}`);
  });
  drawRectangles(from, to);
  $('robot').setAttribute('aria-pressed', G.auto);
  $('robot').toggleAttribute('data-waits', waits);
  $('robot').hidden = !rules.length;
  $('point').setAttribute('aria-pressed', G.point);
  $('point').toggleAttribute('data-sees', bad.size > 0);
  $('hint').hidden = !store.settings.hints;
  // how far along a hint is
  $('pips').innerHTML = shown?.stage ? Array.from({ length: stages(shown) }, (_, k) => `<i${k < shown.stage ? ' class="on"' : ''}></i>`).join('') : '';
  // every square filled, and not solved: the panel turns red, and Hint asks to be pressed
  $('frame').toggleAttribute('data-off', full); $('hint').toggleAttribute('data-off', full);
  for (const [b, can] of [['undo-all', !untouched(G)], ['undo', undone.length], ['redo', redone.length], ['redo-all', redone.length]]) $(b).toggleAttribute('disabled', !can);
  $('reveal').hidden = $('after').hidden = !G.done;
  $('keys').hidden = $('tools').hidden = G.done;
  document.documentElement.toggleAttribute('data-done', G.done);
  if (G.done) drawReveal();
}
/** What the magnifying glass sees, if it is on: the player's numbers that are wrong.
 *  (The robot's are only ever wrong because of one of those.) */
const mistakes = (played) => new Set(G.done || !G.point ? [] : played.flatMap((v, i) => (v && v !== P.solution[i] ? [i] : [])));

/* A hint is { kind, cell, v, from, to, line, stage }. Each press of the button adds
   a stage: the square it is about, then why, then the number. For a corner, why is
   its rectangle and then the one that matches; for the last square a number can go
   in, its row or column and then where else that number is; for the last number a
   square can take, its row and column. Why the robot filled a square is the same,
   with everything up to the number showing, and no stage. */
const stages = ({ kind }) => (kind === 'only' ? 3 : 4);
/** What a hint shows on the grid so far. */
function tell(h) {
  if (!h) return {};
  const far = h.stage || 9;
  return {
    asks: h.stage ? h.cell : -1, to: h.kind === 'corner' && far > 1 ? h.to : null, from: h.kind === 'corner' && far > 2 ? h.from : null,
    line: h.kind !== 'corner' && far > 1 ? h.line : null, like: h.kind === 'place' && far > 2 ? h.v : 0,
  };
}
/** The rows and columns that a step is about. */
function linesOf(s) {
  const { lines } = board(P.n);
  return s.kind === 'place' ? lines[(s.line === 'row' ? 0 : P.n) + s.number - 1] : s.kind === 'only' ? lines.filter((l) => l.includes(s.cell)).flat() : null;
}

/** The two rectangles of a hint. */
function drawRectangles(from, to) {
  const { lines, turns } = rectangles(P.n, from, to, from && flip(from, to));
  for (const el of ['rects', 'turns']) $(el).setAttribute('viewBox', `0 0 ${P.n} ${P.n}`);
  $('rects').innerHTML = lines; $('turns').innerHTML = turns;
}

/* ---------- the robot ---------- */

const PACE = { slow: 600, medium: 180, fast: 50, once: 0 };   // milliseconds from one number to the next
let tick = 0, alone = false;   // alone: the robot was turned on or given other rules, and not set off by a move

const trouble = (played) => mistakes(played).size > 0;
const all = (played, had = null) => settle(P.n, P.givens, played, store.settings.rules, had, P.diagonal);

/** What the robot has once the player's numbers are `played`, if it had `had`, and
 *  whether it is waiting: it adds nothing while the magnifying glass sees a mistake. */
const goOn = (had, played) => (trouble(played) ? [new Map([...had].filter(([i]) => !played[i])), true] : [all(played, had), false]);
/** The same from nothing: if there is a mistake, go back through the moves to before
 *  it, and on from there. */
function startAgain(played) {
  const line = [...undone.map((u) => u.grid), played];
  let k = line.length - 1, stuck = false;
  while (k >= 0 && trouble(line[k])) k--;
  let had = k < 0 ? new Map() : all(line[k]);
  while (++k < line.length) [had, stuck] = goOn(had, line[k]);
  return [had, stuck];
}

/** Work out what the robot does next. After a number is added it carries on from
 *  where it was; after anything else it starts `again`, and keeps those of its
 *  squares that still follow. It fills in the rest at the pace set in Settings,
 *  or `atOnce`. */
function work({ again = false, atOnce = false } = {}) {
  const { rules, speed } = store.settings, now = atOnce || !PACE[speed];
  clearTimeout(tick);
  G.auto &&= rules.length > 0;
  queue = []; waits = false;
  let goal = new Map();
  if (G.auto && !G.done) {
    [goal, waits] = again ? startAgain(G.grid) : goOn(filled, G.grid);
    // one at a time, unless it waits, and then it only keeps what it has
    if (!now) for (const [i, s] of goal) if (filled.get(i)?.v !== s.v) { if (!waits) queue.push(s); goal.delete(i); }
  }
  filled = goal;
  grid = G.grid.map((v, i) => v || filled.get(i)?.v || 0);
  if (queue.length) tick = setTimeout(step, PACE[speed]);
}
/** Put step s on the grid. */
function place(s) {
  filled.set(s.cell, s); grid[s.cell] = s.v; coming.add(s.cell);
  setTimeout(() => { coming.delete(s.cell); $('board').children[s.cell]?.classList.remove('coming'); }, 400);
}
/** The robot fills in one square, and goes on to the next. */
function step() {
  place(queue.shift());
  if (solved()) { if (alone) remember(); return finish(); }
  if (queue.length) tick = setTimeout(step, PACE[store.settings.speed]); else if (!grid.includes(0)) somethingOff();
  draw();
}
const solved = () => grid.every((v, i) => v === P.solution[i]);

/** The robot's squares become the player's: remember that it helped, and with what. */
function credit() { G.robot = true; G.corners ||= [...filled.values()].some((s) => s.kind === 'corner'); }
/** Turn the robot on or off for this puzzle; every new one starts with it off.
 *  Its squares stay when it goes, as the player's. */
function toggleRobot() {
  const on = !G.auto;
  if (G.done || !store.settings.rules.length) return;
  if (!on && filled.size) { remember(); G.grid = grid; credit(); }
  G.auto = on;
  shown = null; wrong.clear(); selected = -1;
  keep();
  refresh();
  if (!on) return greet();
  const n = filled.size + queue.length;
  if (!G.done) say(waits ? 'The robot is waiting for a mistake to be put right.' : n ? `The robot can fill in ${n} ${n === 1 ? 'square' : 'squares'}.` : 'The robot is on, and nothing follows by its rules yet.');
}

/** Draw again after the robot or its rules have changed. If that finishes the
 *  puzzle, it can be undone like a move. */
function refresh() {
  alone = true;
  work({ again: true });
  if (!G.done && solved()) { remember(); finish(); } else draw();
}

/** Why the robot filled square i: what a hint about it would have shown. */
function explain(i, who = 'The robot') {
  const s = filled.get(i);
  shown = { ...s, line: linesOf(s), stage: 0 };
  say(s.kind === 'corner' ? `${who}: ${corners(s)}, so the fourth is ${s.v}.` : s.kind === 'only' ? `${who}: only ${s.v} fits here.` : `${who}: only this square in ${s.line} ${s.number} could take ${s.v}.`);
}

/* ---------- playing ---------- */

/** Save the game, unless there is nothing in it yet, and its moves. */
function keep() { G.at = Date.now(); saveGame(id, begun() ? G : null, [...undone, snapshot(), ...[...redone].reverse()], undone.length); }
const snapshot = () => ({ grid: [...G.grid], hints: G.hints, selected });
const begun = () => !untouched(G) || G.auto || G.point || G.hints > 0;
const untouched = ({ grid }) => grid.every((v, i) => v === P.givens[i]);
function remember() { undone.push(snapshot()); if (undone.length > 1000) undone.shift(); redone = []; }

/* A square and a number make a move, whichever is picked first. A number picked
   first stays in hand for one square after another, until it is pressed again,
   and so does the eraser. A square picked first is let go after the move, except
   from a keyboard. */

/** Pick square i, or none with -1. */
function select(i) { selected = i; if (i >= 0) last = i; wrong.clear(); if (shown?.stage ? shown.cell !== i : shown) shown = null; if (!shown) greet(); if (filled.has(i)) explain(i); draw(); }

/** A square was pressed. With a number in hand it goes there, or is taken away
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
/** A number was pressed. */
function pickNumber(v, keyboard) {
  if (G.done) return;
  if (selected >= 0) return put(selected, v, keyboard ? selected : -1);
  held = held === v ? 0 : v;
  shown = null; wrong.clear();
  greet(); draw();
}
/** A number was dragged to square i. That never takes one away. */
function add(i, v) {
  held = 0;
  if (grid[i] !== v) put(i, v, -1); else select(-1);
}
function letGo() {
  if (G.done || (selected < 0 && !held)) return;
  if ($('board').contains(document.activeElement)) document.activeElement.blur();
  held = 0; select(-1);
}

/** Square i can't be changed: its lock, or its robot, says so, or the eraser does. */
function refuse(i, why, also) {
  for (const e of [$('board').children[i], also]) {
    if (!e) continue;
    e.classList.remove('no'); void e.offsetWidth; e.classList.add('no');
    setTimeout(() => e.classList.remove('no'), 600);
  }
  say(why);
}

/** Make the move, or take the number away if it is there already or is 0. A number
 *  has to be taken away before another can go there. `next` is the square to have
 *  picked afterwards. */
function put(i, v, next = i) {
  if (G.done) return;
  if (P.givens[i]) return refuse(i, 'That one was there at the start.');
  if (filled.has(i)) return refuse(i, 'The robot filled that one in. Turn the robot off to change it.');
  if (!v && !G.grid[i]) return;
  if (v && G.grid[i] && v !== G.grid[i]) return refuse(i, `There is a ${G.grid[i]} there. Erase it first.`, eraser);
  last = i;
  remember();
  const before = G.grid[i];
  G.grid[i] = v === before ? 0 : v;
  selected = next; shown = null; wrong.clear();
  alone = false;
  work({ again: before !== 0 });
  // erased, and the robot's rules fill it in again
  const back = !G.grid[i] && queue.find((s) => s.cell === i);
  if (back) { queue = queue.filter((s) => s !== back); place(back); if (!queue.length) clearTimeout(tick); }
  finish();
  if (!G.grid[i] && filled.has(i)) { explain(i, 'The robot filled it in again'); draw(); }
}

const somethingOff = () => say(`The grid is full, but something is off.${store.settings.hints ? ' Hint will show you where.' : ''}`);

function finish() {
  if (solved()) {
    if (filled.size) { G.grid = [...grid]; credit(); filled = new Map(); }
    G.done = true; held = 0; selected = -1; queue = []; clearTimeout(tick);
    keep();
    if (!G.corners && !store.found?.[P.group]) find({ [P.group]: id });
    draw();
    say('Solved!');
    $('board').classList.add('cheer');
    setTimeout(() => $('board').classList.remove('cheer'), 900);
    return;
  }
  keep(); greet();
  if (!grid.includes(0)) somethingOff();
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
  const u = line[to], had = filled, back = by < 0 && Number.isFinite(by) && !G.done;
  G.grid = u.grid; G.hints = by === -Infinity ? 0 : Math.max(G.hints, u.hints); if (untouched(u)) G.robot = G.corners = false;
  if (!Number.isFinite(by)) held = 0;
  selected = Number.isFinite(by) && !held ? u.selected : -1; shown = null; wrong.clear();
  if (G.done) { G.done = false; opened = false; stands = null; arrange(false); }
  work({ again: true, atOnce: true });
  // if the robot could finish the puzzle from here, going back past where it did turns it
  // off, or it would do so again. Otherwise it goes on at its own pace
  if (by < 0 && filled.size && solved()) { if (back) { filled = had; alone = true; work({ again: true }); } else { G.auto = false; work(); } }
  finish();
}
const undo = () => travel(-1), redo = () => travel(1);

const where = (r) => `rows ${[r[0], r[3]].map((i) => ((i / P.n) | 0) + 1).join(' and ')}, columns ${[r[0], r[3]].map((i) => (i % P.n) + 1).join(' and ')}`;
/** What a corner step says, up to its conclusion. */
function corners({ from, to }) {
  const turn = { across: 'flipped left to right', down: 'flipped top to bottom', both: 'flipped both ways', rising: 'flipped along a diagonal', falling: 'flipped along a diagonal', right: 'turned a quarter to the right', left: 'turned a quarter to the left' }[flip(from, to)];
  return `The rectangle at ${where(to)} agrees with the one at ${where(from)}${turn ? `, ${turn},` : ''} at three corners`;
}

/** Each press goes a stage further; the last one fills the square in. It is one hint
 *  from the first press, however far it goes, and so is being shown what is wrong. */
function help() {
  if (G.done || !store.settings.hints) return;
  if (!shown?.stage) {
    // the robot first finishes what it is doing, or the hint could be about its next square
    if (queue.length) { work({ again: true, atOnce: true }); if (solved()) { if (alone) remember(); return finish(); } }
    const off = G.grid.flatMap((v, i) => (v && v !== P.solution[i] ? [i] : []));
    if (off.length) {
      if (!G.point && !off.every((i) => wrong.has(i))) { G.hints++; keep(); }
      wrong = new Set(off); selected = off[0]; held = 0; shown = null;
      say(off.length === 1 ? 'This square isn’t right.' : `${off.length} squares aren’t right.`);
      return draw();
    }
    const h = hint(P.n, grid, P.diagonal);
    if (!h) return;
    selected = h.cell; held = 0;
    shown = { ...h, line: linesOf(h), along: `${h.line} ${h.number}`, stage: 0 };
    if (helped !== h.cell) { helped = h.cell; G.hints++; keep(); }
  }
  shown.stage++;
  const { kind, cell, v, from, stage } = shown, row = ((cell / P.n) | 0) + 1, column = (cell % P.n) + 1;
  if (stage < stages(shown)) {
    say(stage === 1 ? `Look at row ${row}, column ${column}.`
      : kind === 'only' ? 'Only one number is missing from both its row and its column.'
        : kind === 'place' ? (stage === 2 ? `Look along ${shown.along}.` : `It is the only square in ${shown.along} that can take ${v}.`)
          : stage === 2 ? `It is the fourth corner of the rectangle at ${where(shown.to)}.` : `${corners(shown)}. What does that make the fourth?`);
    return draw();
  }
  remember();
  selected = cell; held = 0; helped = -1; shown = null;
  G.grid[cell] = v;
  alone = false;
  work();
  finish();
  arrive(cell, from?.[3]);
  if (!G.done) say(`There: ${v}.`);
}

/** A number that a hint fills in comes from the corner it matches, or just appears. */
function arrive(i, from) {
  if (still()) return;
  const c = $('board').children[i], a = c.getBoundingClientRect(), b = from === undefined ? null : $('board').children[from].getBoundingClientRect();
  c.classList.add('flying');
  c.querySelector('.tile').animate(b ? [{ transform: `translate(${b.x - a.x}px, ${b.y - a.y}px)` }, { transform: 'none' }] : [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none' }], { duration: b ? 520 : 260, easing: 'cubic-bezier(.3, 0, .2, 1)' })
    .finished.then(() => c.classList.remove('flying'), () => {});
}

/* ---------- after solving: the table the grid was hiding ---------- */

/** With what help it was solved. */
function how() {
  const hints = G.hints && `${G.hints} ${G.hints === 1 ? 'hint' : 'hints'}`;
  return hints || G.robot ? ` with ${[G.robot && 'the robot', hints].filter(Boolean).join(' and ')}` : ' without hints';
}

/** Solved, in symbols: how many hints, whether the robot helped, how many groups have
 *  been found, crossed out if the robot did a fourth corner and this one doesn't count,
 *  and once it is unshuffled, which group this is. */
function drawReveal() {
  const g = groupById(P.n, P.group), isNew = store.found?.[P.group] === id, icon = (i) => `<svg class="icon" aria-hidden="true"><use href="#i-${i}"/></svg>`;
  $('reveal-title').textContent = `Solved${how()}! You have found ${foundCount()} groups.${G.corners && !store.found?.[P.group] ? ' The robot did some of the fourth corners, so this one doesn’t count.' : ''}`;
  $('result').innerHTML = `<span class="tick">${icon('done')}</span><span class="chip">${icon('hint')}${G.hints}</span>${G.robot ? `<span class="chip">${icon('robot')}</span>` : ''}<span class="chip${isNew ? ' new' : G.corners && !store.found?.[P.group] ? ' lost' : ''}">${icon('found')}${foundCount().replace(' of ', '/')}</span>`;
  $('group').hidden = !opened;
  $('group').textContent = g.name.replaceAll(' × ', '×');
  $('group').setAttribute('aria-label', `This is ${g.name}: ${g.called}. What is that?`);
  $('maths').hidden = !opened;
  $('maths').hash = P.group;
  for (const a of ['aria-label', 'title']) $('maths').setAttribute(a, `The maths of ${g.name}`);
  $('open').innerHTML = icon(opened ? 'shuffle' : 'unshuffle');
  for (const a of ['aria-label', 'title']) $('open').setAttribute(a, opened ? 'Shuffle it back' : 'Unshuffle');
}

const wait = (ms) => new Promise((f) => setTimeout(f, ms));
/** Slide the rows and then the columns of a solved grid into the group's order, or
 *  all of it straight back. */
async function arrange(open) {
  const cells = [...$('board').children], { n } = P, r = [...Array(n).keys()], { rows, cols } = open ? unshuffle(P) : { rows: r, cols: r };
  const put = (row, col) => cells.forEach((c, i) => { c.style.setProperty('--dy', row[(i / n) | 0] - ((i / n) | 0)); c.style.setProperty('--dx', col[i % n] - (i % n)); });
  $('board').classList.toggle('sliding', !still());
  if (open && !still()) { put(rows, r); await wait(1000); if (opened !== open) return; }
  put(rows, cols);
  if (!still()) await wait(1000);
}

/** Unshuffle the rows and the columns, and turn each number into what it stands for,
 *  or put it all back. */
async function toggleOpen() {
  const open = opened = !opened, turn = async (to) => {
    stands = to;
    $('board').classList.toggle('turning', !still());
    draw();
    if (!still()) { await wait(450); $('board').classList.remove('turning'); }
  };
  drawReveal();
  if (!open && stands) await turn(null);
  if (opened !== open) return;
  await arrange(open);
  if (open && opened === open) await turn(unshuffle(P).stands);
}

async function share() {
  const url = `${location.origin}${location.pathname}#${id}`;
  const text = `Latin Quarter, ${P.n} × ${P.n} ${P.level}${P.diagonal ? '' : ', only flipped'}: solved${how()}.`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url });
    await navigator.clipboard.writeText(`${text} ${url}`);
    say('Copied. Paste it anywhere.');
    const use = $('share').querySelector('use');
    use.setAttribute('href', '#i-done'); setTimeout(() => use.setAttribute('href', '#i-share'), 2000);
  } catch (e) { if (e.name !== 'AbortError') prompt('', `${text} ${url}`); }
}

/* ---------- how to play ---------- */

function drawHelp() {
  const demo = (cells) => `<div class="demo" aria-hidden="true">${cells.map((c) => `<span class="cell ${c[1] || ''}">${c[0] === '?' ? ASKED : tile(c[0])}</span>`).join('')}</div>`;
  $('demo-line').innerHTML = `<div class="demo row" aria-hidden="true">${[3, 1, 5, 2, 4].map((v) => `<span class="cell">${tile(v)}</span>`).join('')}</div>`;
  $('demo-corner').innerHTML = demo([[1, 'from'], [5, 'from'], [0], [0], [2, 'from'], [4, 'from'], [0], [0], [0], [1, 'to'], [0], [5, 'to'], [0], [2, 'to'], [0], ['?', 'to']]);
  $('demo-side').innerHTML = demo([[2, 'from'], [0], [1, 'from'], [0], [0], [0], [0], [0], [4, 'from'], [0], [5, 'from'], [0], [0], [0], [0], [0]]);
  $('this-one').hidden = P.diagonal;
  $('lines').innerHTML = LINES.slice(1).map((_, k) => tile(k + 1)).join('');
}
function openHelp() { drawHelp(); $('version').textContent = `Version ${VERSION}`; $('help').showModal(); $('help').scrollTop = 0; meet(); }

/** The guided start. After it, a first visit goes on with an easy puzzle of the same size. */
function startTour() { const fresher = !store.met && !begun(); $('help').close(); openTour(() => { if (fresher) open(fresh(5, 'facile')); }); meet(); }

/* ---------- starting up ---------- */

const on = (el, pick, act) => $(el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) act(b.dataset[pick], b); });
on('board', 'i', (i) => pickSquare(+i));
const dragged = dragging($('keys'), $('board'), { size: () => P.n, face: tile, can: (i) => i >= 0 && !grid[i], drop: add, tap: (v) => pickNumber(v) });
on('keys', 'v', (v) => { if (v && !dragged()) pickNumber(+v); });
$('open-new').addEventListener('click', () => openNewGame(id, open));
$('open-stats').addEventListener('click', () => openStats(P, { ...G, grid }, filled.size));
$('undo').addEventListener('click', undo);
$('redo').addEventListener('click', redo);
eraser.addEventListener('click', erase);
/** Turn the magnifying glass on or off for this puzzle; like the robot, every new one
 *  starts with it off. */
function togglePoint() {
  if (G.done) return;
  G.point = !G.point;
  keep();
  greet(); refresh();
  if (!G.point || trouble(G.grid)) return;
  say('No wrong numbers.');
  $('point').toggleAttribute('data-fine', true);
  setTimeout(() => $('point').removeAttribute('data-fine'), 1300);
}
$('point').addEventListener('click', togglePoint);
$('robot').addEventListener('click', toggleRobot);
$('hint').addEventListener('click', help);
$('undo-all').addEventListener('click', () => travel(-Infinity));
$('redo-all').addEventListener('click', () => travel(Infinity));
$('open').addEventListener('click', toggleOpen);
$('share').addEventListener('click', share);
$('group').addEventListener('click', () => openStats(P, { ...G, grid }, filled.size, P.group));
$('open-help').addEventListener('click', openHelp);
$('open-tour').addEventListener('click', startTour);
$('tour-words').addEventListener('click', () => { $('tour').close(); openHelp(); });
$('open-settings').addEventListener('click', () => openSettings(() => { if (!store.settings.hints && shown) { shown = null; greet(); } refresh(); }, resume));
for (const d of document.querySelectorAll('dialog')) {
  // a press beside it closes it, and not one between its cards, which are the dialog's own too
  const beside = (e) => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let from = false;
  d.addEventListener('pointerdown', (e) => { from = beside(e); });
  d.addEventListener('click', (e) => { if ((from && beside(e)) || e.target.closest('[data-close]')) d.close(); });
}

// a press anywhere else on the page lets go of the picked square or number. (A press and
// a release, not a click: Safari on a phone sends no click for a bare page.)
let press = null;
document.addEventListener('pointerdown', (e) => { press = e.button ? null : [e.clientX, e.clientY]; });
document.addEventListener('pointerup', (e) => {
  const still = press && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 10;
  press = null;
  if (still && !e.target.closest('#board, .keys, .acts, button, a, dialog')) letGo();
});

// the top row of a keyboard, for 1 to 12: by where the keys are, as on a French one they
// type & and é, and by what they type, for the numbers on its right
const KEYS = [...'1234567890-='], CODES = [...'1234567890'].map((k) => `Digit${k}`).concat('Minus', 'Equal');
const typed = (e) => Math.max(CODES.indexOf(e.code), CODES.includes(e.code) ? -1 : KEYS.indexOf(e.key)) + 1;
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.altKey) return;
  const key = e.key.toLowerCase(), back = key === 'z' && !e.shiftKey, again = key === 'y' || (key === 'z' && e.shiftKey);
  if (back || again) { e.preventDefault(); return back ? undo() : redo(); }
  if (G.done || e.metaKey || e.ctrlKey) return;
  const { n } = P, by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key], v = typed(e);
  // a key that is held down is one press, or a number would come and go
  if (e.repeat && !by && e.key !== 'Tab') return e.preventDefault();
  if (e.key === 'Escape') letGo();
  else if (by) {
    const at = selected < 0 ? last : selected, to = at < 0 ? 0 : at + by;
    const fits = to >= 0 && to < n * n && (at < 0 || Math.abs(by) === n || ((to / n) | 0) === ((at / n) | 0)), go = fits ? to : at;
    select(go); $('board').children[go].focus();
    e.preventDefault();
  } else if (v) { if (v <= n) pickNumber(v, true); }
  else if (e.key === 'Backspace' || e.key === 'Delete') erase();
  else if (key === 'h') help();
  else if (key === 'r') toggleRobot();
  else if (key === 'p') togglePoint();
  else if (key === 'u') undo();
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== id) open(h); });
// the site open in another tab: show its settings here too, and its moves if it is
// the same puzzle. A page that was asleep meanwhile, or that Back brings back as it
// was, hears nothing of it, so it looks when it wakes.
function catchUp() {
  light();
  // (a game that is gone there was taken back to the start, or the history was cleared)
  if (store.games[id] ? store.games[id].at > G.at : begun()) resume(); else refresh();
}
onOtherTab(catchUp);
const wake = () => { if (!document.hidden && lookAgain()) catchUp(); };
document.addEventListener('visibilitychange', wake);
addEventListener('pageshow', (e) => { if (e.persisted) wake(); });

// time spent: while the page is in view, nothing covers it and the puzzle is under way
let counted = 0;
setInterval(() => { if (!document.hidden && !G.done && G.at && !document.querySelector('dialog[open]')) { G.time = (G.time || 0) + 1; counted++; } }, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden && counted && !G.done) { counted = 0; keep(); } });

light();
open(location.hash.slice(1));
if (!store.met) startTour();
// puzzles solved before groups were kept count too
if (!store.found) setTimeout(() => find(Object.fromEntries(Object.entries(store.games).filter(([, g]) => g.done && !g.corners).map(([name]) => { const { n, level, seed, diagonal } = parse(name); return [make(n, level, seed, diagonal).group, name]; }))), 300);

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
