// Repaso, visitas, piedra papel o tijera, atajo, caritas y Reyes, con dos apps reales. npm run test:diversion
const { _electron } = require('playwright-core');
const fs = require('fs'), assert = require('assert'), net = require('net'), path = require('path');
const T = path.join(require('os').tmpdir(), 'flufli-diversion');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.rmSync(T, { recursive: true, force: true });
  const { Aedes } = require('aedes');
  const broker = await Aedes.createBroker(), srv = net.createServer(broker.handle);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const errs = (global.errs = []);
  const unlocked = Object.fromEntries(require('../src/progress').ACHIEVEMENTS.filter((x) => !x.secret).map((x) => [x.id, '2026-12-01']));
  const base = { v: 3, coins: 900, theme: 'pastel', programId: 'mio-x', custom: [{ id: 'mio-x', name: 'X', study: 10, rest: 60, blocks: 3 }], unlocked };
  const launch = async (who, seed, env) => {
    const D = path.join(T, who); fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(path.join(D, 'flufli.json'), JSON.stringify({ ...base, ...seed }));
    const app = await _electron.launch({ args: ['--no-sandbox', '.'], env: { ...process.env, FLUFLI_DATA: D, FLUFLI_SPEED: '60', FLUFLI_BROKERS: `mqtt://127.0.0.1:${srv.address().port}`, ...env } });
    app.on('window', (p) => p.on('pageerror', (e) => errs.push(who + ': ' + e.message)));
    const w = await app.firstWindow(); await w.waitForSelector('.prog');
    await w.addStyleTag({ content: '#toast{transition:none!important}' });
    return { app, w, shot: async (n, p = w) => { if (p === w) await w.evaluate(() => document.querySelector('#toast').classList.remove('on')); await p.screenshot({ path: path.join(T, `${n}.png`), omitBackground: true }); }, saved: () => JSON.parse(fs.readFileSync(path.join(D, 'flufli.json'))) };
  };
  const mood = (n, h, v, s) => Array.from({ length: n }, (_, i) => ({ at: new Date(2026, 11, 10 + i, h).getTime(), min: 50, s, v: v - (i % 3 === 2 ? 1 : 0) }));
  const a = await launch('marcos', { name: 'Flufli', worn: { fur: 'pelo-pixel', look: 'cara-pixel', head: 'gorra', bg: 'arcade', mini: 'pollito' }, owned: ['pelo-pixel', 'cara-pixel', 'gorra', 'mando', 'arcade', 'pollito'], subjects: [{ id: 'redes1', name: 'Redes', c: 0 }, { id: 'mates1', name: 'Matemáticas', c: 2 }], moods: [...mood(5, 10, 4, 'redes1'), ...mood(4, 17, 3, 'mates1'), ...mood(3, 22, 2, 'redes1')], souvenirs: { flor: 2, llave: 1 } });
  const b = await launch('ana', { name: 'Pelusa', worn: { fur: 'pelo-nieve', look: 'cara-nieve', head: 'orejeras', back: 'esquis', bg: 'refugio', mini: 'pinguinito' }, owned: ['pelo-nieve', 'cara-nieve', 'orejeras', 'esquis', 'refugio', 'pinguinito'] });
  // Preguntas: una a mano y varias pegadas
  await a.w.click('[data-tab=calendario]'); await a.w.click('[data-calview=repaso]'); await a.shot('1-repaso-vacio');
  await a.w.click('[data-deck=redes1]');
  await a.w.fill('#cardForm [name=q]', '¿En qué capa trabaja un router?'); await a.w.fill('#cardForm [name=a]', 'En la de red, la 3'); await a.w.click('#cardForm button'); await wait(250);
  assert.equal(a.saved().cards.length, 1); assert.equal(await a.w.inputValue('#cardForm [name=q]'), ''); assert.equal(await a.w.evaluate(() => document.activeElement.name), 'q');
  await a.w.click('.bulk summary'); await a.w.fill('#bulkForm textarea', 'Puerto de HTTPS = 443\nTCP\tConfirma lo que llega\nesto no vale\n¿Bits de una IPv4? = 32'); await a.w.click('#bulkForm button'); await wait(250);
  assert.equal(a.saved().cards.length, 4); await a.shot('2-repaso');
  await a.w.click('[data-quiz]'); await a.w.waitForSelector('#quiz[open]'); assert(!(await a.w.isVisible('#qzA'))); await a.w.click('#qzShow'); await wait(100); await a.shot('3-pregunta');
  await a.w.click('#qzGood'); await a.w.click('#qzShow'); await a.w.click('#qzBad'); await a.w.click('#qzNo'); await wait(200);
  assert.deepEqual(a.saved().cards.map((c) => c.box).sort(), [0, 0, 0, 1]);
  await a.w.click('[data-calview=ritmo]'); await wait(100); await a.shot('4-ritmo'); assert.match(await a.w.textContent('#panel h2'), /mañana/);
  await a.w.click('[data-tab=logros]'); await a.w.evaluate(() => document.querySelector('.ach.secret').scrollIntoView({ block: 'center' })); await wait(100); await a.shot('5-secretos');
  await a.w.click('[data-tab=tienda]'); await a.w.click('[data-kind=mini]'); await wait(150); await a.shot('6-companeros'); await a.w.click('[data-item=camellito]'); assert.match(await a.w.textContent('#stage, #bar, body'), /Regalo de Reyes/);
  await a.w.click('[data-item=buhito]'); assert.match(await a.w.textContent('body'), /logro secreto/);
  // Atajo
  await a.w.click('[data-tab=ajustes]'); await a.w.evaluate(() => document.querySelector('[data-shortcut]').scrollIntoView({ block: 'center' })); await wait(100); await a.shot('7-atajo');
  // Se conectan
  await a.w.click('[data-tab=juntos]'); await a.w.click('[data-room=create]'); await a.w.waitForSelector('.code'); const code = await a.w.textContent('.code span');
  await b.w.click('[data-tab=juntos]'); await b.w.fill('[name=code]', code); await b.w.click('#joinForm button');
  await a.w.waitForSelector('.duo', { timeout: 9000 }); await b.w.waitForSelector('.duo', { timeout: 9000 });
  await a.w.waitForSelector('[data-room=drop]:not([disabled])', { timeout: 9000 }); await a.w.evaluate(() => document.querySelector('.shelf').scrollIntoView({ block: 'center' })); await wait(200); await a.shot('8-vitrina');
  // Visita con las dos ventanas abiertas
  await a.w.click('[data-room=drop]'); await b.w.waitForSelector('#guest.on svg', { timeout: 9000 }); await wait(2600); await b.shot('9-invitada'); assert.equal(Object.keys(b.saved().souvenirs).length, 1); assert(a.saved().visitAt);
  // Las preguntas viajan como una nota
  await a.w.click('[data-tab=calendario]'); await a.w.click('[data-calview=repaso]'); await a.w.click('[data-sendcards]'); await b.w.waitForSelector('.mail', { timeout: 9000 });
  await b.w.click('[data-tab=juntos]'); await b.w.click('.mail'); await b.w.waitForSelector('#reader[open]'); await wait(200); await b.shot('10-preguntas'); await b.w.keyboard.press('Escape'); await wait(300); assert.equal(b.saved().cards.length, 4);
  // Los dos estudian; el atajo de Marcos pausa y sigue
  let np = a.app.waitForEvent('window'); await a.w.evaluate(() => flufli.start()); const pa = await np; await pa.waitForSelector('#pet svg');
  const keys = () => a.app.evaluate(({ globalShortcut }) => globalShortcut.isRegistered('Control+Alt+F')); console.log('atajo registrado:', await keys());
  np = b.app.waitForEvent('window'); await b.w.evaluate(() => flufli.start()); const pb = await np; await pb.waitForSelector('#pet svg');
  for (const p of [pa, pb]) { await p.waitForSelector('.ringing', { timeout: 20000 }); await p.focus('#pet'); await p.keyboard.press('Enter'); await p.waitForSelector('#play [data-act=games]'); }
  await wait(600); await a.shot('11-menu', pa);
  // Repaso de tres en la mascota
  await pa.click('[data-act=quiz]'); await pa.waitForSelector('#letter:not([hidden]) .qcard'); await wait(200); await a.shot('12-pregunta', pa);
  for (let i = 0; i < 3; i++) { await pa.click('[data-act=show]'); await wait(80); if (!i) await a.shot('13-respuesta', pa); await pa.click(`[data-act="grade:${i ? 1 : 0}"]`); await wait(150); }
  await pa.waitForFunction(() => /2 de 3/.test(document.querySelector('#notice').textContent)); await wait(300); await a.shot('14-fin-repaso', pa); assert(await pa.isHidden('#letter'));
  await pa.evaluate(() => { document.querySelector('#notice').textContent = ''; });
  // Contra su propia mascota
  await pa.click('[data-act=games]'); await wait(100); await a.shot('15-juegos', pa); await pa.click('[data-act=ppt]'); await wait(100); await a.shot('16-rival', pa); await pa.click('[data-act="versus:0"]'); await wait(100); await a.shot('17-manos', pa);
  await pa.click('[data-act="hand:papel"]'); await pa.waitForSelector('#fx .duel'); await wait(500); await a.shot('18-resultado', pa); await wait(2600);
  // Contra la otra persona
  await pa.click('[data-act=games]'); await pa.click('[data-act=ppt]'); await pa.click('[data-act="versus:1"]'); await pa.click('[data-act="hand:papel"]'); await wait(200); await a.shot('19-espera', pa);
  await pb.waitForFunction(() => /ya ha sacado/.test(document.querySelector('#label').textContent), null, { timeout: 9000 }); await b.shot('20-reto', pb);
  await pb.click('[data-act="hand:piedra"]'); await pa.waitForSelector('#fx .duel.won', { timeout: 9000 }); await pb.waitForSelector('#fx .duel.lost', { timeout: 9000 }); await wait(400); await a.shot('21-gana', pa); await b.shot('22-pierde', pb);
  assert.equal(a.saved().duel.win, 1); assert.equal(b.saved().duel.lose, 1); await wait(2600);
  // Visita durante el descanso: Ana va a ver a Marcos
  await pb.click('[data-act=games]'); await wait(100); await pb.click('[data-act=visit]'); await pa.waitForSelector('#fx .visitor', { timeout: 9000 }); await wait(2200); await a.shot('23-visita', pa); assert.equal(Object.values(a.saved().souvenirs).reduce((x, y) => x + y), 4);
  // Qué tal ha ido
  await a.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find((x) => x.getTitle() !== 'Flufli').show());
  const n = a.saved().moods.length; await a.w.evaluate(() => flufli.stop()); await a.w.waitForSelector('#rate:not([hidden])', { timeout: 5000 }); await a.w.click('[data-tab=programas]'); await wait(200); await a.shot('24-caritas'); await a.w.click('#rateFaces [data-v="4"]'); await wait(200);
  assert.equal(a.saved().moods.length, n + 1); assert(await a.w.isHidden('#rate')); assert.equal(await keys(), false); // al acabar suelta las teclas
  await a.app.close(); await b.app.close();
  // La mañana de Reyes
  const r = await launch('reyes', { name: 'Flufli' });
  await r.app.evaluate(() => { const D = Date, off = new D(2027, 0, 6, 10).getTime() - D.now(); globalThis.Date = class extends D { constructor(...x) { if (x.length) super(...x); else super(D.now() + off); } static now() { return D.now() + off; } }; });
  await r.w.evaluate(() => flufli.set({ name: 'Flufli' })); await r.w.waitForSelector('#reyes[open]', { timeout: 5000 }); await wait(200); await r.shot('25-reyes');
  const c = r.saved().coins; await r.w.click('#ryOpen'); await wait(400); await r.shot('26-abierto'); assert.equal(r.saved().coins, c + 150); await r.w.click('#ryOpen'); await wait(300); assert.equal(r.saved().worn.mini, 'camellito'); assert.equal(r.saved().worn.head, 'roscon'); await r.shot('27-puesto');
  await r.app.close(); broker.close(); srv.close();
  assert.deepEqual(errs, []); console.log('TODO OK'); process.exit(0);
})().catch((e) => { console.error(global.errs, e); process.exit(1); });
