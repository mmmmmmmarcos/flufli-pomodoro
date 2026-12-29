// Copias de los datos: una diaria automática y otra que guardas tú para llevártela a otro ordenador.
const fs = require('fs');
const path = require('path');
const { defaults, migrate } = require('./core');
const { ITEMS } = require('./catalog');
const notes = require('./notes');
const { SOUVENIRS } = require('./fun');
const { isPerson } = require('./together');
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Se queda solo con lo que tiene la forma esperada; lo demás, como recién instalado. */
function tidy(raw) {
  const base = defaults(), s = { ...base, v: 1 };
  if (!plain(raw)) return null;
  if (!plain(raw.history) || !Number.isFinite(raw.coins)) return null;
  for (const k of Object.keys(base)) {
    const v = raw[k], d = base[k];
    if (v === undefined) continue;
    if (d === null ? v === null || typeof v === 'string' || plain(v) : Array.isArray(d) ? Array.isArray(v) : plain(d) ? plain(v) : typeof v === typeof d && (typeof v !== 'number' || Number.isFinite(v))) s[k] = v;
  }
  s.v = Number.isFinite(raw.v) ? raw.v : 1;
  s.coins = Math.max(0, Math.floor(s.coins));
  const days = (h) => Object.fromEntries(Object.entries(h).filter(([k, ms]) => /^\d{4}-\d\d-\d\d$/.test(k) && Number.isFinite(ms) && ms >= 0));
  s.history = days(s.history);
  s.bySubject = Object.fromEntries(Object.entries(s.bySubject).filter(([, h]) => plain(h)).map(([k, h]) => [k, days(h)]));
  s.owned = s.owned.filter((id) => ITEMS.some((i) => i.id === id));
  s.worn = { ...base.worn, ...Object.fromEntries(Object.entries(s.worn).filter(([slot, id]) => ITEMS.some((i) => i.id === id && i.slot === slot))) };
  const text = (o, ...ks) => plain(o) && ks.every((k) => typeof o[k] === 'string');
  s.custom = s.custom.filter((p) => text(p, 'id', 'name') && p.id.startsWith('mio-') && [p.study, p.rest, p.blocks].every((n) => Number.isFinite(n) && n >= 1 && n <= 180));
  s.subjects = s.subjects.filter((x) => text(x, 'id', 'name', 'color') && /^#[0-9a-f]{6}$/i.test(x.color) && /^[\w-]+$/.test(x.id));
  s.exams = s.exams.filter((x) => text(x, 'id', 'title', 'date') && /^[\w-]+$/.test(x.id) && /^\d{4}-\d\d-\d\d$/.test(x.date));
  for (const e of s.exams) if (e.plan && !(Number.isFinite(e.plan.min) && text(e.plan, 'from'))) delete e.plan;
  if (!Number.isFinite(s.weekly.togetherMs) || !Number.isFinite(s.weekly.programs)) s.weekly = base.weekly;
  if (!isPerson(s.person)) s.person = null;
  s.planTold = null;
  s.cards = s.cards.filter((c) => text(c, 'id', 'q', 'a', 'due') && /^[\w-]+$/.test(c.id) && [0, 1, 2, 3, 4].includes(c.box)).map((c) => ({ ...c, s: s.subjects.some((x) => x.id === c.s) ? c.s : null }));
  s.moods = s.moods.filter((m) => plain(m) && Number.isFinite(m.at) && [1, 2, 3, 4].includes(m.v));
  const nums = (o) => Object.fromEntries(Object.entries(o).filter(([k, v]) => /^[\w-]+$/.test(k) && Number.isFinite(v) && v >= 0));
  s.feats = nums(s.feats);
  s.souvenirs = Object.fromEntries(Object.entries(nums(s.souvenirs)).filter(([k]) => Object.hasOwn(SOUVENIRS, k)));
  s.ppt = { ...base.ppt, ...nums(s.ppt) };
  s.duel = { ...base.duel, ...nums(s.duel) };
  s.visitIn = null;
  s.others = {}; s.elsewhere = null; s.brought = null;
  s.tasks = s.tasks.filter((x) => text(x, 'id', 'text') && /^[\w-]+$/.test(x.id));
  s.decor = s.decor.filter((d) => plain(d) && Number.isFinite(d.x) && Number.isFinite(d.y) && ITEMS.some((i) => i.id === d.id && i.slot === 'mueble')).slice(0, 12);
  if (typeof s.face !== 'string' || !s.face.startsWith('data:image/')) s.face = null;
  s.friend = null; // vuelve a llegar al conectar
  s.deviceId = null; // cada ordenador tiene el suyo
  s.petPos = null;
  s.invite = null;
  if (typeof s.customSound !== 'string') s.customSound = null;
  return migrate(s);
}
function tidyNotes(raw) {
  const box = notes.empty();
  if (!plain(raw)) return box;
  if (Array.isArray(raw.in)) box.in = raw.in.filter((n) => plain(n) && Number.isFinite(n.ts) && notes.clean(n)).map((n) => ({ ...notes.clean(n), ts: n.ts, from: String(n.from || '').slice(0, 18), read: !!n.read, heart: !!n.heart }));
  if (Array.isArray(raw.seen)) box.seen = raw.seen.filter(Number.isFinite);
  return box;
}
const pack = (state, box, sound) => JSON.stringify({ flufli: 1, saved: new Date().toISOString(), state: { ...state, friend: null, others: {}, deviceId: null, petPos: null }, notes: box, sound });
/** { state, notes, sound } o null si el archivo no es una copia de Flufli. */
function unpack(text) {
  let d;
  try { d = JSON.parse(text); } catch { return null; }
  if (!plain(d) || d.flufli !== 1) return null;
  const state = tidy(d.state);
  if (!state) return null;
  const sound = typeof d.sound === 'string' && /^data:(audio|video)\//.test(d.sound) ? d.sound : null;
  if (!sound) { state.customSound = null; if (state.bellStudy === 'propio') state.bellStudy = 'campanita'; if (state.bellRest === 'propio') state.bellRest = 'marimba'; }
  return { state, notes: tidyNotes(d.notes), sound };
}
/** Una copia al día, de las siete últimas veces que se abrió. */
function daily(dir, day, keep = 7) {
  const from = path.join(dir, 'flufli.json'), to = path.join(dir, 'copias');
  try {
    if (!fs.existsSync(from)) return;
    fs.mkdirSync(to, { recursive: true });
    const f = path.join(to, `flufli-${day}.json`);
    if (!fs.existsSync(f)) fs.copyFileSync(from, f);
    for (const old of fs.readdirSync(to).filter((x) => /^flufli-\d{4}-\d\d-\d\d\.json$/.test(x)).sort().slice(0, -keep)) fs.unlinkSync(path.join(to, old));
  } catch (e) { console.error('No se pudo hacer la copia diaria:', e.message); }
}
module.exports = { tidy, pack, unpack, daily };
