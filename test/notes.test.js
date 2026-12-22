const test = require('node:test'), assert = require('node:assert');
const n = require('../src/notes');
const img = (len = 100) => 'data:image/webp;base64,' + 'A'.repeat(len);
test('solo pasan notas válidas', () => {
  assert.equal(n.clean(null), null); assert.equal(n.clean({ text: '   ' }), null); assert.equal(n.clean({ text: 5, img: 'http://x' }), null);
  assert.equal(n.clean({ img: img(50000) }), null); assert.equal(n.clean({ img: 'data:image/svg+xml;base64,AAAA' }), null);
  assert.deepEqual(n.clean({ text: 'x'.repeat(999), paper: 99, z: 1 }), { text: 'x'.repeat(220), img: null, gift: null, paper: 0 });
  assert.equal(n.clean({ text: '', img: img() }).img, img());
});
test('envío, entrega y lectura', () => {
  const a = n.empty(), b = n.empty(), now = 1e12;
  const x = [1, 2, 3].map((i) => n.write(a, { text: 'n' + i }, now)); assert.deepEqual(x.map((y) => y.slot), [0, 1, 2]); assert.equal(new Set(x.map((y) => y.ts)).size, 3);
  assert.equal(n.write(a, { text: 'otra' }, now), null);
  // llegan desordenadas y repetidas (dos servidores)
  for (const y of [x[2], x[0], x[2], x[0]]) n.receive(b, y, 'Ana', now + 5);
  assert.deepEqual(b.in.map((y) => y.text), ['n1', 'n3']);
  let k = n.acks(b), r = n.settle(a, k.got, k.read); assert.deepEqual(r.free, [0, 2]); assert.deepEqual(a.out.map((y) => y.status), ['got', 'sent', 'got']);
  b.in[0].read = true; k = n.acks(b); r = n.settle(a, k.got, k.read); assert.deepEqual(r.free, []); assert.equal(a.out[0].status, 'read'); assert.equal(n.settle(a, k.got, k.read).changed, false);
  assert.equal(n.write(a, { text: 'nueva' }, now).slot, 0);
  // borrar una nota no hace que vuelva a llegar
  b.in = []; assert.equal(n.receive(b, x[0], 'Ana', now + 9), false);
  assert.equal(n.receive(b, { text: 'futuro', ts: now * 2 }, 'Ana', now), false);
});
