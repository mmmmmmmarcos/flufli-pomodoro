// Lo que usa Flufli del `crypto` de Node, para la web. Mismo formato: móvil y ordenador se entienden (test/logica.test.js).
const { gcm } = require('@noble/ciphers/aes.js');
const { hkdf } = require('@noble/hashes/hkdf.js');
const { scrypt } = require('@noble/hashes/scrypt.js');
const { sha256 } = require('@noble/hashes/sha2.js');
const { Buffer } = require('buffer/');
const u8 = (v) => (typeof v === 'string' ? new TextEncoder().encode(v) : new Uint8Array(v));
const algo = (a) => { if (a !== 'aes-256-gcm') throw new Error('cifrado desconocido: ' + a); };
const randomBytes = (n) => Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(n)));
function randomInt(max) {
  const top = Math.floor(2 ** 32 / max) * max; // sin sesgo
  for (;;) { const [n] = globalThis.crypto.getRandomValues(new Uint32Array(1)); if (n < top) return n % max; }
}
module.exports = {
  randomBytes, randomInt,
  hkdfSync(hash, key, salt, info, len) { if (hash !== 'sha256') throw new Error('huella desconocida'); return hkdf(sha256, u8(key), u8(salt), u8(info), len); },
  scryptSync: (text, salt, len) => Buffer.from(scrypt(u8(text), u8(salt), { N: 16384, r: 8, p: 1, dkLen: len })),
  createCipheriv(a, key, iv) {
    algo(a);
    let aad, all;
    return {
      setAAD(v) { aad = u8(v); },
      update(v) { all = gcm(u8(key), u8(iv), aad).encrypt(u8(v)); return Buffer.from(all.subarray(0, -16)); },
      final: () => Buffer.alloc(0),
      getAuthTag: () => Buffer.from(all.subarray(-16)),
    };
  },
  createDecipheriv(a, key, iv) {
    algo(a);
    let aad, tag;
    return {
      setAAD(v) { aad = u8(v); }, setAuthTag(v) { tag = u8(v); },
      update(v) { const b = u8(v), all = new Uint8Array(b.length + 16); all.set(b); all.set(tag, b.length); return Buffer.from(gcm(u8(key), u8(iv), aad).decrypt(all)); }, // lanza si no cuadra
      final: () => Buffer.alloc(0),
    };
  },
};
