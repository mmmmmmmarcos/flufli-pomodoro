// Regalos: un artículo o un conjunto, pagado con tus monedas. Lógica pura.
const { ITEMS, SETS, SET_DISCOUNT } = require('./catalog');
const item = (id) => ITEMS.find((i) => i.id === id && i.price > 0);
const set = (id) => SETS.find((x) => x.id === id);
const parts = (id) => (item(id) ? [id] : set(id) ? set(id).items : []);
const valid = (id) => parts(id).length > 0;
/** Precio para quien ya tiene `theirs`. null si no se le puede regalar. */
function price(id, theirs, level = Infinity) {
  if (parts(id).some((x) => (item(x).since || 0) > level)) return null;
  const left = parts(id).filter((x) => !theirs.includes(x));
  if (!left.length) return null;
  const sum = left.reduce((n, x) => n + item(x).price, 0);
  return set(id) ? Math.round(sum * (1 - SET_DISCOUNT)) : sum;
}
/** Quien lo recibe se queda lo que no tenía; lo repetido se le da en monedas. */
function accept(s, id) {
  let coins = 0;
  for (const x of parts(id)) if (s.owned.includes(x)) coins += item(x).price; else s.owned.push(x);
  s.coins += coins;
  return coins;
}
function wear(s, id) { for (const x of parts(id)) {
    if (!s.owned.includes(x)) continue;
    if (item(x).slot !== 'mueble') s.worn[item(x).slot] = x;
    else if (!s.decor.some((d) => d.id === x) && s.decor.length < 12) s.decor.push({ id: x, ...item(x).at });
  }
}
const view = (id) => (valid(id) ? { id, name: (item(id) || set(id)).name, items: parts(id).map((x) => ({ id: x, slot: item(x).slot })), set: !!set(id) } : null);
module.exports = { valid, price, accept, wear, view };
