// Timbres sintetizados: no hacen falta archivos de audio.
const BELL_NAMES = { campanita: 'Campanita', marimba: 'Marimba', cuco: 'Cuco', digital: 'Despertador digital', cuenco: 'Cuenco tibetano', propio: 'Tu sonido' };
const Sound = (() => {
  let ctx, out, audio, timer;
  function note(t, freq, len, type, gain) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + len + 0.05);
  }
  const bells = {
    campanita: (t) => [[0, 1318], [0.22, 1568], [0.44, 2093]].forEach(([d, f]) => { note(t + d, f, 1.3, 'sine', 0.35); note(t + d, f * 2.76, 0.5, 'sine', 0.08); }),
    marimba: (t) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { note(t + i * 0.15, f, 0.5, 'sine', 0.5); note(t + i * 0.15, f * 4, 0.09, 'sine', 0.14); }),
    cuco: (t) => [0, 1].forEach((k) => { note(t + k * 1.1, 784, 0.4, 'triangle', 0.5); note(t + k * 1.1 + 0.38, 622, 0.6, 'triangle', 0.5); }),
    digital: (t) => [0, 0.14, 0.28, 0.8, 0.94, 1.08].forEach((d) => note(t + d, 1760, 0.11, 'square', 0.16)),
    cuenco: (t) => [[196, 0.5], [392.8, 0.3], [589, 0.16], [1046, 0.07]].forEach(([f, g]) => note(t, f, 4.5, 'sine', g)),
  };
  function stop() {
    clearTimeout(timer);
    if (audio) { audio.pause(); audio = null; }
    if (ctx) { ctx.close(); ctx = null; }
  }
  async function once(id, volume) {
    stop();
    if (id === 'propio') {
      const src = await flufli.getSound();
      if (src) {
        const a = (audio = new Audio(src));
        a.volume = volume;
        try {
          await a.play();
          return new Promise((r) => { a.onended = r; });
        } catch { if (audio !== a) return; }
      }
      id = 'campanita'; // si tu archivo no se puede reproducir, suena algo igualmente
    }
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = volume;
    out.connect(ctx.destination);
    bells[id](ctx.currentTime + 0.04);
    return new Promise((r) => { timer = setTimeout(r, id === 'cuenco' ? 5500 : 3200); });
  }
  let turn = 0;
  return {
    play: once,
    stop() { turn++; stop(); },
    // Repite hasta que hagas clic, con un máximo para no molestar si no estás.
    async ring(id, volume, times = 8) {
      const me = ++turn;
      for (let i = 0; i < times && me === turn; i++) await once(id, volume);
    },
  };
})();
