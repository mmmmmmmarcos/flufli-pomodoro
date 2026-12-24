const test = require('node:test'), assert = require('assert'), Module = require('module'), path = require('path');
const shim = require('../src/crypto');
/** Carga un módulo de src/ con el cifrado del móvil en lugar del de Node. */
function withShim(file) {
  const f = path.join(__dirname, '../../src', file), old = Module._load;
  delete require.cache[f];
  Module._load = function (id, ...a) { return id === 'crypto' ? shim : old.call(this, id, ...a); };
  try { return require(f); } finally { Module._load = old; delete require.cache[f]; }
}
const pcT = require('../../src/together'), movT = withShim('together.js'), pcC = require('../../src/codes'), movC = withShim('codes.js');
const createEngine = require('../../src/engine'), { defaults, Session } = require('../../src/core');

test('ordenador y móvil se entienden: misma clave, y cada uno abre lo del otro', () => {
  const code = movT.newCode();
  assert.equal(pcT.parseCode(movT.showCode(code)), code);
  const a = pcT.keys(code), b = movT.keys(code), msg = { ts: 1, name: 'Ñandú ❤', n: [1, 2] };
  assert.equal(a.room, b.room);
  assert.equal(Buffer.from(b.key).toString('hex'), a.key.toString('hex'));
  assert.deepEqual(pcT.open(a.key, 't', Buffer.from(movT.seal(b.key, 't', msg))), msg);
  assert.deepEqual(movT.open(b.key, 't', pcT.seal(a.key, 't', msg)), msg);
  assert.equal(movT.open(b.key, 'otro', pcT.seal(a.key, 't', msg)), null);
  assert.equal(movT.open(movT.keys(movT.newCode()).key, 't', pcT.seal(a.key, 't', msg)), null);
});
test('los códigos de regalo dan la misma huella', () => assert.equal(movC.print('Un código-de prueba 123'), pcC.print('Un código-de prueba 123')));

function make(now) {
  const log = [], state = { ...defaults(), custom: [{ id: 'mio-1', name: 'x', study: 10, rest: 5, blocks: 2 }], programId: 'mio-1' };
  const nada = () => {};
  const e = createEngine({ countSleep: true, zone: 'Europe/Madrid', store: { state, save: nada, saveNotes: nada, readNotes: (x) => x }, send: (to, ch) => log.push(ch),
    host: { scale: () => 1, theme: nada, openPet: nada, closePet: nada, placePet: nada, raisePet: nada, showWindow: nada, hideWindow: nada, updates: { get: nada } } });
  return { e, state, log };
}
const M = 60000;
const at = (t, ms) => t.mock.timers.setTime(ms);
test('con la app dormida, lo pulsado en la notificación cuenta a su hora', (t) => {
  const t0 = +new Date(2026, 11, 23, 10);
  t.mock.timers.enable({ apis: ['Date'], now: t0 });
  const { e, state } = make();
  e.calls.start();
  at(t, t0 + 20 * M); // estudio 0-10, espera, descanso 12-17, espera, estudio 18-…
  e.replay([{ at: t0 + 12 * M, what: 'click' }, { at: t0 + 18 * M, what: 'click' }]);
  assert.equal(e.session.phase, 'study');
  assert.equal(e.session.done, 1);
  assert.equal(e.session.left, 8 * M);
  assert.equal(state.coins, 12);
});
test('«+5 min» en la notificación, estudiando y al sonar el timbre', (t) => {
  const t0 = +new Date(2026, 11, 23, 10);
  t.mock.timers.enable({ apis: ['Date'], now: t0 });
  const { e, state } = make();
  e.calls.start();
  at(t, t0 + 25 * M); // 10 + 5, suena a los 15; a los 17, cinco más: acaba a los 22
  e.replay([{ at: t0 + 8 * M, what: 'more' }, { at: t0 + 17 * M, what: 'more' }]);
  assert.equal(e.session.phase, 'studyDone'); assert.equal(e.session.done, 1); assert.equal(state.coins, 20);
});
test('la pausa de la notificación no suma minutos', (t) => {
  const t0 = +new Date(2026, 11, 23, 10);
  t.mock.timers.enable({ apis: ['Date'], now: t0 });
  const { e, state } = make();
  e.calls.start();
  at(t, t0 + 60 * M);
  e.replay([{ at: t0 + 3 * M, what: 'pause' }, { at: t0 + 50 * M, what: 'click' }, { at: t0 + 52 * M, what: 'pause' }]);
  assert.equal(e.session.paused, true);
  assert.equal(e.session.left, 5 * M);
  assert.equal(state.coins, 5);
});
test('si acaba dormida, se queda esperando y no cuenta de más', (t) => {
  const t0 = +new Date(2026, 11, 23, 10);
  t.mock.timers.enable({ apis: ['Date'], now: t0 });
  const { e, state } = make();
  e.calls.start();
  at(t, t0 + 90 * M);
  e.replay([]);
  assert.equal(e.session.phase, 'studyDone');
  assert.equal(state.coins, 10);
});
test('al pasar la medianoche, cada día se lleva sus minutos', (t) => {
  const t0 = +new Date(2026, 11, 23, 23, 57);
  t.mock.timers.enable({ apis: ['Date'], now: t0 });
  const { e, state } = make();
  e.calls.start();
  at(t, t0 + 8 * M);
  e.replay([]);
  assert.deepEqual(state.history, { '2026-12-23': 3 * M, '2026-12-24': 5 * M });
});
test('una sesión guardada sigue donde estaba al volver a abrir', (t) => {
  const t0 = +new Date(2026, 11, 23, 10);
  t.mock.timers.enable({ apis: ['Date'], now: t0 });
  const a = make();
  a.e.calls.start();
  at(t, t0 + 4 * M); a.e.replay([]);
  const live = JSON.parse(JSON.stringify(a.e.live())), b = make();
  Object.assign(b.state, JSON.parse(JSON.stringify(a.state)));
  b.e.resume(live);
  at(t, t0 + 9 * M); b.e.replay([]);
  assert.equal(b.e.session.left, 1 * M);
  assert.equal(b.state.coins, 9);
  assert.equal(b.e.session.earned, 9);
  assert(b.e.session instanceof Session);
});

test('elige la versión de Android más nueva, y solo si ya tiene su APK', () => {
  const { pick } = require('../src/actualizar'), h = 'sha256:' + 'a'.repeat(64);
  const r = (tag_name, extra = {}, name = 'Flufli.apk') => ({ tag_name, draft: false, assets: [{ name, digest: h, browser_download_url: 'https://x/' + tag_name }], ...extra });
  const list = [r('v9.0.0', {}, 'Instalador.exe'), r('android-v0.10.0'), r('android-v0.9.0'), r('android-v0.11.0', { assets: [] }), r('android-v0.12.0', { draft: true }), r('v9.9.9')];
  assert.deepEqual(pick(list, '0.2.0'), { version: '0.10.0', url: 'https://x/android-v0.10.0', sha256: 'a'.repeat(64) });
  assert.equal(pick(list, '0.10.0'), null);
  assert.equal(pick({ message: 'límite' }, '0.1.0'), null);
});
