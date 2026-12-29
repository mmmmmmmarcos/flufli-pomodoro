/* Estudiar juntos. No hay servidor propio ni cuentas: se usan varios servidores MQTT públicos a la vez
   (si uno falla, siguen los demás). Son abiertos, así que todo va cifrado con una clave que sale del código
   de la pareja: los servidores solo ven datos ilegibles en un canal de nombre aleatorio. */
const crypto = require('crypto');
const { ITEMS } = require('./catalog');
const { joinWeeks } = require('./progress');
const BROKERS = ['mqtts://broker.hivemq.com:8883', 'mqtts://broker.emqx.io:8883', 'mqtts://test.mosquitto.org:8886'];
const ABC = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; // sin letras que se confundan
const ALIVE = 150000, BEAT = 60000, MIN = 60000, INVITE = 10 * MIN; // una invitación vale 10 minutos

const newCode = () => Array.from({ length: 20 }, () => ABC[crypto.randomInt(ABC.length)]).join('');
function parseCode(text) {
  const c = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^FLUFLI/, '');
  return c.length === 20 && [...c].every((x) => ABC.includes(x)) ? c : null;
}
/* Una persona puede usar varios aparatos: todos llevan su misma marca de 4 letras.
   Su código personal es el de la pareja con esa marca detrás. */
const newPerson = () => newCode().slice(0, 4);
const isPerson = (p) => typeof p === 'string' && p.length === 4 && [...p].every((x) => ABC.includes(x));
function parsePersonal(text) {
  const c = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^FLUFLI/, ''), room = parseCode(c.slice(0, 20)), person = c.slice(20);
  return room && isPerson(person) ? { room, person } : null;
}
const showPersonal = (room, person) => `${showCode(room)}-${person}`;
const showCode = (c) => 'FLUFLI-' + c.match(/.{5}/g).join('-');

function keys(code) {
  const b = Buffer.from(crypto.hkdfSync('sha256', code, 'flufli', 'juntos-v1', 48));
  return { key: b.subarray(0, 32), room: b.subarray(32).toString('hex') };
}
function seal(key, topic, data) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  c.setAAD(Buffer.from(topic));
  const body = Buffer.concat([c.update(JSON.stringify(data)), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}
function open(key, topic, buf) {
  if (buf.length < 29 || buf.length > 200000) return null;
  try {
    const d = crypto.createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12));
    d.setAAD(Buffer.from(topic));
    d.setAuthTag(buf.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(buf.subarray(28)), d.final()]));
  } catch { return null; }
}

const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);
const stamps = (l) => (Array.isArray(l) ? l.filter(Number.isFinite).slice(0, 10) : []);
const program = (g) => ({ name: String(g.name || 'Programa').slice(0, 24), study: Math.round(num(g.study, 1, 180)), rest: Math.round(num(g.rest, 1, 60)), blocks: Math.round(num(g.blocks, 1, 12)) });
/** Nunca se confía en lo que llega: solo pasan campos conocidos y con valores válidos. */
function clean(p) {
  if (!p || typeof p !== 'object' || !Number.isFinite(p.ts)) return null;
  const worn = {}, w = p.worn || {}, g = p.program && typeof p.program === 'object' ? p.program : {}, k = p.week || {}, j = p.joint || {};
  for (const slot of ['fur', 'look', 'bg', 'head', 'eyes', 'neck', 'back', 'mini']) worn[slot] = ITEMS.some((i) => i.id === w[slot] && i.slot === slot) ? w[slot] : null;
  return {
    ts: p.ts, name: String(p.name || 'Flufli').slice(0, 18), worn,
    decor: (Array.isArray(p.decor) ? p.decor : []).filter((d) => d && ITEMS.some((i) => i.id === d.id && i.slot === 'mueble')).slice(0, 12).map((d) => ({ id: d.id, x: num(d.x, 2, 98), y: num(d.y, 6, 78) })),
    face: typeof p.face === 'string' && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.face) && p.face.length < 60000 ? p.face : null,
    phase: ['study', 'studyDone', 'rest', 'restDone', 'finished', 'idle', 'off'].includes(p.phase) ? p.phase : 'off',
    paused: !!p.paused, endsAt: num(p.endsAt, 0, 9e15), done: Math.floor(num(p.done, 0, 12)),
    program: program(g),
    person: isPerson(p.person) ? p.person : null,
    week: { key: String(k.key || '').slice(0, 10), min: Math.floor(num(k.min, 0, 10080)), daily: Array.isArray(k.daily) && k.daily.length === 7 ? k.daily.map((x) => Math.floor(num(x, 0, 1440))) : null, together: Math.floor(num(k.together, 0, 10080)), programs: Math.floor(num(k.programs, 0, 500)) },
    joint: { min: Math.round(num(j.min, 60, 6000)), at: num(j.at, 0, 9e15) },
    notes: p.notes === true, invites: p.invites === true, level: num(p.level, 6, 999), owned: Array.isArray(p.owned) ? p.owned.filter((x) => ITEMS.some((i) => i.id === x)).slice(0, 150) : [], got: stamps(p.got), read: stamps(p.read), hearts: stamps(p.hearts),
  };
}
const isOnline = (f, now = Date.now()) => !!f && f.phase !== 'off' && now - f.ts < ALIVE;
/** Cómo estará ahora la otra persona. Un móvil bloqueado deja de avisar: si no ha dicho que para, se da por hecho
    que sigue con su programa, bloque a bloque, hasta que se le acabe. guess: es lo que suponemos, no lo que ha dicho. */
function presume(f, now = Date.now()) {
  if (!f) return null;
  const out = { ...f, online: isOnline(f, now), guess: false }, waits = ['studyDone', 'restDone'].includes(f.phase);
  if (!waits && !['study', 'rest'].includes(f.phase)) return out;
  if (f.paused) return { ...out, online: now - f.ts < 180 * MIN };
  if (waits && out.online) return out;
  let { phase, done, endsAt: end } = f;
  const g = f.program, next = () => { phase = phase === 'studyDone' ? 'rest' : 'study'; end += (phase === 'rest' ? g.rest : g.study) * MIN; };
  if (waits) { end = f.ts; next(); }
  while (end <= now) {
    if (phase === 'study') done++;
    phase = phase === 'rest' ? 'restDone' : done >= g.blocks ? 'finished' : 'studyDone';
    if (phase === 'finished') return { ...out, phase, done, endsAt: 0, guess: true, online: now - end < 10 * MIN };
    if (now - end < MIN) return { ...out, phase, done, endsAt: 0, guess: true, online: true }; // un minuto para pulsar «seguir»
    next();
  }
  return { ...out, phase, done, endsAt: end, online: true, guess: phase !== f.phase || done !== f.done };
}
/** Junta los aparatos de la otra persona en una sola. Se ve el que está estudiando; si no, el último que ha dicho algo. */
function merge(others, person, now = Date.now()) {
  const list = Object.entries(others).map(([id, f]) => ({ f, who: f.person || 'id:' + id })).filter((x) => x.who !== person);
  if (!list.length) return null;
  const who = list.reduce((a, b) => (b.f.ts > a.f.ts ? b : a)).who, mine = list.filter((x) => x.who === who).map((x) => x.f);
  const rank = (f) => { const p = presume(f, now); return !p.online ? 0 : ['study', 'studyDone', 'rest', 'restDone'].includes(p.phase) ? 2 : 1; };
  const top = mine.map((f) => [rank(f), f]).sort((a, b) => b[0] - a[0] || b[1].ts - a[1].ts)[0][1], all = (k) => [...new Set(mine.flatMap((f) => f[k] || []))];
  const key = mine.reduce((k, f) => (f.week.key > k ? f.week.key : k), '');
  return {
    ...top, week: mine.filter((f) => f.week.key === key).map((f) => f.week).reduce((a, b) => ({ ...joinWeeks({ ...a, daily: a.daily || Array(7).fill(0) }, b), daily: a.daily || b.daily ? joinWeeks({ ...a, daily: a.daily || Array(7).fill(0) }, b).daily : null })),
    owned: all('owned'), got: all('got'), read: all('read'), hearts: all('hearts'), level: Math.min(...mine.map((f) => f.level)),
    notes: mine.some((f) => f.notes), invites: mine.some((f) => f.invites),
  };
}
/** Invitación a empezar a la vez. null si no vale o ha caducado. */
function cleanInvite(p, now = Date.now()) {
  if (!p || !Number.isFinite(p.ts) || p.ts > now + MIN || now - p.ts > INVITE) return null;
  return p.cancel === true || !p.program || typeof p.program !== 'object' ? { ts: p.ts, cancel: true } : { ts: p.ts, until: p.ts + INVITE, program: program(p.program) };
}

/** me(): lo que se comparte. Devuelve cómo publicar, animar y desconectarse. */
function connect({ code, id, me, person = () => null, onFriend, onGone = () => {}, onCheer, onNote = () => {}, onInvite = () => {}, onAnswer = () => {}, onVisit = () => {}, onGame = () => {}, pendingNotes = () => [], onStatus, onError = () => {}, brokers = BROKERS }) {
  const { key, room } = keys(code), base = `flufli/v1/${room}`, mine = `${base}/${id}/state`, cheerTo = `${base}/${id}/cheer`;
  const mqtt = require('mqtt');
  const heard = {};
  let lastCheer = Date.now() - 5000, lastInvite = 0, lastAnswer = 0, lastGame = Date.now() - 5000, timer = null, closed = false, asleep = false, nap = null;
  const clients = brokers.map((url) => {
    const c = mqtt.connect(url, { reconnectPeriod: 8000, connectTimeout: 15000, queueQoSZero: false, clientId: 'flufli_' + crypto.randomBytes(8).toString('hex') });
    c.on('connect', () => { c.subscribe([`${base}/+/state`, `${base}/+/cheer`, `${base}/+/note/+`, `${base}/+/invite`, `${base}/+/answer`, `${base}/+/visit`, `${base}/+/game`], { qos: 1 }); status(); publish(); for (const n of pendingNotes()) sendNote(n, [c]); });
    c.on('close', status);
    c.on('error', onError); // reintenta solo
    c.on('message', (topic, buf) => {
      if (closed || topic.startsWith(`${base}/${id}/`) || !topic.startsWith(base + '/')) return;
      const from = topic.split('/')[3];
      if (!buf.length) { if (topic.endsWith('/state')) onGone(from); return; }
      const raw = open(key, topic, buf), now = Date.now();
      if (!raw || !Number.isFinite(raw.ts) || raw.ts > now + 600000) return;
      const f = topic.endsWith('/state') ? clean(raw) : null;
      if (f) {
        if (f.ts <= (heard[from] || 0) || !/^[\w-]{1,40}$/.test(from)) return;
        heard[from] = f.ts;
        return onFriend(f, from);
      }
      const own = !!raw.person && raw.person === person(); // de mi otro aparato: solo interesa si ya he contestado allí
      if (own && !topic.endsWith('/answer')) return;
      if (/\/note\/\d$/.test(topic)) return onNote(raw);
      if (topic.endsWith('/cheer')) {
        if (raw.ts <= lastCheer || now - raw.ts > 120000) return; // repetido por el otro servidor, o viejo
        lastCheer = raw.ts;
        return onCheer();
      }
      if (topic.endsWith('/visit')) return onVisit(raw);
      if (topic.endsWith('/game')) { if (raw.ts > lastGame && now - raw.ts < 60000) { lastGame = raw.ts; onGame(raw); } return; }
      if (topic.endsWith('/invite')) { if (raw.ts > lastInvite) { lastInvite = raw.ts; onInvite(cleanInvite(raw, now)); } return; }
      if (topic.endsWith('/answer')) { if (raw.ts > lastAnswer && Number.isFinite(raw.to) && now - raw.ts < INVITE) { lastAnswer = raw.ts; onAnswer({ to: raw.to, own, yes: raw.yes === true, at: Math.min(raw.ts, now) }); } return; }
    });
    return c;
  });
  function status() { if (!closed) onStatus(clients.some((c) => c.connected)); }
  const noteTopic = (slot) => `${base}/${id}/note/${slot}`;
  // Se queda guardada (cifrada) en el servidor hasta que la otra app confirma que la tiene.
  function sendNote(n, to = clients) {
    const t = noteTopic(n.slot), b = seal(key, t, { ts: n.ts, text: n.text, img: n.img, paper: n.paper, gift: n.gift, cards: n.cards, person: person() });
    for (const c of to) if (c.connected) c.publish(t, b, { qos: 1, retain: true });
  }
  const sendAll = (topic, data, opts) => { const b = data ? seal(key, topic, { ts: Date.now(), person: person(), ...data }) : ''; for (const c of clients) if (c.connected) c.publish(topic, b, opts); };
  function now() { clearTimeout(timer); timer = null; if (!closed) sendAll(mine, me(), { qos: 1, retain: true }); }
  function publish() { if (!timer && !closed) timer = setTimeout(now, 700); } // agrupa cambios seguidos
  let beat = setInterval(now, BEAT);
  /** Con la pantalla del móvil apagada: cuenta cómo estamos y se desconecta, sin despedirse. wake() vuelve. */
  function sleep(after = 0) {
    clearTimeout(nap);
    if (closed || asleep) return;
    nap = setTimeout(() => { now(); nap = setTimeout(() => { asleep = true; clearInterval(beat); for (const c of clients) c.end(); }, 2500); }, after);
  }
  function wake() {
    clearTimeout(nap);
    if (closed) return;
    if (!asleep) return publish();
    asleep = false;
    beat = setInterval(now, BEAT);
    for (const c of clients) c.reconnect(); // al conectar ya se publica
  }
  return {
    publish, sleep, wake,
    invite: (data) => sendAll(`${base}/${id}/invite`, data, { qos: 1, retain: true }),
    answer: (data) => sendAll(`${base}/${id}/answer`, data, { qos: 1, retain: true }),
    visit: (data) => sendAll(`${base}/${id}/visit`, data, { qos: 1, retain: true }), // espera a que la otra persona la vea
    game: (data) => sendAll(`${base}/${id}/game`, data, { qos: 1 }),
    sendNote: (n) => sendNote(n),
    clearNote(slot) { for (const c of clients) if (c.connected) c.publish(noteTopic(slot), '', { qos: 1, retain: true }); },
    connected: () => clients.some((c) => c.connected),
    cheer: () => sendAll(cheerTo, { cheer: 1 }, { qos: 1 }),
    bye: () => sendAll(mine, { ...me(), phase: 'off' }, { qos: 1, retain: true }),
    stop(forget) {
      if (forget) for (const c of clients) if (c.connected) for (const t of [mine, `${base}/${id}/invite`, `${base}/${id}/answer`, `${base}/${id}/visit`, ...[0, 1, 2].map(noteTopic)]) c.publish(t, '', { retain: true }); // borra lo guardado en el servidor
      closed = true;
      clearInterval(beat); clearTimeout(timer); clearTimeout(nap);
      for (const c of clients) c.end(!forget);
    },
  };
}
module.exports = { BROKERS, newCode, parseCode, showCode, newPerson, isPerson, parsePersonal, showPersonal, merge, keys, seal, open, clean, cleanInvite, isOnline, presume, connect };
