// Descanso con la mascota: caricias, comida, idea y pelota. npm run test:descanso
const { _electron } = require('playwright-core');
const fs = require('fs'), assert = require('assert'), path = require('path');
const T = path.join(require('os').tmpdir(), 'flufli-descanso'), D = path.join(T, 'data');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.rmSync(T, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
  fs.writeFileSync(path.join(D, 'flufli.json'), JSON.stringify({ v: 3, coins: 50, bond: 62, theme: 'pastel', programId: 'mio-x', custom: [{ id: 'mio-x', name: 'X', study: 1, rest: 60, blocks: 2 }] }));
  const img = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '../build/icon.png')).toString('base64');
  fs.writeFileSync(path.join(D, 'notas.json'), JSON.stringify({ in: [{ ts: 1, from: 'Pelusa', read: false, text: '¡Ya queda menos!\nTe quiero mucho', img, paper: 0 }, { ts: 2, from: 'Pelusa', read: false, text: 'Y otra', img: null, paper: 2, gift: 'set-bosque' }], out: [], seen: [1, 2] }));
  const app = await _electron.launch({ args: ['--no-sandbox', '.'], env: { ...process.env, FLUFLI_DATA: D, FLUFLI_SPEED: '30' } }), errs = (global.errs = []);
  app.on('window', (p) => p.on('pageerror', (e) => errs.push(e.message)));
  const w = await app.firstWindow(); await w.waitForSelector('.prog');
  const np = app.waitForEvent('window'); await w.click('[data-do=start]'); const p = await np;
  const shot = (n) => p.screenshot({ path: path.join(T, n + '.png'), omitBackground: true }), saved = () => JSON.parse(fs.readFileSync(path.join(D, 'flufli.json')));
  await p.waitForSelector('svg'); assert.equal(await p.isVisible('#play'), false);
  await p.waitForSelector('.ringing', { timeout: 9000 }); await p.focus('#pet'); await p.keyboard.press('Enter');
  
  await p.waitForFunction(() => document.querySelector('#notice').textContent.includes('2 notas')); await p.waitForSelector('#play .mail', { timeout: 8000 });
  await p.evaluate(() => { document.querySelector('#notice').textContent = ''; }); await wait(50); await shot('1b-sobre');
  await p.click('[data-act=note]'); await p.waitForSelector('#letter:not([hidden])'); await wait(500); await shot('1c-nota'); assert.match(await p.textContent('#letter'), /queda menos/);
  await p.click('[data-act=note]'); await wait(400); assert.match(await p.textContent('#letter'), /Y otra/); await shot('1d-regalo'); assert(saved().owned.includes('alas')); await p.click('[data-act=wear]'); await wait(200); assert.equal(saved().worn.fur, 'pelo-musgo'); assert.equal(await p.isVisible('#letter'), false); assert.equal(await p.locator('#play .mail').count(), 0);
  const box = await p.locator('#pet').boundingBox();
  for (let i = 0; i < 24; i++) await p.mouse.move(box.x + 70 + (i % 2) * 50, box.y + 110 + (i % 5), { steps: 3 });
  await wait(250); await shot('2-caricias'); assert(saved().bond > 62); assert.equal(await p.locator('.mood-happy').count(), 1);
  await p.click('[data-act=snacks]'); await wait(100); await shot('3-comida');
  const before = saved().coins; await p.click('[data-act="eat:galleta"]'); await wait(800); await shot('4-come'); assert.equal(saved().coins, before - 5);
  assert.equal(await p.isDisabled('[data-act=snacks]'), true);
  await wait(1800); await p.click('[data-act=idea]'); await wait(100); await shot('5-idea'); await p.click('[data-act=did]'); await wait(300);
  await p.evaluate(() => { document.querySelector('#notice').textContent = ''; }); await wait(50);
  await p.click('[data-act=games]'); await p.click('[data-act=ball]');
  for (let i = 0; i < 7; i++) { await p.waitForFunction(() => document.querySelector('#ball').getBoundingClientRect().top > 170, null, { timeout: 5000 }); await p.evaluate(() => { const b = document.querySelector('#ball'), r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + 25 })); }); await wait(120); if (i === 5) await shot('6-pelota'); }
  assert.match(await p.textContent('#label'), /Toques: 7/);
  await p.waitForSelector('#ball', { state: 'hidden', timeout: 9000 }); await wait(300); await shot('7-record'); assert.equal(saved().ballBest, 7);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.getTitle() !== 'Flufli').show());
  await w.click('[data-tab=logros]'); await w.evaluate(() => document.querySelector('#toast').classList.remove('on')); await wait(300); await w.screenshot({ path: path.join(T, '8-amistad.png') });
  // al acabar el descanso todo desaparece
  await p.waitForFunction(() => document.querySelector('#clock').textContent === '¿Seguimos?', null, { timeout: 130000 }); assert.equal(await p.isVisible('#play'), false);
  await app.close(); assert.deepEqual(errs, []); console.log('TODO OK', saved().bond);
})().catch((e) => { console.error(global.errs, e); process.exit(1); });
