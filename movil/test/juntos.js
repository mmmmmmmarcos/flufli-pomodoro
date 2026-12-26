// La interfaz del móvil y un «ordenador» se conectan de verdad por un servidor local: npm run web && node test/juntos.js
const { chromium } = require('../../node_modules/playwright-core'), { WebSocketServer, createWebSocketStream } = require('ws'), { Aedes } = require('aedes');
const http = require('http'), fs = require('fs'), path = require('path'), net = require('net'), assert = require('assert');
const t = require('../../src/together'), { defaults } = require('../../src/core');
const WWW = path.join(__dirname, '../www'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(s.address().port)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, fn) { for (let i = 0; i < 100; i++) { if (await fn()) return; await new Promise((r) => setTimeout(r, 100)); } throw new Error('No llega: ' + what); }
(async () => {
  const broker = await Aedes.createBroker(), tcp = await listen(net.createServer(broker.handle)), hs = http.createServer();
  new WebSocketServer({ server: hs, handleProtocols: () => 'mqtt' }).on('connection', (w) => broker.handle(createWebSocketStream(w)));
  const wsp = await listen(hs);
  const port = await listen(http.createServer((q, r) => { const f = path.join(WWW, q.url === '/' ? 'index.html' : q.url); if (!fs.existsSync(f)) { r.writeHead(204); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }));
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), errs = [];
  const p = await b.newPage({ viewport: { width: 1200, height: 780 } });
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript((url) => {
    if (window !== top) return;
    window.FLUFLI_BROKERS = [url];
    const K = 'archivo:', nada = async () => ({});
    window.FlufliNativo = { readFile: async ({ name }) => ({ text: localStorage.getItem(K + name) }), writeFile: async ({ name, text }) => localStorage.setItem(K + name, text), sync: nada, drain: async () => ({ events: [] }), status: async () => ({ notifications: true, exact: true, battery: true, debug: true }), keepOn: nada, theme: nada, addListener() {} };
  }, `ws://127.0.0.1:${wsp}`);
  const code = t.newCode(), seen = {}, notes = [];
  const mine = { name: 'Ordenador', worn: defaults().worn, decor: [], phase: 'idle', joint: { min: 600, at: 0 }, notes: true, invites: true, level: 999, owned: [], got: [], read: [] };
  fs.mkdirSync(path.join(__dirname, '../resultados'), { recursive: true });
  const pc = t.connect({ code, id: 'pc', brokers: [`mqtt://127.0.0.1:${tcp}`], me: () => ({ ...mine }), onStatus() {}, onCheer() { seen.cheer = true; }, onFriend(f) { seen.friend = f; }, onNote(n) { notes.push(n); }, onInvite(i) { seen.invite = i; }, onAnswer(a) { seen.answer = a; } });
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForSelector('.prog'); await p.click('[data-tab=juntos]');
  await p.fill('#joinForm input', t.showCode(code)); await p.click('#joinForm button');
  await until('el móvil al ordenador', () => seen.friend); assert.equal(seen.friend.name, 'Flufli');
  await until('el ordenador al móvil', async () => (await p.textContent('#panel')).includes('Ordenador'));
  assert.equal(await p.evaluate(() => flufli.sendNote({ text: 'Hola', paper: 0 })), 'ok'); await until('la nota del móvil', () => notes.length); assert.equal(notes[0].text, 'Hola');
  assert.equal(await p.evaluate(() => flufli.cheer()), true); await until('los ánimos', () => seen.cheer);
  pc.sendNote({ ts: Date.now(), slot: 0, text: 'Mucha suerte', paper: 1 }); await until('la nota del ordenador', async () => (await p.evaluate(() => flufli.init())).notes.in.length === 1);
  await p.reload(); await p.waitForSelector('.prog'); await p.click('[data-tab=juntos]'); await until('volver tras reabrir', async () => /Ordenador/.test(await p.textContent('#panel')));
  await until('la conexión', async () => (await p.evaluate(() => flufli.init())).friend.connected);
  // ¿Estudiamos? El móvil invita, el ordenador acepta y el móvil empieza.
  const phase = () => p.evaluate(async () => (await flufli.init()).session?.phase);
  await p.click('[data-room=invite]'); await until('la invitación', () => seen.invite); assert.equal(seen.invite.program.study, 25); await p.waitForSelector('[data-room=uninvite]');
  await p.evaluate(() => localStorage.setItem('guia', '1'));
  pc.answer({ to: seen.invite.ts, yes: true }); await until('empezar los dos', async () => (await phase()) === 'study');
  // Descuadrados: el otro va por el descanso; al pulsar Sincronizar, el móvil se pone igual y lo cuenta.
  Object.assign(mine, { phase: 'rest', done: 1, endsAt: Date.now() + 200000, program: { name: 'Clásico', study: 25, rest: 5, blocks: 4 } }); pc.publish();
  const pet = p.frameLocator('#mascota'); await pet.locator('#sync:not([hidden])').waitFor(); await p.screenshot({ path: path.join(__dirname, '../resultados/sincronizar.png') });
  await pet.locator('#sync').click(); await until('ponerse a la par', async () => (await phase()) === 'rest'); await until('que se sepa', () => seen.friend.phase === 'rest' && Math.abs(seen.friend.endsAt - mine.endsAt) < 1500);
  await until('esconder el botón', async () => !(await pet.locator('#sync').isVisible())); assert.equal(await p.evaluate(async () => (await flufli.init()).session.done), 1);
  // En el descanso: abrir una nota desde la mascota, mandar un corazón y contestar sin salir.
  const foto = (n) => p.screenshot({ path: path.join(__dirname, `../resultados/${n}.png`) }), rest = Date.now(); notes.length = 0;
  await p.evaluate(async () => { for (const n of (await flufli.init()).notes.in) await flufli.openNote(n.ts); }); // las de antes, leídas
  pc.sendNote({ ts: rest, slot: 1, text: '¡Ya queda menos!', paper: 0 }); await pet.locator('#play .mail').waitFor(); await wait(4000); await pet.locator('#play .mail').click(); await pet.locator('#letter').waitFor(); await wait(500); await foto('nota-mascota');
  await pet.locator('[data-act=heart]').click(); await until('el corazón', () => seen.friend.hearts.includes(rest)); await pet.locator('[data-act=reply]').click(); await wait(300); await foto('responder');
  await pet.locator('[data-act="say:1"]').click(); await until('la respuesta rápida', () => notes.length); assert.equal(notes[0].text, 'Te quiero');
  Object.assign(mine, { phase: 'study', done: 0, endsAt: Date.now() + 1200000 }); pc.publish(); await pet.locator('#sync:not([hidden])').waitFor(); await pet.locator('#sync').click(); await until('volver a estudiar', () => seen.friend.phase === 'study');
  Object.assign(mine, { phase: 'idle', done: 0, endsAt: 0 }); pc.publish();
  // Pantalla apagada: el móvil se desconecta para no gastar, pero al otro lado sigue estudiando.
  await until('que se sepa que estudia', () => seen.friend.phase === 'study');
  await p.evaluate(() => { window.oculta = true; Object.defineProperty(document, 'hidden', { get: () => window.oculta }); document.dispatchEvent(new Event('visibilitychange')); });
  await until('la desconexión', () => broker.connectedClients === 1); const far = t.presume(seen.friend, Date.now() + 15 * 60000); assert.equal(far.online, true); assert.equal(far.phase, 'study');
  await p.evaluate(() => { window.oculta = false; document.dispatchEvent(new Event('visibilitychange')); }); await until('volver a conectar', () => broker.connectedClients === 2);
  await p.evaluate(() => flufli.stop());
  // Y al revés: invita el ordenador.
  await wait(400); pc.invite({ ts: Date.now(), program: { name: 'Corto', study: 10, rest: 2, blocks: 3 } }); await p.waitForSelector('#invite[open]'); fs.mkdirSync(path.join(__dirname, '../resultados'), { recursive: true }); await p.screenshot({ path: path.join(__dirname, '../resultados/invitacion.png') });
  await p.click('#inYes'); await until('la respuesta', () => seen.answer && seen.answer.yes); assert.equal(await phase(), 'study'); await p.evaluate(() => flufli.stop()); await wait(300);
  // El otro sentido: el código se crea en el móvil.
  await p.evaluate(() => flufli.leaveRoom()); await p.click('[data-room=create]'); await p.waitForSelector('.code span'); assert(t.parseCode(await p.textContent('.code span')));
  await p.screenshot({ path: path.join(__dirname, '../resultados/juntos.png') }).catch(() => {});
  assert.deepEqual(errs, []); console.log('TODO OK'); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
