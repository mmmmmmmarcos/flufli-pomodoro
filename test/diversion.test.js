const test = require('node:test'), assert = require('node:assert'), net = require('net');
const core = require('../src/core'), cards = require('../src/cards'), fun = require('../src/fun'), study = require('../src/study'), notes = require('../src/notes'), backup = require('../src/backup'), bond = require('../src/bond'), progress = require('../src/progress'), together = require('../src/together'), { ITEMS, SETS, LEVEL } = require('../src/catalog');
const M = 60000, NOW = new Date(2027, 0, 12, 10), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 8000) => { for (let i = 0; i < ms / 50; i++) { if (f()) return; await wait(50); } throw new Error('no llegó: ' + f); };

test('repaso: las falladas vuelven antes y las sabidas tardan', () => {
  const s = core.defaults(), a = study.addSubject(s, 'Redes');
  assert.equal(cards.add(s, { q: ' ¿Qué es  TCP? ', a: 'Un protocolo', subjectId: a.id }), true);
  assert.equal(s.cards[0].q, '¿Qué es TCP?'); assert.equal(cards.add(s, { q: '¿qué es tcp?', a: 'x', subjectId: a.id }), false); assert.equal(cards.add(s, { q: 'solo pregunta' }), false);
  assert.equal(cards.addMany(s, '2 + 2 = 4\nCapital de Francia; París\nHola\tHello\nsin respuesta\n', null), 3);
  assert.deepEqual(s.cards.slice(1).map((c) => [c.q, c.a]), [['2 + 2', '4'], ['Capital de Francia', 'París'], ['Hola', 'Hello']]);
  assert.equal(cards.due(s, NOW).length, 4);
  const c = s.cards[0]; assert.equal(cards.pick(s, NOW, { n: 1, subjectId: a.id })[0].id, c.id);
  cards.grade(s, c.id, true, NOW); assert.deepEqual([c.box, c.due], [1, '2027-01-13']); assert.equal(cards.due(s, NOW).length, 3);
  cards.grade(s, c.id, true, NOW); assert.equal(c.due, '2027-01-15'); cards.grade(s, c.id, false, NOW); assert.deepEqual([c.box, c.due], [0, '2027-01-12']);
  assert.equal(cards.pick(s, NOW, { n: 9 }).length, 4); assert.equal(cards.pick(s, NOW, { n: 9, skip: [c.id] }).length, 3); assert.equal(s.feats.cards, 2);
  const back = backup.unpack(backup.pack(s, notes.empty(), null)).state; assert.deepEqual(back.cards, s.cards);
  cards.remove(s, c.id); assert.equal(s.cards.length, 3);
});
test('una copia con cosas raras no rompe nada', () => {
  const s = core.defaults(), bad = { ...s, cards: [{ id: '<b>', q: 'a', a: 'b', box: 1, due: '' }, { id: 'c1', q: 'a', a: 'b', box: 9, due: '' }, { id: 'c2', s: 'nadie', q: 'a', a: 'b', box: 0, due: '' }], moods: [{ at: 'x', v: 2 }, { at: 1, v: 9 }, { at: 1, v: 3 }], feats: { early: 'x', owl: 5 }, souvenirs: { flor: 2, '__proto__x': 1, malo: 3 }, ppt: { win: 'a', best: 2 } };
  const r = backup.tidy(JSON.parse(JSON.stringify(bad)));
  assert.deepEqual(r.cards.map((c) => [c.id, c.s]), [['c2', null]]); assert.equal(r.moods.length, 1); assert.deepEqual(r.feats, { owl: 5 }); assert.deepEqual(r.souvenirs, { flor: 2 }); assert.deepEqual(r.ppt, { win: 0, lose: 0, streak: 0, best: 2 });
});
test('preguntas dentro de una nota', () => {
  const n = notes.clean({ text: 'x', cards: { subject: 'Redes', list: [{ q: 'a', a: 'b' }, { q: '', a: 'b' }, null, { q: 5, a: 6 }] } });
  assert.deepEqual(n.cards, { subject: 'Redes', list: [{ q: 'a', a: 'b' }] }); assert.equal('cards' in notes.clean({ text: 'x' }), false); assert.equal(notes.clean({ cards: { list: [] } }), null);
});
test('piedra, papel o tijera', () => {
  assert.equal(fun.beats('piedra', 'tijera'), 1); assert.equal(fun.beats('papel', 'piedra'), 1); assert.equal(fun.beats('tijera', 'papel'), 1);
  assert.equal(fun.beats('tijera', 'piedra'), -1); assert.equal(fun.beats('piedra', 'papel'), -1); assert.equal(fun.beats('papel', 'papel'), 0);
  const s = core.defaults(); for (const r of [1, 1, 0, 1, -1, 1]) fun.played(s, r); assert.deepEqual(s.ppt, { win: 4, lose: 1, streak: 1, best: 3 });
  const x = new core.Session(s, core.PROGRAMS[0]); assert.equal(bond.interact(s, x, 'ppt').ok, false); x.start('rest');
  assert.equal(bond.interact(s, x, 'ppt').points, 2); assert.equal(bond.interact(s, x, 'ppt').points, 0); const c = s.coins; assert.equal(bond.interact(s, x, 'quiz').points, 4); bond.interact(s, x, 'quiz'); assert.equal(s.coins, c + 2);
});
test('Reyes: del 6 al 8 de enero y una vez al año', () => {
  const s = core.defaults(); assert.equal(fun.openReyes(s, new Date(2027, 0, 5, 23, 59)), null); assert.equal(fun.reyesNow(s, new Date(2027, 0, 9)), false);
  assert.deepEqual(fun.openReyes(s, new Date(2027, 0, 6, 0, 1)), { items: ['roscon', 'camellito'], coins: 150 }); assert.equal(s.coins, 150); assert.equal(fun.openReyes(s, new Date(2027, 0, 7)), null);
  assert.deepEqual(fun.openReyes(s, new Date(2028, 0, 8)), { items: [], coins: 300 });
  s.coins = 9999; assert.equal(core.buy(core.defaults(), 'roscon'), false); assert.equal(core.wear(s, 'roscon'), true); assert.equal(core.wear(s, 'camellito'), true); assert.equal(s.worn.mini, 'camellito');
});
test('ponerse un conjunto no echa al compañero', () => { const s = core.defaults(); s.coins = 5000; core.buy(s, 'erizo'); core.useSet(s, 'set-dino'); assert.equal(s.worn.mini, 'erizo'); assert.equal(s.worn.back, 'cola-dino'); assert.equal(s.coins, 5000 - 220 - 850); });
test('las versiones antiguas no reciben lo nuevo', () => { assert.equal(LEVEL, 9); for (const id of SETS.slice(-4).flatMap((x) => x.items)) assert.equal(ITEMS.find((i) => i.id === id).since, 9, id); assert.equal(require('../src/gifts').price('set-dino', [], 8), null); assert.equal(require('../src/gifts').price('set-dino', [], 9), 850); });
test('caritas: a qué horas te va mejor', () => {
  const s = core.defaults(), at = (h) => +new Date(2027, 0, 5, h); assert.equal(fun.rate(s, null, 4), false); assert.equal(fun.rate(s, { at: 1, min: 9, subjectId: null }, 7), false);
  for (const [h, v] of [[10, 4], [11, 4], [22, 2], [1, 1]]) fun.rate(s, { at: at(h), min: 25, subjectId: null }, v);
  assert.equal(fun.rhythm(s).best, null); fun.rate(s, { at: at(12), min: 25, subjectId: null }, 3);
  const r = fun.rhythm(s); assert.equal(r.best, 'Mañana'); assert.equal(r.bands.find((b) => b.name === 'Noche').n, 2); assert.equal(r.n, 5);
});
test('logros secretos: no se cuentan antes de tiempo', () => {
  const s = core.defaults(), hid = () => progress.summary(s, NOW).achievements.filter((a) => a.secret);
  assert.equal(hid().length, 8); assert.deepEqual(Object.keys(hid()[0]).sort(), ['date', 'id', 'secret']);
  const x = new core.Session(s, core.PROGRAMS[0]); x.credit(11 * M, new Date(2027, 0, 12, 6)); x.credit(11 * M, new Date(2027, 0, 12, 1)); x.credit(11 * M, new Date(2027, 0, 12, 7));
  for (const f of bond.SNACKS) s.feats['eat-' + f.id] = 1; s.history['2027-01-09'] = s.history['2027-01-10'] = 20 * M; s.feats.cards = 100;
  const news = progress.check(s, NOW).join(); for (const n of ['Alondra', 'Ave nocturna', 'Paladar fino', 'Ni en domingo', 'Memoria de búho']) assert.match(news, new RegExp(n)); assert.ok(s.owned.includes('buhito'));
  assert.equal(hid().find((a) => a.id === 'alondra').name, 'Alondra');
});
test('de verdad: visita, duelo y preguntas entre dos apps', async (ctx) => {
  const { Aedes } = require('aedes'), createEngine = require('../src/engine');
  const broker = await Aedes.createBroker(), srv = net.createServer(broker.handle); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const all = []; ctx.after(() => { for (const x of all) { x.c.leaveRoom(); x.e.awake(false); } setTimeout(() => { broker.close(); srv.close(); }, 400); });
  const none = () => {}, mk = (name) => {
    const said = [], got = [], state = Object.assign(core.defaults(), { name, weekSeen: 'x' }); let box = notes.empty();
    const e = createEngine({ brokers: [`mqtt://127.0.0.1:${srv.address().port}`], store: { state, save: none, readNotes: () => box, saveNotes: (b) => { box = b; } }, send: (to, ch, v) => { if (to === 'win' && ch === 'notice') said.push(...v); if ((to === 'pet' && ch === 'duel') || (to === 'win' && ch === 'visit')) got.push(v); if (ch === 'friend') x.friend = v; },
      host: { version: 'x', scale: () => 1, openPet: none, closePet: none, placePet: none, raisePet: none, showWindow: none, hideWindow: none, theme: none, copy: (t) => { x.copied = t; }, updates: { get: () => null } } });
    const x = { e, c: e.calls, state, said, got, box: () => box }; all.push(x); e.start(); e.calls.init('win'); return x;
  };
  const a = mk('Marcos'), b = mk('Ana'); a.c.createRoom(); a.c.copyCode(); b.c.joinRoom(a.copied); await until(() => a.state.friend && b.state.friend);
  // visita con Ana estudiando: se guarda y sale en el descanso
  b.c.start(); const v = a.c.visitFriend(); assert.equal(v.ok, true); assert.equal(a.c.visitFriend().why, 'wait'); await until(() => b.state.visitIn); assert.equal(b.got.length, 0);
  const rest = (x) => { x.e.session.start('rest'); x.c.pause(); x.c.pause(); };
  rest(b); await until(() => b.got.length); assert.equal(b.got[0].gift, v.gift); assert.equal(b.state.souvenirs[v.gift], 1); assert.equal(b.state.bond, 3); assert.match(b.said.join(), /Marcos ha venido a verte/);
  // duelo: nadie ve nada hasta que han sacado los dos
  assert.equal(b.c.ppt('papel', true), null); a.c.start(); rest(a); await until(() => { a.c.set({}); b.c.set({}); return a.friend.friend.canDuel && b.friend.friend.canDuel; });
  assert.deepEqual(a.c.ppt('piedra', true), { wait: true }); await until(() => b.got.some((x) => x.asked)); assert.ok(!JSON.stringify(b.got).includes('piedra')); b.c.ppt('papel', true);
  await until(() => a.got.length && b.got.some((x) => x.res)); assert.deepEqual(a.got[0], { mine: 'piedra', theirs: 'papel', res: -1, win: 0, lose: 1 }); assert.equal(b.got.find((x) => x.res).res, 1); assert.equal(b.state.duel.win, 1);
  assert.equal(a.c.ppt('lagarto'), null); assert.ok([1, 0, -1].includes(a.c.ppt('papel').res));
  // preguntas
  a.c.study('addSubject', 'Redes'); await wait(20); const sid = a.state.subjects[0].id; await a.c.study('addCards', { text: 'TCP = fiable\nUDP = rápido', subjectId: sid });
  assert.equal(b.c.sendCards(null), 'no'); assert.equal(a.c.sendCards(sid), 'ok'); await until(() => b.box().in.length); b.c.openNote(b.box().in[0].ts);
  assert.deepEqual(b.state.cards.map((c) => c.q), ['TCP', 'UDP']); assert.equal(b.state.subjects[0].name, 'Redes'); b.c.openNote(b.box().in[0].ts); assert.equal(b.state.cards.length, 2);
  // atajo y carita
  a.e.hotkey(); assert.equal(a.e.session.paused, true); a.e.hotkey(); assert.equal(a.e.session.paused, false); assert.equal(a.c.rate(4), false); a.e.session.studiedMs = 25 * M; a.c.stop(); assert.equal(a.c.rate(4), true); assert.equal(a.c.rate(4), false); assert.equal(a.state.moods.length, 1);
});
