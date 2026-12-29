// Meta diaria, racha y logros. Lógica pura.
const { ITEMS, SETS } = require('./catalog');
const bond = require('./bond');
const MIN = 60000, GOAL_COINS = 10, JOINT_COINS = 50, CHALLENGE_COINS = 80;

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const daysAfter = (d, n) => dayKey(addDays(d, n));
const monday = (d) => addDays(d, -((d.getDay() + 6) % 7));
const weekKey = (d) => dayKey(monday(d));
const mins = (s, d) => Math.floor((s.history[dayKey(d)] || 0) / MIN);
const weekMinutes = (s, now) => { const m = monday(now); let ms = 0; for (let i = 0; i < 7; i++) ms += s.history[dayKey(addDays(m, i))] || 0; return Math.floor(ms / MIN); };

/* La semana de cada persona, que puede repartirse entre su ordenador y su móvil. daily: minutos de lunes a domingo. */
/** Lo de esta semana que no sale del historial: minutos a la vez y programas completos. */
function mark(s, now) { const key = weekKey(now); if (s.weekly.key !== key) s.weekly = { key, togetherMs: 0, programs: 0 }; return s.weekly; }
function rawWeek(s, now) {
  const m = monday(now), key = weekKey(now), w = s.weekly.key === key ? s.weekly : { togetherMs: 0, programs: 0 };
  return { key, min: weekMinutes(s, now), daily: Array.from({ length: 7 }, (_, i) => mins(s, addDays(m, i))), together: Math.floor(w.togetherMs / MIN), programs: w.programs };
}
const joinWeeks = (a, b, k = 1) => {
  if (!b || a.key !== b.key) return a;
  const n = (x, y) => Math.max(0, x + k * (y || 0));
  return { key: a.key, min: n(a.min, b.min), daily: a.daily.map((x, i) => n(x, (b.daily || [])[i])), together: n(a.together, b.together), programs: n(a.programs, b.programs) };
};
/** Lo de este aparato, sin lo que vino en una copia de otro: eso ya lo cuenta el otro. */
const deviceWeek = (s, now) => joinWeeks(rawWeek(s, now), s.brought, -1);
/** Lo mío, sumando mis otros aparatos. */
const myWeek = (s, now) => joinWeeks(s.elsewhere ? deviceWeek(s, now) : rawWeek(s, now), s.elsewhere);

/* Reto de la semana: uno distinto cada lunes, el mismo para los dos porque sale de la fecha.
   each: tiene que llegar cada uno. sum: entre los dos. max: lo que hacéis a la vez (cada app lo mide por su lado). */
const CHALLENGES = [
  { id: 'dias', text: 'Estudiad cada uno 4 días', hint: 'Cuentan los días con 20 minutos o más.', how: 'each', goal: 4, unit: 'días', of: (w) => w.daily.filter((m) => m >= 20).length },
  { id: 'vez', text: 'Estudiad 3 horas a la vez', hint: 'Cuentan los minutos en los que estudiáis los dos.', how: 'max', goal: 180, unit: 'min', of: (w) => w.together },
  { id: 'programas', text: 'Completad 8 programas entre los dos', hint: 'Cuentan los programas acabados con 25 minutos de estudio o más.', how: 'sum', goal: 8, unit: 'programas', of: (w) => w.programs },
  { id: 'iguales', text: 'Llegad a 4 horas cada uno', hint: 'Cuentan todos los minutos de la semana.', how: 'each', goal: 240, unit: 'min', of: (w) => w.min },
  { id: 'dia', text: 'Estudiad cada uno 2 horas en un solo día', hint: 'Vale cualquier día de la semana, no hace falta que sea el mismo.', how: 'each', goal: 120, unit: 'min', of: (w) => Math.max(...w.daily) },
];
function challenge(s, now = new Date()) {
  const m = monday(now), n = Math.round((Date.UTC(m.getFullYear(), m.getMonth(), m.getDate()) - Date.UTC(2026, 11, 28)) / 6048e5), c = CHALLENGES[((n % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length];
  const f = s.friend, w = f && f.week, key = weekKey(now), me = c.of(myWeek(s, now)), them = w && w.key === key && w.daily ? c.of(w) : 0;
  const total = c.how === 'sum' ? me + them : c.how === 'max' ? Math.max(me, them) : Math.min(me, them);
  return { id: c.id, text: c.text, hint: c.hint, how: c.how, goal: c.goal, unit: c.unit, coins: CHALLENGE_COINS, me, them, total, ready: !!(w && w.daily), done: s.challengePaid === key || (!!f && me > 0 && total >= c.goal), left: 7 - ((now.getDay() + 6) % 7) };
}

/** Días cumplidos seguidos. Cada semana se perdonan s.restDays días; hoy no cuenta como fallo hasta que acaba. */
function streak(s, now) {
  const days = Object.keys(s.goalDays).sort();
  if (!days.length) return 0;
  const missed = {};
  let n = 0;
  for (let i = 0; ; i++) {
    const d = addDays(now, -i), k = dayKey(d);
    if (k < days[0]) return n;
    if (s.goalDays[k]) n++;
    else if (i > 0) {
      const w = weekKey(d);
      missed[w] = (missed[w] || 0) + 1;
      if (missed[w] > s.restDays) return n;
    }
  }
}
/** Días libres que quedan esta semana, sin contar hoy. */
function restLeft(s, now) {
  const m = monday(now), days = Object.keys(s.goalDays).sort();
  let used = 0;
  for (let d = m; dayKey(d) < dayKey(now); d = addDays(d, 1)) if (days.length && dayKey(d) > days[0] && !s.goalDays[dayKey(d)]) used++;
  return Math.max(0, s.restDays - used);
}

/** Resumen de la semana pasada, o null si no se estudió. weak: la asignatura con menos minutos, si hay al menos dos. */
function lastWeek(s, now) {
  const m = addDays(monday(now), -7), days = Array.from({ length: 7 }, (_, i) => dayKey(addDays(m, i)));
  const min = (h, k) => (h && h[k] ? h[k] / MIN : 0), sum = (h, l) => Math.floor(l.reduce((a, k) => a + min(h, k), 0));
  const total = sum(s.history, days);
  if (!total) return null;
  const best = days.reduce((a, k) => (min(s.history, k) > min(s.history, a) ? k : a));
  const list = s.subjects.filter((x) => !x.hidden).map((x) => ({ name: x.name, min: sum(s.bySubject[x.id], days) })).sort((a, b) => a.min - b.min);
  return {
    total, best, bestMin: Math.floor(min(s.history, best)), days: days.filter((k) => min(s.history, k) >= 1).length,
    before: sum(s.history, Array.from({ length: 7 }, (_, i) => dayKey(addDays(m, i - 7)))),
    weak: list.length > 1 && list[0].min < list[list.length - 1].min ? list[0] : null,
  };
}

const owned = (s, id) => s.owned.includes(id);
const total = (s) => Math.floor(Object.values(s.history).reduce((a, b) => a + b, 0) / MIN);
const H = 60;
/** Fines de semana con los dos días estudiados. */
const weekends = (s) => Object.entries(s.history).filter(([k, ms]) => { const d = new Date(k + 'T12:00'); return ms >= 20 * MIN && d.getDay() === 6 && (s.history[daysAfter(d, 1)] || 0) >= 20 * MIN; }).length;
// Cada logro: progreso actual y objetivo, y un premio en monedas o un artículo que no se vende.
const ACHIEVEMENTS = [
  { id: 'hora', name: 'Primera hora', text: 'Estudia 1 hora en total', goal: H, unit: 'min', now: total, coins: 20 },
  { id: 'diez', name: 'Cogiendo ritmo', text: 'Estudia 10 horas en total', goal: 10 * H, unit: 'min', now: total, coins: 50 },
  { id: 'cincuenta', name: 'Aprendiz de mago', text: 'Estudia 50 horas en total', goal: 50 * H, unit: 'min', now: total, item: 'gorro-mago' },
  { id: 'cien', name: 'Sabiduría infinita', text: 'Estudia 100 horas en total', goal: 100 * H, unit: 'min', now: total, item: 'aureola' },
  { id: 'racha3', name: 'Tres de tres', text: 'Llega a una racha de 3 días', goal: 3, unit: 'días', now: (s) => s.bestStreak, coins: 30 },
  { id: 'racha7', name: 'Imparable', text: 'Llega a una racha de 7 días', goal: 7, unit: 'días', now: (s) => s.bestStreak, item: 'cinta' },
  { id: 'racha30', name: 'Constancia de oro', text: 'Llega a una racha de 30 días', goal: 30, unit: 'días', now: (s) => s.bestStreak, item: 'pelo-dorado' },
  { id: 'programa1', name: 'De principio a fin', text: 'Completa un programa entero', goal: 1, unit: 'programas', now: (s) => s.completed, coins: 20 },
  { id: 'programa25', name: 'Medalla al esfuerzo', text: 'Completa 25 programas enteros', goal: 25, unit: 'programas', now: (s) => s.completed, item: 'medalla' },
  { id: 'conjunto', name: 'Qué estilazo', text: 'Consigue un conjunto entero', goal: 1, unit: 'conjuntos', now: (s) => SETS.filter((x) => x.items.every((i) => owned(s, i))).length, coins: 50 },
  { id: 'armario', name: 'Armario lleno', text: 'Ten 15 artículos de la tienda', goal: 15, unit: 'artículos', now: (s) => s.owned.filter((id) => ITEMS.some((i) => i.id === id && i.price > 0)).length, coins: 80 },
  { id: 'amistad5', name: 'Amigos de verdad', text: 'Llega al nivel 5 de amistad', goal: 5, unit: 'niveles', now: (s) => bond.levelOf(s.bond), item: 'globos' },
  { id: 'amistad10', name: 'Inseparables', text: 'Llega al nivel 10 de amistad', goal: 10, unit: 'niveles', now: (s) => bond.levelOf(s.bond), item: 'mariposas' },
  { id: 'pelota', name: 'Malabarista', text: 'Da 20 toques seguidos a la pelota', goal: 20, unit: 'toques', now: (s) => s.ballBest, coins: 40 },
  { id: 'juntos1', name: 'Mejor en compañía', text: 'Estudia 1 hora a la vez con tu compañía', goal: H, unit: 'min', now: (s) => Math.floor(s.togetherMs / MIN), item: 'collar-corazon' },
  { id: 'juntos10', name: 'Picnic para dos', text: 'Estudia 10 horas a la vez con tu compañía', goal: 10 * H, unit: 'min', now: (s) => Math.floor(s.togetherMs / MIN), item: 'picnic' },
  // Secretos: no se dice qué hay que hacer hasta que salen.
  { id: 'alondra', secret: true, name: 'Alondra', text: 'Estudia 10 minutos entre las 5 y las 7 de la mañana', goal: 10, unit: 'min', now: (s) => Math.floor((s.feats.early || 0) / MIN), coins: 40 },
  { id: 'nocturna', secret: true, name: 'Ave nocturna', text: 'Estudia 10 minutos pasada la medianoche', goal: 10, unit: 'min', now: (s) => Math.floor((s.feats.owl || 0) / MIN), coins: 40 },
  { id: 'gourmet', secret: true, name: 'Paladar fino', text: 'Dale a probar todas las comidas', goal: bond.SNACKS.length, unit: 'comidas', now: (s) => bond.SNACKS.filter((x) => s.feats['eat-' + x.id]).length, coins: 40 },
  { id: 'manos', secret: true, name: 'Mano ganadora', text: 'Gana tres veces seguidas a piedra, papel o tijera', goal: 3, unit: 'veces', now: (s) => s.ppt.best, coins: 50 },
  { id: 'finde', secret: true, name: 'Ni en domingo', text: 'Estudia 20 minutos un sábado y otros 20 el domingo siguiente', goal: 1, unit: 'veces', now: weekends, coins: 40 },
  { id: 'sietes', secret: true, name: 'Tres sietes', text: 'Junta 777 monedas justas', goal: 1, unit: 'veces', now: (s) => (s.coins === 777 ? 1 : 0), coins: 77 },
  { id: 'coleccion', secret: true, name: 'Vitrina llena', text: 'Recibe los ocho detalles distintos de las visitas', goal: 8, unit: 'detalles', now: (s) => Object.keys(s.souvenirs).length, coins: 80 },
  { id: 'maestro', secret: true, name: 'Memoria de búho', text: 'Acierta 100 preguntas de repaso', goal: 100, unit: 'preguntas', now: (s) => s.feats.cards || 0, item: 'buhito' },
];

/** Reparte los premios que toquen. Devuelve los avisos que hay que enseñar. */
function check(s, now = new Date()) {
  const out = [], k = dayKey(now);
  if (!s.goalDays[k] && mins(s, now) >= s.goal) {
    s.goalDays[k] = true;
    s.coins += GOAL_COINS;
    out.push(`¡Meta del día! +${GOAL_COINS} monedas`);
  }
  s.bestStreak = Math.max(s.bestStreak, streak(s, now));
  const f = s.friend, w = weekKey(now);
  const own = s.room && f ? myWeek(s, now).min : 0;
  if (own > 0 && f.week.key === w && s.jointPaid !== w && own + f.week.min >= s.joint.min) {
    s.jointPaid = w;
    s.coins += JOINT_COINS;
    out.push(`¡Meta semanal con ${f.name}! +${JOINT_COINS} monedas`);
  }
  if (s.room && f && f.week.key === w && s.challengePaid !== w && challenge(s, now).done) {
    s.challengePaid = w;
    s.coins += CHALLENGE_COINS;
    out.push(`¡Reto de la semana conseguido con ${f.name}! +${CHALLENGE_COINS} monedas`);
  }
  for (const a of ACHIEVEMENTS) {
    if (s.unlocked[a.id] || a.now(s) < a.goal) continue;
    s.unlocked[a.id] = k;
    if (a.coins) s.coins += a.coins;
    if (a.item && !owned(s, a.item)) s.owned.push(a.item);
    out.push(`Logro: ${a.name}. ${a.coins ? `+${a.coins} monedas` : `Has ganado: ${ITEMS.find((i) => i.id === a.item).name}`}`);
  }
  return out;
}
/** Lo que necesita la ventana para pintar el progreso. */
const summary = (s, now = new Date()) => ({
  today: mins(s, now), met: !!s.goalDays[dayKey(now)], streak: streak(s, now), restLeft: restLeft(s, now),
  week: myWeek(s, now).min, weekKey: weekKey(now), challenge: s.room ? challenge(s, now) : null, bond: bond.summary(s),
  achievements: ACHIEVEMENTS.map((a) => (a.secret && !s.unlocked[a.id] ? { id: a.id, secret: true, date: null } : { secret: !!a.secret, id: a.id, name: a.name, text: a.text, unit: a.unit, goal: a.goal, coins: a.coins, item: a.item, now: s.unlocked[a.id] ? a.goal : Math.min(a.goal, a.now(s)), date: s.unlocked[a.id] || null })),
});
module.exports = { daysAfter, mark, rawWeek, deviceWeek, joinWeeks, CHALLENGES, challenge, lastWeek, ACHIEVEMENTS, streak, restLeft, weekMinutes, weekKey, check, summary, dayKey };
