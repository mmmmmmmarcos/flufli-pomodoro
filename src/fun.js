// Juegos, visitas, el regalo de Reyes y cómo te ha ido cada sesión. Lógica pura.
const HANDS = ['piedra', 'papel', 'tijera'];
/** 1 si gana a, -1 si gana b, 0 si empatan. */
const beats = (a, b) => [0, 1, -1][(HANDS.indexOf(a) - HANDS.indexOf(b) + 3) % 3];
function played(s, res) {
  const p = s.ppt;
  if (res > 0) { p.win++; p.streak++; p.best = Math.max(p.best, p.streak); } else if (res < 0) { p.lose++; p.streak = 0; }
}

// Detalles que deja la otra mascota cuando viene de visita.
const SOUVENIRS = { flor: 'una flor', concha: 'una concha', hoja: 'una hoja', estrella: 'una estrella', boton: 'un botón', piruleta: 'una piruleta', llave: 'una llavecita', corazon: 'un corazón de papel' };
const VISIT_EVERY = 20 * 60000, VISIT_KEEP = 3 * 864e5, VISIT_BOND = 3;
/** Se elige uno al azar, para que la colección vaya creciendo. */
const souvenir = (rnd = Math.random()) => Object.keys(SOUVENIRS)[Math.floor(rnd * Object.keys(SOUVENIRS).length)];
function cleanVisit(p, now = Date.now()) {
  return p && Number.isFinite(p.ts) && p.ts < now + 600000 && now - p.ts < VISIT_KEEP && Object.hasOwn(SOUVENIRS, p.gift) ? { ts: p.ts, gift: p.gift } : null;
}

// Del 6 al 8 de enero, por si ese día no se abre la app.
const REYES = { coins: 150, items: ['roscon', 'camellito'] };
const reyesNow = (s, now) => now.getMonth() === 0 && now.getDate() >= 6 && now.getDate() <= 8 && s.reyes !== String(now.getFullYear());
/** Lo que venía en el paquete, o null si no toca. Lo que ya se tenía se cambia por monedas. */
function openReyes(s, now) {
  if (!reyesNow(s, now)) return null;
  s.reyes = String(now.getFullYear());
  const items = REYES.items.filter((id) => !s.owned.includes(id)), coins = REYES.coins + 75 * (REYES.items.length - items.length);
  s.owned.push(...items);
  s.coins += coins;
  return { items, coins };
}

const BANDS = [['Primera hora', 5, 9], ['Mañana', 9, 13], ['Mediodía', 13, 16], ['Tarde', 16, 20], ['Noche', 20, 29]];
/** run: { at, min, subjectId }. v: de 1 (me ha costado) a 4 (genial). */
function rate(s, run, v) {
  if (!run || ![1, 2, 3, 4].includes(v)) return false;
  s.moods = [...s.moods, { at: run.at, min: run.min, s: run.subjectId, v }].slice(-300);
  return true;
}
/** Cómo va por horas y por asignaturas. best: la mejor franja, cuando hay datos para decirlo. */
function rhythm(s) {
  const avg = (l) => l.reduce((n, m) => n + m.v, 0) / l.length, hour = (m) => { const h = new Date(m.at).getHours(); return h < 5 ? h + 24 : h; };
  const bands = BANDS.map(([name, a, b]) => { const l = s.moods.filter((m) => hour(m) >= a && hour(m) < b); return { name, n: l.length, avg: l.length ? avg(l) : 0 }; });
  const subjects = s.subjects.map((x) => { const l = s.moods.filter((m) => m.s === x.id); return { id: x.id, n: l.length, avg: l.length ? avg(l) : 0 }; }).filter((x) => x.n);
  const sure = bands.filter((b) => b.n >= 2).sort((a, b) => b.avg - a.avg);
  return { n: s.moods.length, bands, subjects, best: s.moods.length >= 5 && sure.length > 1 && sure[0].avg - sure[1].avg >= 0.25 ? sure[0].name : null };
}
module.exports = { HANDS, beats, played, SOUVENIRS, VISIT_EVERY, VISIT_BOND, souvenir, cleanVisit, REYES, reyesNow, openReyes, rate, rhythm };
