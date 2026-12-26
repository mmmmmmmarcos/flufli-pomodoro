// Al estudiar, la ventana escondida se descarga; al volver o al acabar sale como estaba: xvfb-run -a node test/memoria.js
const { _electron } = require('playwright-core'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const D = path.join(os.tmpdir(), 'flufli-memoria'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
  fs.writeFileSync(path.join(D, 'flufli.json'), JSON.stringify({ v: 3, name: 'Marcos', weekSeen: 'x' }));
  const app = await _electron.launch({ args: ['--no-sandbox', '.'], cwd: path.join(__dirname, '..'), env: { ...process.env, FLUFLI_DATA: D, FLUFLI_REST: '700', FLUFLI_SPEED: '30', FLUFLI_BROKERS: 'mqtt://127.0.0.1:1' } }), errs = [];
  app.on('window', (p) => p.on('pageerror', (e) => errs.push(e.message)));
  const page = (re) => app.windows().find((x) => !x.isClosed() && re.test(x.url())), main = () => page(/index\.html/), pet = () => page(/pet\.html/);
  const until = async (n, f) => { for (let i = 0; i < 100; i++) { if (await f()) return; await wait(100); } throw new Error('No llega: ' + n); };
  const show = () => app.evaluate(({ app: a }) => a.emit('second-instance')), total = () => app.evaluate(({ app: a }) => a.getAppMetrics().filter((p) => p.type === 'Tab').length);
  const shown = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().some((x) => x.getTitle() !== 'Flufli' && x.isVisible()));
  let w = await app.firstWindow(); w.on('pageerror', (e) => errs.push(e.message)); await w.waitForSelector('.prog');
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setBounds({ x: 40, y: 30, width: 1000, height: 660 }));
  await w.click('[data-tab=calendario]'); await w.evaluate(() => flufli.start());
  await until('la mascota', pet); await until('descargarse', () => !main()); await until('un proceso menos', async () => (await total()) === 1);
  const left = await pet().textContent('#clock'); await wait(1500); assert.notEqual(await pet().textContent('#clock'), left, 'el reloj sigue');
  // vuelve en la misma pestaña y con el mismo tamaño
  await show(); await until('volver', main); w = main(); await w.waitForSelector('[data-tab=calendario][aria-selected=true], [data-tab=calendario][aria-pressed=true], [data-tab=calendario].on'); await until('verse', shown);
  assert.deepEqual(await app.evaluate(({ BrowserWindow }) => { const b = BrowserWindow.getAllWindows().find((x) => x.getTitle() !== 'Flufli').getBounds(); return [b.width, b.height]; }), [1000, 660]);
  await wait(1500); assert(main(), 'a la vista no se descarga');
  // con algo a medio escribir, no se descarga
  await w.click('[data-tab=calendario]'); await w.evaluate(() => { document.querySelector('#edText').value = 'a medias'; flufli.hide(); }); await wait(2200); assert(main(), 'hay una nota a medias');
  await w.evaluate(() => { document.querySelector('#edText').value = ''; }); await until('descargarse otra vez', () => !main());
  // acabar con la ventana descargada: la app no se cierra y sale el resumen
  await pet().evaluate(() => flufli.stop()); await until('la ventana al acabar', main); w = main(); await w.waitForSelector('#toast.on'); await until('verse al acabar', shown); await until('la mascota se va', () => !pet());
  await wait(500); assert.equal(await w.evaluate(async () => (await flufli.init()).session), null);
  // cerrar la mascota a la fuerza (Alt+F4) con la ventana descargada tampoco cierra la app
  await w.evaluate(() => flufli.start()); await until('la mascota', pet); await until('descargarse', () => !main());
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close()); await until('la ventana tras Alt+F4', main); await until('verse', shown);
  assert.deepEqual(errs, []);
  // y sin sesión, cerrar la ventana cierra la app
  const out = new Promise((r) => app.on('close', r)); await app.evaluate(({ BrowserWindow }) => setTimeout(() => BrowserWindow.getAllWindows()[0].close(), 50)); await Promise.race([out, wait(6000).then(() => { throw new Error('no se cierra'); })]);
  console.log('TODO OK'); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
