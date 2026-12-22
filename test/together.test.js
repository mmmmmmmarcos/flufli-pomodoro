const test = require('node:test'), assert = require('node:assert'), net = require('net');
const t = require('../src/together');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 6000) => { for (let i = 0; i < ms / 50; i++) { if (f()) return; await wait(50); } throw new Error('no llegó: ' + f); };
async function broker() {
  const { Aedes } = require('aedes');
  const a = await Aedes.createBroker(), s = net.createServer(a.handle);
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  return { a, url: `mqtt://127.0.0.1:${s.address().port}`, close: () => new Promise((r) => a.close(() => s.close(r))) };
}
const status = (name, o = {}) => ({ name, worn: { fur: 'rosa', head: 'flor' }, phase: 'study', endsAt: Date.now() + 60000, program: { name: 'Clásico', study: 25, rest: 5, blocks: 4 }, week: { key: '2026-12-21', min: 30 }, joint: { min: 600, at: 0 }, ...o });

test('códigos', () => {
  const c = t.newCode();
  assert.equal(t.parseCode(t.showCode(c)), c); assert.equal(t.parseCode(' ' + t.showCode(c).toLowerCase() + '\n'), c);
  assert.equal(t.parseCode('FLUFLI-123'), null); assert.equal(t.parseCode(null), null);
});
test('cifrado: otro código o mensaje tocado no se lee', () => {
  const a = t.keys(t.newCode()), b = t.keys(t.newCode()), m = t.seal(a.key, 'x', { n: 1 });
  assert.deepEqual(t.open(a.key, 'x', m), { n: 1 });
  assert.equal(t.open(b.key, 'x', m), null); assert.equal(t.open(a.key, 'y', m), null);
  m[m.length - 1] ^= 1; assert.equal(t.open(a.key, 'x', m), null); assert.notEqual(a.room, b.room);
});
test('lo que llega se limpia', () => {
  const f = t.clean({ ts: 1, name: 'x'.repeat(99), worn: { fur: '__proto__', head: 'taller' }, face: 'data:image/svg+xml;base64,AAAA', phase: 'x', program: { study: 1e9 }, week: { min: NaN } });
  assert.equal(f.name.length, 18); assert.equal(f.worn.fur, null); assert.equal(f.worn.head, null); assert.equal(f.face, null);
  assert.equal(f.phase, 'off'); assert.equal(f.program.study, 180); assert.equal(f.week.min, 0); assert.equal(t.clean(null), null);
});
test('dos personas se ven, se animan y siguen si cae un servidor', async () => {
  const b1 = await broker(), b2 = await broker(), code = t.newCode(), seen = { a: [], b: [] }, cheers = [], raw = [];
  b1.a.on('publish', (p) => { if (p.topic.startsWith('flufli')) raw.push(p.payload.toString('latin1')); });
  const mk = (id, name) => t.connect({ code, id, brokers: [b1.url, b2.url], me: () => status(name), onFriend: (f) => seen[id].push(f), onCheer: () => cheers.push(id), onStatus() {} });
  const a = mk('a', 'Marcos'); await until(() => a.connected()); await wait(1000);
  const b = mk('b', 'Ana'); // llega después y recibe el estado guardado
  await until(() => seen.a.length && seen.b.length);
  assert.equal(seen.b[0].name, 'Marcos'); assert.equal(seen.a[0].name, 'Ana'); assert.equal(seen.a[0].worn.head, 'flor');
  assert.ok(raw.length && raw.every((x) => !x.includes('Ana') && !x.includes('Marcos')));
  a.cheer(); await until(() => cheers.length); await wait(300); assert.deepEqual(cheers, ['b']); // una vez, aunque lleguen dos copias
  await b1.close(); await wait(300);
  const n = seen.b.length; a.publish(); await until(() => seen.b.length > n);
  a.stop(true); b.stop(true); await wait(300); await b2.close();
});
test('una nota espera en el servidor hasta que la otra persona se conecta', async () => {
  const b1 = await broker(), code = t.newCode(), got = [], raw = [];
  b1.a.on('publish', (p) => { if (p.topic.includes('/note/')) raw.push(p.payload); });
  const note = { ts: Date.now(), slot: 1, text: 'hola Ana', img: null, paper: 2 };
  const mk = (id, o) => t.connect({ code, id, brokers: [b1.url], me: () => status(id), onFriend() {}, onCheer() {}, onStatus() {}, ...o });
  const a = mk('a', { pendingNotes: () => [note], onNote: () => assert.fail('no debe recibir la suya') }); await until(() => raw.length);
  a.stop(); await wait(200);
  let b = mk('b', { onNote: (n) => got.push(n) }); await until(() => got.length); assert.equal(got[0].text, 'hola Ana'); assert.ok(!raw[0].includes('hola'));
  b.stop(); const a2 = mk('a', {}); await until(() => a2.connected()); a2.clearNote(1); await wait(300);
  b = mk('b', { onNote: (n) => got.push(n) }); await until(() => b.connected()); await wait(400); assert.equal(got.length, 1);
  a2.stop(); b.stop(); await wait(200); await b1.close();
});
