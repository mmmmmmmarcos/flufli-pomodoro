let state, session, link = {}, drawn, drawnFriend, hopTimer, noticeTimer;

function draw() {
  const mood = !session ? 'ok' : session.waiting || Play.happy() ? 'happy' : session.phase === 'rest' || session.paused ? 'sleep' : Acts.mood() || 'ok';
  const key = JSON.stringify([state.face, state.worn, mood]);
  if (key !== drawn) { drawn = key; $('pet').innerHTML = drawFlufli({ face: state.face, worn: state.worn, mood, book: true }); }
  document.documentElement.classList.toggle('dark', state.dark);
  $('stage').style.transform = `scale(${state.petSize})`;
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
  $('swap').hidden = !(s.waiting && s.canSwitch);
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
$('swap').addEventListener('click', () => flufli.petMenu(true));
document.addEventListener('contextmenu', (e) => { e.preventDefault(); flufli.petMenu(false); });

let over = null, onPet = false;
document.addEventListener('mouseleave', () => { onPet = false; });
function syncHover() { over = null; }
document.addEventListener('mousemove', (e) => {
  const now = down || Play.playing() || !!e.target.closest('.hit, .body');
  if (!down && !e.buttons && e.target.closest('#pet .body, #pet .zone')) { if (!onPet) { onPet = true; Acts.hover(); } } else onPet = false;
  if (now !== over) { over = now; flufli.petHover(now); }
});

flufli.onState((s) => { state = s; render(); });
flufli.onSession((s) => { session = s; if (state) render(); });
flufli.onRing((which) => Sound.ring(state[which], state.volume));
flufli.onHush(() => { Sound.stop(); hop(); });
flufli.onReact((how) => (how === 'touch' && Acts.studying() ? Acts.touch() : hop()));
flufli.onNotice(notice);
flufli.onNotes(Play.notes);
flufli.onFriend((f) => { link = f; friend(); });
flufli.init().then((d) => { state = d.state; session = d.session; link = d.friend; Play.setup(d); render(); friend(); flufli.petHover(false); });
