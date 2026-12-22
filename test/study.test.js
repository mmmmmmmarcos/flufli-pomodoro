const test = require('node:test'), assert = require('node:assert');
const c = require('../src/core'), t = require('../src/study'), g = require('../src/gifts'), n = require('../src/notes');
const NOW = new Date(2026, 11, 22, 22, 0);
const ics = (body) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\n${body}\r\nEND:VCALENDAR`;
const ev = (l) => ['BEGIN:VEVENT', ...l, 'END:VEVENT'].join('\r\n');
test('horas por asignatura', () => {
  const s = c.defaults(), a = t.addSubject(s, ' Redes '), x = new c.Session(s, c.PROGRAMS[0]);
  x.tick(60000, NOW); assert.deepEqual(s.bySubject, {});
  c.applySettings(s, { subjectId: a.id }); x.tick(120000, NOW); assert.equal(s.bySubject[a.id]['2026-12-22'], 120000); assert.equal(s.history['2026-12-22'], 180000);
  c.applySettings(s, { subjectId: 'x' }); assert.equal(s.subjectId, a.id);
  t.removeSubject(s, a.id); assert.equal(s.subjectId, null); assert.ok(s.bySubject[a.id]);
  assert.equal(t.addSubject(s, 'redes').id, a.id); assert.equal(s.subjects.length, 1); assert.equal(t.addSubject(s, '  '), null);
});
test('meta y días libres a medida', () => {
  const s = c.defaults(); c.applySettings(s, { goal: 137, restDays: 5, joint: 26 * 60 }); assert.deepEqual([s.goal, s.restDays, s.joint.min], [137, 5, 1560]);
  c.applySettings(s, { goal: 1, restDays: 99, joint: NaN }); assert.deepEqual([s.goal, s.restDays, s.joint.min], [5, 6, 1560]);
});
test('exámenes: orden, cuenta atrás y asignatura por el nombre', () => {
  const s = c.defaults(), a = t.addSubject(s, 'Matemáticas');
  assert.ok(t.addExam(s, { title: 'Final de matematicas', date: '2027-01-15', time: '09:00' })); assert.ok(t.addExam(s, { title: 'Hoy', date: '2026-12-22' })); t.addExam(s, { title: 'Pasado', date: '2026-12-21' });
  assert.equal(t.addExam(s, { title: 'Mal', date: '2026-02-30' }), false); assert.equal(t.addExam(s, { title: 'Hoy', date: '2026-12-22' }), false); assert.equal(t.addExam(s, null), false);
  const u = t.upcoming(s, NOW); assert.deepEqual(u.map((e) => e.days), [0, 24]); assert.equal(u[1].subjectId, a.id); assert.match(t.countdown(u[1]), /24 días/);
  assert.equal(t.upcoming({ exams: [{ title: 'x', date: '2027-03-29' }] }, new Date(2027, 2, 27, 23, 30))[0].days, 2); // cambio de hora
});
test('leer .ics: líneas partidas, comas, horas, cancelados, pasados y avisos', () => {
  const r = t.readIcs(ics([
    ev(['UID:1', 'DTSTART;TZID=Europe/Madrid:20270115T090000', 'SUMMARY:Examen final\\, Redes de ', ' Computadores', 'BEGIN:VALARM', 'SUMMARY:aviso', 'END:VALARM']),
    ev(['UID:2', 'DTSTART;VALUE=DATE:20270110', 'SUMMARY;LANGUAGE="es:ES":Cumple: Ana']),
    ev(['UID:3', 'DTSTART:20270112T230000Z', 'SUMMARY:Parcial']), ev(['UID:4', 'DTSTART:20200101', 'SUMMARY:Examen viejo']),
    ev(['UID:5', 'DTSTART:20270113', 'SUMMARY:Examen anulado', 'STATUS:CANCELLED']), ev(['UID:6', 'SUMMARY:Sin fecha']),
  ].join('\r\n')), NOW);
  assert.deepEqual(r.map((e) => e.title), ['Cumple: Ana', 'Parcial', 'Examen final, Redes de Computadores']);
  assert.deepEqual(r.map((e) => e.exam), [false, true, true]); assert.equal(r[2].time, '09:00'); assert.equal(r[0].time, null);
  const d = new Date(Date.UTC(2027, 0, 12, 23)); assert.equal(r[1].date, t.dayKey(d));
  assert.equal(t.readIcs('<html>'), null); assert.equal(t.readIcs(5), null); assert.deepEqual(t.readIcs(ics('')), []);
});
test('volver a importar mueve la fecha y no duplica', () => {
  const s = c.defaults(); t.addExam(s, { uid: 'u', title: 'Parcial', date: '2027-01-10' });
  assert.equal(t.addExam(s, { uid: 'u', title: 'Parcial', date: '2027-01-12' }), false); assert.equal(s.exams.length, 1); assert.equal(s.exams[0].date, '2027-01-12');
});
test('enlaces', () => {
  assert.equal(t.icsUrl('webcal://a.es/b.ics'), 'https://a.es/b.ics'); assert.equal(t.icsUrl('http://a.es'), null); assert.equal(t.icsUrl('file:///c:/x'), null); assert.equal(t.icsUrl('hola'), null);
});
test('regalos', () => {
  assert.equal(g.price('chistera', []), 450); assert.equal(g.price('chistera', ['chistera']), null); assert.equal(g.price('set-navidad', []), 850); assert.equal(g.price('set-navidad', ['taller']), 553);
  assert.equal(g.price('ramo', [], 6), null); assert.equal(g.price('set-amor', [], 6), null); assert.equal(g.price('ramo', [], 7), 150);
  for (const bad of ['gorro-mago', 'lila', 'foto', 'x']) { assert.equal(g.valid(bad), false); assert.equal(n.clean({ gift: bad }), null); }
  assert.equal(n.clean({ gift: 'corona' }).gift, 'corona');
  const s = c.defaults(); s.owned = ['taller']; assert.equal(g.accept(s, 'set-navidad'), 350); assert.equal(s.coins, 350); assert.equal(s.owned.length, 5);
  g.wear(s, 'set-navidad'); assert.equal(s.worn.bg, 'taller'); assert.equal(g.view('set-navidad').items.length, 5);
});
