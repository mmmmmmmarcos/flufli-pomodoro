// Códigos de regalo. El repositorio es público: aquí solo está la huella (scrypt), nunca el código.
const crypto = require('crypto');
const { SETS } = require('./catalog');
const CODES = [{ print: 'be6647ca33be880c42997e39198583e86eb7c1f091def5ba1a33abecb82b9bc4', set: 'set-barbara', extra: ['peluche-barbara'] }];
const tidy = (t) => String(t || '').normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 60);
const print = (t) => crypto.scryptSync(tidy(t), 'flufli-codigos', 32).toString('hex');
/** Devuelve el conjunto conseguido, 'tenido' si ya lo tenía, o null si el código no vale. */
function redeem(s, text, codes = CODES) {
  if (tidy(text).length < 6) return null;
  const p = print(text), hit = codes.find((c) => c.print === p), set = hit && SETS.find((x) => x.id === hit.set);
  if (!set) return null;
  const left = [...set.items, ...(hit.extra || [])].filter((id) => !s.owned.includes(id));
  if (!left.length) return 'tenido';
  s.owned.push(...left);
  return set;
}
module.exports = { print, redeem };
