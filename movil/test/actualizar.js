// La app busca, descarga e instala una versión nueva, y nunca durante el estudio: npm run web && node test/actualizar.js
const { chromium } = require('../../node_modules/playwright-core'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const WWW = path.join(__dirname, '../www'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(WWW, q.url === '/' ? 'index.html' : q.url); if (!fs.existsSync(f)) { r.writeHead(204); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = [];
  const open = async (allowed) => {
    const p = await (await b.newContext({ viewport: { width: 392, height: 850 } })).newPage();
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.addInitScript((install) => {
      if (window !== top) return;
      window.FLUFLI_BROKERS = []; window.pedido = []; window.permiso = install; window.escondida = false; window.oir = {};
      Object.defineProperty(document, 'hidden', { get: () => window.escondida });
      window.ver = (si) => { window.escondida = !si; document.dispatchEvent(new Event('visibilitychange')); };
      const F = {}, nada = async () => ({});
      window.FlufliNativo = { readFile: async ({ name }) => ({ text: F[name] }), writeFile: async ({ name, text }) => { F[name] = text; }, sync: nada, drain: async () => ({ events: [] }), keepOn: nada, theme: nada,
        status: async () => ({ notifications: true, exact: true, battery: true, install: window.permiso }), open: async (x) => { window.pedido.push(x); }, addListener(n, fn) { window.oir[n] = fn; },
        get: async () => ({ status: 200, data: [{ tag_name: 'android-v9.1.0', assets: [{ name: 'Flufli-9.1.0.apk', digest: 'sha256:' + 'b'.repeat(64), browser_download_url: 'https://x/a.apk' }] }] }) /* ya leído, como lo entrega Capacitor */,
        update: async (x) => { window.pedido.push(x); }, install: async (x) => { window.pedido.push(x); } };
      localStorage.setItem('guia', '1');
    }, allowed);
    await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForSelector('#update:not([hidden])');
    assert.match(await p.textContent('#update'), /9\.1\.0 está lista\s*Actualizar/);
    return [p, () => p.evaluate(() => pedido.splice(0)), (si) => p.evaluate(async (x) => { ver(x); await new Promise((r) => setTimeout(r, 400)); }, si)];
  };
  let [p, asked, look] = await open(true);
  assert.deepEqual(await asked(), [{ url: 'https://x/a.apk', sha256: 'b'.repeat(64) }]);
  await p.evaluate(() => flufli.start()); await p.waitForSelector('#mascota'); await look(false); assert.deepEqual(await asked(), [], 'no se instala estudiando');
  await look(true); await p.evaluate(() => flufli.stop()); await look(false); assert.deepEqual(await asked(), [{ ask: false }], 'se instala sola al salir');
  await p.evaluate(() => oir.actualizacion({ state: 'tap' })); await look(true); await look(false); assert.deepEqual(await asked(), [], 'si pide confirmar, espera al botón');
  await look(true); await p.click('#update button'); await p.waitForTimeout(300); assert.deepEqual(await asked(), [{ ask: true, manual: false }]);
  await p.evaluate(() => oir.actualizacion({ state: 'error' })); await p.click('#update button'); await p.waitForTimeout(300); assert.deepEqual(await asked(), [{ ask: true, manual: true }]);
  fs.mkdirSync(path.join(__dirname, '../resultados'), { recursive: true }); await p.screenshot({ path: path.join(__dirname, '../resultados/actualizar.png') });
  [p, asked, look] = await open(false); await asked();
  await look(false); assert.deepEqual(await asked(), [], 'sin permiso no lo intenta'); await look(true);
  await p.click('#update button'); await p.waitForTimeout(300); assert.deepEqual(await asked(), [{ what: 'install' }]);
  await look(false); await p.evaluate(() => { permiso = true; }); await look(true); assert.deepEqual((await asked()).filter((x) => x.ask), [{ ask: true, manual: false }], 'sigue al volver con el permiso');
  assert.deepEqual(errs, []); console.log('TODO OK'); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
