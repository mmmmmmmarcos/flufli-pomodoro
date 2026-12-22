// Comprueba con internet que los servidores públicos funcionan. Basta con que responda uno.
const t = require('../src/together');
const st = (name) => ({ name, worn: {}, phase: 'idle', week: { key: '', min: 0 }, joint: { min: 600, at: 0 } });
(async () => {
  let ok = 0;
  for (const url of t.BROKERS) {
    const code = t.newCode(), t0 = Date.now();
    const got = await new Promise((done) => {
      const mk = (id, onFriend) => t.connect({ code, id, brokers: [url], me: () => st(id), onFriend, onCheer() {}, onStatus() {}, onError: (e) => console.log('  ', url, e.code || '', e.message) });
      const a = mk('a', () => {}); let b; const end = (v) => { a.stop(true); if (b) b.stop(true); setTimeout(() => done(v), 800); };
      setTimeout(() => { b = mk('b', (f) => end(f.name === 'a')); }, 4000);
      setTimeout(() => end(false), 25000);
    });
    console.log(url, got ? `funciona (${Date.now() - t0} ms)` : 'NO responde'); if (got) ok++;
  }
  process.exit(ok ? 0 : 1);
})();
