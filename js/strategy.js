// strategy.js: the strategy page's pictures, its practice and its walk through a puzzle.

import { LESSON, MATCHES, MISSES, SIDEWAYS, TO, TURNS, UNDER, question, sees, walk } from './lessons.js';
import { ASKED, tile } from './lines.js';
import { light } from './mode.js';
import { board, flip } from './puzzle.js';
import { rectangles } from './rectangles.js';
import { RULES } from './robot.js';

const $ = (id) => document.getElementById(id);
light();

/** A grid n squares across with these numbers: the two rectangles and how the first is
 *  flipped, the squares with a ?, those of a row or column to look along, those with
 *  the same number, the one just filled, and any other lines. */
function picture(n, grid, { from, to, how, asks = [], line = [], same = [], placed = -1, links = '' } = {}) {
  const { lines, turns } = rectangles(n, from, to, how), rows = grid.length / n, view = `viewBox="0 0 ${n} ${rows}" preserveAspectRatio="none"`;
  const cells = grid.map((v, i) => `<span class="cell${from?.includes(i) ? ' from' : ''}${to?.includes(i) ? ' to' : ''}${line.includes(i) ? ' line' : ''}${same.includes(i) ? ' same' : ''}${asks.includes(i) ? ' asks' : ''}${i === placed ? ' coming' : ''}">${asks.includes(i) ? ASKED : tile(v)}</span>`).join('');
  return `<div class="wall" style="--n:${n}" aria-hidden="true"><div class="board">${cells}</div><svg class="rects" ${view}>${lines}${links}</svg><svg class="turns" ${view}>${turns}</svg></div>`;
}
const only = (grid, cells) => grid.map((v, i) => (cells.includes(i) ? v : 0));

/* ---------- the examples ---------- */

const G = LESSON.solution, ask = TO[3];
const example = (from, how) => picture(6, only(G, [...from, ...TO]), { from, to: TO, how, asks: [ask] });
$('first').innerHTML = example(MATCHES['']);
for (const [how, from] of Object.entries(MATCHES)) if (how) $(`match-${how}`).innerHTML = example(from, how);
for (const [how, from] of Object.entries(MISSES)) $(`miss-${how}`).innerHTML = example(from);

for (const [how, from] of Object.entries(TURNS)) $(`turn-${how}`).innerHTML = picture(6, only(SIDEWAYS.solution, [...from, ...UNDER]), { from, to: UNDER, how, asks: [UNDER[3]] });

// two pairs of rows that agree in one column, and so in every column
{
  const pairs = [[0, 2], [3, 4]], at = (r, v) => r * 6 + G.slice(r * 6, r * 6 + 6).indexOf(v), known = [1, 2], shown = [...Array(6).keys()].flatMap((c) => [0, 12, 18].map((r) => r + c)), [top, under] = pairs[1];
  const asks = [...Array(6).keys()].map((c) => under * 6 + c).filter((i) => !known.includes(G[i - 6 * (under - top)]));
  const links = pairs.map(([a, b], k) => known.map((v) => { const i = at(a, v), x = (i % 6) + 0.5; return `<path class="${k ? 'to' : 'from'}" d="M${x} ${a + 0.5}V${b + 0.5}"/>`; }).join('')).join('');
  $('partners').innerHTML = picture(6, only(G, [...shown, ...known.map((v) => at(top, v) + 6 * (under - top))]), { asks, links });
}
// two rows that trade
$('trade').innerHTML = picture(6, G.slice(0, 12).map((v, i) => ([9, 11].includes(i) ? 0 : v)), { asks: [9, 11], links: [1, 4].map((c) => `<path class="from" d="M${c + 0.5} .5V1.500"/>`).join('') });

$('easy').innerHTML = ['only', 'place'].map((id) => `<figure>${picture(4, RULES[id].picture.map((v) => Math.max(0, v)), { asks: [RULES[id].picture.findIndex((v) => v < 0)] })}<figcaption><b>${RULES[id].name}.</b> ${RULES[id].about} So the ? is ${-RULES[id].picture.find((v) => v < 0)}.</figcaption></figure>`).join('');

/* ---------- saying why ---------- */

const reading = ([row, column, across]) => `${row} along its row, ${column} along its column and ${across} diagonally across`;
const FLIPPED = { '': '', across: ', flipped left to right', down: ', flipped top to bottom', both: ', flipped both ways' };
function fits(grid, from, to, v, how) {
  const see = sees(grid, to);
  return how in FLIPPED ? `The ? sees ${reading(see)}. So does the ${v} in the orange rectangle${FLIPPED[how]}, and so the ? is ${v}.`
    : `The ? sees ${reading(see)}. The ${v} in the orange rectangle sees ${see[2]} diagonally across too, and the ${see[0]} and the ${see[1]} the other way round, which diagonal flips allow. So the ? is ${v}.`;
}
function misses(grid, from, to, v, how) {
  const why = { side: 'The orange rectangle is on its side', moved: 'They are the same three numbers, but in other places', two: 'Only two of the three agree' }[how];
  return `The ? sees ${reading(sees(grid, to))}, but the ${grid[from[3]]} in the orange rectangle sees ${reading(sees(grid, from))}. ${why}, so it says nothing about the ?.`;
}

/* ---------- practice ---------- */

let q, right = 0, done = false, diagonal = false;
function next() {
  q = question(Math.min(14, right * 2), diagonal); done = false;
  for (const b of $('flips').children) b.setAttribute('aria-pressed', b.dataset.diagonal === String(diagonal));
  $('question').innerHTML = picture(q.n, q.grid, { asks: [q.cell] });
  $('answers').innerHTML = Array.from({ length: q.n }, (_, k) => `<button type="button" class="number" data-v="${k + 1}" aria-label="${k + 1}">${tile(k + 1)}</button>`).join('') + '<button type="button" class="none" data-v="0">Can’t tell</button>';
  $('verdict').textContent = '';
  $('next').hidden = true;
}
$('answers').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || done) return;
  done = true;
  const { n, grid, from, to, cell, v, how } = q, ok = +b.dataset.v === (q.fits ? v : 0), { lines, turns } = rectangles(n, from, to, q.fits ? how : '');
  right = ok ? right + 1 : 0;
  for (const c of $('answers').children) c.setAttribute('aria-pressed', c === b);
  const at = $('question').querySelectorAll('.cell');
  for (const i of from) at[i].classList.add('from');
  for (const i of to) at[i].classList.add('to');
  if (q.fits) { at[cell].innerHTML = tile(v); at[cell].classList.remove('asks'); at[cell].classList.add('coming'); }
  $('question').querySelector('.rects').innerHTML = lines; $('question').querySelector('.turns').innerHTML = turns;
  $('verdict').innerHTML = `<b class="${ok ? 'yes' : 'no'}">${ok ? (right > 1 ? `Right, ${right} in a row.` : 'Right.') : q.fits ? `It’s ${v}.` : 'Nothing follows.'}</b> ${(q.fits ? fits : misses)(grid, from, to, v, how)}`;
  $('next').hidden = false; $('next').focus({ preventScroll: true });
});
$('next').addEventListener('click', next);
$('flips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { diagonal = b.dataset.diagonal === 'true'; right = 0; next(); } });
next();

/* ---------- one puzzle, step by step ---------- */

const W = walk();
let step = 0;
function show() {
  const { n, givens, solution, steps } = W, grid = [...givens], s = steps[step], { lines } = board(n);
  for (const t of steps.slice(0, step)) grid[t.cell] = t.v;
  const placed = step ? steps[step - 1].cell : -1;
  $('step').textContent = `${step + 1} of ${steps.length + 1}`;
  $('back').disabled = !step; $('on').disabled = !s;
  if (!s) { $('walk').innerHTML = picture(n, solution); $('why').textContent = 'From here every square is easy: each time, some square has only one number that fits.'; return; }
  const line = s.kind === 'place' ? lines[(s.line === 'row' ? 0 : n) + s.number - 1] : s.kind === 'only' ? lines.filter((l) => l.includes(s.cell)).flat() : [];
  $('walk').innerHTML = picture(n, grid, { asks: [s.cell], line, from: s.from, to: s.to, how: s.from && flip(s.from, s.to), same: s.kind === 'place' ? grid.flatMap((v, i) => (v === s.v ? [i] : [])) : [], placed });
  const there = [...new Set(line.filter((i) => i !== s.cell && grid[i]).map((i) => grid[i]))].sort((a, b) => a - b);
  $('why').textContent = s.kind === 'corner' ? fits(grid, s.from, s.to, s.v, flip(s.from, s.to))
    : s.kind === 'only' ? `The row and column of the ? already have ${there.slice(0, -1).join(', ')} and ${there.at(-1)}. So it is ${s.v}.`
      : `Where can ${s.v} go in this ${s.line}? Each of the other empty squares already has one in its ${s.line === 'row' ? 'column' : 'row'}. So the ? is ${s.v}.`;
}
$('back').addEventListener('click', () => { step--; show(); });
$('on').addEventListener('click', () => { step++; show(); });
show();
