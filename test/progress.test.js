const test = require('node:test'), assert = require('node:assert');
const c = require('../src/core'), p = require('../src/progress');
const D = (d, h = 12) => new Date(2026, 11, d, h); // diciembre de 2026: el 21 es lunes
const st = (days, o = {}) => ({ ...c.defaults(), goalDays: Object.fromEntries(days.map((d) => [`2026-12-${String(d).padStart(2, '0')}`, true])), ...o });

test('racha: hoy sin cumplir no la rompe y los días libres no suman', () => {
  assert.equal(p.streak(st([20, 21]), D(22)), 2);
  assert.equal(p.streak(st([20, 21, 22]), D(22)), 3);
  assert.equal(p.streak(st([17, 18, 21]), D(22)), 3); // sábado y domingo libres
  assert.equal(p.streak(st([17, 21], { restDays: 2 }), D(22)), 1); // tres fallos esa semana
  assert.equal(p.streak(st([20, 22], { restDays: 0 }), D(22)), 1);
  assert.equal(p.streak(st([]), D(22)), 0);
  assert.equal(p.streak(st([1]), D(22)), 0);
});
test('días libres restantes', () => {
  assert.equal(p.restLeft(st([20, 21]), D(24)), 0);
  assert.equal(p.restLeft(st([20, 21, 22]), D(24)), 1);
  assert.equal(p.restLeft(st([]), D(24)), 2);
});
test('meta del día: se paga una sola vez', () => {
  const s = c.defaults(); s.history['2026-12-22'] = 59 * c.MIN;
  assert.deepEqual(p.check(s, D(22)), []);
  s.history['2026-12-22'] = 60 * c.MIN;
  assert.equal(p.check(s, D(22)).length, 2); // meta y logro de la primera hora
  assert.equal(s.coins, 30);
  s.goal = 15; assert.deepEqual(p.check(s, D(22)), []); assert.equal(s.coins, 30);
});
test('logros con artículo: se ganan, no se compran', () => {
  const s = c.defaults(); s.coins = 5000;
  assert.equal(c.buy(s, 'gorro-mago'), false); assert.equal(c.wear(s, 'gorro-mago'), false); assert.equal(s.coins, 5000);
  s.history['2026-01-01'] = 50 * 60 * c.MIN; p.check(s, D(22));
  assert.ok(s.owned.includes('gorro-mago')); assert.equal(c.wear(s, 'gorro-mago'), true);
  const n = s.owned.length; p.check(s, D(22)); assert.equal(s.owned.length, n);
});
test('cada premio existe y apunta a su logro', () => {
  const { ITEMS } = require('../src/catalog');
  const won = p.ACHIEVEMENTS.filter((a) => a.item);
  for (const a of won) assert.equal(ITEMS.find((i) => i.id === a.item).prize, a.id);
  assert.equal(ITEMS.filter((i) => i.prize).length, won.length);
});
test('meta semanal conjunta', () => {
  const s = { ...c.defaults(), room: 'X', joint: { min: 120, at: 1 }, friend: { name: 'Ana', week: { key: '2026-12-21', min: 90 } } };
  s.history['2026-12-21'] = 20 * c.MIN; assert.deepEqual(p.check(s, D(22)), []);
  s.history['2026-12-22'] = 10 * c.MIN; assert.match(p.check(s, D(22))[0], /Ana/); assert.equal(s.coins, 50);
  assert.deepEqual(p.check(s, D(22)), []);
  assert.deepEqual(p.check(s, D(29)), []); // semana nueva: los minutos viejos no valen
});
test('unirse a mitad: bloque recortado y extra proporcional', () => {
  const s = c.defaults(), x = new c.Session(s, { id: 'juntos', name: 'P', study: 25, rest: 5, blocks: 2 }, { left: 10 * c.MIN, done: 1 });
  assert.equal(x.left, 10 * c.MIN); x.tick(10 * c.MIN);
  assert.equal(x.phase, 'finished'); assert.equal(x.bonus, 2); assert.equal(s.completed, 0);
});
test('migración desde la 0.3.0', () => {
  const s = c.migrate({ ...c.defaults(), v: 2, history: { '2026-12-20': 70 * c.MIN, '2026-12-19': 5 * c.MIN } });
  assert.deepEqual(s.goalDays, { '2026-12-20': true });
});
