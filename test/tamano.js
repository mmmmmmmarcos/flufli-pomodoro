// Tamaño libre de la mascota: npm run test:tamano
const { _electron } = require('playwright-core');
const fs = require('fs'), assert = require('assert'), path = require('path');
const T = path.join(require('os').tmpdir(), 'flufli-tamano'), D = path.join(T, 'data');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.rmSync(T, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
  const { ACHIEVEMENTS } = require('../src/progress');
  fs.writeFileSync(path.join(D, 'flufli.json'), JSON.stringify({ v: 3, theme: 'pastel', petPos: { x: 200, y: 100 }, petSize: 1, unlocked: Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, '2026-12-01'])), worn: { head: null }, tasks: [{ id: 't1', text: 'Repasar el tema 3', done: null }] }));
  const app = await _electron.launch({ args: ['--no-sandbox', '.'], env: { ...process.env, FLUFLI_DATA: D } }), errs = [];
  app.on('window', (p) => p.on('pageerror', (e) => errs.push(e.message)));
  const w = await app.firstWindow(); await w.waitForSelector('.prog');
  const np = app.waitForEvent('window'); await w.click('[data-do=start]'); const p = await np; await p.waitForSelector('#pet svg'); await wait(500);
  const saved = () => JSON.parse(fs.readFileSync(path.join(D, 'flufli.json'))), shot = (n) => p.screenshot({ path: path.join(T, n + '.png'), omitBackground: true });
  const bounds = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.getTitle() === 'Flufli').getBounds());
  const cur = (x, y) => app.evaluate(({ screen }, c) => { screen.getCursorScreenPoint = () => c; }, { x, y });
  const foot = (b) => [b.x, b.y + b.height];
  let b = await bounds(); assert.deepEqual([b.width, b.height, ...foot(b)], [250, 330, 200, 456]); await shot('1-normal'); // posición guardada por versiones anteriores
  // tirador: más grande, y los pies no se mueven
  const grip = async (dx, dy) => { const i = await p.locator('#pet').boundingBox(); await p.mouse.move(i.x + i.width / 2, i.y + i.height / 2); await wait(250); const g = await p.locator('#grip').boundingBox(); await cur(500, 300); await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await p.mouse.down(); await wait(80); await cur(500 + dx, 300 + dy); await wait(150); await p.mouse.up(); await wait(300); };
  await grip(40, -30); b = await bounds(); const big = saved().petSize; assert(big > 1.1 && big < 1.3, String(big)); assert.deepEqual(foot(b), [200, 456]); assert.equal(b.width, Math.round(250 * big));
  await grip(-150, 120); b = await bounds(); const small = saved().petSize; assert(small < 0.65 && small >= 0.4, String(small)); assert.deepEqual(foot(b), [200, 456]); await wait(300); await shot('2-pequena');
  await grip(-900, 900); assert.equal(saved().petSize, 0.4); await wait(300); await shot('3-minima');
  // el reloj se sigue leyendo en pequeño
  assert(await p.evaluate(() => document.querySelector('#clock').getBoundingClientRect().height) >= 13);
  // Ctrl + rueda, y Ajustes
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.getTitle() !== 'Flufli').show());
  await p.evaluate(() => document.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, bubbles: true, cancelable: true }))); await wait(800); assert(saved().petSize > 0.4);
  await p.evaluate(() => document.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true }))); await wait(700); const same = saved().petSize; assert(same < 0.45);
  await w.click('[data-tab=ajustes]'); await w.evaluate(() => { const r = document.querySelector('#petSize'); r.value = 1.8; r.dispatchEvent(new Event('input', { bubbles: true })); }); await wait(300); assert.equal(saved().petSize, 1.8); b = await bounds(); assert.equal(b.width, 450); await wait(200); await shot('4-grande');
  await w.locator('#petSize').scrollIntoViewIfNeeded(); await w.screenshot({ path: path.join(T, '5-ajustes.png') });
  await app.close(); assert.deepEqual(errs, []); console.log('TODO OK', big, small);
})().catch((e) => { console.error(e); process.exit(1); });
