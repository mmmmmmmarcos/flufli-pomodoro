const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const c = require('../src/core'), b = require('../src/backup'), t = require('../src/tasks');
test('tareas', () => {
  const s = c.defaults(); assert.equal(t.add(s, '  '), false); assert.ok(t.add(s, ' Tema   3 ')); assert.ok(t.add(s, 'Tema 4')); assert.equal(s.tasks[0].text, 'Tema 3');
  assert.equal(t.toggle(s, s.tasks[0].id, '2026-12-23'), true); assert.equal(t.next(s).text, 'Tema 4');
  t.tidyUp(s, '2026-12-23'); assert.equal(s.tasks.length, 2); t.tidyUp(s, '2026-12-24'); assert.deepEqual(s.tasks.map((x) => x.text), ['Tema 4']);
  for (let i = 0; i < 20; i++) t.add(s, 'x' + i); assert.equal(s.tasks.length, t.MAX);
});
test('copia: ida y vuelta, sin lo que es de cada ordenador', () => {
  const s = { ...c.defaults(), coins: 77, name: 'Pelusa', room: 'ABC', deviceId: 'yo', petPos: { x: 1, y: 2 }, owned: ['corona'], history: { '2026-12-22': 60000 }, bellStudy: 'propio', customSound: 'a.mp3', goal: 137 };
  s.worn.head = 'corona';
  const box = { in: [{ ts: 5, from: 'Ana', read: true, text: 'hola', img: null, paper: 1, gift: null }], out: [], seen: [5] };
  let r = b.unpack(b.pack(s, box, 'data:audio/mpeg;base64,AA'));
  assert.deepEqual([r.state.coins, r.state.name, r.state.room, r.state.deviceId, r.state.petPos, r.state.goal, r.state.bellStudy, r.state.worn.head], [77, 'Pelusa', 'ABC', null, null, 137, 'propio', 'corona']);
  assert.equal(r.notes.in[0].text, 'hola'); assert.deepEqual(r.state.history, s.history);
  r = b.unpack(b.pack(s, box, null)); assert.equal(r.state.bellStudy, 'campanita'); assert.equal(r.state.customSound, null);
});
test('copias que no lo son, rotas o manipuladas', () => {
  for (const x of ['', '{', '[]', '{"flufli":1}', '{"flufli":1,"state":{}}', '{"flufli":2,"state":{"coins":1,"history":{}}}']) assert.equal(b.unpack(x), null, x);
  const r = b.unpack(JSON.stringify({ flufli: 1, notes: 'x', state: { coins: 5.9, history: { mal: 1, '2026-01-01': 'x', '2026-01-02': 5 }, owned: ['corona', '<b>'], worn: { head: 'taller', bg: 'taller' }, name: 5, goal: 'x', custom: [{ id: '"><img', name: 'x', study: 1, rest: 1, blocks: 1 }], subjects: [{ id: 'a', name: 'R', color: 'red;' }], exams: 7, tasks: [{ id: 't1', text: 'ok', done: null }, 3], face: 'http://x', __proto__: { z: 1 } } })).state;
  assert.equal(r.coins, 5); assert.deepEqual(r.history, { '2026-01-02': 5 }); assert.deepEqual(r.owned, ['corona']); assert.equal(r.worn.head, null); assert.equal(r.worn.bg, 'taller');
  assert.equal(r.name, 'Flufli'); assert.equal(r.goal, 60); assert.deepEqual([r.custom, r.subjects, r.exams, r.tasks.length, r.face], [[], [], [], 1, null]);
});
test('copia diaria: una por día y como mucho siete', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'flufli-')); b.daily(d, '2026-12-01'); assert.equal(fs.existsSync(path.join(d, 'copias')), false);
  fs.writeFileSync(path.join(d, 'flufli.json'), 'uno'); for (let i = 1; i < 12; i++) b.daily(d, `2026-12-${String(i).padStart(2, '0')}`);
  fs.writeFileSync(path.join(d, 'flufli.json'), 'dos'); b.daily(d, '2026-12-11');
  const l = fs.readdirSync(path.join(d, 'copias')).sort(); assert.equal(l.length, 7); assert.equal(l[0], 'flufli-2026-12-05.json'); assert.equal(fs.readFileSync(path.join(d, 'copias', l[6]), 'utf8'), 'uno');
});
test('códigos de regalo: gratis con el código, 850 para el resto', () => {
  const k = require('../src/codes'), s = c.defaults(), codes = [{ print: k.print('PRUEBA-12345'), set: 'set-barbara' }], set = c.SETS.find((x) => x.id === 'set-barbara');
  assert.equal(c.setPrice(s, set), 850);
  for (const x of ['', 'PRUEBA', 'PRUEBA-12346', null, 'barbara', 'HUELLA']) { assert.equal(k.redeem(s, x, codes), null); assert.equal(k.redeem(s, x), null); }
  s.owned.push('capucha'); codes[0].extra = ['peluche-barbara']; assert.equal(k.redeem(s, ' prueba 12345 ', codes).id, 'set-barbara'); assert.equal(s.owned.length, 6); assert.equal(s.coins, 0); assert.equal(c.setPrice(s, set), 0);
  assert.equal(k.redeem(s, 'PRUEBA-12345', codes), 'tenido'); assert.equal(s.owned.length, 6);
});
test('muebles: comprar coloca, repetir recoge, y no se salen de la habitación', () => {
  const s = c.defaults(); s.coins = 9999;
  assert.ok(c.buy(s, 'gatito')); assert.deepEqual(s.decor, [{ id: 'gatito', x: 22, y: 73 }]); assert.equal(s.worn.mueble, undefined);
  assert.ok(c.moveDecor(s, 'gatito', 500, -5)); assert.deepEqual(s.decor[0], { id: 'gatito', x: 98, y: 6 }); assert.equal(c.moveDecor(s, 'gatito', NaN, 1), false); assert.equal(c.moveDecor(s, 'mesa', 1, 1), false);
  c.wear(s, 'gatito'); assert.equal(s.decor.length, 0); assert.equal(c.wear(s, 'mesa'), false);
  const all = c.ITEMS.filter((i) => i.slot === 'mueble'); for (const i of all) c.buy(s, i.id); assert.equal(s.decor.length, c.MAX_DECOR); assert.ok(s.owned.includes(all.at(-1).id));
  const f = require('../src/together').clean({ ts: 1, decor: [{ id: 'gatito', x: 'a', y: 999 }, { id: 'corona' }, null, { id: '__proto__' }] }); assert.deepEqual(f.decor, [{ id: 'gatito', x: 2, y: 78 }]);
  const g = require('../src/gifts'), t = c.defaults(); g.accept(t, 'tipi'); g.wear(t, 'tipi'); g.wear(t, 'tipi'); assert.equal(t.decor.length, 1); assert.equal(t.worn.mueble, undefined);
});
test('tamaño libre dentro de los límites', () => {
  const s = c.defaults(); for (const [v, r] of [[1.234, 1.23], [9, 2.5], [0.01, 0.4], [NaN, 0.4], ['2', 0.4]]) { c.applySettings(s, { petSize: v }); assert.equal(s.petSize, r); }
});
