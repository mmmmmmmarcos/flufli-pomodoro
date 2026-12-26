// En un Android de verdad (emulador con root): pantalla apagada, ahorro de batería y cierre a la fuerza. node test/emulador.js app.apk
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), assert = require('assert');
const PKG = 'app.flufli.pomodoro.prueba', OUT = path.join(__dirname, '../resultados');
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 5e7 }), sh = (c) => adb('shell', c);
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const shot = (n) => fs.writeFileSync(path.join(OUT, `android-${n}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 5e7 }));
const log = () => adb('logcat', '-d', '-s', 'Flufli:*');
async function until(what, fn, secs) { for (let i = 0; i < secs; i++) { let v; try { v = await fn(); } catch {} if (v) return v; await wait(1); } throw new Error('No llega: ' + what); }
const rings = () => (log().match(/Timbre: \S+ \S+/g) || []), notes = () => sh('dumpsys notification --noredact').split('NotificationRecord(').slice(1).filter((x) => x.includes(`pkg=${PKG}`));
const pid = () => { try { return sh(`pidof ${PKG}`).trim(); } catch { return ''; } };
async function page() {
  const p = await until('la app', () => pid(), 30);
  await until('la página', () => sh('cat /proc/net/unix').includes('webview_devtools_remote_' + p), 40);
  adb('forward', 'tcp:9333', 'localabstract:webview_devtools_remote_' + p);
  const list = await until('la página', async () => (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.type === 'page'), 30);
  // El WebView no admite connectOverCDP de Playwright: se le habla directamente.
  const ws = new WebSocket(list.webSocketDebuggerUrl), hopes = {}; let n = 0;
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('No conecta con la página')); });
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id && hopes[m.id]) hopes[m.id](m); if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const cmd = (method, params) => new Promise((ok) => { hopes[++n] = ok; ws.send(JSON.stringify({ id: n, method, params })); });
  await cmd('Runtime.enable');
  const w = { async evaluate(fn, arg) { const { result: r } = await cmd('Runtime.evaluate', { expression: `(${fn})(${JSON.stringify(arg) ?? ''})`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; } };
  await until('la interfaz', () => w.evaluate(() => !!document.querySelector('.prog')), 60);
  return [w, { close: async () => ws.close() }];
}
const errs = [];
const open = () => sh(`am start -W -n ${PKG}/app.flufli.pomodoro.MainActivity`);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  adb('root'); await wait(3); adb('wait-for-device');
  adb('install', '-r', process.argv[2]);
  sh('settings put global hide_error_dialogs 1; am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS; am force-stop com.google.android.apps.nexuslauncher'); // a veces se cuelga el lanzador del emulador y su aviso tapa la app
  sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`);
  sh('input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard'); adb('logcat', '-c');
  open();
  let [w, b] = await page();
  console.log('WebView', await w.evaluate(() => navigator.userAgent.match(/Chrome\/[\d.]+/)[0]), 'barra', await w.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top')));
  await wait(2); shot('1-inicio');
  await w.evaluate(() => { localStorage.setItem('guia', '1'); flufli.addProgram({ name: 'Un minuto', study: 1, rest: 1, blocks: 2 }); });
  await wait(1);
  const t0 = Date.now(); await w.evaluate(() => flufli.start()); await wait(4); shot('2-estudio');
  assert.match(sh(`dumpsys activity services ${PKG}`), /isForeground=true/); assert.match(sh('dumpsys alarm'), new RegExp('app.flufli.ALARMA'));
  sh('cmd statusbar expand-notifications'); await wait(2); shot('3-notificacion'); sh('cmd statusbar collapse');
  await b.close();

  console.log('Pantalla apagada y ahorro de batería al máximo');
  sh('input keyevent KEYCODE_SLEEP'); sh('dumpsys battery unplug'); sh('dumpsys deviceidle force-idle');
  const cpu = () => sh(`cat /proc/${pid()}/stat`).split(') ')[1].split(' ').slice(11, 13).reduce((n, x) => n + +x, 0) / 100;
  await wait(8); const c0 = cpu(); await wait(20); console.log('Procesador con la pantalla apagada:', ((cpu() - c0) / 20 * 100).toFixed(1) + ' %');
  await until('el timbre del estudio', () => rings().length === 1, 80);
  const late = (Date.now() - t0) / 1000 - 60; console.log('Suena con', late.toFixed(1), 's de diferencia:', rings()[0]); assert(late < 8);
  await until('que suene', () => /Sonando campanita/.test(log()), 10); assert(notes().some((x) => x.includes('A descansar')));

  console.log('Botón «Empezar el descanso» y cierre a la fuerza de la app');
  sh(`am broadcast -n ${PKG}/app.flufli.pomodoro.RelojReceiver -a app.flufli.SEGUIR`); await wait(5);
  assert.match(sh(`run-as ${PKG} cat shared_prefs/reloj.xml`), /&quot;phase&quot;:&quot;rest&quot;/);
  const old = pid(); sh(`kill -9 ${old}`); await wait(1); console.log('Proceso', old, '->', pid() || 'cerrado');
  await until('el timbre del descanso', () => rings().length === 2, 90); console.log(rings()[1]); assert.match(rings()[1], /restDone marimba/);

  console.log('Al volver a abrir, sigue donde estaba');
  sh('dumpsys deviceidle unforce'); sh('dumpsys battery reset'); sh('input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard'); await wait(1); shot('4-timbre');
  open(); [w, b] = await page(); await wait(4); shot('5-reabierta');
  const s = await w.evaluate(async () => { const d = await flufli.init(); return { phase: d.session.phase, done: d.session.done, coins: d.state.coins, waiting: d.session.waiting }; });
  console.log(s); assert.equal(s.phase, 'restDone'); assert.equal(s.done, 1); assert.equal(s.coins, 1); assert.equal(rings().length, 2);
  await w.evaluate(() => flufli.petClick()); await wait(2);
  sh(`am broadcast -n ${PKG}/app.flufli.pomodoro.RelojReceiver -a app.flufli.MAS`); await wait(3);
  const longer = await w.evaluate(async () => (await flufli.init()).session.left); console.log('Con 5 minutos más quedan', longer, 's'); assert(longer > 300 && longer <= 360);
  await w.evaluate(() => flufli.pause()); await wait(2);
  assert(notes().some((x) => x.includes('En pausa'))); assert(!notes().some((x) => x.includes('Seguimos')));
  sh('input keyevent KEYCODE_BACK'); await wait(1); assert.equal(await w.evaluate(() => document.body.classList.contains('estudiando')), false); shot('6-app');
  for (const t of ['tienda', 'ajustes']) { await w.evaluate((x) => document.querySelector(`[data-tab=${x}]`).click(), t); await wait(1); shot('7-' + t); }
  await w.evaluate(() => flufli.stop()); await wait(2);
  assert.equal(notes().length, 0); assert.doesNotMatch(sh(`dumpsys activity services ${PKG}`), /isForeground=true/);

  console.log('Busca en GitHub y descarga la versión publicada');
  // La app de prueba lleva otro nombre: la descarga llega entera y bien, y solo entonces se rechaza.
  let found; for (let i = 0; i < 4 && !(found && found.sha256); i++) { if (i) await wait(20); found = await w.evaluate(() => probarBusqueda().catch((e) => ({ error: e.message }))); console.log(found); }
  assert.match(found.version || '', /^\d+\.\d+\.\d+$/);
  assert.match(await w.evaluate((x) => Capacitor.Plugins.Flufli.update({ url: x.url, sha256: x.sha256 }).then(() => 'bien', (e) => e.message), found), /no es una versión más nueva/);
  console.log('Se actualiza sola, sin tocar nada, y conserva los datos');
  const next = fs.readFileSync(process.argv[3]), srv = require('http').createServer((q, r) => { r.writeHead(200, { 'content-length': next.length }); r.end(next); });
  await new Promise((r) => srv.listen(8099, r));
  const code = () => +/versionCode=(\d+)/.exec(sh(`dumpsys package ${PKG}`))[1], before = code(), coins = await w.evaluate(async () => (await flufli.init()).state.coins);
  sh(`appops set ${PKG} REQUEST_INSTALL_PACKAGES allow`);
  const sha256 = require('crypto').createHash('sha256').update(next).digest('hex');
  assert.match(await w.evaluate(() => Capacitor.Plugins.Flufli.update({ url: 'http://10.0.2.2:8099/x.apk', sha256: 'mala' }).then(() => 'bien', (e) => e.message)), /no ha llegado bien/);
  await w.evaluate((s) => Capacitor.Plugins.Flufli.update({ url: 'http://10.0.2.2:8099/x.apk', sha256: s }), sha256);
  sh('input keyevent KEYCODE_HOME'); await wait(2);
  w.evaluate(() => Capacitor.Plugins.Flufli.install({ ask: false })).catch(() => {});
  await until('la versión nueva', () => code() > before, 90); console.log('Versión', before, '->', code(), (log().match(/Actualizar: .*/g) || []).join(' | '));
  await wait(3); await b.close(); open(); [w, b] = await page(); await wait(2); shot('8-actualizada');
  assert.equal(await w.evaluate(async () => (await flufli.init()).state.coins), coins); srv.close();
  await b.close(); assert.deepEqual(errs, []); console.log('TODO OK');
})().catch((e) => { try { shot('fallo'); } catch {} console.error(e, errs, '\n', log().split('\n').slice(-40).join('\n')); process.exit(1); });
