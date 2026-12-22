// Ambiente, tareas y copias en la app real: npm run test:extras
const { _electron } = require('playwright-core');
const fs = require('fs'), assert = require('assert'), path = require('path');
const T = path.join(require('os').tmpdir(), 'flufli-extras'), D = path.join(T, 'data'), COPY = path.join(T, 'mi copia.flufli');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.rmSync(T, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
  const { ACHIEVEMENTS } = require('../src/progress');
  fs.writeFileSync(path.join(D, 'flufli.json'), JSON.stringify({ v: 3, coins: 9000, theme: 'pastel', history: { '2026-12-01': 3600000 }, unlocked: Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, '2026-12-01'])) }));
  const app = await _electron.launch({ args: ['--no-sandbox', '.'], env: { ...process.env, FLUFLI_DATA: D, FLUFLI_COPY: COPY } }), errs = [];
  app.on('window', (p) => p.on('pageerror', (e) => errs.push(e.message)));
  const w = await app.firstWindow(); await w.waitForSelector('.prog');
  const saved = () => JSON.parse(fs.readFileSync(path.join(D, 'flufli.json'))), shot = (n, p = w) => p.screenshot({ path: path.join(T, n + '.png'), omitBackground: true });
  // cada ambiente suena, y ninguno satura
  for (const id of ['lluvia', 'chimenea', 'bosque', 'olas', 'noche', 'marron']) {
    const r = await w.evaluate(async (k) => {
      Ambient.set(k, 1); const a = Ambient.probe(), b = new Float32Array(a.fftSize); let peak = 0, sum = 0, n = 0;
      await new Promise((x) => setTimeout(x, 2200));
      for (let i = 0; i < 4; i++) { await new Promise((x) => setTimeout(x, 700)); a.getFloatTimeDomainData(b); for (const v of b) { peak = Math.max(peak, Math.abs(v)); sum += v * v; n++; } }
      return { peak, rms: Math.sqrt(sum / n) };
    }, id);
    console.log(id.padEnd(9), 'pico', r.peak.toFixed(2), 'media', r.rms.toFixed(3)); assert(r.rms > 0.008, id); assert(r.peak < 1, id);
  }
  await w.evaluate(() => Ambient.stop()); assert.equal(await w.evaluate(() => Ambient.playing()), null);
  await w.click('[data-tab=ajustes]'); await w.selectOption('[data-ambient]', 'auto'); await wait(200); assert.equal(await w.evaluate(() => Ambient.playing()), 'lluvia'); assert.equal(await w.textContent('[data-hear]'), 'Parar'); await w.click('[data-hear]'); assert.equal(await w.evaluate(() => Ambient.playing()), null);
  await w.locator('[data-backup=save]').scrollIntoViewIfNeeded(); await shot('1-ajustes');
  // tareas
  await w.click('[data-tab=programas]'); for (const x of ['Repasar el tema 3', 'Ejercicios <b>de</b> subredes', 'Pasar apuntes']) { await w.fill('#taskForm input', x); await w.click('#taskForm button'); await wait(150); }
  assert.equal(saved().tasks.length, 3); await w.locator('#taskForm').scrollIntoViewIfNeeded(); await shot('2-tareas');
  // conjuntos nuevos
  await w.click('[data-tab=tienda]'); for (const id of ['set-halloween', 'set-amor', 'set-verano']) { await w.click(`[data-setid=${id}]`); await w.click('[data-do=buy]'); await wait(300); await w.evaluate(() => document.querySelector('#toast').classList.remove('on')); await wait(300); await w.locator('#room').screenshot({ path: path.join(T, id + '.png') }); }
  await w.evaluate(() => { document.querySelector('#panel').scrollTop = 9999; }); await shot('3-tienda');
  // vista de la semana: con y sin asignaturas, y las barras suman lo mismo que el total
  await w.click('[data-tab=calendario]'); await w.click('[data-calview=semana]'); assert.match(await w.textContent('#panel'), /Aún no has estudiado esta semana/);
  const weeks = await w.evaluate(() => { const d = new Date(), m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)), t = new Date(2026, 11, 1); return Math.round((m - new Date(t.getFullYear(), t.getMonth(), t.getDate() - ((t.getDay() + 6) % 7))) / 6048e5); });
  for (let i = 0; i < weeks; i++) await w.click('[data-week="1"]');
  assert.match(await w.textContent('.totals'), /Total1 h/); assert.equal(await w.locator('.week .stack').count(), 1);
  await w.click('[data-tab=tienda]'); await w.fill('#codeForm input', 'NO-VALE-123'); await w.click('#codeForm button'); await wait(300); assert.match(await w.textContent('#toast'), /no vale/);
  // copia y recuperación
  await w.click('[data-tab=ajustes]'); await w.click('[data-backup=save]'); await wait(300); assert(fs.existsSync(COPY));
  const coins = saved().coins; await w.fill('#petName', 'Otro'); await w.keyboard.press('Enter'); await w.click('[data-tab=tienda]'); await w.click('[data-kind=head]'); await w.click('[data-item=corona]'); await w.click('[data-do=buy]'); await wait(200); assert.equal(saved().coins, coins - 1000);
  await w.click('[data-tab=ajustes]'); await w.click('[data-backup=load]'); await wait(400); assert.equal(saved().coins, coins); assert.equal(saved().name, 'Flufli'); assert.equal(await w.textContent('#name'), 'Flufli'); assert(fs.readdirSync(path.join(D, 'copias')).some((f) => f.startsWith('antes-de-recuperar')));
  fs.writeFileSync(COPY, 'nada'); await w.click('[data-backup=load]'); await wait(300); assert.match(await w.textContent('#toast'), /no es una copia/); assert.equal(saved().coins, coins);
  // sesión: ambiente según el fondo (piscina: olas) y tareas en la mascota
  const np = app.waitForEvent('window'); await w.click('[data-do=start]'); const p = await np; await p.waitForSelector('#task:not([hidden])'); await wait(600);
  assert.equal(await p.evaluate(() => Ambient.playing()), 'olas'); assert.equal(await p.textContent('#task'), 'Repasar el tema 3'); await shot('4-mascota', p);
  await p.click('#task'); await wait(500); await shot('5-tachada', p); await wait(1200); assert.equal(await p.textContent('#task'), 'Ejercicios <b>de</b> subredes'); assert(saved().tasks[0].done);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.getTitle() !== 'Flufli').show());
  await w.click('[data-do=pause]'); await wait(300); assert.equal(await p.evaluate(() => Ambient.playing()), null); assert.equal(await p.isVisible('#task'), false); await w.click('[data-do=pause]'); await wait(300); assert.equal(await p.evaluate(() => Ambient.playing()), 'olas');
  await app.close(); assert.deepEqual(errs, []); console.log('TODO OK');
})().catch((e) => { console.error(e); process.exit(1); });
