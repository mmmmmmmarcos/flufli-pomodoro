const test = require('node:test'), assert = require('node:assert'), net = require('net');
const t = require('../src/together'), core = require('../src/core'), progress = require('../src/progress'), study = require('../src/study'), notes = require('../src/notes'), backup = require('../src/backup');
const M = 60000, T0 = Date.UTC(2026, 11, 30, 12), NOW = new Date(2026, 11, 30, 13); // miércoles
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 8000) => { for (let i = 0; i < ms / 50; i++) { if (f()) return; await wait(50); } throw new Error('no llegó: ' + f); };
const W = (o) => ({ key: '2026-12-28', min: 0, daily: [0, 0, 0, 0, 0, 0, 0], together: 0, programs: 0, ...o });
const dev = (o) => t.clean({ ts: T0, name: 'Ana', phase: 'idle', person: 'AAAA', week: W(), ...o });

test('código personal: el de la pareja y quién soy', () => {
  const room = t.newCode(), me = t.newPerson(), c = t.showPersonal(room, me);
  assert.deepEqual(t.parsePersonal(' ' + c.toLowerCase()), { room, person: me });
  assert.equal(t.parsePersonal(t.showCode(room)), null); assert.equal(t.parseCode(c), null); assert.equal(t.parsePersonal('x'), null);
});
test('dos aparatos de la misma persona se ven como una sola', () => {
  const pc = dev({ name: 'PC', phase: 'study', endsAt: T0 + 20 * M, program: { study: 25, rest: 5, blocks: 4 }, week: W({ min: 60, daily: [60, 0, 0, 0, 0, 0, 0], programs: 1 }), owned: ['flor'], read: [5], level: 8 });
  const movil = dev({ name: 'Móvil', ts: T0 + M, week: W({ min: 30, daily: [10, 20, 0, 0, 0, 0, 0], programs: 2 }), owned: ['boina'], got: [7], level: 7 });
  const f = t.merge({ a: pc, b: movil, yo: dev({ person: 'BBBB', name: 'Yo', ts: T0 + 9 * M }) }, 'BBBB', T0 + M);
  assert.equal(f.name, 'PC'); // aunque el móvil haya hablado después, la que estudia es la del ordenador
  assert.deepEqual([f.week.min, f.week.daily[0], f.week.daily[1], f.week.programs, f.level], [90, 70, 20, 3, 7]);
  assert.deepEqual([f.owned.sort(), f.read, f.got], [['boina', 'flor'], [5], [7]]);
  assert.equal(t.merge({ a: { ...pc, phase: 'off' }, b: movil }, 'BBBB', T0 + M).name, 'Móvil');
  assert.equal(t.merge({ a: pc }, 'AAAA', T0), null);
  // versiones antiguas, sin marca: cada aparato es alguien distinto y vale el último
  assert.equal(t.merge({ a: { ...pc, person: null }, b: { ...movil, person: null } }, 'BBBB', T0 + M).name, 'Móvil');
});
test('un mensaje raro no rompe la semana', () => {
  const w = t.clean({ ts: 1, person: '<b>', week: { key: '2026-12-28', min: 5, daily: ['x', -4, 1e9, 1, 2, 3, 4], together: 'a', programs: Infinity } });
  assert.equal(w.person, null); assert.deepEqual(w.week.daily, [0, 0, 1440, 1, 2, 3, 4]); assert.equal(w.week.together, 0); assert.equal(w.week.programs, 0);
  assert.equal(t.clean({ ts: 1, week: { key: 'a', min: 3 } }).week.daily, null);
});
test('reto de la semana: cambia cada lunes y es igual para los dos', () => {
  const s = core.defaults(), ids = [0, 7, 14, 21, 28, 35].map((n) => progress.challenge(s, new Date(2026, 11, 28 + n, 9)).id);
  assert.equal(new Set(ids).size, 5); assert.equal(ids[0], ids[5]);
  assert.equal(progress.challenge(s, new Date(2027, 0, 3, 23, 59)).id, ids[0]); assert.ok(progress.challenge(s, new Date(2026, 11, 21, 9)).id);
});
test('reto: hace falta que lleguen los dos y se paga una vez', () => {
  const s = core.defaults(); Object.assign(s, { room: 'x', person: 'BBBB', goal: 960 });
  for (const a of progress.ACHIEVEMENTS) s.unlocked[a.id] = 'x';
  for (const d of ['28', '29', '30', '31']) s.history[`2026-12-${d}`] = 20 * M;
  const now = new Date(2026, 11, 31, 13);
  s.friend = dev({ week: W({ min: 60, daily: [20, 20, 20, 0, 0, 0, 0] }) });
  assert.deepEqual(progress.check(s, now), []); assert.deepEqual([progress.challenge(s, now).me, progress.challenge(s, now).them], [4, 3]);
  s.friend = dev({ week: W({ min: 80, daily: [20, 20, 20, 20, 0, 0, 0] }) });
  assert.match(progress.check(s, now).join(), /Reto de la semana/); assert.equal(s.coins, 80);
  assert.deepEqual(progress.check(s, now), []); assert.equal(progress.challenge(s, now).done, true);
  // la semana siguiente, otro
  assert.equal(progress.challenge(s, new Date(2027, 0, 4, 9)).done, false);
});
test('mis minutos suman mis otros aparatos, y una copia no cuenta doble', () => {
  const s = core.defaults(); s.history['2026-12-30'] = 40 * M;
  assert.equal(progress.summary(s, NOW).week, 40);
  s.brought = W({ min: 40, daily: [0, 0, 40, 0, 0, 0, 0] }); s.history['2026-12-30'] = 50 * M;
  assert.equal(progress.deviceWeek(s, NOW).min, 10);
  s.elsewhere = W({ min: 45, daily: [0, 0, 45, 0, 0, 0, 0] });
  assert.equal(progress.summary(s, NOW).week, 55);
  s.elsewhere.key = s.brought.key = '2026-12-21'; assert.equal(progress.summary(s, NOW).week, 50);
});
test('programas y minutos a la vez de la semana', () => {
  const s = core.defaults(), x = new core.Session(s, { id: 'a', name: 'x', study: 25, rest: 5, blocks: 1 });
  x.tick(25 * M, NOW); assert.equal(progress.rawWeek(s, NOW).programs, 1); assert.equal(progress.rawWeek(s, new Date(2027, 0, 5)).programs, 0);
});
test('plan hasta el examen: reparte lo que falta', () => {
  const s = core.defaults(), a = study.addSubject(s, 'Redes');
  study.addExam(s, { title: 'Parcial de Redes', date: '2027-01-09' }); const e = s.exams[0];
  assert.equal(study.planExam(s, e.id, 'x', NOW), false);
  assert.equal(study.planExam(s, e.id, 600, NOW), true); // 10 h en 10 días
  assert.deepEqual(study.planOf(s, e, NOW), { min: 600, done: 0, today: 60, did: 0, left: 60 });
  s.bySubject[a.id] = { '2026-12-20': 500 * M, '2026-12-30': 25 * M };
  assert.deepEqual(study.planOf(s, e, NOW), { min: 600, done: 25, today: 60, did: 25, left: 35 });
  assert.deepEqual(study.planNews(s, NOW), []);
  // al día siguiente, lo que faltó se reparte: 575 / 9 = 63,9 → 65
  assert.equal(study.planOf(s, e, new Date(2026, 11, 31, 9)).today, 65);
  s.bySubject[a.id]['2026-12-30'] = 60 * M; assert.equal(study.planNews(s, NOW).length, 1); assert.deepEqual(study.planNews(s, NOW), []);
  assert.equal(study.planOf(s, e, new Date(2027, 0, 9, 8)).today, 0); // el día del examen no toca nada
  assert.equal(study.planOf(s, e, new Date(2027, 0, 8, 8)).today, 540);
  s.bySubject[a.id]['2026-12-31'] = 600 * M; assert.equal(study.planOf(s, e, new Date(2027, 0, 2, 8)).today, 0);
  study.planExam(s, e.id, 0, NOW); assert.equal(study.planOf(s, e, NOW), null);
  study.addExam(s, { title: 'Otro', date: '2027-01-09' }); assert.equal(study.planExam(s, s.exams[1].id, 60, NOW), false); // sin asignatura no hay plan
  study.examSubject(s, s.exams[1].id, a.id); assert.equal(study.planExam(s, s.exams[1].id, 60, NOW), true);
  const back = backup.unpack(backup.pack(s, notes.empty(), null)).state; assert.equal(back.exams[1].plan.min, 60);
});
test('un corazón a una nota llega una vez y se guarda', () => {
  const a = notes.empty(), b = notes.empty(), n = notes.write(a, { text: 'hola' }, T0);
  notes.receive(b, n, 'Ana', T0); b.in[0].read = true; assert.deepEqual(notes.acks(b).hearts, []);
  b.in[0].heart = true; const k = notes.acks(b);
  assert.equal(notes.settle(a, k.got, k.read, k.hearts).changed, true); assert.equal(a.out[0].heart, true);
  assert.equal(notes.settle(a, k.got, k.read, k.hearts).changed, false);
  assert.deepEqual(notes.settle(a, k.got, k.read), { free: [], changed: false }); // versión antigua
});
test('de verdad: ordenador y móvil de Marcos, y Ana', async (ctx) => {
  const { Aedes } = require('aedes'), createEngine = require('../src/engine');
  const broker = await Aedes.createBroker(), srv = net.createServer(broker.handle); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const all = []; ctx.after(() => { for (const x of all) { x.c.leaveRoom(); x.e.awake(false); } setTimeout(() => { broker.close(); srv.close(); }, 400); });
  const none = () => {}, url = `mqtt://127.0.0.1:${srv.address().port}`;
  const mk = (name) => {
    const said = [], sent = {}, state = Object.assign(core.defaults(), { name, weekSeen: 'x', coins: 500 }); let box = notes.empty();
    const e = createEngine({ brokers: [url], store: { state, save: none, readNotes: () => box, saveNotes: (b) => { box = b; } }, send: (to, ch, v) => { if (to === 'win') sent[ch] = v; if (to === 'win' && ch === 'notice') said.push(...v); },
      host: { version: 'x', scale: () => 1, openPet: none, closePet: none, placePet: none, raisePet: none, showWindow: none, hideWindow: none, theme: none, copy: (x) => { sent.copy = x; }, updates: { get: () => null } } });
    e.start(); e.calls.init('win'); const x = { e, c: e.calls, state, said, sent, box: () => e.calls.init('win').notes }; all.push(x); return x;
  };
  const pc = mk('Marcos'), movil = mk('Marcos móvil'), ana = mk('Ana');
  pc.state.history[core.dayKey(new Date())] = 30 * M; movil.state.history[core.dayKey(new Date())] = 20 * M;
  pc.c.createRoom(); pc.c.copyCode(); const code = pc.sent.copy; pc.c.copyCode(true); const mio = pc.sent.copy;
  assert.equal(ana.c.joinRoom(code), true); await until(() => pc.state.friend && ana.state.friend);
  // primero con el código normal, como lo tienen ahora; luego con el suyo
  movil.c.joinRoom(code); await until(() => movil.state.friend); const id = movil.state.deviceId;
  assert.equal(movil.c.joinRoom(mio), true); assert.equal(movil.state.deviceId, id);
  await until(() => pc.sent.state && pc.sent.state.twin && movil.sent.state.twin && ana.state.friend.week.min === 50);
  assert.equal(pc.state.friend.name, 'Ana'); assert.equal(movil.state.friend.name, 'Ana'); assert.equal(pc.sent.state.prog.week, 50); assert.equal(movil.sent.state.prog.week, 50);
  // el que estudia es el que se ve, aunque el otro siga abierto
  pc.c.start(); await until(() => ana.state.friend.phase === 'study'); movil.c.set({ goal: 90 }); await wait(1200); assert.equal(ana.state.friend.phase, 'study'); assert.equal(movil.state.friend.name, 'Ana');
  pc.c.stop();
  // una nota con regalo llega a los dos y solo se abre una vez
  assert.equal(ana.c.sendNote({ text: 'para ti', gift: 'flor' }), 'ok'); await until(() => pc.box().in.length && movil.box().in.length);
  const ts = movil.box().in[0].ts; movil.c.openNote(ts); await until(() => pc.box().in[0].read);
  assert.ok(movil.state.owned.includes('flor')); assert.ok(!pc.state.owned.includes('flor'));
  // corazón
  assert.equal(movil.c.heartNote(ts), true); await until(() => ana.said.some((x) => /encantado/.test(x))); await wait(900); assert.equal(ana.said.filter((x) => /encantado/.test(x)).length, 1);
  // lo que mando yo no me llega a mí; la invitación contestada en uno se quita en el otro
  pc.c.sendNote({ text: 'gracias' }); await until(() => ana.box().in.length); await wait(300); assert.equal(movil.box().in.length, 1);
  ana.c.invite(true); await until(() => pc.sent.friend.invited && movil.sent.friend.invited); pc.c.answer(true);
  await until(() => ana.e.session && pc.e.session && !movil.sent.friend.invited); assert.equal(movil.e.session, null);
  ana.c.stop(); pc.c.stop();
  movil.c.leaveRoom(); await until(() => !pc.sent.state.twin); assert.equal(pc.sent.state.prog.week, 30);
});
