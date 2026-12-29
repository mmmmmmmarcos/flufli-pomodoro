let state, session, link = {}, drawn, drawnFriend, hopTimer, noticeTimer;

/** Tamaño actual. Llega de la ventana, que es quien manda. */
let scale = 1, lastLeft = 0;
function setScale(k) { scale = k; $('stage').style.setProperty('--k', k); }
/** Hueco entre el borde del dibujo y lo más alto que lleve puesto: así los mensajes quedan pegados a la cabeza. */
function measure() {
  const b = $('pet').querySelector('.body').getBBox();
  $('stage').style.setProperty('--lift', `${Math.max(0, Math.min(60, b.y * 0.95 - 3)).toFixed(1)}px`);
}
function draw() {
  const mood = !session ? 'ok' : session.waiting || Play.happy() ? 'happy' : session.phase === 'rest' || session.paused ? 'sleep' : Acts.mood() || 'ok';
  const key = JSON.stringify([state.face, state.worn, mood]);
  if (key !== drawn) { drawn = key; $('pet').innerHTML = drawFlufli({ face: state.face, worn: state.worn, mood, book: true }); measure(); }
  document.documentElement.classList.toggle('dark', state.dark);
}
function render() {
  if (!session) return;
  draw();
  const s = session, m = String(Math.floor(s.left / 60)).padStart(2, '0'), c = String(s.left % 60).padStart(2, '0');
  const words = { studyDone: '¡A descansar!', restDone: '¿Seguimos?', finished: '¡Completado!' }[s.phase];
  $('clock').className = words ? 'words' : '';
  $('clock').innerHTML = words || [...`${m}:${c}`].map((d) => `<i${d === ':' ? ' class="c"' : ''}>${d}</i>`).join('');
  $('label').textContent = s.paused ? 'En pausa, haz clic para seguir' : {
    study: Acts.line() || `${s.subject || 'Estudio'}, ${s.done + 1} de ${s.blocks}`, rest: Play.label(),
    studyDone: 'Haz clic en mí para empezar', restDone: `Haz clic en mí para el bloque ${s.done + 1}`,
    finished: `Has ganado ${s.earned} monedas`,
  }[s.phase];
  const flow = !words && !s.paused;
  $('step').textContent = words ? '' : s.phase === 'rest' ? 'descanso' : `${s.done + 1}/${s.blocks}`;
  $('bar').hidden = !!words;
  $('bar').firstElementChild.style.width = `${Math.max(0, Math.min(100, 100 - (s.left / s.total) * 100))}%`;
  document.body.classList.toggle('resting', s.phase === 'rest');
  // En marcha no hace falta decir nada: el reloj ya lo cuenta. Habla solo si tiene algo que decir.
  document.body.classList.toggle('quiet', flow && (s.phase === 'study' ? !Acts.line() : Play.calm()));
  $('swap').hidden = !(s.waiting && s.canSwitch);
  const near5 = s.phase === 'study' && !s.paused && s.long && s.left <= 300;
  $('more').hidden = !(s.canExtend && (near5 || s.phase === 'studyDone'));
  if (near5 && lastLeft > 300) { lastLeft = s.left; Acts.say('Quedan 5 minutos', 10000); }
  lastLeft = s.left;
  $('pet').setAttribute('aria-label', `${state.name}. ${$('label').textContent}`);
  document.body.classList.toggle('ringing', s.waiting);
  Play.render();
  task();
  Ambient.set(Acts.studying() ? Ambient.resolve(state.ambient, state.worn.bg) : null, state.ambientVolume);
}
/** La primera tarea pendiente, solo mientras se estudia. */
let ticking = false;
function task() {
  if (ticking) return;
  const t = state.tasks.find((x) => !x.done), el = $('task');
  el.hidden = !t || !Acts.studying();
  if (el.hidden || el.dataset.id === t.id) return;
  el.dataset.id = t.id;
  el.className = 'hit';
  el.innerHTML = `<i></i><span>${clean(t.text)}</span>`;
  el.title = `Marcar como hecha: ${t.text}`;
}
$('task').addEventListener('click', () => {
  if (ticking) return;
  ticking = true;
  $('task').classList.add('done');
  Acts.play('corazon');
  setTimeout(async () => { await flufli.study('toggleTask', $('task').dataset.id); ticking = false; render(); }, 1300);
});
function friend() {
  const f = link.friend, show = !!(session && state && state.showFriend && f && f.online);
  $('friend').hidden = !show;
  if (!show) return;
  $('sync').hidden = !f.canSync;
  const mood = f.paused || f.phase === 'rest' ? 'sleep' : 'ok', k = JSON.stringify([f.face, f.worn, mood]);
  if (k !== drawnFriend) { drawnFriend = k; $('fpet').innerHTML = drawFlufli({ face: f.face, worn: f.worn, mood, uid: 'amigo' }); }
  const s = Math.max(0, Math.ceil((f.endsAt - Date.now()) / 1000)), timed = !f.paused && ['study', 'rest'].includes(f.phase);
  $('fbubble').firstElementChild.textContent = timed ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : f.name;
  $('fbubble').lastElementChild.textContent = timed ? `${f.name}, ${f.phase === 'study' ? 'estudio' : 'descanso'}` : f.paused ? 'En pausa' : f.phase === 'idle' ? 'Sin estudiar' : 'Entre bloques';
}
setInterval(friend, 1000);
function notice(list) {
  $('notice').textContent = list.length > 2 ? `Tienes ${list.length} premios nuevos` : list.join('\n');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, session && session.phase === 'rest' ? 3500 : 7000);
  hop();
}
const hop = () => {
  document.body.classList.remove('hop');
  void document.body.offsetWidth;
  document.body.classList.add('hop');
  clearTimeout(hopTimer);
  hopTimer = setTimeout(() => document.body.classList.remove('hop'), 600);
};

const pet = $('pet');
let down = false;
pet.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || Play.playing()) return;
  down = true;
  pet.setPointerCapture(e.pointerId);
  flufli.petDown();
});
const up = (cancel) => () => { if (down) { down = false; flufli.petUp(cancel); } };
pet.addEventListener('pointerup', up(false));
pet.addEventListener('pointercancel', up(true));
pet.addEventListener('lostpointercapture', up(true));
pet.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) flufli.petClick(); } });
$('sync').addEventListener('click', async () => { if (await flufli.syncFriend()) Acts.say('¡A la par!'); });
$('more').addEventListener('click', () => flufli.extend());
$('swap').addEventListener('click', () => flufli.petMenu(true));
document.addEventListener('contextmenu', (e) => { e.preventDefault(); flufli.petMenu(false); });

/* Tamaño: tirador de la esquina, o Ctrl y la rueda. */
let sizing = false, sizedAt = 0;
$('grip').addEventListener('pointerdown', (e) => { if (e.button) return; sizing = true; sizedAt = Date.now(); document.body.classList.add('sizing'); $('grip').setPointerCapture(e.pointerId); flufli.sizeDown(); });
const sized = () => { if (!sizing) return; sizing = false; document.body.classList.remove('sizing'); flufli.sizeUp(); syncHover(); };
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, sized, true); // al crecer la ventana, el aviso puede llegar a otro elemento
// Por si el «soltar» no llega: varios movimientos seguidos sin botón (uno suelto puede ser falso, por el cambio de ventana).
let loose = 0;
document.addEventListener('pointermove', (e) => { loose = sizing && !e.buttons ? loose + 1 : 0; if (loose > 3 && Date.now() - sizedAt > 500) sized(); }, true);
$('grip').addEventListener('keydown', (e) => { const f = { ArrowUp: 1.08, ArrowRight: 1.08, ArrowDown: 1 / 1.08, ArrowLeft: 1 / 1.08 }[e.key]; if (f) { e.preventDefault(); flufli.sizeBy(f); } });
document.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); if (!sizing) flufli.sizeBy(e.deltaY < 0 ? 1.06 : 1 / 1.06); } }, { passive: false });
let nearTimer;
const near = () => { document.body.classList.add('near'); clearTimeout(nearTimer); nearTimer = setTimeout(() => { if (!sizing) document.body.classList.remove('near'); }, 1600); };

let over = null, onPet = false;
document.addEventListener('mouseleave', () => { onPet = false; });
function syncHover() { over = null; }
document.addEventListener('mousemove', (e) => {
  if (e.target.closest('.hit, .body')) near();
  const now = down || sizing || Play.playing() || !!e.target.closest('.hit, .body');
  if (!down && !e.buttons && e.target.closest('#pet .body, #pet .zone')) { if (!onPet) { onPet = true; Acts.hover(); } } else onPet = false;
  if (now !== over) { over = now; flufli.petHover(now); }
});

flufli.onScale(setScale);
flufli.onState((s) => { state = s; render(); });
flufli.onSession((s) => { session = s; if (state) render(); });
flufli.onRing((which) => Sound.ring(state[which], state.volume));
flufli.onHush(() => { Sound.stop(); hop(); });
flufli.onReact((how) => (how === 'touch' && Acts.studying() ? Acts.touch() : hop()));
flufli.onNotice(notice);
flufli.onNotes(Play.notes);
flufli.onDuel(Play.duel);
flufli.onVisit(Play.visit);
flufli.onFriend((f) => { link = f; friend(); });
flufli.init().then((d) => { state = d.state; session = d.session; link = d.friend; setScale(d.scale); Play.setup(d); render(); friend(); flufli.petHover(false); });
