// Recorre la interfaz del móvil en un navegador, con la parte nativa simulada: npm run web && npm run test:pantallas
const { chromium } = require('../../node_modules/playwright-core');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const WWW = path.join(__dirname, '../www'), OUT = path.join(__dirname, '../resultados');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const { ACHIEVEMENTS } = require('../../src/progress');
function fake(seed) { // la parte nativa, en memoria del navegador
  if (window !== top) return;
  const K = 'archivo:', diary = JSON.parse(localStorage.getItem('diario') || '[]');
  if (!localStorage.getItem(K + 'flufli.json') && seed) localStorage.setItem(K + 'flufli.json', seed);
  window.FLUFLI_BROKERS = [];
  window.pulsar = (what, at) => { diary.push({ id: (diary.at(-1)?.id || 0) + 1, at, what }); localStorage.setItem('diario', JSON.stringify(diary)); };
  window.llamadas = [];
  window.FlufliNativo = {
    async readFile({ name }) { return { text: localStorage.getItem(K + name) }; },
    async writeFile({ name, text }) { localStorage.setItem(K + name, text); },
    async sync(s) { window.llamadas.push(s); return { stale: diary.some((e) => e.id > s.ack) }; },
    async drain({ ack }) { return { events: diary.filter((e) => e.id > ack) }; },
    async status() { return { notifications: false, exact: true, battery: false, xiaomi: true, debug: true }; },
    async keepOn() {}, async theme() {}, async askNotifications() {}, async open() {}, addListener() {},
  };
}
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(WWW, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (q.url === '/favicon.ico') { r.writeHead(204); return r.end(); }
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.once('listening', r));
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const seed = JSON.stringify({ v: 3, unlocked: Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, '2026-12-01'])), coins: 640, theme: 'pastel', name: 'Pelusa', owned: ['gorrolana', 'bufanda'], worn: { head: 'gorrolana', neck: 'bufanda', mini: 'ranita' },
    subjects: [{ id: 'redes1', name: 'Redes', c: 0 }], cards: [['¿En qué capa trabaja un router?', 'En la de red, la 3'], ['Puerto de HTTPS', '443'], ['¿Bits de una IPv4?', '32']].map(([q, a], i) => ({ id: 'c' + i, s: 'redes1', q, a, box: i, due: '' })),
    moods: [4, 4, 3, 2, 3, 2, 4].map((v, i) => ({ at: new Date(2026, 11, 10 + i, i % 2 ? 22 : 10).getTime(), min: 50, s: 'redes1', v })),
    history: { '2026-12-21': 70 * 6e4, '2026-12-22': 130 * 6e4 }, custom: [{ id: 'mio-1', name: 'Prueba', study: 10, rest: 5, blocks: 2 }], programId: 'mio-1',
    exams: [{ id: 'e1', title: 'Parcial de Redes', date: '2027-01-08', time: null, uid: null, subjectId: null }], tasks: [{ id: 't1', text: 'Repasar el tema 3', done: false }] });
  const errs = global.errs = [];
  for (const [who, width, height] of [['movil', 392, 850], ['tableta', 1280, 780], ['tableta-vertical', 800, 1260]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true, locale: 'es-ES', timezoneId: 'Europe/Madrid' });
    await ctx.addInitScript(fake, seed);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(who + ': ' + e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(who + ': ' + m.text()));
    await p.clock.install({ time: new Date('2026-12-23T10:00:00') });
    const shot = (n) => p.screenshot({ path: path.join(OUT, `${who}-${n}.png`) });
    const wait = (ms) => p.clock.runFor(ms);
    await p.goto(url); await p.waitForSelector('.prog'); await wait(500);
    await shot('1-programas');
    for (const t of ['calendario', 'tienda', 'logros', 'juntos', 'ajustes']) {
      await p.tap(`[data-tab=${t}]`); await wait(100); await shot('2-' + t);
      const wide = await p.evaluate(() => [document.documentElement, document.getElementById('panel')].map((e) => e.scrollWidth - e.clientWidth));
      assert(Math.max(...wide) <= 1, `${who}: ${t} se sale por un lado (${wide})`);
    }
    await p.tap('[data-tab=calendario]');
    for (const v of ['semana', 'examenes', 'asignaturas', 'repaso', 'ritmo']) {
      await p.tap(`[data-calview=${v}]`); await wait(100); if (v === 'repaso') { await p.tap('[data-deck=redes1]'); await wait(100); } await shot('3-' + v);
      assert(await p.evaluate(() => document.getElementById('panel').scrollWidth - document.getElementById('panel').clientWidth) <= 1, `${who}: ${v} se sale por un lado`);
    }
    await p.tap('[data-calview=repaso]'); await p.tap('[data-quiz]'); await wait(200); await p.tap('#qzShow'); await wait(100); await shot('3-pregunta'); await p.evaluate(() => document.getElementById('quiz').close());
    await p.evaluate(() => { document.getElementById('rate').hidden = false; }); await wait(100); await shot('3-caritas'); await p.tap('#rateNo');
    await p.evaluate(() => guest({ gift: 'flor', face: null, worn: { fur: 'pelo-pixel', look: 'cara-pixel', head: 'gorra', mini: 'pollito' } })); await p.evaluate(() => { document.getElementById('guest').style.animation = 'none'; document.getElementById('guest').style.opacity = 1; }); await shot('3-invitada'); await p.evaluate(() => { document.getElementById('guest').innerHTML = ''; });
    await p.tap('[data-tab=tienda]'); await p.tap('[data-kind=mini]'); await wait(100); await shot('3-companeros');
    await p.tap('[data-do=start]'); await p.waitForSelector('#guia[open]'); await shot('4-guia'); await p.tap('#guia .go');
    await p.waitForSelector('#mascota'); const pet = p.frameLocator('#mascota'); await pet.locator('svg .body').first().waitFor(); await wait(1500);
    await shot('5-estudio');
    for (const m of ['ok', 'sleep', 'happy']) { const c = await p.evaluate((x) => localStorage.getItem(`archivo:cara-${x}.png`), m); assert(c && c.length > 9000, 'falta el dibujo de la notificación'); fs.writeFileSync(path.join(OUT, `cara-${m}.png`), Buffer.from(c.split(',')[1], 'base64')); }
    const clock = async () => (await pet.locator('#clock').textContent()).trim();
    assert.match(await clock(), /^09:5\d$/);
    // Dormido: acaba el estudio, se pulsa «Seguir» en la notificación dos minutos después, y se vuelve a abrir.
    const t0 = await p.evaluate(() => llamadas.findLast((x) => x.on).at);
    await p.clock.pauseAt(new Date(t0 + 12 * 6e4 - 1)); await p.evaluate((at) => pulsar('click', at), t0 + 12 * 6e4);
    await p.clock.setFixedTime(new Date(t0 + 13 * 6e4)); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await wait(600);
    await shot('6-descanso');
    assert.equal(await p.evaluate(() => llamadas.at(-1).phase), 'rest'); assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('archivo:flufli.json')).coins), 650);
    await pet.locator('[data-act=quiz]').tap(); await wait(300); await pet.locator('[data-act=show]').tap(); await wait(200); await shot('6b-repaso'); await pet.locator('[data-act=menu]').tap(); await wait(100);
    await pet.locator('[data-act=games]').tap(); await wait(100); await pet.locator('[data-act=ppt]').tap(); await wait(100); await pet.locator('[data-act="hand:papel"]').tap(); await wait(500); await shot('6c-manos'); await wait(2600); await pet.locator('[data-act=games]').tap(); await wait(100); await pet.locator('[data-act=menu]').tap(); await wait(100);
    if (who === 'movil') { // caricia con el dedo, menú, atrás y cierre de la app a mitad
      await p.tap('[data-movil=menu]'); await wait(200); await shot('7-menu'); assert.equal(await p.evaluate(() => flufliAtras()), true);
      const b = await pet.locator('#pet').boundingBox(), cdp = await ctx.newCDPSession(p), T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await T('touchStart', b.x + b.width * 0.3, b.y + b.height * 0.6); for (let i = 0; i < 30; i++) await T('touchMove', b.x + b.width * (0.35 + 0.3 * (i % 2)), b.y + b.height * 0.6); await T('touchEnd'); await wait(400);
      await shot('8-caricia'); assert(await p.evaluate(() => JSON.parse(localStorage.getItem('archivo:flufli.json')).live.play?.caress), 'la caricia no llega');
      assert.equal(await p.evaluate(() => flufliAtras()), true); await wait(200); await shot('9-app-con-sesion'); assert.equal(await p.evaluate(() => flufliAtras()), false);
      await p.reload(); await p.waitForSelector('#mascota'); await wait(800); await pet.locator('svg .body').first().waitFor(); assert.equal(await p.evaluate(() => llamadas.at(-1).phase), 'rest'); await shot('10-reabierta');
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
  assert.deepEqual(errs, []); console.log('TODO OK');
})().catch((e) => { console.error(e, global.errs); process.exit(1); });
