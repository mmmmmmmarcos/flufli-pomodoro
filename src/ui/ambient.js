// Sonidos de ambiente generados: sin archivos, sin bucles que se noten.
const AMBIENTS = { no: 'Ninguno', auto: 'A juego con el fondo', lluvia: 'Lluvia', chimenea: 'Chimenea', bosque: 'Bosque', olas: 'Olas', noche: 'Noche de verano', marron: 'Ruido suave' };
const BY_SCENE = {
  taller: 'chimenea', biblioteca: 'chimenea', mansion: 'noche', bosque: 'bosque', cerezos: 'bosque', picnic: 'bosque', arcoiris: 'bosque',
  oceano: 'olas', atardecer: 'olas', piscina: 'olas', espacio: 'marron', cuarto: 'lluvia', feria: 'noche',
  cafeteria: 'lluvia', escenario: 'marron', 'parque-otono': 'bosque', arcade: 'marron', refugio: 'chimenea', colmena: 'bosque', 'valle-dino': 'bosque',
};
const Ambient = (() => {
  let ctx, master, current = null, timers = [], noise = {};
  const rand = (a, b) => a + Math.random() * (b - a);
  const resolve = (id, bg) => (id === 'auto' ? BY_SCENE[bg] || 'lluvia' : id in AMBIENTS && id !== 'no' ? id : null);
  function buffer(kind) {
    if (noise[kind]) return noise[kind];
    const n = ctx.sampleRate * 9, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let last = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
      const f = ctx.sampleRate / 2; // funde el final con el principio para que el bucle no se oiga
      for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * Math.sqrt(k) + d[n - f + i] * Math.sqrt(1 - k); }
    }
    return (noise[kind] = { b, end: 8.5 });
  }
  function bed(kind, gain, filters, out) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), n = buffer(kind);
    s.buffer = n.b; s.loop = true; s.loopEnd = n.end;
    g.gain.value = gain;
    let node = s;
    for (const [type, freq, q] of filters) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q; node.connect(f); node = f; }
    node.connect(g).connect(out);
    s.start(0, rand(0, 8));
    return g;
  }
  function sway(param, base, depth, period) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 1 / period; g.gain.value = depth; param.value = base; o.connect(g).connect(param); o.start(); }
  /** Repite algo cada cierto rato al azar mientras dure este sonido. */
  function every(a, b, fn) { const slot = { t: 0 }; const go = () => { slot.t = setTimeout(() => { fn(); go(); }, rand(a, b)); }; go(); timers.push(slot); }
  function blip(out, freq, to, len, gain, type = 'sine', at = 0) {
    const t = ctx.currentTime + 0.02 + at, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
    o.type = type; p.pan.value = blip.pan ?? rand(-0.7, 0.7);
    o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + len * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(p).connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  function crack(out, gain) {
    const t = ctx.currentTime + 0.02, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buffer('white').b; f.type = 'bandpass'; f.frequency.value = rand(900, 3800); f.Q.value = 2;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + rand(0.015, 0.06));
    s.connect(f).connect(g).connect(out); s.start(t, rand(0, 8), 0.1);
  }
  const make = {
    lluvia(o) { bed('white', 0.085, [['highpass', 500], ['lowpass', 6500]], o); bed('brown', 0.32, [['lowpass', 420]], o); every(60, 340, () => blip(o, rand(1500, 3200), rand(700, 1200), 0.03, rand(0.01, 0.035))); },
    chimenea(o) { sway(bed('brown', 0.6, [['lowpass', 260]], o).gain, 0.6, 0.12, 5); bed('white', 0.012, [['bandpass', 1500, 0.6]], o); every(50, 620, () => crack(o, rand(0.08, 0.5))); },
    bosque(o) {
      sway(bed('brown', 0.35, [['bandpass', 480, 0.5]], o).gain, 0.35, 0.18, 11); bed('white', 0.01, [['highpass', 3000]], o);
      every(2600, 8500, () => { blip.pan = rand(-0.8, 0.8); const f = rand(2300, 3800), n = 2 + Math.floor(rand(0, 4)); for (let i = 0; i < n; i++) blip(o, f * rand(0.94, 1.06), f * rand(1.1, 1.35), 0.09, 0.035, 'sine', i * 0.14); blip.pan = undefined; });
    },
    olas(o) { sway(bed('white', 0.07, [['lowpass', 1100]], o).gain, 0.075, 0.06, 9); sway(bed('brown', 0.5, [['lowpass', 380]], o).gain, 0.45, 0.25, 9); sway(bed('white', 0.02, [['highpass', 2500]], o).gain, 0.013, 0.012, 13); },
    noche(o) {
      bed('brown', 0.28, [['lowpass', 350]], o);
      every(900, 2600, () => { blip.pan = rand(-0.8, 0.8); const f = rand(4000, 4700); for (let i = 0; i < 9; i++) blip(o, f, f * 0.99, 0.03, 0.014, 'sine', i * 0.052); blip.pan = undefined; });
    },
    marron(o) { bed('brown', 0.75, [['lowpass', 900]], o); },
  };
  function fade(c, m, sec) { m.gain.cancelScheduledValues(c.currentTime); m.gain.setTargetAtTime(0, c.currentTime, sec / 4); setTimeout(() => c.close(), sec * 1000 + 200); }
  function stop() {
    for (const t of timers) clearTimeout(t.t);
    timers = [];
    if (ctx) fade(ctx, master, 1.2);
    ctx = master = current = null;
    noise = {};
  }
  return {
    resolve, stop,
    /** Pone ese sonido (o nada). Se puede llamar todas las veces que haga falta. */
    set(id, volume) {
      if (!id) { if (current) stop(); return; }
      if (id !== current) {
        stop();
        ctx = new AudioContext();
        master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
        make[id](master);
        current = id;
      }
      master.gain.setTargetAtTime(volume, ctx.currentTime, 0.5);
    },
    playing: () => current,
    probe() { const a = ctx.createAnalyser(); a.fftSize = 32768; master.connect(a); return a; }, // para las pruebas
  };
})();
