// Preguntas para repasar en los descansos. Lógica pura.
// box: cuántas veces seguidas se ha acertado (0 a 4). Cuanto más alta, más tarda en volver a salir.
const { dayKey, daysAfter } = require('./progress');
const MAX = 500, WAIT = [0, 1, 3, 7, 16], TEXT = 160, SEND = 20;
const tidy = (t) => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, TEXT) : '');
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

function add(s, { q, a, subjectId = null } = {}) {
  const Q = tidy(q), A = tidy(a), sid = s.subjects.some((x) => x.id === subjectId) ? subjectId : null;
  if (!Q || !A || s.cards.length >= MAX || s.cards.some((c) => c.s === sid && same(c.q, Q))) return false;
  s.cards.push({ id: 'c' + Date.now().toString(36) + s.cards.length + Math.random().toString(36).slice(2, 5), s: sid, q: Q, a: A, box: 0, due: '' });
  return true;
}
/** Una por línea: «pregunta = respuesta», o separadas por punto y coma o tabulador. Devuelve cuántas han entrado. */
function addMany(s, text, subjectId) {
  let n = 0;
  for (const l of String(text || '').slice(0, 60000).split(/\r?\n/)) {
    const m = /^([^\t]+)\t+(.+)$/.exec(l) || /^([^;]+);(.+)$/.exec(l) || /^([^=]+)=(.+)$/.exec(l);
    if (m && add(s, { q: m[1], a: m[2], subjectId })) n++;
  }
  return n;
}
const remove = (s, id) => { s.cards = s.cards.filter((c) => c.id !== id); };
const of = (s, sid) => (sid === undefined ? s.cards : s.cards.filter((c) => c.s === sid));
const due = (s, now, sid) => { const k = dayKey(now); return of(s, sid).filter((c) => c.due <= k); };
/** Las que tocan hoy, primero las que peor van; si no llegan, se completa con otras. Se empieza por la asignatura de ahora. */
function pick(s, now, { n = 3, subjectId, skip = [] } = {}) {
  const k = dayKey(now), rank = (c) => [c.due <= k ? 0 : 1, subjectId && c.s === subjectId ? 0 : 1, c.box, c.due, Math.random()];
  return s.cards.filter((c) => !skip.includes(c.id)).map((c) => [rank(c), c])
    .sort(([a], [b]) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1; return 0; }).slice(0, n).map(([, c]) => c);
}
function grade(s, id, ok, now) {
  const c = s.cards.find((x) => x.id === id);
  if (!c) return false;
  c.box = ok ? Math.min(WAIT.length - 1, c.box + 1) : 0;
  c.due = daysAfter(now, ok ? WAIT[c.box] : 0);
  if (ok) s.feats.cards = (s.feats.cards || 0) + 1;
  return true;
}
/** Lo que viaja dentro de una nota. null si no vale. */
function clean(p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.list)) return null;
  const list = p.list.slice(0, SEND).map((c) => ({ q: tidy(c && c.q), a: tidy(c && c.a) })).filter((c) => c.q && c.a);
  return list.length ? { subject: tidy(p.subject).slice(0, 28), list } : null;
}
module.exports = { MAX, SEND, add, addMany, remove, of, due, pick, grade, clean };
