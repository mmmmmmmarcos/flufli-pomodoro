const $ = (id) => document.getElementById(id);
let state, session, drawn, hopTimer;

function draw() {
  const mood = !session ? 'ok' : session.waiting ? 'happy' : session.phase === 'rest' || session.paused ? 'sleep' : 'ok';
  const key = JSON.stringify([state.face, state.worn, mood]);
  if (key !== drawn) { drawn = key; $('pet').innerHTML = drawFlufli({ face: state.face, worn: state.worn, mood }); }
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
    study: `Estudio ${s.done + 1} de ${s.blocks}`, rest: 'Descanso',
    studyDone: 'Haz clic en mí para empezar', restDone: `Haz clic en mí para el bloque ${s.done + 1}`,
    finished: `Has ganado ${s.earned} monedas`,
  }[s.phase];
  $('swap').hidden = !(s.waiting && s.canSwitch);
  $('pet').setAttribute('aria-label', `${state.name}. ${$('label').textContent}`);
  document.body.classList.toggle('ringing', s.waiting);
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
  if (e.button !== 0) return;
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

let over = null;
document.addEventListener('mousemove', (e) => {
  const now = down || !!e.target.closest('.hit, .body');
  if (now !== over) { over = now; flufli.petHover(now); }
});

flufli.onState((s) => { state = s; render(); });
flufli.onSession((s) => { session = s; if (state) render(); });
flufli.onRing((which) => Sound.ring(state[which], state.volume));
flufli.onHush(() => { Sound.stop(); hop(); });
flufli.onReact(hop);
flufli.init().then((d) => { state = d.state; session = d.session; render(); flufli.petHover(false); });
