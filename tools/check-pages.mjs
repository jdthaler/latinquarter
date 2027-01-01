// check-pages.mjs: opens the site in Chromium, in every look and at phone,
// tablet and computer sizes, and fails on errors, sideways scrolling, buttons
// too small to tap, anything axe-core finds against WCAG 2.1 AA, a puzzle that
// can't be played through, settings that don't stick, or a page that doesn't
// open offline. `npm run setup` once, then `npm run pages`.
import fs from 'node:fs';
import path from 'node:path';
import { serve, browser, root } from './serve.mjs';
import { LOOKS, SETS } from '../js/looks.js';

const AXE = fs.readFileSync(path.join(root, 'tools/node_modules/axe-core/axe.min.js'), 'utf8');
const VIEWS = { phone: [390, 664], 'tall phone': [430, 932], 'small phone': [360, 640], 'phone on its side': [750, 340], tablet: [820, 1180], 'tablet on its side': [1180, 820], computer: [1440, 900], 'narrow window': [900, 700] };
setTimeout(() => { console.log('Gave up after 8 minutes: something hangs.'); process.exit(1); }, 480e3).unref();
const site = await serve(), b = await browser(), problems = [];
const bad = (where, what) => { problems.push(`${where}: ${what}`); };

async function page([width, height], look, set = 'pictures', hash = '', more = {}) {
  const phone = width < 800 || height < 500, cx = await b.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, reducedMotion: 'reduce', serviceWorkers: more.offline ? 'allow' : 'block' });
  const g = await cx.newPage(), where = `${look} ${set} ${width}×${height} ${hash}`;
  g.setDefaultTimeout(10000);
  g.on('pageerror', (e) => bad(where, e.message));
  g.on('console', (m) => { if (m.type() === 'error') bad(where, m.text()); });
  await g.addInitScript((s) => { if (!localStorage.latinquarter) localStorage.latinquarter = JSON.stringify({ met: true, settings: s }); }, { look, set });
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

for (const look of Object.keys(LOOKS)) for (const [name, view] of Object.entries(VIEWS)) {
  for (const hash of ['', '10-hard-check']) {
    const { g, where, done } = await page(view, look, 'pictures', hash);
    await fits(g, where, 35);
    if (name === 'phone' || name === 'computer') await axe(g, where);
    await g.click('#hint'); await g.waitForTimeout(20);
    if (!hash) {
      if (name === 'phone') {   // the day's puzzle and its buttons on one screen
        const end = await g.evaluate(() => document.querySelector('#hint').getBoundingClientRect().bottom);
        if (end > view[1]) bad(where, `the buttons end at ${Math.round(end)}px of ${view[1]}`);
      }
      await g.click('#open-settings'); await fits(g, `${where} settings`, 40, '#settings'); if (name === 'phone') await axe(g, `${where} settings`);
      await g.click('#settings [data-close]');
      await g.click('#open-help'); await fits(g, `${where} help`, 40, '#help'); if (name === 'phone') await axe(g, `${where} help`);
    }
    await done();
  }
  const { g, where, done } = await page(view, look, 'pictures', '', { page: 'maths/' });
  await fits(g, `${where} maths`, 30); if (name === 'phone') await axe(g, `${where} maths`);
  await g.click('#order'); await g.click('[data-id="D5"]');
  await done();
}

// play to the end, by hints, in each set of symbols; then see what it was hiding
for (const [set, hash] of [['pictures', ''], ['numbers', '5-easy-a'], ['shapes', '8-hard-b']]) {
  const { g, where, done } = await page(VIEWS.phone, 'glass', set, hash);
  for (let k = 0; k < 400 && await g.isVisible('#hint'); k++) await g.click('#hint');
  if (!await g.isVisible('#reveal')) bad(where, 'following the hints didn’t finish it');
  await g.click('#open'); await g.waitForTimeout(50);
  if (!/This is/.test(await g.textContent('#reveal-group'))) bad(where, 'nothing was revealed');
  if (await g.locator('#petals .lit').count() !== (hash ? +hash.split('-')[0] : 7) && hash) bad(where, 'the rose window isn’t all lit');
  await axe(g, `${where} solved`);
  await g.reload(); if (!await g.isVisible('#reveal')) bad(where, 'a solved puzzle was forgotten');
  await done();
}

// by keyboard, with undo, notes and a broken rule
{
  const { g, where, done } = await page(VIEWS.computer, 'plaques', 'numbers', '6-easy-keys');
  const at = (i) => g.getAttribute(`#board button:nth-child(${i + 1})`, 'aria-label');
  const empty = await g.evaluate(() => [...document.querySelectorAll('#board .cell')].findIndex((c) => c.classList.contains('empty')));
  await g.locator('#board .cell').nth(empty).click();
  await g.keyboard.press('n'); await g.keyboard.press('1'); await g.keyboard.press('2');
  if (!/could be 1 or 2/.test(await at(empty))) bad(where, `notes: ${await at(empty)}`);
  await g.keyboard.press('n'); await g.keyboard.press('3');
  if (!/, 3/.test(await at(empty))) bad(where, `placing: ${await at(empty)}`);
  await g.keyboard.press('z'); if (!/could be 1 or 2/.test(await at(empty))) bad(where, `undo: ${await at(empty)}`);
  // the same number twice in a row
  const same = await g.evaluate((i) => { const n = 6, c = [...document.querySelectorAll('#board .cell')]; for (let k = 0; k < n; k++) { const o = c[Math.floor(i / n) * n + k]; if (o.classList.contains('given')) return /, (\d+)/.exec(o.ariaLabel.split('column')[1])[1]; } return null; }, empty);
  if (same) { await g.keyboard.press(same); if (!await g.locator('#board .bad').count()) bad(where, 'a repeat wasn’t pointed out'); }
  // settings apply at once and are kept
  await g.click('#open-settings'); await g.click('#looks [data-value="metro"]'); await g.click('#sets [data-value="shapes"]');
  if (await g.getAttribute('html', 'data-look') !== 'metro') bad(where, 'the look didn’t change');
  await g.reload(); if (await g.getAttribute('html', 'data-look') !== 'metro') bad(where, 'the look was forgotten');
  await g.click('#open-settings'); await g.click('#restore'); await g.click('#restore');
  if (await g.getAttribute('html', 'data-look') !== 'plaques') bad(where, 'the defaults weren’t restored');
  await done();
}

// offline, after one visit
{
  const { g, where, done } = await page(VIEWS.phone, 'cafe', 'pictures', '', { offline: true });
  await g.evaluate(() => navigator.serviceWorker.ready.then(() => true)); await g.waitForTimeout(300);
  await g.context().setOffline(true);
  await g.goto(`${site.url}?sw#9-medium-offline`); await g.waitForSelector('#board .cell');
  if (await g.locator('#board .cell').count() !== 81) bad(where, 'didn’t open offline');
  await g.goto(`${site.url}maths/`); await g.waitForSelector('#table .cell');
  await done();
}

await b.close(); site.close();
if (problems.length) { console.log([...new Set(problems)].join('\n')); console.log(`\n${new Set(problems).size} problems`); process.exit(1); }
console.log(`All well: ${Object.keys(LOOKS).length} looks at ${Object.keys(VIEWS).length} sizes, ${Object.keys(SETS).length} sets played through, keyboard, settings, offline.`);
