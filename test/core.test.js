const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const c = require('../src/core');
const openStore = require('../src/store');
const run = (s, min, now) => { let r = false; for (let i = 0; i < min * 60; i++) r = s.tick(1000, now) || r; return r; };

test('programa completo: espera clic en cada cambio, monedas y extra', () => {
  const st = c.defaults(), p = c.PROGRAMS[0], s = new c.Session(st, p);
  for (let b = 1; b <= 4; b++) {
    assert.equal(s.phase, 'study');
    assert.equal(run(s, 25), true);
    if (b === 4) break;
    assert.equal(s.phase, 'studyDone');
    run(s, 10); assert.equal(s.phase, 'studyDone');
    s.click(); assert.equal(s.phase, 'rest');
    run(s, 5); assert.equal(s.phase, 'restDone');
    s.click();
  }
  assert.equal(s.phase, 'finished');
  assert.equal(st.coins, 100 + 20);
  assert.equal(st.history[c.dayKey(new Date())], 100 * c.MIN);
  assert.equal(s.click(), 'end');
});
test('parar a medias conserva los minutos y los restos se acumulan', () => {
  const st = c.defaults();
  new c.Session(st, c.PROGRAMS[0]).tick(90000);
  assert.equal(st.coins, 1);
  new c.Session(st, c.PROGRAMS[0]).tick(30000);
  assert.equal(st.coins, 2);
});
test('en pausa no cuenta', () => {
  const st = c.defaults(), s = new c.Session(st, c.PROGRAMS[0]);
  s.paused = true; run(s, 5); assert.equal(st.coins, 0); assert.equal(s.left, 25 * c.MIN);
  s.click(); assert.equal(s.paused, false);
});
test('cambiar de programa solo fuera del estudio y empieza de cero', () => {
  const s = new c.Session(c.defaults(), c.PROGRAMS[0]);
  assert.equal(s.switchProgram(c.PROGRAMS[2]), false);
  run(s, 25); assert.equal(s.switchProgram(c.PROGRAMS[2]), true);
  s.click(); assert.equal(s.left, 10 * c.MIN);
  run(s, 10); s.click(); assert.equal(s.left, 50 * c.MIN); assert.equal(s.done, 0);
});
test('medianoche reparte el estudio entre dos días', () => {
  const st = c.defaults(), s = new c.Session(st, c.PROGRAMS[0]);
  s.tick(60000, new Date(2026, 11, 22, 23, 59)); s.tick(60000, new Date(2026, 11, 23, 0, 0));
  assert.deepEqual(st.history, { '2026-12-22': 60000, '2026-12-23': 60000 });
});
test('tienda', () => {
  const st = c.defaults(); st.coins = 100;
  assert.equal(c.buy(st, 'corona'), false);
  assert.equal(c.buy(st, 'gorrolana'), true);
  assert.equal(c.buy(st, 'gorrolana'), false);
  assert.equal(st.coins, 10); assert.equal(st.worn.head, 'gorrolana');
  c.wear(st, 'gorrolana'); assert.equal(st.worn.head, null);
  assert.equal(c.wear(st, 'corona'), false);
});
test('ajustes no válidos se ignoran', () => {
  const st = c.defaults();
  c.applySettings(st, { coins: 999, theme: 'x', name: '  ', bellStudy: 'propio', volume: 7, constructor: 1 });
  assert.equal(st.coins, 0); assert.equal(st.theme, 'auto'); assert.equal(st.name, 'Flufli');
  assert.equal(st.bellStudy, 'campanita'); assert.equal(st.volume, 1);
});
test('programa propio dentro de límites', () => {
  const st = c.defaults(), p = c.addProgram(st, { name: '', study: 9999, rest: 'x', blocks: 3 });
  assert.deepEqual([p.name, p.study, p.rest, p.blocks], ['Mi programa', 180, 1, 3]);
  c.removeProgram(st, p.id); assert.equal(st.programId, 'clasico');
});
test('anochecer en Madrid', () => {
  // 22 dic: ~16:51 UTC. 21 jun: ~19:48 UTC.
  const mins = (d) => d.getUTCHours() * 60 + d.getUTCMinutes();
  assert.ok(Math.abs(mins(c.sunTimes(new Date(2026, 11, 22), 'Europe/Madrid').set) - (16 * 60 + 52)) < 6);
  assert.ok(Math.abs(mins(c.sunTimes(new Date(2026, 5, 21), 'Europe/Madrid').set) - (19 * 60 + 48)) < 6);
});
test('un archivo dañado no impide abrir y se guarda copia', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'flufli-'));
  fs.writeFileSync(path.join(d, 'flufli.json'), '{roto');
  const s = openStore(d); s.state.coins = 5; s.save();
  assert.equal(openStore(d).state.coins, 5);
  assert.ok(fs.readdirSync(d).some((f) => f.includes('dañado')));
});
test('lo gratis se pone sin comprar y pelo, cara y fondo nunca quedan vacíos', () => {
  const st = c.defaults();
  assert.equal(c.wear(st, 'liso-rosa'), true); assert.equal(st.worn.bg, 'liso-rosa');
  c.wear(st, 'liso-rosa'); assert.equal(st.worn.bg, 'habitacion');
  assert.equal(c.buy(st, 'rosa'), false); assert.equal(c.wear(st, 'taller'), false);
  assert.equal(c.wear(st, 'foto'), false);
});
test('conjuntos: solo se paga lo que falta, con descuento', () => {
  const st = c.defaults(), set = c.SETS[0]; st.coins = 2000;
  assert.equal(c.setPrice(st, set), 850);
  c.buy(st, 'gorro-elfo'); c.applySettings(st, { face: 'data:image/png;x' });
  st.worn.eyes = 'redondas';
  assert.equal(c.useSet(st, set.id), true);
  assert.equal(st.coins, 2000 - 160 - 714);
  assert.equal(st.worn.eyes, null); assert.equal(st.worn.bg, 'taller'); assert.equal(st.worn.look, 'cara-elfo');
  assert.equal(c.setPrice(st, set), 0); st.coins = 0; assert.equal(c.useSet(st, set.id), true);
  assert.equal(c.useSet(st, c.SETS[1].id), false); assert.equal(st.worn.bg, 'taller');
});
test('catálogo coherente', () => {
  const ids = c.ITEMS.map((i) => i.id); assert.equal(new Set(ids).size, ids.length);
  for (const s of c.SETS) { const slots = s.items.map((id) => c.ITEMS.find((i) => i.id === id).slot); assert.equal(new Set(slots).size, 5); }
});
test('los datos de la 0.2.0 se conservan y se devuelven los colores comprados', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'flufli-'));
  fs.writeFileSync(path.join(d, 'flufli.json'), JSON.stringify({ coins: 10, owned: ['menta', 'flor'], face: 'data:image/webp;x', worn: { head: 'flor', fur: 'menta', eyes: null, neck: null } }));
  const s = openStore(d).state;
  assert.equal(s.coins, 160); assert.deepEqual(s.owned, ['flor']);
  assert.deepEqual([s.worn.fur, s.worn.look, s.worn.bg, s.worn.head], ['menta', 'foto', 'habitacion', 'flor']);
  openStore(d); 
});
