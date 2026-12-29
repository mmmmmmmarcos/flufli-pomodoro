// Notas entre las dos personas: qué se guarda, qué se puede abrir y qué falta por entregar. Lógica pura.
const gifts = require('./gifts');
const cards = require('./cards');
const SLOTS = 3, KEEP_IN = 30, KEEP_OUT = 12, MAX_IMG = 45000, MAX_TEXT = 220, PAPERS = 4;
/** Respuestas rápidas, para contestar sin abrir el editor. */
const REPLIES = ['¡Gracias!', 'Te quiero', '¡Tú puedes!', 'Luego hablamos'];
const empty = () => ({ in: [], out: [], seen: [] });

/** Nota válida o null. Sirve igual para lo que se escribe aquí y para lo que llega de fuera. */
function clean(n) {
  if (!n || typeof n !== 'object') return null;
  const text = typeof n.text === 'string' ? n.text.slice(0, MAX_TEXT) : '';
  const img = typeof n.img === 'string' && n.img.length <= MAX_IMG && /^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(n.img) ? n.img : null;
  const gift = typeof n.gift === 'string' && gifts.valid(n.gift) ? n.gift : null;
  const quiz = cards.clean(n.cards); // preguntas de repaso para la otra persona
  if (!text.trim() && !img && !gift && !quiz) return null;
  return { ...(quiz ? { cards: quiz } : {}), text, img, gift, paper: Number.isInteger(n.paper) && n.paper >= 0 && n.paper < PAPERS ? n.paper : 0 };
}
/** Prepara el envío. Hay tres huecos: null si las tres últimas aún no han llegado. */
function write(box, raw, now = Date.now()) {
  const note = clean(raw), busy = box.out.filter((x) => x.status === 'sent').map((x) => x.slot);
  const slot = Array.from({ length: SLOTS }, (_, i) => i).find((i) => !busy.includes(i));
  if (!note || slot === undefined) return null;
  const ts = Math.max(now, ...box.out.map((x) => x.ts + 1));
  const item = { ...note, ts, slot, status: 'sent' };
  box.out = [...box.out, item].slice(-KEEP_OUT);
  return item;
}
/** Guarda una nota recibida. Devuelve false si ya se tenía. */
function receive(box, raw, from, now = Date.now()) {
  const note = clean(raw), ts = raw && raw.ts;
  if (!note || !Number.isFinite(ts) || ts > now + 600000 || box.seen.includes(ts)) return false;
  box.seen = [...box.seen, ts].slice(-60);
  box.in = [...box.in, { ...note, ts, from, read: false }].sort((a, b) => a.ts - b.ts).slice(-KEEP_IN);
  return true;
}
/** La otra app dice qué ha recibido, qué ha abierto y qué le ha gustado. Devuelve los huecos que quedan libres. */
function settle(box, got, read, hearts = []) {
  const free = [];
  let changed = false;
  for (const x of box.out) {
    const was = x.status;
    if (read.includes(x.ts)) x.status = 'read'; else if (got.includes(x.ts) && was === 'sent') x.status = 'got';
    if (was !== x.status) changed = true;
    if (!x.heart && hearts.includes(x.ts)) { x.heart = true; changed = true; }
    if (was === 'sent' && x.status !== 'sent') free.push(x.slot);
  }
  return { free, changed };
}
const last = (list) => list.map((x) => x.ts).slice(-10);
const acks = (box) => ({ got: box.seen.slice(-10), read: last(box.in.filter((x) => x.read)), hearts: last(box.in.filter((x) => x.heart)) });
module.exports = { REPLIES, SLOTS, MAX_IMG, MAX_TEXT, empty, clean, write, receive, settle, acks };
