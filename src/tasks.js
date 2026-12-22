// Tareas de la sesión: pocas y cortas. Lógica pura.
const MAX = 12;
function add(s, text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!t || s.tasks.filter((x) => !x.done).length >= MAX) return false;
  s.tasks.push({ id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: t, done: null });
  return true;
}
/** Marca o desmarca. done guarda el día, para limpiarla al día siguiente. */
function toggle(s, id, day) { const x = s.tasks.find((y) => y.id === id); if (x) x.done = x.done ? null : day; return !!(x && x.done); }
const remove = (s, id) => { s.tasks = s.tasks.filter((x) => x.id !== id); };
const tidyUp = (s, day) => { s.tasks = s.tasks.filter((x) => !x.done || x.done === day); };
const next = (s) => s.tasks.find((x) => !x.done) || null;
module.exports = { MAX, add, toggle, remove, tidyUp, next };
