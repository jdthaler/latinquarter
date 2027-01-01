// app.js: the page. The puzzle is in puzzle.js, the drawings in art.js, the
// looks in looks.js and css/looks.css, and what is remembered in store.js.

import { make, daily, hint, conflicts, board, WEEK, dayOf, dateOf, numberOf, LEVELS } from './puzzle.js';
import { groupById } from './groups.js';
import { LOOKS } from './looks.js';
import { tile, NAMES } from './art.js';
import { store, save } from './store.js';
import { openSettings, applyLook } from './settings.js';

const $ = (id) => document.getElementById(id);
const PRACTICE = [4, 5, 6, 7, 8, 9, 10];
const say = (text) => { if ($('msg').textContent !== text) $('msg').textContent = text; };
const still = () => !store.settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;

let P;                 // the puzzle being played
let G;                 // its saved game: { grid, notes, hints, done, at }
let id;                // its name in the store: a day, or 7-medium-abc
let selected = 0, noting = false, shown = null, wrong = new Set(), undone = [], opened = false;
let choice = { n: 6, level: 'medium' };   // the next practice puzzle

/* ---------- which puzzle ---------- */

const today = () => dayOf(new Date());
const isDay = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(+dateOf(s));
const practiceOf = (s) => {
  const m = /^(\d+)-(easy|medium|hard)-([a-z0-9]{1,16})$/.exec(s);
  return m && PRACTICE.includes(+m[1]) ? { n: +m[1], level: m[2], seed: m[3] } : null;
};

function open(name) {
  const p = practiceOf(name);
  if (!p && (!isDay(name) || name > today())) name = today();
  id = name;
  P = p ? make(p.n, p.level, p.seed) : daily(name);
  if (p) { store.practice = id; choice = { n: p.n, level: p.level }; }
  const saved = store.games[id];
  // a saved game only fits if it has the same givens
  G = saved && saved.grid.length === P.n ** 2 && P.givens.every((v, i) => !v || saved.grid[i] === v) ? saved
    : { grid: [...P.givens], notes: {}, hints: 0, done: false, at: 0 };
  selected = Math.max(0, G.grid.indexOf(0));
  undone = []; shown = null; noting = false; opened = false;
  history.replaceState(null, '', location.pathname + location.search + (id === today() ? '' : `#${id}`));
  buildBoard();
  draw();
  greet();
}

function greet() {
  if (G.done) return say('You solved this one.');
  say(noting ? 'Notes are on: mark what a square could be.' : 'Pick a square, then a symbol.');
}

/* ---------- drawing ---------- */

const names = () => NAMES[store.settings.set];
const the = (v) => (store.settings.set === 'numbers' ? names()[v] : `the ${names()[v]}`);

function buildBoard() {
  const { n } = P, b = $('board');
  for (const el of [b, $('keys'), $('frame')]) el.style.setProperty('--n', n);
  $('keys').style.setProperty('--across', n <= 7 ? n : Math.ceil(n / 2));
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
  }));
  // the rose window has a petal for every symbol
  const petals = Array.from({ length: n }, (_, k) => `<path data-v="${k + 1}" transform="rotate(${(360 * k) / n} 260 150) translate(260 128) scale(${Math.min(1.25, 6.2 / n)} 1)" d="M0 0C-24-20-24-50 0-62 24-50 24-20 0 0z"/>`);
  $('petals').innerHTML = petals.join('');
}

export function draw() {
  const { look, set, highlight, mistakes } = store.settings, { n } = P, grid = G.grid;
  const bad = G.done ? new Set() : mistakes === 'rules' ? conflicts(n, grid) : mistakes === 'answer' ? new Set(grid.flatMap((v, i) => (v && v !== P.solution[i] ? [i] : []))) : new Set();
  const same = highlight && !G.done && grid[selected];
  [...$('board').children].forEach((c, i) => {
    const v = grid[i], given = !!P.givens[i], notes = !v && G.notes[i]?.length ? G.notes[i] : null;
    const face = `${look}${set}${v}${notes || ''}`;
    if (c.dataset.face !== face) {
      c.dataset.face = face;
      c.innerHTML = tile(look, set, v) + (notes ? `<span class="notes">${notes.map((m) => `<i style="--at:${m}">${tile(look, set, m)}</i>`).join('')}</span>` : '');
    }
    const isBad = bad.has(i) || wrong.has(i);
    c.className = ['cell', v ? (given ? 'given' : 'mine') : 'empty', i === selected && !G.done && 'selected', same && v === same && i !== selected && 'same',
      shown?.from?.includes(i) && 'from', shown?.to?.includes(i) && 'to', shown?.line?.includes(i) && 'line', isBad && 'bad'].filter(Boolean).join(' ');
    c.tabIndex = i === selected ? 0 : -1;
    c.setAttribute('aria-label', `Row ${((i / n) | 0) + 1}, column ${(i % n) + 1}, ${v ? names()[v] : notes ? `could be ${notes.map((m) => names()[m]).join(' or ')}` : 'empty'}${given ? ', given' : ''}${isBad ? ', breaks a rule' : ''}`);
  });
  [...$('keys').children].forEach((c, k) => {
    const v = k + 1, left = n - grid.filter((x) => x === v).length;
    if (c.dataset.face !== look + set) { c.dataset.face = look + set; c.innerHTML = tile(look, set, v); }
    c.classList.toggle('finished', left <= 0);
    c.setAttribute('aria-label', `${names()[v]}, ${left > 0 ? `${left} to place` : 'all placed'}`);
  });
  for (const p of $('petals').children) {
    const v = +p.dataset.v;
    p.style.fill = LOOKS.glass.ink[v].flat;
    p.classList.toggle('lit', grid.filter((x, i) => x === v && x === P.solution[i]).length === n);
  }
  drawRectangles();
  drawSide();
  $('notes').setAttribute('aria-pressed', noting);
  $('undo').toggleAttribute('disabled', !undone.length);
  $('reveal').hidden = !G.done;
  $('controls').hidden = G.done;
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

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const long = (day) => dateOf(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

function drawSide() {
  const practice = practiceOf(id), size = `${P.n} × ${P.n}, ${P.level}`;
  $('plaque').textContent = practice ? P.n : dateOf(id).getDate();
  $('title').textContent = practice ? 'Practice' : long(id);
  $('subtitle').textContent = practice ? size : `${id === today() ? 'Today’s puzzle' : 'An earlier puzzle'}, ${size}`;
  $('status').textContent = practice ? `Practice · ${size}` : `${dateOf(id).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${size}`;
  document.querySelector('.sign').dataset.status = $('status').textContent;
  // the last seven days, today at the right
  const week = [];
  for (let k = 6; k >= 0; k--) { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - k); week.push(dayOf(d)); }
  $('week').innerHTML = week.map((day) => {
    const d = dateOf(day), [n, level] = WEEK[d.getDay()], g = store.games[day];
    const state = g?.done ? 'done' : g?.at ? 'begun' : '';
    return `<button type="button" data-day="${day}" class="${state}" ${day === id ? 'aria-current="true"' : ''} aria-label="${long(day)}, ${n} by ${n}, ${level}${g?.done ? ', solved' : g?.at ? ', begun' : ''}"><b>${DAYS[d.getDay()].slice(0, 2)}</b><span>${g?.done ? '✓' : `${n}×${n}`}</span></button>`;
  }).join('');
  for (const b of $('sizes').children) b.setAttribute('aria-pressed', +b.dataset.n === choice.n);
  for (const b of $('levels').children) b.setAttribute('aria-pressed', b.dataset.level === choice.level);
  const going = store.practice && store.practice !== id && store.games[store.practice]?.at && !store.games[store.practice].done;
  $('resume').hidden = !going;
  if (going) { const p = practiceOf(store.practice); $('resume').textContent = `Go back to your ${p.n} × ${p.n}`; }
}

/* ---------- playing ---------- */

function keep() { G.at = Date.now(); store.games[id] = G; save(); }
function remember() { undone.push({ grid: [...G.grid], notes: structuredClone(G.notes), selected }); if (undone.length > 200) undone.shift(); }

function select(i) { selected = i; wrong.clear(); if (shown && !shown.cells?.includes(i)) { shown = null; greet(); } draw(); }

function place(v) {
  if (G.done) return;
  const i = selected;
  if (P.givens[i]) { say('That one was there at the start. Pick an empty square.'); return; }
  if (v && noting && !G.grid[i]) {
    remember();
    const now = new Set(G.notes[i]);
    if (!now.delete(v)) now.add(v);
    if (now.size) G.notes[i] = [...now].sort((a, b) => a - b); else delete G.notes[i];
    keep(); draw();
    return;
  }
  if (!v && !G.grid[i] && !G.notes[i]) return;
  remember();
  G.grid[i] = v === G.grid[i] ? 0 : v;
  delete G.notes[i];
  // a placed symbol is crossed off the notes in its row and column
  if (G.grid[i]) for (const line of board(P.n).lines) if (line.includes(i)) for (const j of line) {
    if (G.notes[j]?.includes(v)) { G.notes[j] = G.notes[j].filter((m) => m !== v); if (!G.notes[j].length) delete G.notes[j]; }
  }
  shown = null; wrong.clear();
  finish();
}

function finish() {
  if (G.grid.every((v, i) => v === P.solution[i])) {
    G.done = true;
    keep(); draw();
    say('Solved!');
    $('board').classList.add('cheer');
    setTimeout(() => $('board').classList.remove('cheer'), 900);
    return;
  }
  keep(); greet();
  if (!G.grid.includes(0)) say('The grid is full, but something is off. Hint will show you where.');
  draw();
}

function undo() {
  const u = undone.pop();
  if (!u) return;
  G.grid = u.grid; G.notes = u.notes; selected = u.selected; shown = null; wrong.clear();
  keep(); greet(); draw();
}

/** The first press shows where to look and why; the second fills it in. */
function help() {
  if (G.done) return;
  if (shown?.cells) {
    const { cell, v } = shown;
    remember();
    selected = cell; noting = false; G.hints++; shown = null;
    G.grid[cell] = v; delete G.notes[cell];
    finish();
    if (!G.done) say(`There: ${the(v)}.`);
    return;
  }
  const off = G.grid.flatMap((v, i) => (v && v !== P.solution[i] ? [i] : []));
  if (off.length) {
    wrong = new Set(off); selected = off[0];
    say(off.length === 1 ? 'This square isn’t right.' : `${off.length} squares aren’t right.`);
    draw();
    return;
  }
  const h = hint(P.n, G.grid);
  if (!h) return;
  selected = h.cell;
  const [first, second] = LOOKS[store.settings.look].rings;
  if (h.kind === 'corner') {
    shown = { ...h, cells: [...h.from, ...h.to] };
    say(`The ${second} rectangle agrees with the ${first} one at three corners. What does that make the fourth?`);
  } else {
    const line = h.kind === 'place' ? board(P.n).lines[(h.line === 'row' ? 0 : P.n) + h.number - 1] : board(P.n).lines.filter((l) => l.includes(h.cell)).flat();
    shown = { ...h, line, cells: line };
    say(h.kind === 'place' ? `Only one square in ${h.line} ${h.number} can take ${the(h.v)}.` : 'Only one symbol is missing from both this row and this column.');
  }
  draw();
}

function startOver() {
  const b = $('over');
  if (!b.dataset.armed && G.at && !G.done) {   // as in Podium: a second tap to confirm
    b.dataset.armed = '1'; b.textContent = 'Tap again to start over';
    setTimeout(() => { delete b.dataset.armed; b.textContent = 'Start over'; }, 3000);
    return;
  }
  delete b.dataset.armed; b.textContent = 'Start over';
  G = { grid: [...P.givens], notes: {}, hints: 0, done: false, at: 0 };
  delete store.games[id]; save();
  undone = []; shown = null; opened = false; selected = Math.max(0, G.grid.indexOf(0));
  arrange(false); greet(); draw();
}

/* ---------- after solving: the table the grid was hiding ---------- */

function drawReveal() {
  const g = groupById(P.n, P.group);
  $('reveal-title').textContent = `Solved${G.hints ? ` with ${G.hints} ${G.hints === 1 ? 'hint' : 'hints'}` : ' without hints'}!`;
  $('reveal-group').textContent = opened ? `This is ${g.name}: ${g.called}.` : 'This grid is hiding something. Put its rows and columns in order to see it.';
  $('reveal-about').textContent = opened ? g.about : '';
  $('open').textContent = opened ? 'Shuffle it back' : 'Unshuffle';
  const practice = practiceOf(id);
  $('next').textContent = practice ? 'Another' : 'Practice';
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
  if (open && !still()) { put(true, false); await new Promise((f) => setTimeout(f, 1100)); }
  put(open, open);
}

async function toggleOpen() {
  opened = !opened;
  drawReveal();
  await arrange(opened);
}

async function share() {
  const practice = practiceOf(id), url = location.origin + location.pathname + (practice || id !== today() ? `#${id}` : '');
  const text = `Latin Quarter, ${practice ? `${P.n} × ${P.n} ${P.level}` : `${long(id)}${numberOf(id) > 0 ? ` (no. ${numberOf(id)})` : ''}, ${P.n} × ${P.n}`}: solved ${G.hints ? `with ${G.hints} ${G.hints === 1 ? 'hint' : 'hints'}` : 'without hints'}.`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url });
    await navigator.clipboard.writeText(`${text} ${url}`);
    $('share').textContent = 'Copied'; say('Copied. Paste it anywhere.');
    setTimeout(() => { $('share').textContent = 'Share'; }, 2500);
  } catch (e) { if (e.name !== 'AbortError') $('reveal-about').textContent = `${text} ${url}`; }
}

const newPractice = () => open(`${choice.n}-${choice.level}-${Math.floor(Math.random() * 36 ** 6).toString(36)}`);

/* ---------- how to play ---------- */

function drawHelp() {
  const { look, set } = store.settings, t = (v) => tile(look, set, v);
  const demo = (cells) => `<div class="demo" aria-hidden="true">${cells.map((c) => `<span class="cell ${c[1] || ''}">${c[0] === '?' ? `${t(0)}<b>?</b>` : t(c[0])}</span>`).join('')}</div>`;
  $('demo-line').innerHTML = `<div class="demo row" aria-hidden="true">${[3, 1, 5, 2, 4].map((v) => `<span class="cell">${t(v)}</span>`).join('')}</div>`;
  $('demo-corner').innerHTML = demo([[1, 'from'], [5, 'from'], [0], [0], [2, 'from'], [4, 'from'], [0], [0], [0], [1, 'to'], [0], [5, 'to'], [0], [2, 'to'], [0], ['?', 'to']]);
  $('demo-answer').innerHTML = `The fourth corner has to be ${the(4)}.`;
}
function openHelp() { drawHelp(); $('help').showModal(); $('help').scrollTop = 0; store.met = true; save(); }

/* ---------- starting up ---------- */

$('sizes').innerHTML = PRACTICE.map((n) => `<button type="button" data-n="${n}" aria-label="${n} by ${n}">${n}</button>`).join('');
$('levels').innerHTML = LEVELS.map((l) => `<button type="button" data-level="${l}">${l[0].toUpperCase()}${l.slice(1)}</button>`).join('');

const on = (el, pick, act) => $(el).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) act(b.dataset[pick], b); });
on('board', 'i', (i) => select(+i));
on('keys', 'v', (v) => place(+v));
on('week', 'day', (d) => open(d));
on('sizes', 'n', (n) => { choice.n = +n; drawSide(); });
on('levels', 'level', (l) => { choice.level = l; drawSide(); });
$('new').addEventListener('click', newPractice);
$('next').addEventListener('click', newPractice);
$('resume').addEventListener('click', () => open(store.practice));
$('undo').addEventListener('click', undo);
$('erase').addEventListener('click', () => place(0));
$('notes').addEventListener('click', () => { noting = !noting; greet(); draw(); });
$('hint').addEventListener('click', help);
$('over').addEventListener('click', startOver);
$('open').addEventListener('click', toggleOpen);
$('share').addEventListener('click', share);
$('open-help').addEventListener('click', openHelp);
$('open-help-2').addEventListener('click', openHelp);
$('open-settings').addEventListener('click', () => openSettings(draw));
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
}

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) { if (e.key === 'z' && (e.metaKey || e.ctrlKey) && !document.querySelector('dialog[open]')) { e.preventDefault(); undo(); } return; }
  if (document.querySelector('dialog[open]') || G.done) return;
  const { n } = P, step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key];
  if (step) {
    if (!e.target.closest('#board') && e.target !== document.body) return;
    const to = selected + step;
    if (to >= 0 && to < n * n && (Math.abs(step) > 1 || ((to / n) | 0) === ((selected / n) | 0))) { select(to); $('board').children[to].focus(); }
    e.preventDefault();
  } else if (/^[0-9]$/.test(e.key)) { const v = +e.key || 10; if (v <= n) place(v); }
  else if (e.key === 'Backspace' || e.key === 'Delete') place(0);
  else if (e.key === 'h') help();
  else if (e.key === 'n') { noting = !noting; greet(); draw(); }
  else if (e.key === 'z' || e.key === 'u') undo();
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== id) open(h); });
// a page left open overnight moves to the new day's puzzle if nothing was begun
let loaded = today();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || today() === loaded) return;
  if (id === loaded && (!G.at || G.done)) open(today()); else drawSide();
  loaded = today();
});

applyLook();
open(location.hash.slice(1) || today());
if (!store.met) openHelp();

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
