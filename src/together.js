/* Estudiar juntos. No hay servidor propio ni cuentas: se usan varios servidores MQTT públicos a la vez
   (si uno falla, siguen los demás). Son abiertos, así que todo va cifrado con una clave que sale del código
   de la pareja: los servidores solo ven datos ilegibles en un canal de nombre aleatorio. */
const crypto = require('crypto');
const { ITEMS } = require('./catalog');
const BROKERS = ['mqtts://broker.hivemq.com:8883', 'mqtts://broker.emqx.io:8883', 'mqtts://test.mosquitto.org:8886'];
const ABC = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; // sin letras que se confundan
const ALIVE = 150000, BEAT = 60000;

const newCode = () => Array.from({ length: 20 }, () => ABC[crypto.randomInt(ABC.length)]).join('');
function parseCode(text) {
  const c = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^FLUFLI/, '');
  return c.length === 20 && [...c].every((x) => ABC.includes(x)) ? c : null;
}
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
/** Nunca se confía en lo que llega: solo pasan campos conocidos y con valores válidos. */
function clean(p) {
  if (!p || typeof p !== 'object' || !Number.isFinite(p.ts)) return null;
  const worn = {}, w = p.worn || {}, g = p.program || {}, k = p.week || {}, j = p.joint || {};
  for (const slot of ['fur', 'look', 'bg', 'head', 'eyes', 'neck', 'back']) worn[slot] = ITEMS.some((i) => i.id === w[slot] && i.slot === slot) ? w[slot] : null;
  return {
    ts: p.ts, name: String(p.name || 'Flufli').slice(0, 18), worn,
    decor: (Array.isArray(p.decor) ? p.decor : []).filter((d) => d && ITEMS.some((i) => i.id === d.id && i.slot === 'mueble')).slice(0, 12).map((d) => ({ id: d.id, x: num(d.x, 2, 98), y: num(d.y, 6, 78) })),
    face: typeof p.face === 'string' && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.face) && p.face.length < 60000 ? p.face : null,
    phase: ['study', 'studyDone', 'rest', 'restDone', 'finished', 'idle', 'off'].includes(p.phase) ? p.phase : 'off',
    paused: !!p.paused, endsAt: num(p.endsAt, 0, 9e15), done: Math.floor(num(p.done, 0, 12)),
    program: { name: String(g.name || 'Programa').slice(0, 24), study: Math.round(num(g.study, 1, 180)), rest: Math.round(num(g.rest, 1, 60)), blocks: Math.round(num(g.blocks, 1, 12)) },
    week: { key: String(k.key || '').slice(0, 10), min: Math.floor(num(k.min, 0, 10080)) },
    joint: { min: Math.round(num(j.min, 60, 6000)), at: num(j.at, 0, 9e15) },
    notes: p.notes === true, level: num(p.level, 6, 999), owned: Array.isArray(p.owned) ? p.owned.filter((x) => ITEMS.some((i) => i.id === x)).slice(0, 150) : [], got: stamps(p.got), read: stamps(p.read),
  };
}
const isOnline = (f, now = Date.now()) => !!f && f.phase !== 'off' && now - f.ts < ALIVE;

/** me(): lo que se comparte. Devuelve cómo publicar, animar y desconectarse. */
function connect({ code, id, me, onFriend, onCheer, onNote = () => {}, pendingNotes = () => [], onStatus, onError = () => {}, brokers = BROKERS }) {
  const { key, room } = keys(code), base = `flufli/v1/${room}`, mine = `${base}/${id}/state`, cheerTo = `${base}/${id}/cheer`;
  const mqtt = require('mqtt');
  let lastFriend = 0, lastCheer = Date.now() - 5000, timer = null, closed = false;
  const clients = brokers.map((url) => {
    const c = mqtt.connect(url, { reconnectPeriod: 8000, connectTimeout: 15000, queueQoSZero: false, clientId: 'flufli_' + crypto.randomBytes(8).toString('hex') });
    c.on('connect', () => { c.subscribe([`${base}/+/state`, `${base}/+/cheer`, `${base}/+/note/+`], { qos: 1 }); status(); publish(); for (const n of pendingNotes()) sendNote(n, [c]); });
    c.on('close', status);
    c.on('error', onError); // reintenta solo
    c.on('message', (topic, buf) => {
      if (closed || topic.startsWith(`${base}/${id}/`) || !topic.startsWith(base + '/')) return;
      const raw = open(key, topic, buf), now = Date.now();
      if (!raw || !Number.isFinite(raw.ts) || raw.ts > now + 600000) return;
      if (/\/note\/\d$/.test(topic)) return onNote(raw);
      if (topic.endsWith('/cheer')) {
        if (raw.ts <= lastCheer || now - raw.ts > 120000) return; // repetido por el otro servidor, o viejo
        lastCheer = raw.ts;
        return onCheer();
      }
      const f = clean(raw);
      if (f.ts <= lastFriend) return;
      lastFriend = f.ts;
      onFriend(f);
    });
    return c;
  });
  function status() { if (!closed) onStatus(clients.some((c) => c.connected)); }
  const noteTopic = (slot) => `${base}/${id}/note/${slot}`;
  // Se queda guardada (cifrada) en el servidor hasta que la otra app confirma que la tiene.
  function sendNote(n, to = clients) {
    const t = noteTopic(n.slot), b = seal(key, t, { ts: n.ts, text: n.text, img: n.img, paper: n.paper, gift: n.gift });
    for (const c of to) if (c.connected) c.publish(t, b, { qos: 1, retain: true });
  }
  const sendAll = (topic, data, opts) => { const b = data ? seal(key, topic, { ts: Date.now(), ...data }) : ''; for (const c of clients) if (c.connected) c.publish(topic, b, opts); };
  function now() { clearTimeout(timer); timer = null; if (!closed) sendAll(mine, me(), { qos: 1, retain: true }); }
  function publish() { if (!timer && !closed) timer = setTimeout(now, 700); } // agrupa cambios seguidos
  const beat = setInterval(now, BEAT);
  return {
    publish,
    sendNote: (n) => sendNote(n),
    clearNote(slot) { for (const c of clients) if (c.connected) c.publish(noteTopic(slot), '', { qos: 1, retain: true }); },
    connected: () => clients.some((c) => c.connected),
    cheer: () => sendAll(cheerTo, { cheer: 1 }, { qos: 1 }),
    bye: () => sendAll(mine, { ...me(), phase: 'off' }, { qos: 1, retain: true }),
    stop(forget) {
      if (forget) for (const c of clients) if (c.connected) for (const t of [mine, ...[0, 1, 2].map(noteTopic)]) c.publish(t, '', { retain: true }); // borra lo guardado en el servidor
      closed = true;
      clearInterval(beat); clearTimeout(timer);
      for (const c of clients) c.end(!forget);
    },
  };
}
module.exports = { BROKERS, newCode, parseCode, showCode, keys, seal, open, clean, isOnline, connect };
