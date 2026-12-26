const test = require('node:test'), assert = require('node:assert');
const t = require('../src/together'), core = require('../src/core'), progress = require('../src/progress');
const M = 60000, T0 = Date.UTC(2026, 11, 24, 15), P = { name: 'x', study: 25, rest: 5, blocks: 2 };
const friend = (o) => ({ ...t.clean({ ts: T0, name: 'Ana', phase: 'study', done: 0, endsAt: T0 + 25 * M, program: P }), ...o });
const at = (f, m) => { const { phase, done, online, guess } = t.presume(f, T0 + m * M); return [phase, done, online, guess]; };
test('si el móvil de la otra persona calla, se supone que sigue hasta acabar su programa', () => {
  const f = friend();
  assert.deepEqual(at(f, 1), ['study', 0, true, false]);
  assert.deepEqual(at(f, 20), ['study', 0, true, false]); // antes salía dormida a los dos minutos y medio
  assert.deepEqual(at(f, 25.5), ['studyDone', 1, true, true]);
  assert.deepEqual(at(f, 28), ['rest', 1, true, true]);
  assert.deepEqual(at(f, 40), ['study', 1, true, true]);
  assert.deepEqual(at(f, 57), ['finished', 2, true, true]);
  assert.deepEqual(at(f, 90), ['finished', 2, false, true]);
  assert.equal(t.presume(f, T0 + 40 * M).endsAt, T0 + 55 * M);
});
test('si ha dicho algo, vale lo que ha dicho', () => {
  assert.equal(t.presume(friend({ phase: 'off' }), T0 + M).online, false);
  assert.equal(t.presume(friend({ phase: 'idle' }), T0 + M).online, true);
  assert.equal(t.presume(friend({ phase: 'idle' }), T0 + 5 * M).online, false);
  assert.deepEqual(at(friend({ paused: true }), 60), ['study', 0, true, false]);
  assert.equal(t.presume(friend({ paused: true }), T0 + 200 * M).online, false);
  assert.deepEqual(at(friend({ phase: 'studyDone', done: 1, endsAt: 0 }), 2), ['studyDone', 1, true, false]);
  assert.deepEqual(at(friend({ phase: 'studyDone', done: 1, endsAt: 0 }), 4), ['rest', 1, true, true]);
  assert.equal(t.presume(null), null);
});
test('las invitaciones caducan y se limpian', () => {
  assert.deepEqual(t.cleanInvite({ ts: T0, program: { study: 9999, rest: 5, blocks: 2, name: 'a', malo: 1 } }, T0 + M).program, { name: 'a', study: 180, rest: 5, blocks: 2 });
  assert.equal(t.cleanInvite({ ts: T0, program: P }, T0 + 11 * M), null);
  assert.equal(t.cleanInvite({ ts: T0, cancel: true }, T0 + M).cancel, true);
  assert.equal(t.cleanInvite('x'), null);
});
test('alargar 5 minutos, estudiando o al sonar el timbre, con un tope', () => {
  const s = new core.Session(core.defaults(), { id: 'a', ...P });
  s.tick(21 * M); assert.equal(s.extend(), true); assert.equal(s.left, 9 * M); assert.equal(s.view().total, 30 * 60);
  s.tick(9 * M); assert.equal(s.phase, 'studyDone'); assert.equal(s.done, 1);
  assert.equal(s.extend(), true); assert.deepEqual([s.phase, s.done, s.left], ['study', 0, 5 * M]);
  s.tick(5 * M); assert.equal(s.done, 1); assert.equal(s.state.coins, 35);
  s.click(); assert.equal(s.extend(), false); // en el descanso no
  s.tick(5 * M); s.click(); for (let i = 0; i < 6; i++) assert.equal(s.extend(), true); assert.equal(s.extend(), false);
});
test('resumen de la semana pasada', () => {
  const s = core.defaults(), mon = new Date(2026, 11, 28, 9);
  assert.equal(progress.lastWeek(s, mon), null);
  s.history = { '2026-12-15': 60 * M, '2026-12-21': 30 * M, '2026-12-23': 90 * M, '2026-12-28': 500 * M };
  s.subjects = [{ id: 'a', name: 'Redes' }, { id: 'b', name: 'Mates' }, { id: 'c', name: 'Vieja', hidden: true }];
  s.bySubject = { a: { '2026-12-23': 90 * M }, b: { '2026-12-21': 10 * M } };
  assert.deepEqual(progress.lastWeek(s, mon), { total: 120, best: '2026-12-23', bestMin: 90, days: 2, before: 60, weak: { name: 'Mates', min: 10 } });
});
test('sincronizar: paso a su bloque y a su reloj sin ganar ni perder minutos', () => {
  const s = new core.Session(core.defaults(), { id: 'a', ...P });
  s.tick(10 * M);
  s.align(friend({ phase: 'rest', done: 1, endsAt: T0 + 3 * M }), T0);
  assert.deepEqual([s.phase, s.done, s.left, s.program.id, s.state.coins], ['rest', 1, 3 * M, 'a', 10]);
  s.align(friend({ endsAt: T0 + 28 * M, program: { name: 'y', study: 25, rest: 5, blocks: 4 } }), T0);
  assert.deepEqual([s.phase, s.done, s.left, s.extra, s.program.id, s.view().total], ['study', 0, 28 * M, 1, 'juntos', 1800]);
  s.paused = true; s.align(friend(), T0); assert.equal(s.paused, false);
});
