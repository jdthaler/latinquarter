// check-pages.mjs: opens the site in Chromium (or with BROWSER=webkit in Safari's
// engine, as GitHub does for every change), in light and dark and at phone,
// tablet and computer sizes, and fails on errors, sideways scrolling, buttons
// too small to tap, anything axe-core finds against WCAG 2.1 AA, a puzzle that
// can't be played through by tapping, dragging or typing, a New game panel or
// settings that don't work, or a page that doesn't open offline. `npm run setup` once, then `npm run pages`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { TOUR } from '../js/lessons.js';
import { serve, browser, root, WEBKIT } from './serve.mjs';

const AXE = fs.readFileSync(path.join(root, 'tools/node_modules/axe-core/axe.min.js'), 'utf8');
const VIEWS = { phone: [390, 664], 'tall phone': [430, 932], 'small phone': [360, 640], 'short phone': [375, 553], 'phone on its side': [750, 340], tablet: [820, 1180], 'tablet on its side': [1180, 820], computer: [1440, 900], laptop: [1440, 740], 'narrow window': [900, 700], 'square window': [760, 740], 'large tablet': [1024, 1366] };
setTimeout(() => { console.log('Gave up after 15 minutes: something hangs.'); process.exit(1); }, 900e3).unref();
const site = await serve(), b = await browser(), problems = [];
const bad = (where, what) => { problems.push(`${where}: ${what}`); };

async function page([width, height], mode, hash = '', more = {}) {
  const phone = width < 800 || height < 500, cx = await b.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, reducedMotion: 'reduce', serviceWorkers: more.offline ? 'allow' : 'block' });
  const g = await cx.newPage(), where = `${mode} ${width}×${height} ${hash}`;
  g.setDefaultTimeout(10000);
  g.on('pageerror', (e) => bad(where, e.message));
  g.on('console', (m) => { if (m.type() === 'error') bad(where, m.text()); });
  if (!more.first) await g.addInitScript((s) => { if (!localStorage.latinquarter) localStorage.latinquarter = JSON.stringify({ met: true, settings: s }); }, { mode, speed: 'once', ...more.settings });
  await g.goto(site.url + (more.page || '') + (more.offline ? '?sw' : '') + (hash && `#${hash}`));
  await g.evaluate(() => document.fonts.ready);
  return { g, where, done: () => cx.close() };
}
async function axe(g, where) {
  await g.evaluate(AXE);
  const found = await g.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }));
  for (const v of found.violations) bad(where, `${v.id}: ${v.nodes.length}, such as ${v.nodes[0].target} (${v.nodes[0].any[0]?.message || v.help})`);
}
async function fits(g, where, size, inside = '') {
  const wide = await g.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0) bad(where, `scrolls sideways by ${wide}px`);
  const small = await g.evaluate(([s, inside]) => [...document.querySelectorAll(`${inside} button, ${inside} .back`)].filter((e) => e.checkVisibility() && !e.closest('#board, #keys') && !e.classList.contains('link')).map((e) => [e.id || e.textContent.trim() || e.ariaLabel, e.getBoundingClientRect()]).filter(([, r]) => r.width && Math.min(r.width, r.height) < s).map(([n, r]) => `${n} ${Math.round(r.width)}×${Math.round(r.height)}`), [size, inside]);
  if (small.length) bad(where, `small buttons: ${small.join(', ')}`);
}

if (!process.env.PLAY) for (const mode of ['light', 'dark']) for (const [name, view] of Object.entries(VIEWS)) {
  for (const hash of ['7-moyen-check', '12-difficile-check']) {
    const { g, where, done } = await page(view, mode, hash);
    await fits(g, where, 34);
    // the same on every screen: the name in the middle, two buttons on each side, and the controls in one order
    const odd = await g.evaluate(() => {
      const at = (s) => document.querySelector(s).getBoundingClientRect(), sign = at('.sign'), round = [...document.querySelectorAll('.bar button')].map((b) => b.getBoundingClientRect()), frame = at('#frame'), rows = ['#keys', '#history', '#tools'].map(at), out = [];
      const ids = [...document.querySelectorAll('.bar button')].map((b) => b.id).join(), off = (sign.left + sign.right) / 2 - innerWidth / 2;
      if (Math.abs(off) > 2 || sign.top > 24) out.push(`the name is ${Math.round(off)}px off the middle, at ${Math.round(sign.top)}`);
      if (ids !== 'open-help,open-settings,open-new,open-stats') out.push(`the buttons are ${ids}`);
      if (round.some((r, i) => r.top !== round[0].top || (i && r.left < round[i - 1].right))) out.push('the buttons aren’t in a row');
      if (round[1].right > sign.left || round[2].left < sign.right) out.push('the buttons aren’t on each side of the name');
      // they line up with the frame, or on a phone on its side with the two ends of it all; and the grid is in the middle
      const wide = innerWidth / innerHeight >= 8 / 7, ends = wide && innerHeight <= 480 ? [rows[1].left, rows[0].right] : [frame.left, frame.right], ends2 = [round[0].left, round[3].right]; if (ends.some((x, i) => Math.abs(x - ends2[i]) > (ends[0] === frame.left ? 1.5 : 12))) out.push(`the top row goes from ${ends2.map(Math.round)} and the rest from ${ends.map(Math.round)}`);
      if (Math.abs((frame.left + frame.right) / 2 - innerWidth / 2) > 1.5) out.push('the grid isn’t in the middle');
      if (frame.top < Math.max(sign.bottom, round[0].bottom) - 1) out.push('the grid runs under the top row');
      // the buttons are as tall as the name, and at least as wide as they are tall
      if (round.some((r) => Math.abs(r.top - sign.top) > 1 || Math.abs(r.height - sign.height) > 1 || r.width < r.height - 1)) out.push(`the name is ${Math.round(sign.height)}px tall and its buttons ${round.map((r) => `${Math.round(r.width)}×${Math.round(r.height)}`)}`);
      if (!document.querySelector('#keys #erase') || document.querySelectorAll('#tools button').length !== 3) out.push('the buttons aren’t where they belong');
      const near = (a, b) => Math.abs(a - b) < 1.5, [keys, past, tools] = rows;
      // beside it, the tools are on its left, undo and redo first, and the numbers on its right, none past its top or foot
      if (wide && (past.right > frame.left || tools.right > frame.left || keys.left < frame.right || past.bottom > tools.top - 8 || rows.some((r) => r.top < frame.top - 2 || r.bottom > frame.bottom + 2))) out.push('the controls aren’t on both sides of the grid');
      // under the grid there are two rows, each as wide as the frame: all the numbers, and the tools, with a wider gap between their halves
      if (!wide && keys.top < frame.bottom) out.push('the controls aren’t under the grid');
      if (!wide) {
        const b = [...document.querySelectorAll('#history button, #tools button')].map((e) => e.getBoundingClientRect()), k = [...document.querySelectorAll('#keys button')].map((e) => e.getBoundingClientRect()), gaps = b.slice(1).map((r, i) => r.left - b[i].right);
        if (k.some((r) => !near(r.top, k[0].top)) || b.some((r) => !near(r.top, b[0].top) || !near(r.width, b[0].width))) out.push('the controls aren’t in two rows');
        if (![k[0].left, past.left].every((x) => near(x, frame.left)) || ![k.at(-1).right, tools.right].every((x) => near(x, frame.right))) out.push('the controls aren’t as wide as the frame');
        if (keys.bottom > past.top || gaps.some((x, i) => (i === 3 ? x < gaps[0] + 6 : !near(x, gaps[0])))) out.push(`the tools are ${gaps.map(Math.round)} apart`);
      }
      return out;
    });
    for (const o of odd) bad(where, o);
    if (await g.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.sign h1')); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1; })) bad(where, 'the title takes two lines');
    if (name === 'phone' || name === 'computer') await axe(g, where);
    // no words on it but the name, also after a hint, and nothing moves when a number is picked
    const words = () => g.evaluate(() => { const out = []; for (const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); w.nextNode();) { const e = w.currentNode.parentElement; if (w.currentNode.data.trim() && e.checkVisibility() && !e.closest('.said, .sign, svg, script, noscript')) out.push(w.currentNode.data.trim()); } return out.join(); });
    const where3 = () => g.evaluate(() => { const r = document.querySelector('#keys [data-v="3"]').getBoundingClientRect(), o = [...document.querySelectorAll('#keys button')].map((b) => b.getBoundingClientRect()).filter((b) => Math.abs(b.left - r.left) > 2 || Math.abs(b.top - r.top) > 2).map((b) => Math.hypot(b.left - r.left, b.top - r.top) - r.width), c = getComputedStyle(document.querySelector('#keys [data-v="3"]')); return [`${r.x} ${r.y} ${r.width}`, Math.min(...o), parseFloat(c.outlineWidth) + parseFloat(c.outlineOffset)]; });
    const [still] = await where3(); await g.click('#keys [data-v="3"]'); const [moved, room, ring] = await where3(); if (moved !== still) bad(where, 'a picked number moves'); if (ring < 2.8 || ring > room + .1) bad(where, `the outline of a picked number takes ${ring}px of ${room.toFixed(1)}`); await g.click('#keys [data-v="3"]');
    // a number to press is about as large as a square, and can be pressed a little outside too
    const press = await g.evaluate(() => { const k = document.querySelector('#keys [data-v="1"]'), a = k.getBoundingClientRect(), b = document.querySelector('#board .cell').getBoundingClientRect(); return { as: a.width / b.width, tall: a.height - parseFloat(getComputedStyle(k, '::after').top) * 2, over: document.elementFromPoint(a.left + a.width / 2, a.bottom + 1.5) === k }; });
    if (press.as < .8 || press.tall < 37 || !press.over) bad(where, `a number to press: ${JSON.stringify(press)}`);
    await g.click('#hint'); await g.waitForTimeout(20); if (await words()) bad(where, `words on the page: ${await words()}`);
    const over = await g.evaluate(() => document.documentElement.scrollHeight - innerHeight); if (over > 0) bad(where, `the page is ${over}px too tall`);
    if (view[0] >= 820) {   // room enough for squares that aren't small
      const square = await g.evaluate(() => document.querySelector('#board .cell').getBoundingClientRect().width);
      if (square < 26) bad(where, `squares of ${Math.round(square)}px`);
    }
    if (hash[0] === '7') {
      await g.click('#open-settings'); await fits(g, `${where} settings`, 40, '#settings'); if (name === 'phone') await axe(g, `${where} settings`);
      await g.click('#settings [data-close]');
      await g.click('#open-help'); await fits(g, `${where} help`, 40, '#help'); if (name === 'phone') await axe(g, `${where} help`);
      await g.click('#help [data-close]');
      await g.click('#open-stats'); await fits(g, `${where} stats`, 40, '#stats'); if (name === 'phone') await axe(g, `${where} stats`);
      await g.click('#stats [data-close]');
      await g.click('#open-new'); await fits(g, `${where} new game`, 40, '#new-game'); if (name === 'phone') await axe(g, `${where} new game`);
    }
    await done();
  }
  const { g, where, done } = await page(view, mode, '', { page: 'maths/' });
  if (await g.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('h1')); return document.querySelector('h1').getBoundingClientRect().left < document.querySelector('.back').getBoundingClientRect().right + 4 || new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1; })) bad(where, 'the title runs under the Back button, or takes two lines');
  await fits(g, `${where} maths`, 30); if (name === 'phone') await axe(g, `${where} maths`);
  for (const id of ['C2', 'C3', 'V4', 'Q8', 'A4', 'Dic3', 'D6']) { await g.click(`[data-id="${id}"]`); for (const m of await g.locator('#moves button').all()) await m.click(); if (await g.locator('#table .selected').count() !== 1 || !/ after .* is /.test(await g.textContent('#sum-words'))) bad(where, `${id}: the moves did nothing`); }
  {
    const s = await page(view, mode, '', { page: 'strategie/' });
    await fits(s.g, `${s.where} strategy`, 40); if (name === 'phone' || name === 'computer') await axe(s.g, `${s.where} strategy`);
    const off = await s.g.evaluate(() => [...document.querySelectorAll('.wall')].flatMap((w) => [...w.querySelectorAll('.rects path')].filter((p) => { const r = p.getBoundingClientRect(); return ![...w.querySelectorAll('.cell')].some((c) => { const q = c.getBoundingClientRect(); return Math.hypot(q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top) < 1.5; }); })).length); if (off) bad(s.where, `${off} lines don’t start from the middle of a circle`);
    if (name === 'phone') {
      let right = 0; for (let k = 0; k < 14; k++) { await s.g.click('#answers .none'); if (/^Right/.test(await s.g.textContent('#verdict'))) right++; else if (!/^(It’s|Nothing)/.test(await s.g.textContent('#verdict'))) bad(s.where, 'an answer says nothing'); if (await s.g.locator('#question .rects path').count() !== 2) bad(s.where, 'the answer isn’t drawn'); await s.g.click('#next'); } if (!right || right === 14) bad(s.where, `“can’t tell” was right ${right} times of 14`);
      // any way round some are on their side and match, and in the advanced kind they don't
      const sides = async () => { const out = new Set(); for (let k = 0; k < 40; k++) { await s.g.click('#answers .none'); const t = await s.g.textContent('#verdict'); if (/laid on its side/.test(t)) out.add('match'); if (/is on its side/.test(t)) out.add('miss'); await s.g.click('#next'); } return [...out].join(); };
      if (await sides() !== 'match') bad(s.where, 'the practice has no rectangles on their side'); await s.g.click('#kinds [data-upright="true"]'); if (await sides() !== 'miss') bad(s.where, 'the advanced practice is like the other');
      const said = new Set(); while (await s.g.isEnabled('#on')) { said.add(await s.g.textContent('#why')); await s.g.click('#on'); } if (said.size < 7 || await s.g.locator('#walk .ring').count()) bad(s.where, `the walk said ${said.size} things and left ${await s.g.locator('#walk .ring').count()} squares`); await s.g.click('#back'); await axe(s.g, `${s.where} strategy, used`);
    }
    await s.done();
  }
  await g.click('#order'); const first = await g.evaluate(() => [...document.querySelectorAll('#table .cell')].map((c) => [c.textContent.trim(), c.getBoundingClientRect()]).sort(([, a], [, b]) => a.top + a.left - b.top - b.left)[0][0]); if (first !== 'I') bad(where, `in order, the corner has ${first}`);
  // the later move is on the left: R and then F is F·R, in the row of F and the column of R
  await g.click('[data-id="S3"]'); await g.click('#order'); await g.click('#moves [data-m="1"]'); await g.click('#moves [data-m="3"]');
  { const said = await g.textContent('#sum-words'), at = await g.evaluate(() => { const c = document.querySelector('#table .selected'), r = c.getBoundingClientRect(), t = document.querySelector('#table').getBoundingClientRect(); return [Math.floor((r.top + r.height / 2 - t.top) / t.height * 6), Math.floor((r.left + r.width / 2 - t.left) / t.width * 6)].join(); }); if (said !== 'F after R is FR' || at !== '3,1') bad(where, `R and then F: ${said}, at ${at}`); }
  if (await g.locator('#mirror-C6 .rects path, #mirror-S3 .rects path').count() !== 4) bad(where, 'the two tables have no rectangles');
  await g.click('[data-id="D5"]');
  await done();
}

// play to the end, by hints; then see what it was hiding
for (const [mode, hash] of [['light', ''], ['dark', '11-facile-a'], ['light', '12-difficile-b']]) {
  const { g, where, done } = await page(VIEWS.phone, mode, hash);
  for (let k = 0; k < 600 && await g.isVisible('#hint'); k++) await g.click('#hint');
  if (!await g.isVisible('#reveal')) bad(where, 'following the hints didn’t finish it');
  if (await g.isVisible('#group')) bad(where, 'the group is named before the grid is unshuffled');
  // unshuffled: the first row and the first column are the elements in order, from I, and the circles keep their colours
  const look = () => g.evaluate(() => {
    const cells = [...document.querySelectorAll('#board .cell')].map((c) => ({ name: [...c.querySelectorAll('text')].map((t) => t.textContent.replace(/\u200b/g, '')).join(), colour: c.querySelector('.tile').style.getPropertyValue('--tile'), v: c.ariaLabel.split(', ')[2], r: c.getBoundingClientRect() })), x = Math.min(...cells.map((c) => c.r.left)), y = Math.min(...cells.map((c) => c.r.top));
    return { top: cells.filter((c) => c.r.top < y + 2).sort((a, b) => a.r.left - b.r.left).map((c) => c.name).join(), left: cells.filter((c) => c.r.left < x + 2).sort((a, b) => a.r.top - b.r.top).map((c) => c.name).join(), colours: cells.map((c) => c.v + c.colour).join(), names: new Set(cells.map((c) => c.name)).size };
  });
  const was = await look(); await g.click('#open'); await g.waitForTimeout(50);
  const now = await look(), size = await g.locator('#keys [data-v]').count();
  if (now.top !== now.left || !now.top.startsWith('I,') || now.names !== size) bad(where, `unshuffled, the first row is ${now.top} and the first column ${now.left}`);
  if (now.colours !== was.colours) bad(where, 'unshuffling changed a number’s colour');
  if (!await g.isVisible('#group') || !await g.isVisible('#maths')) bad(where, 'nothing was revealed');
  const tall = await g.evaluate(() => document.documentElement.scrollHeight - innerHeight); if (tall > 0) bad(where, `solved, the page is ${tall}px too tall`);
  if (!/^1\/22$/.test(await g.textContent('#result .new'))) bad(where, `found: ${await g.textContent('#result')}`);
  await g.click('#group'); if (await g.locator('#found [aria-pressed="true"]').count() !== 1 || (await g.textContent('#found-about')).length < 40) bad(where, 'the group says nothing'); await g.click('#stats [data-close]');
  await g.click('#open'); await g.waitForTimeout(50); if (JSON.stringify(await look()) !== JSON.stringify(was)) bad(where, 'it didn’t shuffle back'); await g.click('#open');
  await g.click('#open-stats'); if (await g.locator('#found button').count() !== 1 || await g.locator('#found i').count() !== 21) bad(where, 'the group found isn’t in the collection');
  await g.click('#found button'); if ((await g.textContent('#found-about')).length < 40) bad(where, 'a group found says nothing'); await g.click('#stats [data-close]');
  await axe(g, `${where} solved`);
  // from there to the maths of its group, and back to it
  const named = await g.textContent('#group'), here = g.url(); await g.click('#maths'); await g.waitForSelector('#groups [aria-pressed="true"]'); if ((await g.textContent('#groups [aria-pressed="true"]')).replaceAll(' × ', '×') !== named || await g.textContent('#order') !== 'Shuffle' || !(await g.textContent('#caption')).replaceAll(' × ', '×').startsWith(named)) bad(where, `the maths of ${named}: ${await g.textContent('#caption')}`);
  await g.evaluate(() => scrollTo(0, 0)); await g.click('.back'); await g.waitForSelector('#board .cell'); if (g.url() !== here || await g.isVisible('#maths')) bad(where, `back from the maths: ${g.url()}`);
  await g.reload(); if (!await g.isVisible('#reveal')) bad(where, 'a solved puzzle was forgotten');
  await g.click('#open'); await g.click('#undo-all'); await g.waitForTimeout(50);
  if (await g.isVisible('#reveal') || !await g.isVisible('#keys') || await g.locator('#board .mine').count()) bad(where, 'undo all didn’t start a solved one again');
  await g.click('#redo-all'); if (!await g.isVisible('#reveal')) bad(where, 'redo all didn’t solve it again');
  await done();
}

// by keyboard, with undo and a broken rule
{
  const { g, where, done } = await page(VIEWS.computer, 'light', '6-facile-keys');
  const at = (i) => g.getAttribute(`#board button:nth-child(${i + 1})`, 'aria-label');
  const empty = await g.evaluate(() => [...document.querySelectorAll('#board .cell')].findIndex((c) => c.classList.contains('empty')));
  await g.locator('#board .cell').nth(empty).click();
  // a number that is there stays until it is erased, or pressed again
  await g.keyboard.press('2'); await g.keyboard.press('3');
  if (!/, 2/.test(await at(empty)) || !await g.locator('#board .no').count()) bad(where, `placing 3 on a 2: ${await at(empty)}`);
  await g.keyboard.press('Backspace'); await g.keyboard.press('3'); if (!/, 3/.test(await at(empty))) bad(where, `erasing and placing: ${await at(empty)}`);
  await g.keyboard.press('z'); if (!/empty/.test(await at(empty))) bad(where, `undo: ${await at(empty)}`);
  await g.keyboard.press('y'); if (!/, 3/.test(await at(empty))) bad(where, `redo: ${await at(empty)}`);
  await g.click('#undo'); if (!/empty/.test(await at(empty)) || !await g.isEnabled('#redo')) bad(where, 'the Undo button didn’t work');
  await g.click('#redo'); if (!/, 3/.test(await at(empty)) || await g.isEnabled('#redo')) bad(where, 'the Redo button didn’t work');
  const second = await g.evaluate(() => [...document.querySelectorAll('#board .cell')].findIndex((c) => c.classList.contains('empty'))); await g.keyboard.press('Escape'); await g.locator('#board .cell').nth(second).click(); await g.keyboard.press('1');
  await g.keyboard.press('Control+z'); await g.keyboard.press('4'); if (await g.isEnabled('#redo')) bad(where, 'a new move left something to redo');
  await g.keyboard.press('z');
  // all the way back, and forward again, a step at a time or at once, also after a reload
  await g.keyboard.press('y');
  const grid = () => g.evaluate(() => [...document.querySelectorAll('#board .cell')].map((c) => c.ariaLabel).join()), full = await grid();
  await g.click('#undo-all'); const clear = await grid();
  if (await g.locator('#board .mine').count() || await g.isEnabled('#undo') || await g.isEnabled('#undo-all')) bad(where, 'undo all didn’t');
  await g.click('#redo'); if (await grid() === clear) bad(where, 'redo did nothing after undo all');
  await g.click('#redo-all'); if (await grid() !== full || await g.isEnabled('#redo-all')) bad(where, 'redo all didn’t');
  await g.reload(); if (await grid() !== full || !await g.isEnabled('#undo-all')) bad(where, 'can’t undo all after a reload');
  await g.click('#undo'); if (await grid() === full || await grid() === clear) bad(where, 'can’t undo one move after a reload');
  await g.click('#undo-all'); if (await grid() !== clear) bad(where, 'undo all after a reload didn’t');
  await g.reload(); if (await grid() !== clear || !await g.isEnabled('#redo-all')) bad(where, 'can’t redo after undoing all and reloading');
  await g.click('#redo-all'); if (await grid() !== full) bad(where, 'redo all after a reload didn’t');
  await g.keyboard.press('z'); await g.keyboard.press('Escape'); await g.locator('#board .cell').nth(empty).click(); await g.keyboard.press('Backspace');
  // the same number twice in a row
  const same = await g.evaluate((i) => { const n = 6, c = [...document.querySelectorAll('#board .cell')]; for (let k = 0; k < n; k++) { const o = c[Math.floor(i / n) * n + k]; if (o.classList.contains('given')) return /, (\d+)/.exec(o.ariaLabel.split('column')[1])[1]; } return null; }, empty);
  if (same) { await g.keyboard.press(same); if (await g.locator('#board .bad').count() || await g.getAttribute('#point', 'aria-pressed') !== 'false') bad(where, 'the magnifying glass started on'); await g.click('#point'); if (!await g.locator('#board .bad').count() || !await g.locator('#point[data-sees]').count()) bad(where, 'a repeat wasn’t pointed out'); }
  // after a symbol is clicked in, the arrows carry on from that square
  await g.keyboard.press('Escape'); await g.locator('#board .cell').nth(empty).click(); await g.keyboard.press('Backspace'); await g.locator('#keys button').nth(3).click();
  if (await g.locator('#board .selected').count()) bad(where, 'a square is still picked after a click');
  await g.keyboard.press(empty % 6 < 5 ? 'ArrowRight' : 'ArrowLeft');
  if (await g.locator('#board .selected').getAttribute('data-i').catch(() => '') !== String(empty % 6 < 5 ? empty + 1 : empty - 1)) bad(where, 'the arrows didn’t carry on after a click');
  // the magnifying glass: wrong numbers are pointed out, or nothing
  await g.keyboard.press('Escape'); if (same) {
    await g.locator('#board .cell').nth(empty).click(); await g.keyboard.press('Backspace'); await g.keyboard.press(same); const seen = () => g.locator('#board .bad').count();
    if (!await seen()) bad(where, 'nothing is pointed out'); await g.click('#point'); if (await seen()) bad(where, 'still pointed out with the magnifying glass off');
    await g.reload(); if (await seen() || await g.getAttribute('#point', 'aria-pressed') !== 'false') bad(where, 'the magnifying glass came back on');
    await g.keyboard.press('p'); if (!await seen()) bad(where, 'P didn’t point anything out'); await g.keyboard.press('z'); await g.keyboard.press('p'); await g.keyboard.press('p');
  }
  // settings apply at once and are kept
  const wall = () => g.evaluate(() => `${document.documentElement.dataset.mode} ${getComputedStyle(document.body).backgroundImage.includes('dark')} ${document.querySelector('meta[name="theme-color"]').content}`);
  const dark = 'dark true #151a2d', light = 'light false #eef1f5';
  await g.click('#open-settings'); await g.click('#mode [data-value="dark"]'); if (await wall() !== dark) bad(where, `dark: ${await wall()}`);
  await g.reload(); if (await wall() !== dark) bad(where, `dark was forgotten: ${await wall()}`);
  // automatic follows the device, also while the page is open
  await g.click('#open-settings'); await g.click('#mode [data-value="auto"]'); if (await wall() !== light) bad(where, `automatic by day: ${await wall()}`);
  await g.emulateMedia({ colorScheme: 'dark' }); await g.waitForTimeout(100); if (await wall() !== dark) bad(where, `automatic by night: ${await wall()}`);
  await g.reload(); if (await wall() !== dark) bad(where, `automatic by night, opened again: ${await wall()}`); await g.emulateMedia({ colorScheme: 'light' });
  await g.click('#open-settings'); await g.click('#mode [data-value="dark"]'); await g.click('#settings [data-close]');
  // without the Hint button there are no hints, by its key either
  await g.click('#hint'); await g.click('#open-settings'); await g.click('#hints'); await g.click('#settings [data-close]');
  if (await g.isVisible('#hint') || await g.locator('#rects path, #board .line').count()) bad(where, 'the hint is still there');
  await g.keyboard.press('h'); if (await g.locator('#rects path, #board .line').count()) bad(where, 'H still gives a hint');
  await g.click('#open-settings'); await g.click('#restore'); await g.click('#restore');
  if (!await g.evaluate(() => !document.querySelector('#hint').hidden)) bad(where, 'the Hint button didn’t come back');
  if (await wall() !== light) bad(where, 'the defaults weren’t restored');
  await done();
}

// with a mouse and with a finger: a square first, a symbol first, dragging, and letting go
for (const view of ['computer', 'phone']) {
  const { g, where, done } = await page(VIEWS[view], 'light', '6-facile-hands'), touch = view === 'phone';
  const label = (i) => g.locator('#board .cell').nth(i).getAttribute('aria-label'), press = (l) => (touch ? l.tap() : l.click());
  const square = (i) => press(g.locator('#board .cell').nth(i)), symbol = (v) => press(g.locator('#keys button').nth(v - 1));
  const picked = () => g.locator('#board .selected, #keys [aria-pressed="true"]').count();
  const [a, b, c] = await g.evaluate(() => [...document.querySelectorAll('#board .cell')].flatMap((x, i) => (x.classList.contains('empty') ? [i] : [])));
  const given = await g.evaluate(() => [...document.querySelectorAll('#board .cell')].findIndex((x) => x.classList.contains('given')));
  const is = async (i, v, how) => { if (!(await label(i)).includes(v ? `, ${v}` : 'empty')) bad(where, `${how}: ${await label(i)}`); };
  const none = async (how) => { if (await picked()) bad(where, `still picked after ${how}`); };
  await none('opening');
  await square(a); await symbol(2); await is(a, 2, 'a square, then a symbol'); await none('a square, then a symbol');
  await symbol(3); if (await picked() !== 1) bad(where, 'a symbol wasn’t picked up'); await is(a, 2, 'picking up another symbol');
  const wide = (i) => g.evaluate((i) => { const c = document.querySelectorAll('#board .cell')[i]; return c.querySelector('.tile').getBoundingClientRect().width / c.getBoundingClientRect().width; }, i);
  if (await wide(given) < .99 || await wide(a) < .99) bad(where, `a given fills ${(await wide(given)).toFixed(2)} of its square, and a placed one ${(await wide(a)).toFixed(2)}`);
  const locks = await g.evaluate(() => [...document.querySelectorAll('#board .cell')].filter((x) => !!x.querySelector('.mark') !== x.classList.contains('given')).length); if (locks) bad(where, `${locks} squares have a lock they shouldn’t, or no lock`);
  await square(a); await is(a, 2, 'another symbol on top'); if (!await g.locator('#board .no').count() || !await g.locator('#erase.no').count()) bad(where, 'a number in the way says nothing'); if (await picked() !== 1) bad(where, 'the symbol was let go');
  await square(b); await is(b, 3, 'a symbol, then a square');
  // the symbol stays in hand for another square, comes off one that has it, and a fixed square is left alone
  await square(c); await is(c, 3, 'the same symbol, then another square'); await square(c); await is(c, 0, 'pressing that square again');
  // also once every one of it is placed; the eraser works the same way
  const five = await g.evaluate(() => [...document.querySelectorAll('#board .empty')].slice(0, 6).map((x) => +x.dataset.i));
  for (const i of five) await square(i); for (const i of five) { await is(i, 3, 'one square after another'); await square(i); await is(i, 0, 'pressing each again'); }
  for (const i of five) await square(i); await press(g.locator('#erase')); if (await picked() !== 1) bad(where, 'the eraser isn’t what is in hand');
  for (const i of five) { await square(i); await is(i, 0, 'the eraser'); } if (await picked() !== 1) bad(where, 'the eraser didn’t stay in hand'); await press(g.locator('#erase')); await none('pressing the eraser again');
  await symbol(2); await square(a); await symbol(2); await symbol(3); await square(b);
  const fixed = await label(given); await square(given); if (await label(given) !== fixed) bad(where, 'a symbol in hand changed a given');
  if (await picked() !== 1) bad(where, 'the symbol didn’t stay in hand'); await symbol(3); await none('pressing the symbol again');
  const off = async () => { await g.evaluate(() => scrollTo(0, 0)); const r = await g.locator('.sign').boundingBox(); if (touch) await g.touchscreen.tap(r.x + 4, r.y + 4); else await g.mouse.click(r.x + 4, r.y + 4); };
  await square(b); if (await picked() !== 1) bad(where, 'a square wasn’t picked'); await off(); await none('a press beside the grid');
  await symbol(4); await off(); await none('a press beside the grid, holding a symbol'); await square(c); await is(c, 0, 'after letting go');
  await off();
  // drag symbol v to square i, and by how much above the finger it rides
  const middleOf = async (q) => { const r = await g.locator(q).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const drag = async (v, to, slip) => {
    const k = await g.locator('#keys button').nth(v - 1).boundingBox(), x = k.x + k.width / 2, y = k.y + k.height / 2;
    if (!touch) { await g.mouse.move(x, y); await g.mouse.down(); if (!slip) await g.mouse.move(x, y - 20); await g.mouse.move(to.x, to.y, { steps: 4 }); if (!await g.locator('.drag').count()) bad(where, 'nothing was dragged'); await g.mouse.up(); return; }
    const t = await g.context().newCDPSession(g), lift = Math.max(34, (await g.locator('#board .cell').first().boundingBox()).width * 0.75);
    await t.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (const s of [0.1, 0.5, 1]) await t.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (to.x - x) * s, y: y + (to.y + lift - y) * s }] });
    if (!slip && !await g.locator('.drag').count()) bad(where, 'nothing was dragged');
    await t.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const middle = async (i) => { const r = await g.locator('#board .cell').nth(i).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  if (touch && WEBKIT) { await symbol(5); await square(c); await symbol(5); } else {   // (only Chromium can pretend a finger that moves)
  await drag(5, await middle(c)); await is(c, 5, 'dragging'); await none('dragging');
  await drag(5, await middle(c)); await is(c, 5, 'dragging the same again'); await drag(6, await middle(c)); await is(c, 5, 'dragging another on top');
  const before = await label(given); await drag(6, await middle(given)); if (await label(given) !== before) bad(where, 'a given was covered');
  await drag(6, { x: 3, y: 3 }); await none('dropping it nowhere'); if (await g.locator('.drag').count()) bad(where, 'a dragged symbol was left behind');
  // a press that slips a little is still a press
  { const k = await middleOf('#keys [data-v="2"]'); await drag(2, { x: k.x + 9, y: k.y - 9 - (touch ? Math.max(34, (await g.locator('#board .cell').first().boundingBox()).width * 0.75) : 0) }, true); if (await g.getAttribute('#keys [data-v="2"]', 'aria-pressed') !== 'true') bad(where, 'a press that slipped was lost'); await g.waitForTimeout(350); await g.evaluate(() => document.querySelector('#keys [data-v="2"]').click()); await none('pressing it again'); }
  }
  // (Chromium's pretend finger loses the first tap after a drag, on any page)
  if (touch) await off();
  // the New game panel: the current size is chosen, Start begins, and the old one can be gone back to
  await press(g.locator('#open-new'));
  if (await g.locator('#sizes [aria-pressed="true"]').getAttribute('data-n') !== '6') bad(where, 'New game doesn’t start from the current size');
  await press(g.locator('#sizes [data-n="3"]')); if (await g.isEnabled('#levels [data-level="difficile"]')) bad(where, 'a 3×3 can be difficult'); await press(g.locator('#start'));
  if (await g.locator('#board .cell').count() !== 9 ) bad(where, 'Start didn’t begin a 3×3');
  await press(g.locator('#open-stats')); if (!/3 × 3.*Facile.*0 of/s.test(await g.textContent('#facts'))) bad(where, `stats: ${await g.textContent('#facts')}`); await press(g.locator('#stats [data-close]'));
  await g.reload(); if (await g.locator('#board .cell').count() !== 9) bad(where, 'the puzzle was forgotten');
  await press(g.locator('#open-new')); await press(g.locator('#going button').first());
  if (await g.locator('#board .cell').count() !== 36) bad(where, 'didn’t go back to the unfinished one');
  await is(c, 5, 'going back');
  await press(g.locator('#open-help')); await press(g.locator('#help a[href$="maths/"]')); await g.waitForSelector('#table .cell');
  if (await g.textContent('h1') !== 'Les mathématiques') bad(where, 'Les mathématiques didn’t open from How to play');
  await press(g.locator('.back')); await g.waitForSelector('#board .cell'); await press(g.locator('#open-help')); await press(g.locator('#help a[href$="strategie/"]')); await g.waitForSelector('#walk .cell'); if (await g.textContent('h1') !== 'La stratégie') bad(where, 'La stratégie didn’t open from How to play');
  await done();
}

// a hint counts from its first press, and once however far it goes; so does being shown what is wrong
{
  const { g, where, done } = await page(VIEWS.phone, 'light', '6-difficile-z'), hints = async (n, when) => { await g.click('#open-stats'); const said = await g.evaluate(() => [...document.querySelectorAll('#facts dt')].find((d) => d.textContent === 'Hints').parentElement.querySelector('dd').textContent); if (+said !== n) bad(where, `${said} hints ${when}, not ${n}`); await g.click('#stats [data-close]'); };
  await g.click('#hint'); await hints(1, 'after one press'); await g.reload(); await hints(1, 'after a reload');
  await g.evaluate(() => { location.hash = '6-moyen-z'; }); await g.waitForTimeout(50); for (let k = 0; k < 8 && !await g.locator('#board .mine').count(); k++) await g.click('#hint'); await hints(1, 'when it is filled in'); await g.click('#hint'); await hints(2, 'after another');
  const [i, v] = await g.evaluate(() => { const row = (x) => (x.dataset.i / 6) | 0, full = [...document.querySelectorAll('#board .given, #board .mine')]; for (const c of document.querySelectorAll('#board .empty')) { const x = full.find((y) => row(y) === row(c)); if (x) return [c.dataset.i, x.ariaLabel.split(', ')[2]]; } });
  await g.click(`#keys [data-v="${v}"]`); await g.click(`#board [data-i="${i}"]`); await g.click('#hint'); await hints(3, 'when shown what is wrong'); await g.click('#hint'); await hints(3, 'when shown it again'); await g.click('#undo-all'); await hints(0, 'after starting again'); await done();
}

// hints, a stage at a time: the square, then why, then the number; and a full grid that is wrong
{
  const { g, where, done } = await page(VIEWS.phone, 'light', '6-difficile-z'), seen = {}, count = (q) => g.locator(q).count();
  for (let k = 0; k < 40 && await g.isVisible('#hint'); k++) {
    await g.click('#hint'); const pips = await count('#pips i'), stages = [];
    if (await count('#board .asks') !== 1 || await count('#rects path, #board .line, #turns circle') || await count('#pips .on') !== 1) bad(where, 'a hint starts with more than its square');
    for (let n = 2; n < pips; n++) { await g.click('#hint'); stages.push(`${await count('#rects path')} ${await count('#board .line')} ${await count('#board .asks')}`); if (await count('#turns circle')) seen.flipped = true; }
    const kind = { '1 0 1,2 0 1': 'corner', '0 6 1': 'only', '0 6 1,0 6 1': 'place', '0 11 1': 'only' }[stages.join()]; if (!kind) bad(where, `a hint went ${stages.join(', then ')}`); seen[kind] = true;
    const before = await count('#board .mine'); await g.click('#hint'); if (await g.isVisible('#hint') && (await count('#board .mine') !== before + 1 || await count('#board .asks, #pips i, #rects path'))) bad(where, 'a hint didn’t end with its number');
  }
  if (await g.isVisible('#hint') || !seen.corner || !seen.flipped) bad(where, `hints: ${Object.keys(seen)}`);
  await g.evaluate(() => { location.hash = '4-difficile-off'; }); await g.waitForTimeout(50); await g.click('#keys [data-v="1"]'); for (let k = 0; k < 16 && await count('#board .empty'); k++) await g.locator('#board .empty').first().click();
  if (!await count('#frame[data-off]')) bad(where, 'a full grid that is wrong looks fine'); await g.click('#undo'); if (await count('#frame[data-off]')) bad(where, 'the red edge stayed');
  // a lock that is pressed says no
  await g.locator('#board .given').first().click(); if (!await count('#board .given.no')) bad(where, 'a lock says nothing');
  await done();
}

// the two kinds of puzzle: chosen in New game, the advanced one with a sign on the frame; the hints and the robot know which it is
for (const [view, mode] of [['phone', 'light'], ['computer', 'dark']]) {
  const { g, where, done } = await page(VIEWS[view], mode, '6-difficile-plain', { settings: { rules: ['only', 'place', 'corner'] } }), count = (q) => g.locator(q).count(), fact = async () => g.textContent('#facts'), on = (q) => g.getAttribute(q, 'aria-pressed').then((x) => x === 'true');
  const turns = async () => { let sides = 0; for (let k = 0; k < 300 && await g.isVisible('#hint'); k++) { await g.click('#hint'); if (/^M-?4/.test(await g.evaluate(() => document.querySelector('#turns path')?.getAttribute('d') || ''))) { sides++; if (!/along a diagonal|a quarter/.test(await g.textContent('#msg'))) bad(where, `a hint on its side says ${await g.textContent('#msg')}`); } } if (!await g.isVisible('#reveal')) bad(where, 'the hints didn’t solve it'); return sides; };
  if (await g.isVisible('#upright')) bad(where, 'an ordinary puzzle has the sign'); await g.click('#open-help'); if (await g.isVisible('#this-one')) bad(where, 'How to play takes it for an advanced one'); await g.click('#help [data-close]'); await g.click('#open-stats'); if (!/Any way round/.test(await fact())) bad(where, `stats: ${await fact()}`); await g.click('#stats [data-close]');
  if (!await turns()) bad(where, 'no hint was on its side'); await g.click('#undo-all'); await g.click('#robot'); if (!await g.isVisible('#reveal')) bad(where, 'the robot didn’t solve it');
  await g.click('#open-new'); if (!await on('#kind [data-diagonal="true"]') || !await on('#levels [data-level="difficile"]')) bad(where, 'New game starts from something else');
  await g.click('#sizes [data-n="7"]'); await g.click('#kind [data-diagonal="false"]'); await axe(g, `${where} new game, only flipped`); const sizes = await g.evaluate(() => [...document.querySelectorAll('#sizes button')].filter((b) => b.checkVisibility()).map((b) => b.dataset.n).join()); if (sizes !== '6,8,10,12' || !await on('#sizes [data-n="8"]')) bad(where, `the advanced kind has sizes ${sizes}`);
  await g.click('#sizes [data-n="6"]'); await g.click('#start'); if (!/#6u-difficile-[a-z0-9]+$/.test(g.url()) || !await g.isVisible('#upright')) bad(where, `started ${g.url()} with no sign`);
  // the sign is on the frame, clear of the numbers and the buttons
  const over = await g.evaluate(() => { const at = (e) => e.getBoundingClientRect(), s = at(document.querySelector('#upright')); return [...document.querySelectorAll('#board .cell, #keys button')].filter((e) => { const r = at(e); return r.left < s.right && r.right > s.left && r.top < s.bottom - 1 && r.bottom > s.top + 1; }).length; }); if (over) bad(where, `the sign covers ${over} circles`);
  await g.reload(); if (!await g.isVisible('#upright')) bad(where, 'the sign went with a reload'); await axe(g, `${where} only flipped`);
  await g.click('#open-help'); if (!await g.isVisible('#this-one')) bad(where, 'How to play doesn’t say that this is one'); await g.click('#help [data-close]'); await g.click('#open-stats'); if (!/Only flipped/.test(await fact())) bad(where, `stats: ${await fact()}`); await g.click('#stats [data-close]');
  if (await turns()) bad(where, 'a hint was on its side where that doesn’t count'); await g.click('#undo-all'); await g.click('#robot'); if (!await g.isVisible('#reveal')) bad(where, 'the robot didn’t solve the advanced one'); await g.click('#undo');
  // an address that isn't a puzzle's changes nothing
  const here = g.url(); await g.evaluate(() => { location.hash = '7-odd-one'; }); await g.waitForTimeout(50); if (g.url() !== here || await count('#board .cell') !== 36) bad(where, `an odd address led to ${g.url()}`);
  await done();
}

// the first visit: a guided start, which can be left for How to play, or gone through to a first puzzle
{
  const RIGHT = TOUR.steps.map(({ cell }) => TOUR.solution[cell]);
  const { g, where, done } = await page(VIEWS.phone, 'light', '', { first: true }), say = () => g.textContent('#tour-say'), press = (v) => g.click(`#tour-keys [data-v="${v}"]`);
  if (!await g.evaluate(() => document.querySelector('#tour').open)) bad(where, 'a first visit doesn’t start with First steps'); await axe(g, `${where} first steps`); await fits(g, `${where} first steps`, 40, '#tour');
  await press(1); if (!/^Not 1/.test(await say()) || !await g.isVisible('#tour-keys')) bad(where, `a wrong answer: ${await say()}`);
  for (const [k, v] of RIGHT.entries()) { if (await g.textContent('#tour-step') !== `${k + 1} of 4`) bad(where, `step ${k + 1}: ${await g.textContent('#tour-step')}`); await press(v); if (!/^Yes/.test(await say())) bad(where, `${v}: ${await say()}`); await axe(g, `${where} step ${k + 1}`); await g.click('#tour-next'); }
  await g.click('#tour-next'); if (await g.locator('#board .cell').count() !== 25 || await g.evaluate(() => !!document.querySelector('dialog[open]'))) bad(where, 'First steps didn’t end with a puzzle');
  const here = g.url(); await g.click('#hint'); await g.click('#hint'); await g.click('#hint'); await g.reload(); if (await g.evaluate(() => !!document.querySelector('dialog[open]')) || g.url() !== here) bad(where, 'a second visit started over');
  await g.click('#open-help'); await g.click('#open-tour'); for (const v of RIGHT) { await press(v); await g.click('#tour-next'); } await g.click('#tour-next'); if (g.url() !== here) bad(where, 'First steps again threw the puzzle away');
  await g.click('#open-help'); await g.click('#open-tour'); await g.click('#tour-words'); if (!await g.evaluate(() => document.querySelector('#help').open && !document.querySelector('#tour').open)) bad(where, 'How to play didn’t open from First steps');
  await done();
}

// a group counts as found if the robot did none of the fourth corners
{
  const { g, where, done } = await page(VIEWS.phone, 'light', '6-moyen-earn', { settings: { rules: ['only', 'place', 'corner'] } }), found = () => g.evaluate(() => Object.keys(JSON.parse(localStorage.latinquarter).found || {}).length);
  await g.click('#robot'); if (!await g.isVisible('#reveal') || await found() || !await g.locator('#result .chip.lost').count() || !/doesn’t count/.test(await g.textContent('#reveal-title'))) bad(where, 'the robot did everything and found a group');
  await g.click('#open-stats'); if (!/doesn’t count yet/.test(await g.textContent('#found-about'))) bad(where, `and that isn’t explained: ${await g.textContent('#found-about')}`); await g.click('#stats [data-close]'); await axe(g, `${where} solved by the robot`);
  await g.click('#undo-all'); await g.click('#open-settings'); await g.click('#rules [data-id="corner"]'); await g.click('#settings [data-close]'); await g.click('#robot');
  for (let k = 0; k < 200 && await g.isVisible('#hint'); k++) await g.click('#hint'); if (!await g.isVisible('#reveal') || await found() !== 1 || await g.locator('#result .chip.lost').count() || !await g.locator('#result .chip.new').count()) bad(where, 'with the easy squares by the robot no group was found');
  await done();
}

// unfinished puzzles can be deleted in New game, each at a second tap, and only they go
for (const [view, mode] of [['phone', 'light'], ['computer', 'dark']]) {
  const { g, where, done } = await page(VIEWS[view], mode, '5-facile-solved'), rows = () => g.locator('#going li').count(), open = async (hash, hints) => { await g.evaluate((h) => { location.hash = h; }, hash); await g.waitForTimeout(50); for (let k = 0; k < hints; k++) await g.click('#hint'); };
  const kept = () => g.evaluate(() => [Object.keys(JSON.parse(localStorage.latinquarter).games).sort().join(), Object.keys(localStorage).filter((k) => k.startsWith('latinquarter moves ')).sort().join().replaceAll('latinquarter moves ', '')].join(' / ')), focus = () => g.evaluate(() => document.activeElement.dataset.drop || document.activeElement.dataset.name || document.activeElement.id);
  for (let k = 0; k < 120 && await g.isVisible('#hint'); k++) await g.click('#hint');
  for (const name of ['6-facile-one', '12u-diabolique-two', '7-facile-three', '8-facile-four', '9-facile-here']) await open(name, 6);
  const before = await kept(); await g.click('#open-new'); if (await rows() !== 3 || await g.textContent('#show-all') !== 'Show all 4' || await g.textContent('#drop-all') !== 'Delete all 4') bad(where, `${await rows()} unfinished puzzles of 4`); await axe(g, `${where} unfinished`);
  await g.click('#show-all'); if (await rows() !== 4 || await g.isVisible('#show-all') || await focus() !== '6-facile-one') bad(where, 'not all were shown');
  const spill = await g.evaluate(() => [...document.querySelectorAll('#going button')].filter((b) => b.scrollWidth > b.clientWidth + 1).length); if (spill) bad(where, `${spill} unfinished puzzles don’t fit their row`);
  const drop = g.locator('[data-drop="7-facile-three"]'); await drop.click(); if (await kept() !== before || await drop.textContent() !== 'Delete') bad(where, 'a puzzle went at the first tap'); await axe(g, `${where} about to delete`);
  // asking about another, or waiting, lets go of the first
  await g.click('[data-drop="6-facile-one"]'); if (await g.locator('#going [data-sure]').count() !== 1) bad(where, 'two are about to go'); await g.waitForTimeout(4200); if (await g.locator('#going [data-sure]').count() || await kept() !== before) bad(where, 'it still asks, or one went by itself');
  await drop.click(); await drop.click(); if (await rows() !== 3 || /three/.test(await kept()) || await focus() !== '12u-diabolique-two') bad(where, `after deleting one: ${await kept()}, at ${await focus()}`);
  await g.click('#drop-all'); await g.click('#drop-all'); if (await g.isVisible('#unfinished') || await kept() !== '5-facile-solved,9-facile-here / 5-facile-solved,9-facile-here' || await focus() !== 'start') bad(where, `after deleting all: ${await kept()}, at ${await focus()}`);
  await g.click('#new-game [data-close]'); if (await g.locator('#board .mine').count() === 0) bad(where, 'the puzzle on the page went too'); await g.reload(); if (!/9-facile-here/.test(g.url())) bad(where, 'another puzzle opened');
  // the other pages come first in How to play
  await g.click('#open-help'); const first = await g.evaluate(() => [...document.querySelectorAll('#help .head ~ *')][0].innerText.replace(/\s+/g, ' ')); if (!/^First steps.*La stratégie.*Les mathématiques/.test(first)) bad(where, `How to play starts with ${first}`);
  await done();
}

// a copy of the puzzles: saved from one browser and loaded in another, where it takes nothing away
{
  const a = await page(VIEWS.computer, 'light', '5-facile-copy'), b = await page(VIEWS.computer, 'dark', '6-facile-mine'), file = path.join(os.tmpdir(), `latin-quarter-copy-${process.pid}.json`), { where } = a;
  for (let k = 0; k < 100 && await a.g.isVisible('#hint'); k++) await a.g.click('#hint'); await a.g.evaluate(() => { location.hash = '7-facile-copy'; }); await a.g.waitForTimeout(50); for (let k = 0; k < 8; k++) await a.g.click('#hint'); for (let k = 0; k < 8; k++) await b.g.click('#hint');
  const mine = (g) => g.locator('#board .mine').count(), had = [await mine(a.g), await mine(b.g)];
  await a.g.click('#open-settings'); const [saved] = await Promise.all([a.g.waitForEvent('download'), a.g.click('#copy')]); await saved.saveAs(file); if (!/^latin-quarter-\d{4}-\d\d-\d\d\.json$/.test(saved.suggestedFilename())) bad(where, `the copy is called ${saved.suggestedFilename()}`);
  const load = async (from) => { await b.g.setInputFiles('#file', from); await b.g.waitForFunction(() => document.querySelector('#copy-note').textContent); return b.g.textContent('#copy-note'); };
  await b.g.click('#open-settings'); let said = await load(file); if (said !== 'Loaded 2 puzzles and 1 group.') bad(where, `loading it: ${said}`); await axe(b.g, `${where} loaded`);
  await b.g.evaluate(() => { document.querySelector('#copy-note').textContent = ''; }); said = await load(file); if (!/already/.test(said)) bad(where, `loading it again: ${said}`);
  await b.g.evaluate(() => { document.querySelector('#copy-note').textContent = ''; }); said = await load({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"games": 3}') }); if (!/isn’t a copy/.test(said)) bad(where, `loading something else: ${said}`);
  await b.g.click('#settings [data-close]'); if (await mine(b.g) !== had[1] || await b.g.getAttribute('html', 'data-mode') !== 'dark') bad(where, 'loading a copy changed what was there');
  await b.g.evaluate(() => { location.hash = '7-facile-copy'; }); await b.g.waitForTimeout(50); if (await mine(b.g) !== had[0]) bad(where, `the puzzle in the copy has ${await mine(b.g)} of ${had[0]} moves`); await b.g.click('#undo'); if (await mine(b.g) >= had[0]) bad(where, 'its moves can’t be undone');
  await b.g.click('#open-stats'); if (await b.g.locator('#found button').count() !== 1) bad(where, 'the group in the copy isn’t there'); fs.rmSync(file); await a.done(); await b.done();
}

// the robot: fills in by its rules, takes back with the move, explains itself, and stops when told
{
  const { g, where, done } = await page(VIEWS.phone, 'light', '7-moyen-z');
  const auto = () => g.locator('#board .auto').count(), mine = () => g.locator('#board .mine').count(), labels = () => g.evaluate(() => [...document.querySelectorAll('#board .cell')].map((c) => c.ariaLabel).join());
  const rule = async (...ids) => { await g.click('#open-settings'); for (const id of ids) await g.click(`#rules [data-id="${id}"]`); await g.click('#settings [data-close]'); };
  await g.click('#robot'); const some = await auto(), start = await labels();
  if (await g.locator('#board [data-mark="robot"] .mark').count() !== some || await g.locator('#board .auto .mark').count() !== some) bad(where, 'the robot’s numbers aren’t marked');
  if (!some || await mine()) bad(where, `the robot filled ${some}, the player ${await mine()}`);
  await g.locator('#board .auto').first().click(); if (!/^The robot: /.test(await g.textContent('#msg')) || !await g.locator('#board .line').count()) bad(where, 'the robot didn’t say why');
  const text = await g.locator('#board .auto').first().getAttribute('aria-label'); await g.click('#erase'); if (await g.locator('#board .auto').first().getAttribute('aria-label') !== text) bad(where, 'a square of the robot’s was erased');
  // the locks and the robots can be hidden, each by itself
  const marks = (kind) => g.evaluate((kind) => [...document.querySelectorAll(`#board [data-mark="${kind}"] .mark`)].filter((m) => m.checkVisibility()).length, kind), set = async (key, v) => { await g.click('#open-settings'); if (await g.getAttribute(`#${key}`, 'aria-checked') === String(v)) bad(where, `${key} was ${v} already`); await g.click(`#${key}`); await g.click('#settings [data-close]'); };
  for (const [key, kind, other] of [['locks', 'lock', 'robot'], ['robots', 'robot', 'lock']]) {
    const shown = await marks(kind), rest = await marks(other); await set(key, false); const hidden = await marks(kind); await g.reload();
    if (!shown || hidden || await marks(kind) || await marks(other) !== rest) bad(where, `${key}: ${shown}, then ${hidden} when hidden, then ${await marks(kind)}, and the others ${rest} and ${await marks(other)}`);
    await set(key, true); if (await marks(kind) !== shown) bad(where, `the ${key} didn’t come back`);
  }
  await g.keyboard.press('Escape'); await axe(g, where);
  for (let k = 0; k < 5 && !await mine(); k++) await g.click('#hint'); const more = await auto();
  if (more < some || await mine() !== 1) bad(where, `after a move the robot had ${more} squares and the player ${await mine()}`);
  await g.click('#undo'); if (await labels() !== start) bad(where, 'undo didn’t take the robot’s squares back');
  await g.click('#redo'); const now = await labels(); await g.reload(); if (await g.getAttribute('#robot', 'aria-pressed') !== 'true') bad(where, 'the robot was forgotten by a reload');
   if (await labels() !== now) bad(where, 'the robot did something else after a reload');
  await g.click('#robot'); if (await auto() || await mine() !== more + 1) bad(where, 'its squares didn’t stay when the robot was turned off'); if (await g.locator('#board [data-mark="robot"]').count()) bad(where, 'the player’s numbers are marked as the robot’s');
  await g.click('#undo'); await g.click('#undo'); if (await mine() || await auto()) bad(where, 'undo after the robot was turned off');
  // erased by the player, and filled in again because its rules still say so
  await g.click('#robot'); await g.click('#robot'); const back = await g.evaluate(() => document.querySelector('#board .mine').dataset.i); await g.click('#robot');
  await g.locator(`#board [data-i="${back}"]`).click(); await g.click('#erase'); if (!/^The robot filled it in again: /.test(await g.textContent('#msg'))) bad(where, `erasing what the robot fills in: ${await g.textContent('#msg')}`);
  await g.click('#robot'); await g.click('#undo-all'); await g.keyboard.press('Escape');
  await rule('only', 'place'); if (await g.isVisible('#robot')) bad(where, 'a robot with no rules still has a button');
  await rule('only', 'place');
  // it waits while the magnifying glass sees a mistake, and goes on once that is put right, or when the glass is off
  await g.click('#point'); await g.click('#robot'); const before = await auto(), spot = await g.evaluate(() => { const c = [...document.querySelectorAll('#board .cell')]; for (const e of c) if (e.classList.contains('empty')) { const i = +e.dataset.i, r = Math.floor(i / 7), f = c.slice(r * 7, r * 7 + 7).find((x) => !x.classList.contains('empty')); if (f) return [i, f.ariaLabel.split(', ')[2]]; } });
  await g.locator(`#board [data-i="${spot[0]}"]`).click(); await g.click(`#keys [data-v="${spot[1]}"]`);
  if (!await g.locator('#robot[data-waits]').count() || await auto() !== before) bad(where, `with a mistake the robot went from ${before} to ${await auto()}`);
  const held = await labels(); await g.reload(); if (await labels() !== held || !await g.locator('#robot[data-waits]').count()) bad(where, 'the robot did something else with a mistake after a reload');
  await g.click('#point'); if (await g.locator('#robot[data-waits]').count()) bad(where, 'the robot waits for what isn’t pointed out'); await g.click('#point'); if (!await g.locator('#robot[data-waits]').count()) bad(where, 'the robot doesn’t wait for what is pointed out');
  await g.click('#undo'); if (await g.locator('#robot[data-waits]').count() || await auto() !== before) bad(where, 'the robot still waits after undo');
  await g.click('#robot'); await g.click('#undo-all'); if (await g.locator('#robot[data-waits]').count()) bad(where, 'the robot waits while it is off');
  await rule('corner'); await g.click('#robot');
  if (!/^Solved with the robot!/.test(await g.textContent('#reveal-title')) || !await g.locator('#result use[href="#i-robot"]').count()) bad(where, `with all its rules: ${await g.textContent('#reveal-title')}`);
  await g.click('#undo'); if (await g.isVisible('#reveal') || await g.getAttribute('#robot', 'aria-pressed') !== 'false' || await labels() === now) bad(where, 'undo didn’t take back what the robot solved');
  await g.click('#robot'); await g.evaluate(() => { location.hash = '8-facile-next'; }); await g.waitForTimeout(50);
  if (await g.isVisible('#reveal') || await auto() || await g.getAttribute('#robot', 'aria-pressed') !== 'false' || await g.getAttribute('#point', 'aria-pressed') !== 'false') bad(where, 'a new puzzle started with the robot or the magnifying glass on');
  await done();
}

// the robot's pace: one number at a time, which a move, undo or the button can interrupt
{
  const { g, where, done } = await page(VIEWS.computer, 'dark', '7-moyen-z', { settings: { speed: 'slow', rules: ['only', 'place', 'corner'] } }), auto = () => g.locator('#board .auto').count();
  const pace = async (v) => { await g.click('#open-settings'); await g.click(`#speed [data-value="${v}"]`); await g.click('#settings [data-close]'); };
  await g.click('#robot'); if (await auto()) bad(where, 'the slow robot started at once'); await g.waitForTimeout(1500);
  const some = await auto(); if (some < 1 || some > 4) bad(where, `after a second and a half the slow robot had ${some}`);
  await g.click('#robot'); await g.waitForTimeout(900); if (await auto() || await g.locator('#board .mine').count() !== some) bad(where, 'the robot went on after it was turned off'); await g.click('#undo');
  // a mistake while it runs stops it, and once that is undone it goes on
  await g.click('#point'); await g.click('#robot'); await g.waitForTimeout(1500); const seen = await auto(), spot = await g.evaluate(() => { const c = [...document.querySelectorAll('#board .cell')]; for (const e of c) if (e.classList.contains('empty')) { const i = +e.dataset.i, r = Math.floor(i / 7), f = c.slice(r * 7, r * 7 + 7).find((x) => x.classList.contains('given')); if (f) return [i, f.ariaLabel.split(', ')[2]]; } });
  await g.locator(`#board [data-i="${spot[0]}"]`).click(); await g.click(`#keys [data-v="${spot[1]}"]`); const kept = await auto(); await g.waitForTimeout(1300); if (kept < seen || await auto() !== kept || !await g.locator('#robot[data-waits]').count()) bad(where, `with a mistake the running robot went from ${kept} to ${await auto()}`);
  await g.click('#undo'); if (await auto() < kept || await g.getAttribute('#robot', 'aria-pressed') !== 'true') bad(where, `after undoing a mistake the robot had ${await auto()} of ${kept}`); await g.waitForTimeout(1300); if (await auto() <= kept) bad(where, 'the robot didn’t go on after a mistake was undone'); await g.click('#robot'); await g.click('#undo-all');
  await pace('fast'); await g.click('#robot'); await g.waitForSelector('#reveal:not([hidden])', { timeout: 5000 }).catch(() => bad(where, 'the fast robot didn’t finish'));
  await g.click('#undo'); if (await g.isVisible('#reveal') || await auto() || await g.locator('#board .mine').count()) bad(where, 'undo didn’t take back what the fast robot did');
  await pace('once'); await g.click('#robot'); if (!await g.isVisible('#reveal')) bad(where, 'at once wasn’t'); await done();
}

// the site open twice: neither tab loses what the other did
{
  const { g, where, done } = await page(VIEWS.computer, 'light', '6-facile-one'), h = await g.context().newPage(), count = (p) => p.locator('#board .mine').count();
  await h.goto(`${site.url}#7-facile-two`);
  const solve = async (p, n) => { const want = await count(p) + n; for (let k = 0; k < 5 * n && await count(p) < want; k++) await p.click('#hint'); };
  await solve(g, 3); await solve(h, 2);
  await h.click('#open-settings'); await h.click('#mode [data-value="dark"]'); await h.click('#settings [data-close]'); await g.waitForTimeout(100);
  if (await g.getAttribute('html', 'data-mode') !== 'dark') bad(where, 'the other tab stayed light');
  await solve(g, 1);
  await g.reload(); await h.reload();
  if (await count(g) !== 4 || await count(h) !== 2) bad(where, `two tabs: ${await count(g)} and ${await count(h)} moves left of 4 and 2`);
  if (await h.getAttribute('html', 'data-mode') !== 'dark') bad(where, 'a move in one tab undid what was chosen in the other');
  // and both on the same puzzle
  await h.goto(`${site.url}404.html`); await h.goto(`${site.url}#6-facile-one`); await solve(h, 1); await g.waitForTimeout(100);
  if (await count(g) !== 5) bad(where, 'the same puzzle in two tabs fell out of step');
  await g.click('#undo'); await h.waitForTimeout(100); if (await count(h) !== 4) bad(where, 'undo in one tab didn’t reach the other');
  // the magnifying glass points out every wrong number and no right one, whether or not it breaks a rule yet
  await g.evaluate(() => { location.hash = '6-facile-marks'; }); await g.waitForTimeout(50); await g.click('#point'); let wrong = 0, right = 0;
  for (const c of (await g.locator('#board .empty').all()).slice(0, 3)) { const i = await c.getAttribute('data-i'); for (const v of ['1', '2', '3', '4', '5', '6']) { await g.locator(`#board [data-i="${i}"]`).click(); await g.keyboard.press(v); const seen = await g.locator('#board .bad').count(); if (seen > 1) bad(where, `${seen} numbers pointed out for one`); if (seen) wrong++; else right++; await g.keyboard.press('z'); await g.keyboard.press('Escape'); } }
  if (wrong !== 15 || right !== 3) bad(where, `pointed out ${wrong} of 15 wrong numbers`);
  await done();
}

// clearing the history: a second tap, and then no puzzle, move or group is left, here or in another tab, but the settings are
{
  const { g, where, done } = await page(VIEWS.phone, 'dark', '4-facile-gone', { settings: { rules: ['only', 'place', 'corner'] } }), h = await g.context().newPage(), kept = () => g.evaluate(() => { const s = JSON.parse(localStorage.latinquarter); return [Object.keys(s.games).length, Object.keys(s.found).length, Object.keys(localStorage).length, s.settings.mode, s.met].join(); });
  await g.click('#robot'); await g.click('#open'); await g.evaluate(() => { location.hash = '6-facile-gone'; }); await g.waitForTimeout(50); for (let k = 0; k < 5; k++) await g.click('#hint'); await h.goto(`${site.url}#6-facile-gone`); const mine = (p) => p.locator('#board .mine').count();
  if (await kept() !== '2,1,3,dark,true' || !await mine(g) || !await mine(h)) bad(where, `before: ${await kept()}`);
  await g.click('#open-settings'); await g.click('#forget'); if (await kept() !== '2,1,3,dark,true') bad(where, 'the history went at the first tap'); await g.click('#restore'); await g.click('#forget'); if (await kept() !== '2,1,3,dark,true') bad(where, 'a tap elsewhere counted as the second'); await g.click('#forget'); await g.click('#settings [data-close]'); await g.waitForTimeout(100);
  if (await kept() !== '0,0,1,dark,true' || await mine(g) || await g.isEnabled('#undo-all')) bad(where, `after: ${await kept()}, and ${await mine(g)} numbers`); if (await mine(h)) bad(where, 'the other tab still has its numbers');
  await g.reload(); if (await mine(g) || await g.locator('#board .cell').count() !== 36) bad(where, 'it came back after a reload'); await g.click('#open-stats'); if (await g.locator('#found button').count()) bad(where, 'a group is still found');
  await done();
}

// what random play and a hard look found
{
  const typed = (g, key, code, repeat = false) => g.evaluate((e) => { dispatchEvent(new KeyboardEvent('keydown', { ...e, bubbles: true, cancelable: true })); }, { key, code, repeat }), mine = (g) => g.locator('#board .mine').count();
  const { g, where, done } = await page(VIEWS.computer, 'light', '12-moyen-keys');
  // a key that is held down is one press, the top row of a French keyboard types numbers, and capitals don't matter
  await g.locator('#board .empty').first().click(); await typed(g, '2', 'Digit2'); for (let k = 0; k < 3; k++) await typed(g, '2', 'Digit2', true); if (await mine(g) !== 1) bad(where, 'a key held down took its number away again'); await g.click('#undo'); if (await g.isEnabled('#undo')) bad(where, 'a key held down was several moves');
  for (const [key, code, v] of [['&', 'Digit1', 1], ['é', 'Digit2', 2], ['-', 'Digit6', 6], ['à', 'Digit0', 10], [')', 'Minus', 11], ['7', 'Numpad7', 7]]) { await typed(g, key, code); const said = await g.evaluate(() => document.querySelector('#board .mine')?.ariaLabel || ''); if (!said.endsWith(`, ${v}`)) bad(where, `${key} gives ${said}, not ${v}`); await g.click('#undo'); }
  await typed(g, 'H', 'KeyH'); if (!await g.locator('#pips i').count()) bad(where, 'a capital H isn’t a hint');
  // a panel closes with a press beside it, and not between its cards
  await g.click('#open-settings'); const gap = await g.evaluate(() => { const [a, b] = [...document.querySelectorAll('#settings .card')].map((c) => c.getBoundingClientRect()); return [a.left + 40, (a.bottom + b.top) / 2]; }), open = () => g.evaluate(() => document.querySelector('#settings').open);
  await g.mouse.click(...gap); if (!await open()) bad(where, 'a press between two cards closed Settings'); await g.mouse.click(30, 300); if (await open()) bad(where, 'a press beside it didn’t close Settings');
  // a move in another tab, on another puzzle, leaves what is picked here alone
  await g.evaluate(() => { location.hash = '6-moyen-one'; }); await g.waitForTimeout(50); await g.click('#keys [data-v="1"]'); await g.locator('#board .empty').first().click(); await g.click('#undo');
  const h = await g.context().newPage(); await h.goto(`${site.url}#7-moyen-two`); await h.click('#hint'); await g.waitForTimeout(100); if (await g.getAttribute('#keys [data-v="1"]', 'aria-pressed') !== 'true') bad(where, 'another tab let go of the number in hand');
  await done();
}
{ // a page that slept through another tab's moves takes them in when it wakes, and doesn't put back its own
  const { g, where, done } = await page(VIEWS.computer, 'light', '6-moyen-sleep'), h = await g.context().newPage(), count = (p) => p.evaluate(() => JSON.parse(localStorage.latinquarter).games['6-moyen-sleep'].grid.filter(Boolean).length), turn = (away) => g.evaluate((away) => { Object.defineProperty(document, 'hidden', { get: () => away, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, away);
  await g.addInitScript(() => addEventListener('storage', (e) => e.stopImmediatePropagation(), true)); await g.reload(); for (let k = 0; k < 4; k++) await g.click('#hint'); const before = await count(g);
  await h.goto(`${site.url}#6-moyen-sleep`); for (let k = 0; k < 12; k++) await h.click('#hint'); const now = await count(h); if (now <= before) bad(where, 'the other tab made no moves');
  await turn(false); await g.waitForTimeout(1100); await turn(true); if (await count(g) !== now) bad(where, `asleep, it put back ${await count(g)} of ${now} numbers`); if (await g.locator('#board .mine').count() !== await h.locator('#board .mine').count()) bad(where, 'awake, it shows old moves');
  await done();
}
{ // the robot, at a pace: a hint is never about a square it is on its way to, and a page left while it finishes the puzzle has it solved when it is back
  const { g, where, done } = await page(VIEWS.computer, 'light', '6-facile-pace', { settings: { speed: 'slow', rules: ['only', 'place'] } });
  await g.click('#robot'); await g.click('#hint'); const at = await g.locator('#board .asks').getAttribute('data-i').catch(() => null); await g.waitForTimeout(1500); if (at && /robot/.test(await g.getAttribute(`#board [data-i="${at}"]`, 'aria-label'))) bad(where, 'the robot took the square of a hint');
  await g.evaluate(() => { location.hash = '6-facile-pace2'; }); await g.waitForTimeout(50); await g.click('#open-settings'); await g.click('#rules [data-id="corner"]'); await g.click('#settings [data-close]'); await g.click('#robot'); await g.reload(); if (!await g.isVisible('#reveal')) bad(where, 'left while the robot finished it, a puzzle wasn’t solved');
  await g.click('#undo'); if (await g.isVisible('#reveal')) bad(where, 'and that can’t be undone');
  await g.goto(`${site.url}maths/#%`); if (!await g.locator('#table .cell').count()) bad(where, 'an odd address broke the maths page');
  await done();
}
{ // no window scrolls or cuts anything off, or puts one thing on another, and with the device's own colours the numbers keep theirs
  const { g, where, done } = await page([1000, 700], 'light', '3-facile-fit', { settings: { rules: ['only', 'place', 'corner'] } });
  for (const n of [3, 7, 12]) for (const solved of [false, true]) {
    await g.setViewportSize({ width: 1000, height: 700 }); await g.evaluate((h) => { location.hash = h; }, `${n}-facile-fit${+solved}`); await g.waitForTimeout(50); if (solved) { await g.click('#robot'); await g.click('#open'); await g.waitForTimeout(50); }
    for (const [width, height] of [[280, 653], [320, 480], [344, 882], [390, 540], [480, 500], [507, 1106], [540, 720], [568, 320], [640, 360], [667, 325], [700, 700], [768, 844], [800, 768], [844, 390], [900, 500], [932, 430], [1024, 690], [1100, 1024], [1280, 633], [1366, 1024], [1600, 768], [1920, 1080], [2560, 1440], [3440, 1440]]) {
      await g.setViewportSize({ width, height });
      const wrong = await g.evaluate(() => {
        const seen = (q) => [...document.querySelectorAll(q)].filter((e) => e.checkVisibility()).map((e) => [q, e.getBoundingClientRect()]), all = ['#frame', '#keys button', '.acts > *', '#reveal', '.round', '.sign'].flatMap(seen), out = [], e = document.documentElement;
        if (e.scrollHeight > innerHeight || e.scrollWidth > innerWidth) out.push('it scrolls');
        all.forEach(([a, r], i) => { if (r.left < -.5 || r.top < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) out.push(`${a} is cut off`); for (const [b, s] of all.slice(i + 1)) if (Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1) out.push(`${a} is on ${b}`); });
        return [...new Set(out)].join(', ');
      });
      if (wrong) bad(where, `${n} × ${n}${solved ? ' solved' : ''} at ${width}×${height}: ${wrong}`);
    }
  }
  await g.evaluate(() => { location.hash = '6-facile-colour'; }); await g.emulateMedia({ forcedColors: 'active' }); await g.waitForTimeout(50); if (await g.evaluate(() => getComputedStyle(document.querySelector('#keys [data-v="1"] .tile')).backgroundColor) !== 'rgb(255, 205, 0)') bad(where, 'with the device’s own colours the numbers lose theirs');
  await done();
}

// offline, after one visit: with the server gone, which is why this comes last
{
  const { g, where, done } = await page(VIEWS.phone, 'light', '', { offline: true });
  await g.evaluate(() => navigator.serviceWorker.ready.then(() => true)); await g.waitForTimeout(300);
  site.close(); if (await fetch(site.url).then(() => true, () => false)) bad(where, 'the server is still there');
  await g.goto(`${site.url}?again#9-moyen-offline`); await g.waitForSelector('#board .cell');
  if (await g.locator('#board .cell').count() !== 81) bad(where, 'didn’t open offline');
  await g.goto(`${site.url}maths/`); await g.waitForSelector('#table .cell'); await g.goto(`${site.url}strategie/`); await g.waitForSelector('#walk .cell');
  await done();
}

await b.close();
if (problems.length) { console.log([...new Set(problems)].join('\n')); console.log(`\n${new Set(problems).size} problems`); process.exit(1); }
console.log(`All well: light and dark at ${Object.keys(VIEWS).length} sizes, played through, keyboard, mouse, finger, the robot, two tabs, settings, offline.`);
