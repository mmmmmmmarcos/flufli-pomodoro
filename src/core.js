// Lógica pura de Flufli: sin Electron, para poder probarla con `npm test`.
const PROGRAMS = [
  { id: 'clasico', name: 'Clásico', study: 25, rest: 5, blocks: 4 },
  { id: 'suave', name: 'Suave', study: 15, rest: 5, blocks: 4 },
  { id: 'largo', name: 'Largo', study: 50, rest: 10, blocks: 3 },
  { id: 'profundo', name: 'Profundo', study: 90, rest: 20, blocks: 2 },
];

const { BASE, ITEMS, SETS, SET_DISCOUNT } = require('./catalog');
const { mark } = require('./progress');
const BELLS = ['campanita', 'marimba', 'cuco', 'digital', 'cuenco'];
const MIN = 60000;
/** Teclas para pausar o seguir desde cualquier programa (solo en el ordenador). */
const SHORTCUTS = ['', 'Control+Alt+F', 'Control+Alt+P', 'Control+Shift+F9', 'F9'];

const bonusFor = (p) => Math.round(p.study * p.blocks * 0.2);

const emptyWorn = () => ({ head: null, eyes: null, neck: null, back: null, mini: null, ...BASE });
function defaults() {
  return {
    v: 3,
    coins: 0, carryMs: 0, history: {}, name: 'Flufli', face: null,
    theme: 'auto', petSize: 1, petPos: null,
    owned: [], worn: emptyWorn(),
    custom: [], programId: 'clasico',
    bellStudy: 'campanita', bellRest: 'marimba', volume: 0.6, customSound: null,
    goal: 60, restDays: 2, goalDays: {}, bestStreak: 0, completed: 0, togetherMs: 0, bond: 0, ballBest: 0, unlocked: {},
    decor: [], ambient: 'no', ambientVolume: 0.5, tasks: [],
    subjects: [], subjectId: null, bySubject: {}, exams: [], examTold: null, icsUrl: null,
    room: null, deviceId: null, friend: null, showFriend: true, lively: true, sharePhoto: false, faceSmall: null,
    joint: { min: 600, at: 0 }, jointPaid: null, loudBell: false, keepOn: false,
    weekSeen: null, invite: null, inviteSeen: 0, planTold: null,
    // Juntos con varios aparatos por persona: others es lo último de cada uno; elsewhere, mi semana en los demás.
    person: null, others: {}, elsewhere: null, brought: null, weekly: { key: null, togetherMs: 0, programs: 0 }, challengePaid: null,
    cards: [], moods: [], feats: {}, ppt: { win: 0, lose: 0, streak: 0, best: 0 }, duel: { win: 0, lose: 0, draw: 0 },
    souvenirs: {}, visitAt: 0, visitSeen: 0, visitIn: null, reyes: null, shortcut: 'Control+Alt+F',
  };
}

const int = (v, lo, hi) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
};
const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const allPrograms = (s) => [...PROGRAMS, ...s.custom];
const findProgram = (s, id) => allPrograms(s).find((p) => p.id === id) || PROGRAMS[0];

function addProgram(s, p) {
  const prog = {
    id: 'mio-' + Date.now().toString(36) + s.custom.length,
    name: String(p.name || '').trim().slice(0, 24) || 'Mi programa',
    study: int(p.study, 1, 180), rest: int(p.rest, 1, 60), blocks: int(p.blocks, 1, 12),
  };
  s.custom.push(prog);
  s.programId = prog.id;
  return prog;
}
function removeProgram(s, id) {
  s.custom = s.custom.filter((p) => p.id !== id);
  if (s.programId === id) s.programId = PROGRAMS[0].id;
}

const item = (id) => ITEMS.find((i) => i.id === id);
const owns = (s, id) => (id === 'foto' ? !!s.face : item(id).price === 0 || s.owned.includes(id));

function buy(s, id) {
  const it = item(id);
  if (!it || it.prize || it.event || owns(s, id) || s.coins < it.price) return false;
  s.coins -= it.price;
  s.owned.push(id);
  if (it.slot === 'mueble') toggleDecor(s, it); else s.worn[it.slot] = id;
  return true;
}
const MAX_DECOR = 12;
const SIZE = { min: 0.4, max: 2.5 };
/** Coloca un mueble en su sitio de siempre, o lo recoge. false si ya no caben más. */
function toggleDecor(s, it) {
  if (s.decor.some((d) => d.id === it.id)) { s.decor = s.decor.filter((d) => d.id !== it.id); return true; }
  if (s.decor.length >= MAX_DECOR) return false;
  s.decor.push({ id: it.id, ...it.at });
  return true;
}
function moveDecor(s, id, x, y) {
  const d = s.decor.find((e) => e.id === id);
  if (!d || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  d.x = Math.round(Math.min(98, Math.max(2, x)) * 10) / 10;
  d.y = Math.round(Math.min(78, Math.max(6, y)) * 10) / 10;
  return true;
}
/** Se pone, o se quita si ya lo llevaba (pelo, cara y fondo vuelven a los de siempre). */
function wear(s, id) {
  const it = item(id);
  if (!it || !owns(s, id)) return false;
  if (it.slot === 'mueble') return toggleDecor(s, it);
  s.worn[it.slot] = s.worn[it.slot] === id ? BASE[it.slot] || null : id;
  return true;
}

/** Lo que cuesta completar un conjunto: solo se paga lo que falta, con descuento. */
const setPrice = (s, set) =>
  Math.round(set.items.filter((id) => !owns(s, id)).reduce((n, id) => n + item(id).price, 0) * (1 - SET_DISCOUNT));
/** Compra lo que falte del conjunto y lo pone entero, quitando los complementos que no son suyos. */
function useSet(s, id) {
  const set = SETS.find((x) => x.id === id);
  if (!set) return false;
  const price = setPrice(s, set);
  if (s.coins < price) return false;
  s.coins -= price;
  for (const i of set.items) if (!owns(s, i)) s.owned.push(i);
  s.worn = { ...emptyWorn(), look: s.worn.look, mini: s.worn.mini || null };
  for (const i of set.items) s.worn[item(i).slot] = i;
  return true;
}

// Datos de versiones anteriores.
function migrate(s) {
  if (s.v < 2) {
    // Los colores lisos ahora son gratis: se devuelven las monedas a quien los compró.
    const old = { menta: 150, melocoton: 150, nube: 250, medianoche: 400 };
    for (const id of s.owned) s.coins += old[id] || 0;
    s.owned = s.owned.filter((id) => !old[id]);
    if (s.face) s.worn.look = 'foto';
    s.v = 2;
  }
  if (s.v < 3) {
    // Los días anteriores con una hora o más ya cuentan para la racha.
    for (const [k, ms] of Object.entries(s.history)) if (ms >= 60 * MIN) s.goalDays[k] = true;
    s.v = 3;
  }
  for (const k of Object.keys(BASE)) if (!s.worn[k]) s.worn[k] = BASE[k];
  return s;
}

// Solo se aceptan ajustes conocidos y con valores válidos.
function applySettings(s, patch) {
  const bell = (b) => BELLS.includes(b) || (b === 'propio' && s.customSound);
  const ok = {
    name: (v) => typeof v === 'string' && v.trim() && (s.name = v.trim().slice(0, 18)),
    face: (v) => (v === null || (typeof v === 'string' && v.startsWith('data:image/') && v.length < 2e6)) && ((s.face = v), (s.worn.look = v ? 'foto' : s.worn.look === 'foto' ? BASE.look : s.worn.look)),
    faceSmall: (v) => (v === null || (typeof v === 'string' && v.startsWith('data:image/') && v.length < 6e4)) && (s.faceSmall = v),
    sharePhoto: (v) => typeof v === 'boolean' && (s.sharePhoto = v),
    ambient: (v) => ['no', 'auto', 'lluvia', 'chimenea', 'bosque', 'olas', 'noche', 'marron'].includes(v) && (s.ambient = v),
    ambientVolume: (v) => Number.isFinite(v) && (s.ambientVolume = Math.min(1, Math.max(0, v))),
    shortcut: (v) => SHORTCUTS.includes(v) && (s.shortcut = v),
    keepOn: (v) => typeof v === 'boolean' && (s.keepOn = v),
    loudBell: (v) => typeof v === 'boolean' && (s.loudBell = v),
    lively: (v) => typeof v === 'boolean' && (s.lively = v),
    showFriend: (v) => typeof v === 'boolean' && (s.showFriend = v),
    goal: (v) => Number.isFinite(v) && (s.goal = int(v, 5, 960)),
    restDays: (v) => Number.isFinite(v) && (s.restDays = int(v, 0, 6)),
    subjectId: (v) => (v === null || s.subjects.some((x) => x.id === v && !x.hidden)) && (s.subjectId = v),
    joint: (v) => Number.isFinite(v) && (s.joint = { min: int(v, 60, 6000), at: Date.now() }),
    theme: (v) => ['pastel', 'oscuro', 'auto'].includes(v) && (s.theme = v),
    petSize: (v) => Number.isFinite(v) && (s.petSize = Math.round(Math.min(SIZE.max, Math.max(SIZE.min, v)) * 100) / 100),
    bellStudy: (v) => bell(v) && (s.bellStudy = v),
    bellRest: (v) => bell(v) && (s.bellRest = v),
    volume: (v) => Number.isFinite(v) && (s.volume = Math.min(1, Math.max(0, v))),
    programId: (v) => allPrograms(s).some((p) => p.id === v) && (s.programId = v),
  };
  for (const k of Object.keys(patch || {})) if (Object.hasOwn(ok, k)) ok[k](patch[k]);
}

/* Fases: study -> studyDone (suena, espera clic) -> rest -> restDone (suena, espera clic) -> study ...
   Al acabar el último bloque: finished. */
const EXTRA = { min: 5, max: 6 };
class Session {
  /** join: { left, done } para engancharse al bloque que ya lleva la otra persona. */
  constructor(state, program, join) {
    this.state = state;
    this.program = program;
    this.done = 0;
    this.earned = 0;
    this.studiedMs = 0;
    this.paused = false;
    this.start('study');
    if (join) {
      this.joined = true;
      this.done = Math.min(join.done, program.blocks - 1);
      this.left = Math.min(this.left, Math.max(1000, join.left));
    }
  }
  start(phase) {
    this.phase = phase;
    this.play = null; // lo que se ha hecho con la mascota en este descanso
    this.extra = 0; // veces que se ha alargado este bloque
    this.left = (phase === 'study' ? this.program.study : this.program.rest) * MIN;
  }
  get waiting() { return ['studyDone', 'restDone', 'finished'].includes(this.phase); }

  /** Avanza el reloj. Devuelve true si acaba de sonar el timbre. */
  tick(ms, now = new Date()) {
    if (this.paused || this.waiting) return false;
    const d = Math.min(ms, this.left);
    this.left -= d;
    if (this.phase === 'study') this.credit(d, now);
    if (this.left > 0) return false;
    if (this.phase === 'rest') this.phase = 'restDone';
    else {
      this.done++;
      if (this.done >= this.program.blocks) {
        this.phase = 'finished';
        // Si te uniste a mitad, el extra es sobre lo que has estudiado tú.
        this.bonus = this.joined ? Math.round((this.studiedMs / MIN) * 0.2) : bonusFor(this.program);
        if (this.studiedMs >= 25 * MIN) { this.state.completed++; mark(this.state, now).programs++; }
        this.state.coins += this.bonus;
        this.earned += this.bonus;
      } else this.phase = 'studyDone';
    }
    return true;
  }
  credit(ms, now) {
    const s = this.state, k = dayKey(now), h = now.getHours(), feat = h < 4 ? 'owl' : h === 5 || h === 6 ? 'early' : null;
    if (feat) s.feats[feat] = (s.feats[feat] || 0) + ms;
    s.history[k] = (s.history[k] || 0) + ms;
    if (s.subjectId) { const b = (s.bySubject[s.subjectId] ||= {}); b[k] = (b[k] || 0) + ms; }
    this.studiedMs += ms;
    s.carryMs += ms;
    const c = Math.floor(s.carryMs / MIN);
    s.carryMs -= c * MIN;
    s.coins += c;
    this.earned += c;
  }
  /** Clic en la mascota. Devuelve 'end' si el programa ha terminado. */
  click() {
    if (this.paused) { this.paused = false; return 'resume'; }
    if (this.phase === 'studyDone') { this.start('rest'); return 'rest'; }
    if (this.phase === 'restDone') { this.start('study'); return 'study'; }
    if (this.phase === 'finished') return 'end';
    return 'pet';
  }
  /** 5 minutos más: mientras se estudia, o justo al sonar el timbre. */
  get canExtend() { return (this.phase === 'study' || this.phase === 'studyDone') && this.extra < EXTRA.max; }
  extend() {
    if (!this.canExtend) return false;
    if (this.phase === 'studyDone') { this.phase = 'study'; this.done--; this.left = 0; }
    this.extra++;
    this.left += EXTRA.min * MIN;
    return true;
  }
  /** Ponerse justo donde va la otra persona: su programa, su bloque y su cuenta atrás. No da ni quita minutos. */
  align(f, now = Date.now()) {
    const g = f.program, p = this.program;
    if (['study', 'rest', 'blocks'].some((k) => g[k] !== p[k])) this.program = { id: 'juntos', ...g };
    this.start(f.phase);
    this.done = Math.min(f.done, this.program.blocks - 1);
    this.left = Math.max(1000, f.endsAt - now);
    if (f.phase === 'study') this.extra = Math.min(EXTRA.max, Math.max(0, Math.ceil((this.left / MIN - this.program.study) / EXTRA.min)));
    this.paused = false;
    this.joined = true; // el extra, sobre lo que ha estudiado cada uno
  }
  /** Se puede cambiar en cuanto acaba un bloque de estudio; el nuevo empieza desde su bloque 1. */
  get canSwitch() { return ['studyDone', 'rest', 'restDone'].includes(this.phase); }
  switchProgram(p) {
    if (!this.canSwitch || p.id === this.program.id) return false;
    this.program = p;
    this.joined = false;
    this.done = 0;
    return true;
  }
  /** Todo lo necesario para seguirla más tarde con restore(). */
  snapshot() { const { state, ...rest } = this; return JSON.parse(JSON.stringify(rest)); }
  static restore(state, snap) { const { at, ...rest } = snap; return Object.assign(new Session(state, snap.program), rest); }
  view() {
    return {
      phase: this.phase, paused: this.paused, waiting: this.waiting, canSwitch: this.canSwitch, canExtend: this.canExtend, long: this.program.study >= 15,
      left: Math.ceil(this.left / 1000), done: this.done, blocks: this.program.blocks,
      total: (this.phase === 'rest' ? this.program.rest : this.program.study + this.extra * EXTRA.min) * 60,
      program: this.program.name, programId: this.program.id,
      play: this.play, earned: this.earned, bonus: this.bonus || 0, minutes: Math.floor(this.studiedMs / MIN),
    };
  }
}

/* Anochecer. Sin pedir ubicación: se usa la zona horaria de Windows.
   Fuera de esta lista, noche = de 20:00 a 8:00. */
const PLACES = {
  'Europe/Madrid': [40.4, -3.7], 'Atlantic/Canary': [28.1, -15.4], 'Africa/Ceuta': [35.9, -5.3],
  'Europe/Lisbon': [38.7, -9.1], 'Europe/Paris': [48.9, 2.3], 'Europe/London': [51.5, -0.1],
  'Europe/Rome': [41.9, 12.5], 'Europe/Berlin': [52.5, 13.4], 'America/Mexico_City': [19.4, -99.1],
  'America/Bogota': [4.7, -74.1], 'America/Lima': [-12, -77], 'America/Santiago': [-33.4, -70.7],
  'America/Argentina/Buenos_Aires': [-34.6, -58.4], 'America/Buenos_Aires': [-34.6, -58.4],
  'America/Caracas': [10.5, -66.9], 'America/New_York': [40.7, -74],
};
function sunTimes(date, zone) {
  const at = (h) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), h);
  const pos = PLACES[zone];
  if (!pos) return { rise: at(8), set: at(20) };
  const rad = Math.PI / 180, [lat, lon] = pos;
  const noonUTC = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const n = (noonUTC - Date.UTC(date.getFullYear(), 0, 0, 12)) / 864e5;
  const b = (2 * Math.PI * (n - 81)) / 364;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const decl = 23.45 * rad * Math.sin((2 * Math.PI * (284 + n)) / 365);
  const cosH = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
  const half = (Math.acos(Math.max(-1, Math.min(1, cosH))) / rad) * 4 * MIN;
  const noon = noonUTC - (4 * lon + eot) * MIN;
  return { rise: new Date(noon - half), set: new Date(noon + half) };
}
function isDark(theme, now, zone) {
  if (theme !== 'auto') return theme === 'oscuro';
  const { rise, set } = sunTimes(now, zone);
  return now < rise || now >= set;
}

module.exports = {
  SHORTCUTS, moveDecor, MAX_DECOR, SIZE, PROGRAMS, ITEMS, SETS, owns, setPrice, useSet, migrate, BELLS, MIN, bonusFor, defaults, dayKey, allPrograms, findProgram,
  addProgram, removeProgram, buy, wear, applySettings, Session, sunTimes, isDark,
};
