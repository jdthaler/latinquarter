// check-pages.mjs: opens the site in Chromium, in light and dark and at phone,
// tablet and computer sizes, and fails on errors, sideways scrolling, buttons
// too small to tap, anything axe-core finds against WCAG 2.1 AA, a puzzle that
// can't be played through by tapping, dragging or typing, a New game panel or
// settings that don't work, or a page that doesn't open offline. `npm run setup` once, then `npm run pages`.
import fs from 'node:fs';
import path from 'node:path';
import { serve, browser, root } from './serve.mjs';

const AXE = fs.readFileSync(path.join(root, 'tools/node_modules/axe-core/axe.min.js'), 'utf8');
const VIEWS = { phone: [390, 664], 'tall phone': [430, 932], 'small phone': [360, 640], 'phone on its side': [750, 340], tablet: [820, 1180], 'tablet on its side': [1180, 820], computer: [1440, 900], laptop: [1440, 740], 'narrow window': [900, 700], 'large tablet': [1024, 1366] };
setTimeout(() => { console.log('Gave up after 8 minutes: something hangs.'); process.exit(1); }, 480e3).unref();
const site = await serve(), b = await browser(), problems = [];
const bad = (where, what) => { problems.push(`${where}: ${what}`); };

async function page([width, height], mode, hash = '', more = {}) {
  const phone = width < 800 || height < 500, cx = await b.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, reducedMotion: 'reduce', serviceWorkers: more.offline ? 'allow' : 'block' });
  const g = await cx.newPage(), where = `${mode} ${width}×${height} ${hash}`;
  g.setDefaultTimeout(10000);
  g.on('pageerror', (e) => bad(where, e.message));
  g.on('console', (m) => { if (m.type() === 'error') bad(where, m.text()); });
  await g.addInitScript((s) => { if (!localStorage.latinquarter) localStorage.latinquarter = JSON.stringify({ met: true, settings: s }); }, { mode, speed: 'once', ...more.settings });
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
  const small = await g.evaluate(([s, inside]) => [...document.querySelectorAll(`${inside} button, ${inside} .back`)].filter((e) => e.checkVisibility() && !e.closest('#board') && !e.classList.contains('link')).map((e) => [e.id || e.textContent.trim() || e.ariaLabel, e.getBoundingClientRect()]).filter(([, r]) => r.width && Math.min(r.width, r.height) < s).map(([n, r]) => `${n} ${Math.round(r.width)}×${Math.round(r.height)}`), [size, inside]);
  if (small.length) bad(where, `small buttons: ${small.join(', ')}`);
}

for (const mode of ['light', 'dark']) for (const [name, view] of Object.entries(VIEWS)) {
  for (const hash of ['7-medium-check', '12-hard-check']) {
    const { g, where, done } = await page(view, mode, hash);
    await fits(g, where, 35);
    // the same on every screen: the name in the middle, two buttons on each side, and the controls in one order
    const odd = await g.evaluate(() => {
      const at = (s) => document.querySelector(s).getBoundingClientRect(), sign = at('.sign'), round = [...document.querySelectorAll('.bar button')].map((b) => b.getBoundingClientRect()), frame = at('#frame'), rows = ['#keys', '#history', '#tools'].map(at), out = [];
      const ids = [...document.querySelectorAll('.bar button')].map((b) => b.id).join(), off = (sign.left + sign.right) / 2 - innerWidth / 2;
      if (Math.abs(off) > 2 || sign.top > 24) out.push(`the name is ${Math.round(off)}px off the middle, at ${Math.round(sign.top)}`);
      if (ids !== 'open-help,open-settings,open-new,open-stats') out.push(`the buttons are ${ids}`);
      if (round.some((r, i) => r.top !== round[0].top || (i && r.left < round[i - 1].right))) out.push('the buttons aren’t in a row');
      if (round[0].left > 24 || round[1].right > sign.left || round[2].left < sign.right || innerWidth - round[3].right > 24) out.push('the buttons aren’t on each side of the name');
      if (frame.top < Math.max(sign.bottom, round[0].bottom) - 1) out.push('the grid runs under the top row');
      if (!document.querySelector('#keys #erase') || document.querySelectorAll('#tools button').length !== 3) out.push('the buttons aren’t where they belong');
      if (rows.some((r, i) => i && r.top < rows[i - 1].bottom - 8)) out.push('the controls are out of order');
      const beside = rows[0].left >= frame.right, wide = innerWidth >= innerHeight;
      if (beside !== wide) out.push(wide ? 'the controls aren’t beside the grid' : 'the controls aren’t under the grid');
      return out;
    });
    for (const o of odd) bad(where, o);
    if (await g.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.sign h1')); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1; })) bad(where, 'the title takes two lines');
    if (name === 'phone' || name === 'computer') await axe(g, where);
    await g.click('#hint'); await g.waitForTimeout(20);
    if (view[0] >= 820) {   // room enough: nothing to scroll for, and no small squares
      const over = await g.evaluate(() => Math.max(document.querySelector('#frame').getBoundingClientRect().bottom, document.querySelector('#msg').getBoundingClientRect().bottom) + scrollY - innerHeight), square = await g.evaluate(() => document.querySelector('#board .cell').getBoundingClientRect().width);
      if (over > 0) bad(where, `the page is ${Math.round(over)}px too tall`);
      if (square < 26) bad(where, `squares of ${Math.round(square)}px`);
    }
    if (hash[0] === '7') {
      if (name === 'phone') {   // the puzzle and its buttons on one screen
        const end = await g.evaluate(() => document.querySelector('#hint').getBoundingClientRect().bottom);
        if (end > view[1]) bad(where, `the buttons end at ${Math.round(end)}px of ${view[1]}`);
        const said = await g.evaluate(() => document.querySelector('#msg').getBoundingClientRect().bottom);
        if (said > view[1] + 1) bad(where, `the hint’s words end at ${Math.round(said)}px of ${view[1]}`);
      }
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
  await g.click('#order'); await g.click('[data-id="D5"]');
  await done();
}

// play to the end, by hints; then see what it was hiding
for (const [mode, hash] of [['light', ''], ['dark', '11-easy-a'], ['light', '12-hard-b']]) {
  const { g, where, done } = await page(VIEWS.phone, mode, hash);
  for (let k = 0; k < 600 && await g.isVisible('#hint'); k++) await g.click('#hint');
  if (!await g.isVisible('#reveal')) bad(where, 'following the hints didn’t finish it');
  await g.click('#open'); await g.waitForTimeout(50);
  // in order: the first row and the first column are 1, 2, 3 and so on
  const { top, left, keys } = await g.evaluate(() => {
    const cells = [...document.querySelectorAll('#board .cell')].map((c) => ({ name: c.ariaLabel.split(', ')[2], r: c.getBoundingClientRect() })), x = Math.min(...cells.map((c) => c.r.left)), y = Math.min(...cells.map((c) => c.r.top));
    return { top: cells.filter((c) => c.r.top < y + 2).sort((a, b) => a.r.left - b.r.left).map((c) => c.name).join(), left: cells.filter((c) => c.r.left < x + 2).sort((a, b) => a.r.top - b.r.top).map((c) => c.name).join(), keys: [...document.querySelectorAll('#keys [data-v]')].map((k) => k.ariaLabel.split(',')[0]).join() };
  });
  if (top !== keys || left !== keys) bad(where, `in order, the first row is ${top} and the first column ${left}`);
  if (await g.locator('.edge').count()) bad(where, 'names before the pattern is shown');
  if (!/This is/.test(await g.textContent('#reveal-group'))) bad(where, 'nothing was revealed');
  await g.click('#open'); await g.waitForTimeout(50);
  const size = await g.locator('#keys [data-v]').count();
  for (const side of ['columns', 'rows']) if (await g.locator(`.edge-${side} span`).count() !== size) bad(where, `the ${side} have no names`);
  if (await g.locator('.edge-columns span').first().textContent() !== 'I') bad(where, 'the identity isn’t I');
  if (!/A new one! You have found 1 of 22/.test(await g.textContent('#reveal-found'))) bad(where, `found: ${await g.textContent('#reveal-found')}`);
  await g.click('#open-stats'); if (await g.locator('#found button').count() !== 1 || await g.locator('#found i').count() !== 21) bad(where, 'the group found isn’t in the collection');
  await g.click('#found button'); if ((await g.textContent('#found-about')).length < 40) bad(where, 'a group found says nothing'); await g.click('#stats [data-close]');
  await axe(g, `${where} solved`);
  await g.reload(); if (!await g.isVisible('#reveal')) bad(where, 'a solved puzzle was forgotten');
  await g.click('#open'); await g.click('#undo-all'); await g.waitForTimeout(50);
  if (await g.isVisible('#reveal') || !await g.isVisible('#keys') || await g.locator('#board .mine').count()) bad(where, 'undo all didn’t start a solved one again');
  await g.click('#redo-all'); if (!await g.isVisible('#reveal')) bad(where, 'redo all didn’t solve it again');
  await done();
}

// by keyboard, with undo and a broken rule
{
  const { g, where, done } = await page(VIEWS.computer, 'light', '6-easy-keys');
  const at = (i) => g.getAttribute(`#board button:nth-child(${i + 1})`, 'aria-label');
  const empty = await g.evaluate(() => [...document.querySelectorAll('#board .cell')].findIndex((c) => c.classList.contains('empty')));
  await g.locator('#board .cell').nth(empty).click();
  await g.keyboard.press('2'); await g.keyboard.press('3');
  if (!/, 3/.test(await at(empty))) bad(where, `placing: ${await at(empty)}`);
  await g.keyboard.press('z'); if (!/, 2/.test(await at(empty))) bad(where, `undo: ${await at(empty)}`);
  await g.keyboard.press('y'); if (!/, 3/.test(await at(empty))) bad(where, `redo: ${await at(empty)}`);
  await g.click('#undo'); if (!/, 2/.test(await at(empty)) || !await g.isEnabled('#redo')) bad(where, 'the Undo button didn’t work');
  await g.click('#redo'); if (!/, 3/.test(await at(empty)) || await g.isEnabled('#redo')) bad(where, 'the Redo button didn’t work');
  await g.keyboard.press('Control+z'); await g.keyboard.press('1'); if (await g.isEnabled('#redo')) bad(where, 'a new move left something to redo');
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
  await g.keyboard.press('z'); await g.locator('#board .cell').nth(empty).click();
  // the same number twice in a row
  const same = await g.evaluate((i) => { const n = 6, c = [...document.querySelectorAll('#board .cell')]; for (let k = 0; k < n; k++) { const o = c[Math.floor(i / n) * n + k]; if (o.classList.contains('given')) return /, (\d+)/.exec(o.ariaLabel.split('column')[1])[1]; } return null; }, empty);
  if (same) { await g.keyboard.press(same); if (!await g.locator('#board .bad').count()) bad(where, 'a repeat wasn’t pointed out'); }
  // after a symbol is clicked in, the arrows carry on from that square
  await g.keyboard.press('Escape'); await g.locator('#board .cell').nth(empty).click(); await g.locator('#keys button').nth(3).click();
  if (await g.locator('#board .selected').count()) bad(where, 'a square is still picked after a click');
  await g.keyboard.press(empty % 6 < 5 ? 'ArrowRight' : 'ArrowLeft');
  if (await g.locator('#board .selected').getAttribute('data-i').catch(() => '') !== String(empty % 6 < 5 ? empty + 1 : empty - 1)) bad(where, 'the arrows didn’t carry on after a click');
  // the magnifying glass: what Settings says is pointed out, or nothing
  await g.keyboard.press('Escape'); if (same) {
    await g.locator('#board .cell').nth(empty).click(); await g.keyboard.press(same); const seen = () => g.locator('#board .bad').count();
    if (!await seen()) { await g.keyboard.press(same); }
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
  await g.click('#hint'); await g.click('#open-settings'); await g.click('#hints [data-value="false"]'); await g.click('#settings [data-close]');
  if (await g.isVisible('#hint') || await g.locator('#rects rect, #board .line').count()) bad(where, 'the hint is still there');
  await g.keyboard.press('h'); if (await g.locator('#rects rect, #board .line').count()) bad(where, 'H still gives a hint');
  await g.click('#open-settings'); await g.click('#restore'); await g.click('#restore');
  if (!await g.evaluate(() => !document.querySelector('#hint').hidden)) bad(where, 'the Hint button didn’t come back');
  if (await wall() !== light) bad(where, 'the defaults weren’t restored');
  await done();
}

// with a mouse and with a finger: a square first, a symbol first, dragging, and letting go
for (const view of ['computer', 'phone']) {
  const { g, where, done } = await page(VIEWS[view], 'light', '6-easy-hands'), touch = view === 'phone';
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
  const drag = async (v, to) => {
    const k = await g.locator('#keys button').nth(v - 1).boundingBox(), x = k.x + k.width / 2, y = k.y + k.height / 2;
    if (!touch) { await g.mouse.move(x, y); await g.mouse.down(); await g.mouse.move(x, y - 20); await g.mouse.move(to.x, to.y, { steps: 4 }); if (!await g.locator('.drag').count()) bad(where, 'nothing was dragged'); await g.mouse.up(); return; }
    const t = await g.context().newCDPSession(g), lift = Math.max(34, (await g.locator('#board .cell').first().boundingBox()).width * 0.75);
    await t.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (const s of [0.1, 0.5, 1]) await t.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (to.x - x) * s, y: y + (to.y + lift - y) * s }] });
    if (!await g.locator('.drag').count()) bad(where, 'nothing was dragged');
    await t.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const middle = async (i) => { const r = await g.locator('#board .cell').nth(i).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  await drag(5, await middle(c)); await is(c, 5, 'dragging'); await none('dragging');
  await drag(5, await middle(c)); await is(c, 5, 'dragging the same again');
  const before = await label(given); await drag(6, await middle(given)); if (await label(given) !== before) bad(where, 'a given was covered');
  await drag(6, { x: 3, y: 3 }); await none('dropping it nowhere'); if (await g.locator('.drag').count()) bad(where, 'a dragged symbol was left behind');
  // (Chromium's pretend finger loses the first tap after a drag, on any page)
  if (touch) await off();
  // the New game panel: the current size is chosen, Start begins, and the old one can be gone back to
  await press(g.locator('#open-new'));
  if (await g.locator('#sizes [aria-pressed="true"]').getAttribute('data-n') !== '6') bad(where, 'New game doesn’t start from the current size');
  await press(g.locator('#sizes [data-n="3"]')); await press(g.locator('#levels [data-level="hard"]')); await press(g.locator('#start'));
  if (await g.locator('#board .cell').count() !== 9 ) bad(where, 'Start didn’t begin a 3×3');
  await press(g.locator('#open-stats')); if (!/3 × 3.*Hard.*0 of/s.test(await g.textContent('#facts'))) bad(where, `stats: ${await g.textContent('#facts')}`); await press(g.locator('#stats [data-close]'));
  await g.reload(); if (await g.locator('#board .cell').count() !== 9) bad(where, 'the puzzle was forgotten');
  await press(g.locator('#open-new')); await press(g.locator('#going button').first());
  if (await g.locator('#board .cell').count() !== 36) bad(where, 'didn’t go back to the unfinished one');
  await is(c, 5, 'going back');
  await press(g.locator('#open-help')); await press(g.locator('#help a[href$="maths/"]')); await g.waitForSelector('#table .cell');
  if (await g.textContent('h1') !== 'Les mathématiques') bad(where, 'Les mathématiques didn’t open from How to play');
  await done();
}

// the robot: fills in by its rules, takes back with the move, explains itself, and stops when told
{
  const { g, where, done } = await page(VIEWS.phone, 'light', '7-medium-z');
  const auto = () => g.locator('#board .auto').count(), mine = () => g.locator('#board .mine').count(), labels = () => g.evaluate(() => [...document.querySelectorAll('#board .cell')].map((c) => c.ariaLabel).join());
  const rule = async (...ids) => { await g.click('#open-settings'); for (const id of ids) await g.click(`#rules [data-rule="${id}"]`); await g.click('#settings [data-close]'); };
  await g.click('#robot'); const some = await auto(), start = await labels();
  if (await g.locator('#board [data-mark="robot"] .mark').count() !== some || await g.locator('#board .auto .mark').count() !== some) bad(where, 'the robot’s numbers aren’t marked');
  if (!some || await mine()) bad(where, `the robot filled ${some}, the player ${await mine()}`);
  await g.locator('#board .auto').first().click(); if (!/^The robot: /.test(await g.textContent('#msg')) || !await g.locator('#board .line').count()) bad(where, 'the robot didn’t say why');
  const text = await g.locator('#board .auto').first().getAttribute('aria-label'); await g.click('#erase'); if (await g.locator('#board .auto').first().getAttribute('aria-label') !== text) bad(where, 'a square of the robot’s was erased');
  const marks = () => g.evaluate(() => [...document.querySelectorAll('#board .mark')].filter((m) => m.checkVisibility()).length), set = async (v) => { await g.click('#open-settings'); await g.click(`#marks [data-value="${v}"]`); await g.click('#settings [data-close]'); };
  const shown = await marks(); await set(false); const hidden = await marks(); await g.reload(); if (!shown || hidden || await marks()) bad(where, `marks: ${shown}, then ${hidden} when hidden, then ${await marks()}`); await set(true); if (await marks() !== shown) bad(where, 'the marks didn’t come back');
  await g.keyboard.press('Escape'); await axe(g, where);
  await g.click('#hint'); await g.click('#hint'); const more = await auto();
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
  await rule('only', 'place', 'corner'); await g.click('#robot');
  if (!/^Solved with the robot!$/.test(await g.textContent('#reveal-title'))) bad(where, `with all its rules: ${await g.textContent('#reveal-title')}`);
  await g.click('#undo'); if (await g.isVisible('#reveal') || await g.getAttribute('#robot', 'aria-pressed') !== 'false' || await labels() === now) bad(where, 'undo didn’t take back what the robot solved');
  await g.click('#robot'); await g.evaluate(() => { location.hash = '8-easy-next'; }); await g.waitForTimeout(50);
  if (await g.isVisible('#reveal') || await auto() || await g.getAttribute('#robot', 'aria-pressed') !== 'false') bad(where, 'a new puzzle started with the robot on');
  await done();
}

// the robot's pace: one number at a time, which a move, undo or the button can interrupt
{
  const { g, where, done } = await page(VIEWS.computer, 'dark', '7-medium-z', { settings: { speed: 'slow', rules: ['only', 'place', 'corner'] } }), auto = () => g.locator('#board .auto').count();
  const pace = async (v) => { await g.click('#open-settings'); await g.click(`#speed [data-value="${v}"]`); await g.click('#settings [data-close]'); };
  await g.click('#robot'); if (await auto()) bad(where, 'the slow robot started at once'); await g.waitForTimeout(1500);
  const some = await auto(); if (some < 1 || some > 4) bad(where, `after a second and a half the slow robot had ${some}`);
  await g.click('#robot'); await g.waitForTimeout(900); if (await auto() || await g.locator('#board .mine').count() !== some) bad(where, 'the robot went on after it was turned off'); await g.click('#undo');
  await pace('fast'); await g.click('#robot'); await g.waitForSelector('#reveal:not([hidden])', { timeout: 5000 }).catch(() => bad(where, 'the fast robot didn’t finish'));
  await g.click('#undo'); if (await g.isVisible('#reveal') || await auto() || await g.locator('#board .mine').count()) bad(where, 'undo didn’t take back what the fast robot did');
  await pace('once'); await g.click('#robot'); if (!await g.isVisible('#reveal')) bad(where, 'at once wasn’t'); await done();
}

// the site open twice: neither tab loses what the other did
{
  const { g, where, done } = await page(VIEWS.computer, 'light', '6-easy-one'), h = await g.context().newPage(), count = (p) => p.locator('#board .mine').count();
  await h.goto(`${site.url}#7-easy-two`);
  for (let k = 0; k < 6; k++) await g.click('#hint');
  for (let k = 0; k < 4; k++) await h.click('#hint');
  await h.click('#open-settings'); await h.click('#mode [data-value="dark"]'); await h.click('#settings [data-close]'); await g.waitForTimeout(100);
  if (await g.getAttribute('html', 'data-mode') !== 'dark') bad(where, 'the other tab stayed light');
  await g.click('#hint'); await g.click('#hint');
  await g.reload(); await h.reload();
  if (await count(g) !== 4 || await count(h) !== 2) bad(where, `two tabs: ${await count(g)} and ${await count(h)} moves left of 4 and 2`);
  if (await h.getAttribute('html', 'data-mode') !== 'dark') bad(where, 'a move in one tab undid what was chosen in the other');
  // and both on the same puzzle
  await h.goto(`${site.url}404.html`); await h.goto(`${site.url}#6-easy-one`); await h.click('#hint'); await h.click('#hint'); await g.waitForTimeout(100);
  if (await count(g) !== 5) bad(where, 'the same puzzle in two tabs fell out of step');
  await g.click('#undo'); await h.waitForTimeout(100); if (await count(h) !== 4) bad(where, 'undo in one tab didn’t reach the other');
  // marks: a symbol that only the corner rule forbids is marked only when Settings says so
  await g.evaluate(() => { location.hash = '6-easy-marks'; }); await g.click('#open-settings');
  if (await g.locator('#mistakes [aria-pressed="true"]').getAttribute('data-value') !== 'repeats') bad(where, 'repeats aren’t what is marked at first');
  await g.click('#settings [data-close]');
  const marks = async () => { let found = 0; for (const c of await g.locator('#board .empty').all()) { const i = await c.getAttribute('data-i'); for (const v of ['1', '2', '3', '4', '5', '6']) { await g.locator(`#board [data-i="${i}"]`).click(); await g.keyboard.press(v); found += await g.locator('#board .bad').count() > 0; await g.keyboard.press('z'); await g.keyboard.press('Escape'); } break; } return found; };
  const few = await marks(); await g.click('#open-settings'); await g.click('#mistakes [data-value="both"]'); await g.click('#settings [data-close]');
  if (await marks() < few) bad(where, 'both rules mark less than repeats alone');
  await done();
}

// offline, after one visit
{
  const { g, where, done } = await page(VIEWS.phone, 'light', '', { offline: true });
  await g.evaluate(() => navigator.serviceWorker.ready.then(() => true)); await g.waitForTimeout(300);
  await g.context().setOffline(true);
  await g.goto(`${site.url}?sw#9-medium-offline`); await g.waitForSelector('#board .cell');
  if (await g.locator('#board .cell').count() !== 81) bad(where, 'didn’t open offline');
  await g.goto(`${site.url}maths/`); await g.waitForSelector('#table .cell');
  await done();
}

await b.close(); site.close();
if (problems.length) { console.log([...new Set(problems)].join('\n')); console.log(`\n${new Set(problems).size} problems`); process.exit(1); }
console.log(`All well: light and dark at ${Object.keys(VIEWS).length} sizes, played through, keyboard, mouse, finger, the robot, two tabs, settings, offline.`);
