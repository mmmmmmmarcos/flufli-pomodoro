// Dos apps conectadas de verdad a través de un servidor local: node test/juntos.js
const { _electron } = require('playwright-core');
const fs = require('fs'), assert = require('assert'), net = require('net'), path = require('path');
const T = path.join(require('os').tmpdir(), 'flufli-juntos');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.rmSync(T, { recursive: true, force: true });
  const { Aedes } = require('aedes');
  const broker = await Aedes.createBroker(), srv = net.createServer(broker.handle);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const errs = [], d = new Date(), day = (n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const launch = async (who, seed) => {
    const D = path.join(T, who); fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(path.join(D, 'flufli.json'), JSON.stringify(seed));
    const app = await _electron.launch({ args: ['--no-sandbox', '.'], env: { ...process.env, FLUFLI_DATA: D, FLUFLI_BROKERS: `mqtt://127.0.0.1:${srv.address().port}` } });
    app.on('window', (p) => p.on('pageerror', (e) => errs.push(who + ': ' + e.message)));
    const w = await app.firstWindow(); await w.waitForSelector('.prog');
    return { app, w, shot: (n, p = w) => p.screenshot({ path: path.join(T, `${n}.png`), omitBackground: true }), saved: () => JSON.parse(fs.readFileSync(path.join(D, 'flufli.json'))) };
  };
  const H = 3600000, hist = Object.fromEntries([1, 2, 4, 5, 6, 8].map((n, i) => [day(n), [1.5, 1, 2, 0.4, 1.2, 3][i] * H]));
  const a = await launch('marcos', { coins: 100, theme: 'pastel', name: 'Flufli', history: hist });
  const b = await launch('ana', { coins: 100, theme: 'pastel', name: 'Pelusa', owned: ['corona-flores', 'alas', 'pelo-musgo', 'bosque'], worn: { fur: 'pelo-musgo', head: 'corona-flores', back: 'alas', bg: 'bosque', look: 'sonrisa' } });
  await wait(400); await a.shot('1-avisos');
  await a.w.click('[data-tab=calendario]'); await a.w.evaluate(() => document.querySelector('#toast').classList.remove('on')); await wait(300); await a.shot('2-calendario');
  await a.w.selectOption('[data-num=goal]', '30'); await wait(150); assert.equal(a.saved().goal, 30);
  await a.w.click('[data-tab=logros]'); await wait(150); await a.shot('3-logros'); assert(a.saved().unlocked.hora);
  await a.w.click('[data-tab=juntos]'); await wait(100); await a.shot('4-sin-conectar');
  await a.w.click('[data-room=create]'); await a.w.waitForSelector('.code'); await wait(300); await a.shot('5-codigo');
  const code = await a.w.textContent('.code span');
  await b.w.click('[data-tab=juntos]');
  await b.w.fill('[name=code]', 'FLUFLI-NO'); await b.w.click('#joinForm button'); await wait(200); assert.equal(b.saved().room, null);
  await b.w.fill('[name=code]', code); await b.w.click('#joinForm button');
  await a.w.waitForSelector('.duo', { timeout: 9000 }); await b.w.waitForSelector('.duo', { timeout: 9000 });
  assert.match(await a.w.textContent('.says'), /Pelusa/); assert.match(await b.w.textContent('.says'), /Flufli/);
  // meta compartida
  await b.w.selectOption('[data-num=joint]', '900'); await a.w.waitForFunction(() => document.querySelector('[data-num=joint]').value === '900', null, { timeout: 8000 });
  // Ana estudia y Marcos se une
  let np = b.app.waitForEvent('window'); await b.w.click('[data-do=start]'); const pb = await np; await pb.waitForSelector('svg');
  await a.w.waitForSelector('[data-room=with]', { timeout: 9000 }); await wait(300); await a.shot('6-juntos');
  np = a.app.waitForEvent('window'); await a.w.click('[data-room=with]'); const pa = await np; await pa.waitForSelector('#friend:not([hidden]) svg', { timeout: 9000 }); await pb.waitForSelector('#friend:not([hidden]) svg', { timeout: 9000 });
  await wait(1200);
  const left = async (p, s) => { const [m, x] = (await p.textContent(s)).split(':').map(Number); return m * 60 + x; };
  assert(Math.abs((await left(pa, '#clock')) - (await left(pb, '#clock'))) <= 2, 'van a la vez');
  assert(Math.abs((await left(pa, '#clock')) - (await left(pa, '#fbubble strong'))) <= 2);
  const size = () => a.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.getTitle() === 'Flufli').getBounds());
  assert.equal((await size()).width, 390);
  await a.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.getTitle() !== 'Flufli').show());
  // notas: Marcos escribe y dibuja; Ana está estudiando y no la puede abrir todavía
  await a.w.click('[data-room=note]'); await a.w.waitForSelector('#editor[open]');
  await a.w.click('#edSend'); assert(await a.w.isVisible('#editor')); // vacía: no se envía
  await a.w.click('#edText'); await a.w.keyboard.type('¡Ánimo con el examen!\nLuego te llamo');
  await a.w.click('[data-ink="#f0567a"]'); await a.w.click('[data-w="13"]');
  const cv = await a.w.locator('#ink').boundingBox(), at = (x, y) => [cv.x + (x / 400) * cv.width, cv.y + (y / 400) * cv.height];
  const line = async (pts) => { await a.w.mouse.move(...at(...pts[0])); await a.w.mouse.down(); for (const q of pts.slice(1)) await a.w.mouse.move(...at(...q), { steps: 3 }); await a.w.mouse.up(); };
  await line(Array.from({ length: 41 }, (_, i) => { const u = (i / 40) * 2 * Math.PI; return [200 + 6 * 16 * Math.sin(u) ** 3, 265 - 6 * (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u))]; }));
  await a.w.click('[data-ink="#4b8fdb"]'); await line([[20, 380], [380, 380]]); await a.w.click('#edUndo');
  await a.w.click('[data-paper="1"]'); await wait(150); await a.shot('9-editor');
  await a.w.click('#edSend'); await a.w.waitForSelector('#editor', { state: 'hidden' });
  const box = (who) => JSON.parse(fs.readFileSync(path.join(T, who, 'notas.json')));
  await b.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.getTitle() !== 'Flufli').show());
  await b.w.waitForSelector('.mail', { timeout: 8000 }); assert(await b.w.isDisabled('.mail')); assert.equal(box('ana').in[0].read, false); assert.equal(await pb.locator('#play .mail').count(), 0);
  await a.w.waitForFunction(() => document.querySelector('#panel').textContent.includes('entregada, sin abrir'), null, { timeout: 8000 });
  await a.w.click('[data-room=cheer]'); await pb.waitForFunction(() => document.querySelector('#notice').textContent.includes('ánimos'), null, { timeout: 6000 });
  await b.shot('7-mascota', pb); await a.shot('8-mascota', pa);
  // Ana deja de estudiar: ya la puede abrir (el sobre en la mascota se prueba en descanso.js)
  await b.w.click('[data-do=stop]'); await b.w.waitForSelector('.mail:not([disabled])'); await b.w.evaluate(() => document.querySelector('#toast').classList.remove('on')); await wait(300); await b.shot('10-sobre');
  await b.w.click('.mail'); await b.w.waitForSelector('#reader[open]'); await wait(200); await b.shot('11-nota'); assert.match(await b.w.textContent('#rdNote p'), /examen/); assert.equal(await b.w.locator('#rdNote img').count(), 1); await b.w.click('#rdOk');
  await a.w.waitForFunction(() => /notas: abierta/.test(document.querySelector('#panel').textContent), null, { timeout: 8000 });
  await wait(1500); assert(a.saved().room);
  await a.w.click('[data-do=stop]'); await wait(300); assert(a.saved().togetherMs > 1000);
  await a.w.click('[data-room=leave]'); await a.w.click('#leaveYes'); await wait(500); assert.equal(a.saved().room, null); assert.equal(a.saved().friend, null);
  await b.w.evaluate(() => 1); await a.app.close(); await b.app.close(); broker.close(); srv.close();
  assert.deepEqual(errs, []); console.log('TODO OK'); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
