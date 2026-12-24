// Lo que hace la mascota mientras estudias. Usa las variables de pet.js.
const Acts = (() => {
  // [duración en ms, cara]. La animación de cada gesto está en pet.css: body[data-do=…]
  const DO = {
    saluda: [1500], gira: [900, 'happy'], cosquillas: [1100, 'happy'], esconde: [1700], corazon: [1600, 'happy'], choca: [1300, 'happy'], baila: [1700, 'happy'], niega: [1100],
    lee: [24000], mira: [2600], estira: [1900, 'happy'], bosteza: [2400, 'sleep'],
  };
  const TOUCH = ['gira', 'cosquillas', 'esconde', 'corazon', 'choca', 'baila', 'saluda'], ALONE = ['lee', 'mira', 'lee', 'estira', 'bosteza'];
  let now = null, end = 0, lastTouch = '', aloneAt = 0, alone = 0, waved = 0, says = '', sayTimer, touches = [];
  const studying = () => !!session && session.phase === 'study' && !session.paused;
  const any = (list, not) => { const l = list.filter((x) => x !== not); return l[Math.floor(Math.random() * l.length)]; };
  const later = () => { aloneAt = Date.now() + 120000 + Math.random() * 120000; }; // cada 2 a 4 minutos

  function stop() { now = null; clearTimeout(end); delete document.body.dataset.do; }
  function play(name) {
    stop();
    now = name;
    draw(); // cambia la cara antes de empezar a moverse
    void document.body.offsetWidth;
    document.body.dataset.do = name;
    if (name === 'corazon') Play.hearts(3);
    end = setTimeout(() => { stop(); draw(); }, DO[name][0]);
  }
  /** Una frase corta en el sitio de siempre: no tapa la cuenta atrás ni mueve nada. */
  function say(text, ms = 3200) {
    says = text;
    window.render();
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { says = ''; window.render(); }, ms);
  }
  function phrase() {
    const m = Math.ceil(session.left / 60), l = ['¡Tú puedes!', 'Vas muy bien', 'Aquí sigo contigo', 'Un poquito más', 'Poco a poco', m > 1 ? `Solo ${m} minutos más` : '¡Ya casi está!'];
    if (session.subject) l.push(`¡A por ${session.subject}!`);
    if (state.prog.met) l.push('¡Meta de hoy cumplida!'); else l.push('Hoy cumplimos la meta');
    if (state.prog.streak > 1) l.push(`${state.prog.streak} días de racha`);
    return any(l.filter((x) => x.length < 30), says);
  }
  function touch() {
    const t = Date.now();
    touches = [...touches.filter((x) => t - x < 6000), t];
    if (touches.length >= 6) { touches = []; play('niega'); return say('¡Eh, a estudiar!'); }
    lastTouch = any(TOUCH, lastTouch);
    play(lastTouch);
    say(phrase());
  }
  /** Al pasar el ratón por encima. */
  function hover() {
    if (!studying() || Date.now() - waved < 8000 || (now && now !== 'lee')) return;
    waved = Date.now();
    play('saluda');
  }
  setInterval(() => {
    if (!studying()) { aloneAt = 0; if (now) { stop(); draw(); } return; }
    if (!aloneAt) return later();
    if (Date.now() < aloneAt || now) return;
    later();
    if (state.lively) play(ALONE[alone++ % ALONE.length]);
  }, 1000);
  return { studying, say, touch, hover, play, line: () => says, mood: () => (now && studying() ? DO[now][1] : null) };
})();
