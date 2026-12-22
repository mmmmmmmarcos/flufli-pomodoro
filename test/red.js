// Comprueba con internet que los servidores públicos guardan y entregan una nota del tamaño máximo. Basta con que responda uno.
const t = require('../src/together');
const st = (name) => ({ name, worn: {}, phase: 'idle', week: { key: '', min: 0 }, joint: { min: 600, at: 0 } });
(async () => {
  let ok = 0;
  for (const url of t.BROKERS) {
    const code = t.newCode(), t0 = Date.now();
    const got = await new Promise((done) => {
      const big = { ts: t0, slot: 0, text: 'x', img: 'data:image/webp;base64,' + 'A'.repeat(44000), paper: 0 };
      const mk = (id, onNote) => t.connect({ code, id, brokers: [url], me: () => st(id), onFriend() {}, onNote, pendingNotes: () => (id === 'a' ? [big] : []), onCheer() {}, onStatus() {}, onError: (e) => console.log('  ', url, e.code || '', e.message) });
      const a = mk('a', () => {}); let b; const end = (v) => { a.stop(true); if (b) b.stop(true); setTimeout(() => done(v), 800); };
      setTimeout(() => { b = mk('b', (n) => end(n.img.length === big.img.length)); }, 4000);
      setTimeout(() => end(false), 25000);
    });
    console.log(url, got ? `funciona (${Date.now() - t0} ms)` : 'NO responde'); if (got) ok++;
  }
  process.exit(ok ? 0 : 1);
})();
