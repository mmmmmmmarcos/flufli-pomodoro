const test = require('node:test'), assert = require('node:assert');
const c = require('../src/core'), b = require('../src/bond');
const rest = () => { const s = c.defaults(), x = new c.Session(s, c.PROGRAMS[0]); s.coins = 100; x.start('rest'); return [s, x]; };
test('solo en el descanso', () => {
  const s = c.defaults(), x = new c.Session(s, c.PROGRAMS[0]);
  assert.equal(b.interact(s, x, 'caress').ok, false); assert.equal(b.interact(s, null, 'caress').ok, false);
  x.start('rest'); x.paused = true; assert.equal(b.interact(s, x, 'idea').ok, false); assert.equal(s.bond, 0);
});
test('cada cosa puntúa lo justo y se renueva en el siguiente descanso', () => {
  const [s, x] = rest();
  for (let i = 0; i < 9; i++) b.interact(s, x, 'caress'); assert.equal(s.bond, 5);
  assert.equal(b.interact(s, x, 'snack', 'helado').ok, true); assert.equal(s.coins, 90); assert.equal(b.interact(s, x, 'snack', 'manzana').ok, false);
  assert.equal(b.interact(s, x, 'snack', 'x').ok, false);
  assert.equal(b.interact(s, x, 'idea').ok, true); assert.equal(b.interact(s, x, 'idea').ok, false); assert.equal(s.coins, 92);
  b.interact(s, x, 'ball', 4); assert.equal(s.bond, 14); b.interact(s, x, 'ball', 7); b.interact(s, x, 'ball', 9); assert.equal(s.bond, 17); assert.equal(s.ballBest, 9);
  b.interact(s, x, 'ball', 'x'); assert.equal(s.ballBest, 9);
  x.start('study'); x.start('rest'); const r = b.interact(s, x, 'snack', 'galleta'); assert.equal(r.news.length, 1); assert.equal(s.coins, 92 - 5 + 20);
});
test('sin monedas solo hay comida gratis; niveles', () => {
  const [s, x] = rest(); s.coins = 0;
  assert.equal(b.interact(s, x, 'snack', 'galleta').ok, false); assert.equal(b.interact(s, x, 'snack', 'manzana').ok, true); assert.equal(s.coins, 0);
  assert.deepEqual([0, 19, 20, 60, 200, 899, 900, 1e6].map(b.levelOf), [1, 1, 2, 3, 5, 9, 10, 10]);
  assert.equal(b.summary({ bond: 70, ballBest: 0 }).points, 10);
});
