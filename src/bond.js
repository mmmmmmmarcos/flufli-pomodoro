// Lo que se puede hacer con la mascota en los descansos, y la amistad que da.
const SNACKS = [
  { id: 'manzana', name: 'Manzana', price: 0, points: 2 },
  { id: 'galleta', name: 'Galleta', price: 5, points: 3 },
  { id: 'cacao', name: 'Cacao', price: 8, points: 4 },
  { id: 'helado', name: 'Helado', price: 10, points: 5 },
];
const IDEAS = [
  'Bebe un vaso de agua', 'Mira algo lejano un ratito', 'Levántate y da unos pasos', 'Estira el cuello y los hombros',
  'Abre la ventana un momento', 'Respira hondo cinco veces', 'Mueve muñecas y dedos', 'Pon una canción que te guste',
  'Ordena un poco la mesa', 'Cierra los ojos medio minuto',
];
const MAX_CARESS = 5, BALL_GOAL = 5, IDEA_COINS = 2, LEVEL_COINS = 20, MAX_LEVEL = 10;
const need = (level) => 10 * level * (level - 1); // puntos para llegar a cada nivel: 0, 20, 60, 120, 200...
const levelOf = (p) => { let n = 1; while (n < MAX_LEVEL && p >= need(n + 1)) n++; return n; };
const fresh = () => ({ caress: 0, snack: null, ball: false, idea: false, ppt: false, quiz: false });

/** Devuelve { ok, points, news }. Cada cosa puntúa una vez por descanso (las caricias, hasta cinco). */
function interact(s, session, kind, arg) {
  if (!session || session.phase !== 'rest' || session.paused) return { ok: false };
  const p = (session.play ||= fresh());
  let points = 0;
  if (kind === 'caress') { if (p.caress < MAX_CARESS) { p.caress++; points = 1; } }
  else if (kind === 'snack') {
    const x = SNACKS.find((y) => y.id === arg);
    if (!x || p.snack || s.coins < x.price) return { ok: false };
    s.coins -= x.price;
    p.snack = x.id;
    s.feats['eat-' + x.id] = 1;
    points = x.points;
  } else if (kind === 'ball') {
    const n = Number.isInteger(arg) ? Math.min(999, Math.max(0, arg)) : 0;
    s.ballBest = Math.max(s.ballBest, n);
    if (!p.ball && n >= BALL_GOAL) { p.ball = true; points = 3; }
  } else if (kind === 'ppt') {
    if (!p.ppt) { p.ppt = true; points = 2; }
  } else if (kind === 'quiz') {
    if (!p.quiz) { p.quiz = true; s.coins += IDEA_COINS; points = 4; }
  } else if (kind === 'idea') {
    if (p.idea) return { ok: false };
    p.idea = true;
    s.coins += IDEA_COINS;
    points = 4;
  } else return { ok: false };
  return { ok: true, points, news: grow(s, points) };
}
/** Suma amistad. Devuelve los avisos de nivel. */
function grow(s, points) {
  const before = levelOf(s.bond), news = [];
  s.bond += points;
  for (let n = before + 1; n <= levelOf(s.bond); n++) { s.coins += LEVEL_COINS; news.push(`¡Amistad nivel ${n}! +${LEVEL_COINS} monedas`); }
  return news;
}
const summary = (s) => { const level = levelOf(s.bond); return { level, max: level === MAX_LEVEL, points: s.bond - need(level), next: need(level + 1) - need(level), ballBest: s.ballBest }; };
module.exports = { SNACKS, IDEAS, need, levelOf, grow, fresh, interact, summary };
