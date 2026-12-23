// Recorre la app entera con el reloj acelerado: npm run test:app (en Linux, con xvfb-run -a)
const { _electron } = require('playwright-core');
const fs = require('fs'), assert = require('assert');
const path = require('path');
const T = path.join(require('os').tmpdir(), 'flufli-e2e'), D = path.join(T, 'data');
const FOTO = path.join(__dirname, '../build/icon.png'), AUDIO = path.join(T, 'a.wav');
function wav() { // 0,3 s de tono
  const n = 2400, b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  for (let i = 0; i < n; i++) b[44 + i] = 128 + 60 * Math.sin(i / 3);
  return b;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(AUDIO, wav());
  const h = {}; for (let i = 1; i < 22; i++) if (i % 6) h[`2026-12-${String(i).padStart(2, '0')}`] = ((i * 47) % 290) * 60000;
  fs.writeFileSync(D + '/flufli.json', JSON.stringify({ v: 3, unlocked: Object.fromEntries(require('../src/progress').ACHIEVEMENTS.map((a) => [a.id, '2026-12-01'])), coins: 640, history: h, theme: 'pastel' }));
  const app = await _electron.launch({ args: ['--no-sandbox', '.'], env: { ...process.env, FLUFLI_DATA: D, FLUFLI_SPEED: '300', TZ: 'Europe/Madrid' } });
  const errs = [];
  const watch = (p) => { p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); };
  app.on('window', watch);
  const w = await app.firstWindow(); watch(w);
  await w.waitForSelector('.prog');
  const shot = (n, p = w) => p.screenshot({ path: path.join(T, n + '.png'), omitBackground: true });
  const saved = () => JSON.parse(fs.readFileSync(D + '/flufli.json'));
  await wait(400); await shot('1-programas');
  await w.click('[data-tab=calendario]'); await shot('2-calendario');
  await w.click('[data-tab=tienda]');
  const shop = async (k) => { await w.click(`[data-kind=${k}]`); await wait(60); };
  await shot('3a-conjuntos');
  for (const [k, i] of [['head', 'gorrolana'], ['neck', 'bufanda']]) { await shop(k); await w.click(`[data-item=${i}]`); await w.click('[data-do=buy]'); await wait(150); }
  assert.equal(saved().coins, 440);
  await shop('head'); await w.click('[data-item=corona]'); await wait(200); await shot('3-tienda'); assert(await w.isDisabled('[data-do=buy]'));
  for (const k of ['bg', 'look', 'fur', 'eyes', 'back']) { await shop(k); await w.evaluate(() => document.querySelector('#toast').classList.remove('on')); await wait(250); await shot('3-' + k); }
  await shop('bg'); await w.click('[data-item=liso-rosa]'); await shop('look'); await w.click('[data-item=sonrisa]'); await wait(150);
  assert.equal(saved().worn.bg, 'liso-rosa'); assert.equal(saved().worn.look, 'sonrisa'); assert.equal(saved().coins, 440); await shot('3b-liso');
  await shop('sets'); for (const id of await w.$$eval('[data-setid]', (b) => b.map((x) => x.dataset.setid))) { await w.click(`[data-setid=${id}]`); await wait(120); await w.locator('#room').screenshot({ path: path.join(T, id + '.png') }); assert(await w.isDisabled('[data-do=buy]')); }
  await w.click('[data-tab=ajustes]');
  await w.fill('#petName', 'Pelusa'); await w.keyboard.press('Enter');
  let fc = w.waitForEvent('filechooser'); await w.click('[data-pick=photo]'); await (await fc).setFiles(FOTO);
  await w.waitForSelector('#crop[open]'); await wait(200); await shot('4-recorte'); await w.click('#cropOk'); await wait(300);
  fc = w.waitForEvent('filechooser'); await w.click('[data-pick=sound]'); await (await fc).setFiles(AUDIO); await wait(900);
  assert.equal(saved().bellStudy, 'propio'); assert(saved().face.startsWith('data:image/webp')); assert.equal(saved().worn.look, 'foto'); assert.equal(saved().name, 'Pelusa');
  await w.click('[data-v=oscuro]'); await wait(300); await shot('5-ajustes-oscuro');
  await w.click('[data-tab=programas]');
  await w.fill('[name=name]', 'Prueba <b>'); await w.fill('[name=study]', '10'); await w.fill('[name=rest]', '5'); await w.fill('[name=blocks]', '2');
  await w.click('#newProg button'); await wait(300); await shot('6-programas-oscuro');

  const visible = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map((x) => [x.getTitle(), x.isVisible(), x.getBounds(), x.isAlwaysOnTop()]));
  let np = app.waitForEvent('window'); await w.click('[data-do=start]'); const p = await np; await p.waitForSelector('svg'); await wait(700);
  console.log('sesión', JSON.stringify(await visible()));
  console.log('área', JSON.stringify(await app.evaluate(({ screen }) => screen.getPrimaryDisplay().workArea)));
  await shot('7-estudio', p);
  await p.waitForSelector('.ringing', { timeout: 9000 }); await shot('8-timbre', p); assert(await p.isVisible('#swap'));
  assert.equal(await p.textContent('#clock'), '¡A descansar!');
  await p.focus('#pet'); await p.keyboard.press('Enter'); await wait(300); await shot('9-descanso', p);
  await p.waitForFunction(() => document.querySelector('#clock').textContent === '¿Seguimos?'); await p.focus('#pet'); await p.keyboard.press('Enter');
  await p.waitForFunction(() => document.querySelector('#clock').textContent.includes('Completado')); await shot('10-fin', p);
  // arrastre: se simula la posición del cursor y se comprueba que se mueve, se recuerda y no cuenta como clic
  const cur = (x, y) => app.evaluate(({ screen }, c) => { screen.getCursorScreenPoint = () => c; }, { x, y });
  const box = await p.locator('#pet').boundingBox();
  const drag = async (dx, dy) => { await cur(100, 600); await p.mouse.move(box.x + 95, box.y + 130); await p.mouse.down(); await wait(60); await cur(100 + dx, 600 + dy); await wait(150); await p.mouse.up(); await wait(150); return saved().petPos; };
  const wa = await app.evaluate(({ screen }) => screen.getPrimaryDisplay().workArea);
  const b0 = wa.y + wa.height - 200; // se guarda la altura de los pies
  assert.deepEqual(await drag(300, -200), { x: wa.x + 300, b: b0 });
  assert.deepEqual(await drag(5000, 0), { x: wa.x + wa.width - 250, b: b0 }); // no se puede perder fuera de la pantalla
  assert.equal(await p.textContent('#clock'), '¡Completado!');
  await p.mouse.move(box.x + 95, box.y + 130); await p.mouse.down(); await p.mouse.up(); await wait(700);
  console.log('fin', JSON.stringify(await visible())); await shot('11-resumen');
  const s = saved(); assert.equal(s.coins, 440 + 20 + 4 + 0);
  await w.click('[data-tab=ajustes]'); await w.click('[data-v=auto]'); await wait(200);
  console.log(await w.textContent('.set:last-child .hint'));
  // terminar a medias, y reabrir otra sesión
  np = app.waitForEvent('window'); await w.click('[data-do=start]'); const p2 = await np; await p2.waitForSelector('svg'); await wait(500);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.getTitle() !== 'Flufli').show());
  await w.click('[data-do=pause]'); await wait(200); const a = await w.textContent('#status'); await wait(900); assert.equal(await w.textContent('#status'), a); console.log(a);
  await w.click('[data-do=stop]'); await wait(400); console.log(JSON.stringify(await visible()));
  await app.close(); assert.deepEqual(errs, []); console.log('TODO OK');
})().catch((e) => { console.error(e); process.exit(1); });
