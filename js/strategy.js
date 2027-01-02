// strategy.js: the strategy page's pictures, its practice and its walk through a puzzle.

import { FAMILY, LESSON, MATCHES, MISSES, TO, UPRIGHT, question, sees, walk } from './lessons.js';
import { tile } from './lines.js';
import { light } from './mode.js';
import { board, flip } from './puzzle.js';
import { only, picture } from './picture.js';
import { rectangles } from './rectangles.js';
import { RULES } from './robot.js';

const $ = (id) => document.getElementById(id);
light();

/* ---------- the examples ---------- */

const G = LESSON.solution, ask = TO[3];
const example = (from, how) => picture(6, only(G, [...from, ...TO]), { from, to: TO, how, asks: [ask] });
$('first').innerHTML = example(MATCHES['']);
for (const [how, from] of Object.entries(MATCHES)) if (how) $(`match-${how}`).innerHTML = example(from, how);
for (const [how, from] of Object.entries(MISSES)) $(`miss-${how}`).innerHTML = example(from);

// a family of pairs, and the advanced kind, where a rectangle on its side says nothing
const [one, two, three] = FAMILY, across = ([a, , , d]) => `<path class="to" d="M${(a % 6) + 0.5} ${((a / 6) | 0) + 0.5}L${(d % 6) + 0.5} ${((d / 6) | 0) + 0.5}"/>`;
$('family-one').innerHTML = picture(6, only(G, one), { from: one, links: across(one) });
$('family-two').innerHTML = picture(6, only(G, two), { from: two, links: across(two) });
$('family-three').innerHTML = picture(6, only(G, three), { to: three, asks: [three[3]] });
$('upright').innerHTML = picture(6, only(UPRIGHT.solution, [...UPRIGHT.side, ...UPRIGHT.to]), { from: UPRIGHT.side, to: UPRIGHT.to });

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

const reading = ([row, column, across], upright) => (upright ? `${row} along its row, ${column} along its column and ${across} across` : `${across} across from it, and ${Math.min(row, column)} and ${Math.max(row, column)} beside it`);
const TURNED = { '': '', across: ', flipped left to right', down: ', flipped top to bottom', both: ', flipped both ways', rising: ', laid on its side', falling: ', laid on its side', right: ', laid on its side', left: ', laid on its side' };
const fits = (grid, from, to, v, how, upright) => `The ? has ${reading(sees(grid, to), upright)}. So does the ${v} in the orange rectangle${TURNED[how]}, and so the ? is ${v}.`;
function misses(grid, from, to, v, how, upright) {
  const why = { side: 'The orange rectangle is on its side', moved: upright ? 'They are the same three numbers, but in other places' : 'They are the same three numbers, but another one is across', two: 'Only two of the three agree' }[how];
  return `The ? has ${reading(sees(grid, to), upright)}, but the ${grid[from[3]]} in the orange rectangle has ${reading(sees(grid, from), upright)}. ${why}, so it says nothing about the ?.`;
}

/* ---------- practice ---------- */

let q, right = 0, done = false, upright = false;
function next() {
  q = question(Math.min(14, right * 2), upright); done = false;
  for (const b of $('kinds').children) b.setAttribute('aria-pressed', b.dataset.upright === String(upright));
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
  $('verdict').innerHTML = `<b class="${ok ? 'yes' : 'no'}">${ok ? (right > 1 ? `Right, ${right} in a row.` : 'Right.') : q.fits ? `It’s ${v}.` : 'Nothing follows.'}</b> ${(q.fits ? fits : misses)(grid, from, to, v, how, upright)}`;
  $('next').hidden = false; $('next').focus({ preventScroll: true });
});
$('next').addEventListener('click', next);
$('kinds').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { upright = b.dataset.upright === 'true'; right = 0; next(); } });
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
