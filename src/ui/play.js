// Jugar con la mascota en los descansos. Usa las variables de pet.js.
const $ = (id) => document.getElementById(id);
const svg = (body, box = '0 0 48 48') => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
const HEART = svg('<path d="M24 42C4 28 6 9 16 9c5 0 7 3 8 7 1-4 3-7 8-7 10 0 12 19-8 33Z" fill="#f0567a"/><path d="M12 19q0-5 4-5" stroke="#ffd0da" stroke-width="3" fill="none" stroke-linecap="round"/>');
const BALL = svg('<circle cx="24" cy="24" r="22" fill="#fff"/><path d="M24 2a22 22 0 0 1 19 11L24 24ZM46 24a22 22 0 0 1-11 19L24 24ZM13 43A22 22 0 0 1 2 24h22Z" fill="#ff8fa6"/><path d="M43 13a22 22 0 0 1 3 11H24ZM35 43a22 22 0 0 1-22 0l11-19ZM2 24A22 22 0 0 1 13 5l11 19Z" fill="#8fd8ff"/><circle cx="24" cy="24" r="5" fill="#ffe08a"/><circle cx="24" cy="24" r="22" fill="none" stroke="#5b4a80" stroke-opacity=".35" stroke-width="2"/>');
const FOOD = {
  manzana: svg('<path d="M24 15c-5-5-18-3-18 11 0 11 8 18 13 18 3 0 3-1 5-1s2 1 5 1c5 0 13-7 13-18 0-14-13-16-18-11Z" fill="#e5506a"/><path d="M24 15q0-8 5-11" stroke="#7a5236" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M27 9q8-6 13-1-7 6-13 1Z" fill="#7cc36a"/><path d="M12 24q1-6 6-6" stroke="#ffc2cc" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  galleta: svg('<circle cx="24" cy="25" r="19" fill="#dba067"/><circle cx="24" cy="24" r="16" fill="#e9b880"/><g fill="#6b4030"><circle cx="17" cy="19" r="3"/><circle cx="29" cy="17" r="2.6"/><circle cx="31" cy="28" r="3"/><circle cx="20" cy="31" r="2.8"/></g>'),
  cacao: svg('<path d="M36 22h4q6 0 6 6t-10 8" stroke="#fff" stroke-width="4" fill="none"/><path d="M7 18h30l-3 22q-1 4-5 4H15q-4 0-5-4Z" fill="#fff" stroke="#e4dcee" stroke-width="1.5"/><ellipse cx="22" cy="18" rx="15" ry="4.500" fill="#8a5a44"/><circle cx="18" cy="17" r="3" fill="#fff3e6"/><circle cx="25" cy="18" r="3" fill="#ffd3de"/><path d="M8 29h28" stroke="#ff9db4" stroke-width="4"/><path d="M17 9q-3-4 0-7M26 9q-3-4 0-7" stroke="#c9b9e0" stroke-width="2.500" fill="none" stroke-linecap="round"/>'.replaceAll('.500', '.5')),
  helado: svg('<path d="M13 24h22L24 46Z" fill="#e9b880"/><path d="M17 31l12 6M31 30l-10 8" stroke="#cf955c" stroke-width="2"/><circle cx="17" cy="19" r="9" fill="#ff9db4"/><circle cx="31" cy="19" r="9" fill="#a9e3cb"/><circle cx="24" cy="11" r="9" fill="#fff3da"/><circle cx="24" cy="3.500" r="3" fill="#e5506a"/>'.replaceAll('.500', '.5')),
};
const BULB = svg('<path d="M24 4a14 14 0 0 0-8 25q2 2 2 6h12q0-4 2-6a14 14 0 0 0-8-25Z" fill="#ffd95e"/><path d="M18 38h12M20 43h8" stroke="#a390c4" stroke-width="3.500" stroke-linecap="round"/><path d="M17 17q1-6 6-7" stroke="#fff8d8" stroke-width="3" fill="none" stroke-linecap="round"/>'.replaceAll('.500', '.5'));

const Play = (() => {
  let from = '', gift = null, open = null; // open: la nota que se está leyendo
  let quiz = null, rival = false, said = '', saidTimer, waiting; // quiz: { list, i, shown, right }; said: resultado del último juego
  let info = { snacks: [], ideas: [] }, view = 'menu', shown = '', mail = { in: [] }, idea = '', game = null, joyUntil = 0, rub = 0, lastPos = null, caressed = false;
  const resting = () => !!session && session.phase === 'rest' && !session.paused;
  const done = () => (session && session.play) || {};
  const joy = (ms) => { joyUntil = Date.now() + ms; draw(); setTimeout(() => { if (Date.now() >= joyUntil) draw(); }, ms + 30); };
  const add = (html, cls, style, ms) => { const e = document.createElement('div'); e.className = cls; e.style.cssText = style; e.innerHTML = html; $('fx').append(e); setTimeout(() => e.remove(), ms); };
  const hearts = (n) => { for (let i = 0; i < n; i++) setTimeout(() => add(HEART, 'h', `left:${50 + Math.random() * 130}px;top:${50 + Math.random() * 50}px`, 1300), i * 170); };
  const newIdea = () => { const l = info.ideas.filter((x) => x !== idea); idea = l[Math.floor(Math.random() * l.length)]; };

  function render() {
    const on = resting() && !game;
    const reading = ['note', 'reply', 'quiz'].includes(view);
    if (!reading || !resting()) $('letter').hidden = true;
    if (!resting()) { view = 'menu'; quiz = null; said = ''; clearTimeout(waiting); caressed = false; if (game) stop(false); }
    flufli.petZoom(!!game || reading); // con la mascota pequeña no se leería ni se podría jugar
    $('play').hidden = !on;
    if (!on) { shown = ''; return; }
    const d = done(), btn = (act, body, title, o = '') => `<button class="hit ${o.includes('txt') ? 't' : ''}${o.includes('main') ? ' main' : ''}${o.includes('mail') ? ' mail' : ''}" data-act="${act}" title="${title}" aria-label="${title}"${o.includes('off') ? ' disabled' : ''}>${body}</button>`;
    const news = mail.in.filter((n) => !n.read);
    const html = view === 'note' ? btn('heart', HEART, open.heart ? 'Ya sabe que te ha encantado' : 'Me encanta', open.heart ? 'off' : '') + (gift ? btn('wear', 'Ponérselo', 'Ponerle el regalo', 'txt main') : btn('reply', REPLY, 'Responder'))
        + (news.length && !gift ? btn('note', 'Siguiente', 'Abrir la siguiente nota', 'txt') + btn('menu', '✕', 'Cerrar la nota') : btn('menu', 'Cerrar', 'Cerrar la nota', gift ? 'txt' : 'txt main'))
      : view === 'reply' ? info.replies.map((t, i) => btn('say:' + i, clean(t), `Responder: ${clean(t)}`, 'txt')).join('') + btn('back', '✕', 'Volver a la nota')
      : view === 'quiz' ? (quiz.shown ? btn('grade:1', 'La sabía', 'La sabía', 'txt main') + btn('grade:0', 'No la sabía', 'No la sabía', 'txt') : btn('show', 'Ver respuesta', 'Ver la respuesta', 'txt main')) + btn('menu', '✕', 'Dejar el repaso')
      : view === 'games' ? btn('ball', BALL, 'Jugar a la pelota') + btn('ppt', HANDS.tijera, 'Piedra, papel o tijera') + (link.friend && link.friend.canVisit ? btn('visit', DOOR, `Ir a ver a ${clean(link.friend.name)}`) : '') + btn('menu', '✕', 'Cerrar')
      : view === 'rival' ? btn('versus:0', clean(state.name), `Contra ${clean(state.name)}`, 'txt') + btn('versus:1', clean(link.friend.name), `Contra ${clean(link.friend.name)}`, 'txt main') + btn('games', '✕', 'Volver')
      : view === 'ppt' ? Object.keys(HANDS).map((h) => btn('hand:' + h, HANDS[h], h)).join('') + btn('games', '✕', 'Volver a los juegos')
      : view === 'wait' ? btn('games', 'Dejarlo', 'Dejar de esperar', 'txt')
      : view === 'snacks'
      ? info.snacks.map((s) => btn('eat:' + s.id, FOOD[s.id] + (s.price ? `<span class="price">${s.price}</span>` : ''), s.price ? `${s.name}, ${s.price} monedas` : `${s.name}, gratis`, state.coins < s.price ? 'off' : '')).join('') + btn('menu', '✕', 'Cerrar')
      : view === 'idea' ? btn('did', 'Hecho', 'Ya lo he hecho', 'txt main') + btn('other', 'Otra', 'Otra idea', 'txt') + btn('menu', '✕', 'Cerrar')
        : (news.length ? btn('note', news[0].gift ? PRESENT : ENVELOPE, `Abrir la nota de ${clean(news[0].from)}`, 'mail') : '') + btn('snacks', FOOD.manzana, d.snack ? 'Ya ha comido en este descanso' : 'Darle de comer', d.snack ? 'off' : '') + btn('games', BALL, 'Jugar') + (state.cards.length ? btn('quiz', CARD, 'Repasar tres preguntas') : '') + btn('idea', BULB, d.idea ? 'Idea hecha en este descanso' : 'Idea para descansar', d.idea ? 'off' : '');
    if (html !== shown) { shown = html; $('play').innerHTML = html; $('play').classList.toggle('wrap', view === 'reply'); }
  }
  /** Texto bajo la cuenta atrás. */
  const label = () => game ? `Toques: ${game.score}` : said ? said : view === 'quiz' ? `Repaso, ${quiz.i + 1} de ${quiz.list.length}` : view === 'games' ? '¿A qué jugamos?' : view === 'rival' ? '¿Contra quién?' : view === 'ppt' ? '¿Qué sacas?' : view === 'wait' ? `Esperando a ${link.friend ? link.friend.name : 'tu compañía'}…` : view === 'note' ? `De ${from}` : view === 'reply' ? '¿Qué le respondes?' : view === 'idea' ? idea : view === 'snacks' ? '¿Qué le das?' : caressed || done().caress ? 'Descanso' : 'Descanso. ¡Acaríciame!';

  async function act(what) {
    const [a, id] = what.split(':');
    if (['menu', 'snacks', 'idea', 'games'].includes(a)) { view = a; quiz = null; clearTimeout(waiting); if (a === 'idea') newIdea(); }
    if (a === 'note') {
      const next = mail.in.find((n) => !n.read), n = next && (await flufli.openNote(next.ts));
      if (n) { view = 'note'; open = n; from = n.from; gift = n.giftView ? n.ts : null; $('letter').innerHTML = noteHTML(n, 188); $('letter').hidden = false; joy(6000); }
    }
    if (a === 'quiz') {
      const list = await flufli.study('quiz', { n: 3 });
      if (list.length) { quiz = { list, i: 0, shown: false, right: 0 }; view = 'quiz'; ask(); }
    }
    if (a === 'show') { quiz.shown = true; ask(); }
    if (a === 'grade') await graded(id === '1');
    if (a === 'ppt') { rival = false; view = link.friend && link.friend.canDuel ? 'rival' : 'ppt'; }
    if (a === 'versus') { rival = id === '1'; view = 'ppt'; }
    if (a === 'hand') await hand(id);
    if (a === 'visit') {
      view = 'menu';
      const r = await flufli.visitFriend();
      notice([r.ok ? `Has ido a ver a ${link.friend.name} y le has dejado ${r.name}` : 'Ahora no se puede ir. Prueba en un rato.']);
      if (r.ok) { hearts(3); joy(3000); }
    }
    if (a === 'heart') { open.heart = true; hearts(6); joy(3500); flufli.heartNote(open.ts); }
    if (a === 'reply') view = 'reply';
    if (a === 'back') view = 'note';
    if (a === 'say') {
      const r = await flufli.sendNote({ text: info.replies[id], paper: 1 });
      view = 'menu';
      if (r === 'ok' || r === 'later') hearts(3);
      notice([{ ok: `Respuesta enviada a ${from}`, later: 'Se enviará cuando haya conexión', full: `Espera a que ${from} reciba tus otras notas` }[r] || 'No se ha podido enviar']);
    }
    if (a === 'wear') { flufli.wearGift(gift); gift = null; view = 'menu'; hearts(5); joy(5000); }
    if (a === 'other') newIdea();
    if (a === 'ball') return start();
    if (a === 'eat') { view = 'menu'; const r = await flufli.interact('snack', id); if (r.ok) { add(FOOD[id], 'food', '', 2200); setTimeout(() => hearts(4), 1700); joy(4500); } }
    if (a === 'did') { view = 'menu'; const r = await flufli.interact('idea'); if (r.ok) { hearts(3); joy(3500); notice(['¡Bien hecho! +2 monedas']); } }
    window.render();
  }
  /* Repaso: tres preguntas, sobre la carta. */
  function ask() {
    const c = quiz.list[quiz.i];
    $('letter').innerHTML = `<div class="qcard">${c.subject ? `<small>${clean(c.subject)}</small>` : ''}<p>${clean(c.q)}</p>${quiz.shown ? `<b>${clean(c.a)}</b>` : ''}</div>`;
    $('letter').hidden = false;
  }
  async function graded(ok) {
    const q = quiz, c = q.list[q.i];
    q.right += ok; q.i++; q.shown = false;
    if (ok) hearts(1);
    const last = q.i >= q.list.length;
    if (last) { quiz = null; view = 'menu'; } else ask();
    await flufli.study('gradeCard', { id: c.id, ok });
    if (!last) return;
    joy(3000);
    const r = await flufli.interact('quiz');
    notice([`${q.right} de ${q.list.length}. ${q.right === q.list.length ? '¡Te las sabes!' : 'Las que fallas vuelven hoy.'}${r.points ? ' +2 monedas' : ''}`]);
  }
  /* Piedra, papel o tijera. */
  const tellGame = (t, ms = 2600) => { said = t; clearTimeout(saidTimer); saidTimer = setTimeout(() => { said = ''; window.render(); }, ms); };
  function result(r, who) {
    add(`<span>${HANDS[r.mine]}<i>Tú</i></span><span>${HANDS[r.theirs]}<i>${clean(who)}</i></span>`, `duel ${r.res > 0 ? 'won' : r.res < 0 ? 'lost' : ''}`, '', 2600);
    tellGame(r.win === undefined ? (r.res > 0 ? '¡Ganas tú!' : r.res < 0 ? `Gana ${who}` : 'Empate') : `${r.res > 0 ? 'Ganas tú' : r.res < 0 ? `Gana ${who}` : 'Empate'}. Vais ${r.win} a ${r.lose}`);
    if (r.res > 0) hearts(3);
    if (r.res < 0 && !rival) joy(2200);
  }
  async function hand(h) {
    const r = await flufli.ppt(h, rival);
    if (!r) { view = 'games'; return tellGame(rival ? 'Ya no está en el descanso' : 'Ahora no se puede'); }
    if (!r.wait) return result(r, state.name);
    if (view !== 'ppt') return; // ya ha contestado
    view = 'wait';
    waiting = setTimeout(() => { if (view === 'wait') { view = 'games'; tellGame('No ha contestado'); window.render(); } }, 45000);
  }
  /** Llega algo del duelo: la otra persona ha sacado, o ya hay resultado. */
  function duel(d) {
    if (!resting() || !link.friend) return;
    const name = link.friend.name;
    if (d.asked) {
      if (game || !['menu', 'games', 'rival', 'ppt'].includes(view)) return notice([`${name} quiere jugar a piedra, papel o tijera`]);
      rival = true; view = 'ppt';
      tellGame(`${name} ya ha sacado. ¿Y tú?`, 6000);
    } else { clearTimeout(waiting); rival = true; view = 'ppt'; result(d, name); }
    window.render();
  }
  /** La otra mascota pasa a saludar. */
  function visit(v) {
    if (!resting()) return;
    document.body.classList.add('visited');
    add(`<div class="gift-bubble">${SOUVENIR_ART[v.gift]}</div>${drawFlufli({ face: v.face, worn: v.worn, mood: 'happy', uid: 'visita' })}`, 'visitor', '', 6500);
    setTimeout(() => hearts(5), 1400);
    joy(6500);
    setTimeout(() => document.body.classList.remove('visited'), 6500);
  }
  $('play').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) act(b.dataset.act); });

  /* Caricias: pasar el ratón por encima, sin pulsar, o el dedo. */
  document.addEventListener('pointermove', (e) => {
    const finger = e.pointerType === 'touch', el = finger ? document.elementFromPoint(e.clientX, e.clientY) : e.target;
    if (!resting() || game || (e.buttons && !finger) || !el || !el.closest('#pet .body, #pet .zone')) { lastPos = null; return; }
    if (lastPos) rub += Math.min(40, Math.hypot(e.clientX - lastPos.x, e.clientY - lastPos.y));
    lastPos = { x: e.clientX, y: e.clientY };
    if (rub < 200) return;
    rub = 0;
    caressed = true;
    hearts(2);
    joy(3000);
    flufli.interact('caress');
  });

  /* Pelota: hay que darle antes de que toque el suelo. */
  function start() {
    game = { x: 125, y: 80, vx: 30 + Math.random() * 30, vy: -120, score: 0, t: performance.now(), spin: 0 };
    $('ball').innerHTML = BALL;
    $('ball').hidden = false;
    flufli.petHover(true); // mientras se juega, la pelota se mueve bajo el ratón: la ventana recibe todos los clics
    joy(600000);
    window.render();
    requestAnimationFrame(step);
  }
  function step(now) {
    if (!game) return;
    const g = game, dt = Math.min(0.04, (now - g.t) / 1000);
    g.t = now;
    g.vy += (430 + Math.min(300, g.score * 12)) * dt;
    g.x += g.vx * dt; g.y += g.vy * dt; g.spin += g.vx * dt * 2;
    if (g.x < 25 || g.x > 225) { g.x = Math.min(225, Math.max(25, g.x)); g.vx *= -0.9; }
    if (g.y < 25) { g.y = 25; g.vy = Math.abs(g.vy) * 0.4; }
    $('ball').style.transform = `translate(${g.x}px,${g.y}px) rotate(${g.spin}deg)`;
    if (g.y > 292) return stop(true);
    requestAnimationFrame(step);
  }
  function hit(dx) {
    if (!game) return;
    game.score++;
    game.vy = -(310 + Math.min(110, game.score * 5));
    game.vx = Math.max(-190, Math.min(190, game.vx * 0.4 - dx * 6 + (Math.random() - 0.5) * 40));
    hop();
    window.render();
  }
  $('ball').addEventListener('pointerdown', (e) => { const r = $('ball').getBoundingClientRect(); hit((e.clientX - r.left - r.width / 2) / scale); });
  $('ball').addEventListener('click', (e) => { if (e.detail === 0) hit(0); }); // teclado
  async function stop(report) {
    const n = game.score;
    game = null;
    $('ball').hidden = true;
    joyUntil = 0;
    window.syncHover();
    window.render();
    if (!report) return;
    const best = state.ballBest;
    await flufli.interact('ball', n);
    if (n) notice([n > best ? `¡Nuevo récord! ${n} ${n === 1 ? 'toque' : 'toques'}` : `${n} ${n === 1 ? 'toque' : 'toques'}. Récord: ${best}`]);
  }
  /** true si no hay nada que explicar durante el descanso. */
  const calm = () => !game && view === 'menu' && !said && (caressed || !!done().caress);
  return { duel, visit, render, label, calm, hearts, happy: () => !!game || Date.now() < joyUntil, playing: () => !!game, setup: (d) => { info = d; mail = d.notes; }, notes: (m) => { mail = m; if (resting()) window.render(); } };
})();
