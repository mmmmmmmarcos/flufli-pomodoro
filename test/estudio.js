// Gestos de la mascota mientras se estudia: npm run test:estudio
const { _electron } = require('playwright-core');
const fs = require('fs'), assert = require('assert'), path = require('path');
const T = path.join(require('os').tmpdir(), 'flufli-estudio'), D = path.join(T, 'data');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.rmSync(T, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
  fs.writeFileSync(path.join(D, 'flufli.json'), JSON.stringify({ v: 3, theme: 'pastel', subjects: [{ id: 'r', name: 'Redes', color: '#5b95e0' }], subjectId: 'r' }));
  const app = await _electron.launch({ args: ['--no-sandbox', '.'], env: { ...process.env, FLUFLI_DATA: D } }), errs = [];
  app.on('window', (p) => p.on('pageerror', (e) => errs.push(e.message)));
  const w = await app.firstWindow(); await w.waitForSelector('.prog');
  const np = app.waitForEvent('window'); await w.click('[data-do=start]'); const p = await np; await p.waitForSelector('#pet svg'); await wait(400);
  const doing = () => p.evaluate(() => document.body.dataset.do || ''), box = await p.locator('#pet').boundingBox();
  const inside = [box.x + 95, box.y + 130], shot = (n) => p.screenshot({ path: path.join(T, n + '.png'), omitBackground: true });
  // pasar por encima: saluda una vez, sin repetirse a cada momento
  await p.mouse.move(3, 60); await p.mouse.move(...inside); assert.equal(await doing(), 'saluda');
  await wait(1700); assert.equal(await doing(), ''); await p.mouse.move(3, 60); await p.mouse.move(...inside); assert.equal(await doing(), '');
  // tocar: gestos distintos y una frase; la cuenta atrás no se toca
  const seen = [];
  for (let i = 0; i < 5; i++) { await p.mouse.down(); await p.mouse.up(); await wait(250); seen.push(await doing()); assert.notEqual(await p.textContent('#label'), 'Redes, 1 de 4'); assert.match(await p.textContent('#clock'), /^2[45]:\d\d$/); await wait(1150); }
  assert(seen.every(Boolean)); assert(seen.every((x, i) => x !== seen[i - 1])); console.log(seen.join(' '));
  await wait(6100);
  for (let i = 0; i < 6; i++) { await p.mouse.down(); await p.mouse.up(); await wait(120); } assert.equal(await doing(), 'niega'); assert.match(await p.textContent('#label'), /a estudiar/);
  await wait(3500); assert.equal(await p.textContent('#label'), 'Redes, 1 de 4');
  for (const [n, ms] of [['saluda', 420], ['gira', 330], ['cosquillas', 140], ['esconde', 600], ['choca', 560], ['estira', 900], ['baila', 140], ['lee', 900], ['bosteza', 1200]]) { await p.evaluate((x) => Acts.play(x), n); await wait(ms); await shot(n); }
  // en pausa se queda quieto
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.getTitle() !== 'Flufli').show());
  await p.evaluate(() => Acts.play('lee')); await w.click('[data-do=pause]'); await wait(1300); assert.equal(await doing(), '');
  await w.click('[data-tab=ajustes]'); await w.click('[data-check-set=lively]'); await wait(200); assert.equal(JSON.parse(fs.readFileSync(path.join(D, 'flufli.json'))).lively, false);
  await app.close(); assert.deepEqual(errs, []); console.log('TODO OK');
})().catch((e) => { console.error(e); process.exit(1); });
