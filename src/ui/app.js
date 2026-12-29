const $ = (id) => document.getElementById(id);
const esc = clean;
let data, state, link = { linked: false }, mail = { in: [], out: [], canOpen: true }, update = null, session = null, tab = 'programas', trying = null, month = new Date(), drawn;
const TABS = { programas: 'Programas', calendario: 'Calendario', tienda: 'Tienda', logros: 'Logros', juntos: 'Juntos', ajustes: 'Ajustes' };
const KINDS = { sets: 'Conjuntos', bg: 'Fondos', look: 'Caras', fur: 'Pelo', head: 'Cabeza', eyes: 'Gafas', neck: 'Cuello', back: 'Espalda', mini: 'Compañeros', mueble: 'Muebles' };
let hearing = false, kind = 'sets', cal = 'mes', picked = null, found = [];
/** Color fijo de cada asignatura, por orden de creación. A partir de la novena no hay color propio. */
const tone = (x) => { const i = state.subjects.indexOf(x); return i < 8 ? `var(--s${i})` : 'var(--s-other)'; };
let weekBack = 0;
const CALS = { mes: 'Mes', semana: 'Semana', examenes: 'Exámenes', asignaturas: 'Asignaturas', repaso: 'Repaso', ritmo: 'Mi ritmo' };
let held = false; // el ratón o el dedo están pulsando
let bulk = false; // si «Pegar muchas a la vez» está abierto
let deck = null; // asignatura elegida en Repaso (null: sin asignatura)
const RATES = [[4, 'Genial', 'estrellas'], [3, 'Bien', 'sonrisa'], [2, 'Regular', 'clasica'], [1, 'Difícil', 'somnolienta']];
const rateFace = (v) => drawItem({ slot: 'look', id: (RATES.find(([n]) => n === Math.max(1, Math.round(v))) || RATES[2])[2] }, null);
const itemById = (id) => data.items.find((i) => i.id === id);
const owns = (id) => (id === 'foto' ? !!state.face : itemById(id).price === 0 || state.owned.includes(id));
const outfit = (set) => Object.fromEntries(set.items.map((id) => [itemById(id).slot, id]));
const wearsSet = (set) => set.items.every((id) => state.worn[itemById(id).slot] === id);

const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const hours = (ms) => {
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60);
  return h ? `${h} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : `${m} min`;
};
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const programs = () => [...data.programs, ...state.custom];
const chosen = () => programs().find((p) => p.id === state.programId) || data.programs[0];
const total = (p) => p.study * p.blocks + p.rest * (p.blocks - 1);

let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 4500);
}

/* ---------- Habitación ---------- */
function room() {
  document.documentElement.classList.toggle('dark', state.dark);
  $('coinCount').textContent = state.coins;
  $('coins').title = plural(state.coins, 'moneda', 'monedas');
  const worn = !trying || trying.slot === 'mueble' ? state.worn : trying.items ? outfit(trying) : { ...state.worn, [trying.slot]: trying.id };
  if (room.bg !== worn.bg) {
    room.bg = worn.bg;
    const plain = worn.bg === 'habitacion';
    $('scene').innerHTML = plain ? '' : drawScene(worn.bg);
    $('room').classList.toggle('themed', !plain);
  }
  const mood = session ? (session.waiting ? 'happy' : session.phase === 'rest' || session.paused ? 'sleep' : 'ok') : 'ok';
  const k = JSON.stringify([state.face, worn, mood]);
  if (k !== drawn) { drawn = k; $('flufli').innerHTML = drawFlufli({ face: state.face, worn, mood }); }
  $('name').textContent = state.name;
  decor();
  const g = state.prog;
  $('streak').lastElementChild.textContent = g.streak;
  $('streak').setAttribute('aria-label', `Racha de ${plural(g.streak, 'día', 'días')}`);
  $('streak').classList.toggle('off', !g.met);
  const ex = state.upcoming[0];
  $('exam').hidden = !ex || ex.days > 30;
  $('room').classList.toggle('hasexam', !$('exam').hidden);
  $('exam').textContent = ex ? ex.says : '';
  $('today').firstElementChild.textContent = g.met ? `Meta de hoy cumplida: ${hours(g.today * 60000)}` : `Hoy ${g.today} de ${state.goal} min`;
  $('today').querySelector('b').style.width = `${Math.min(100, (g.today / state.goal) * 100)}%`;

  let status, actions;
  if (trying) {
    if (trying.prize || trying.event) {
      const a = g.achievements.find((x) => x.id === trying.prize);
      status = trying.event ? `${trying.event}: llega el 6 de enero` : a.name ? `Se consigue con el logro «${a.name}»` : 'Se consigue con un logro secreto';
      actions = '<button class="plain" data-do="untry">Quitar</button>';
    } else {
    const price = trying.items ? state.setPrices[trying.id] : trying.price, lack = price - state.coins;
    status = lack > 0 ? `${trying.name}: te faltan ${plural(lack, 'moneda', 'monedas')}` : `Probando: ${trying.name}`;
    actions = `<button class="plain" data-do="untry">Quitar</button><button class="go" data-do="buy"${lack > 0 ? ' disabled' : ''}>${price ? `Comprar por ${price}` : 'Poner conjunto'}</button>`;
    }
  } else if (session) {
    const t = `${Math.floor(session.left / 60)}:${String(session.left % 60).padStart(2, '0')}`;
    status = session.waiting ? 'Haz clic en tu mascota para seguir' : `${session.paused ? 'En pausa, quedan' : session.phase === 'rest' ? 'Descansando, quedan' : 'Estudiando, quedan'} ${t}`;
    actions = `<button class="plain" data-do="stop">Terminar</button>${session.waiting ? '' : `<button class="plain" data-do="pause">${session.paused ? 'Reanudar' : 'Pausar'}</button>`}<button class="go" data-do="hide">Ocultar</button>`;
  } else {
    const p = chosen();
    const x = state.subjects.find((y) => y.id === state.subjectId);
    status = `${x ? x.name + ', ' : ''}${p.name}: ${p.study} min y ${p.rest} de descanso`;
    actions = '<button class="go" data-do="start">Empezar a estudiar</button>';
  }
  $('status').textContent = status;
  if ($('actions').dataset.html !== actions) { $('actions').dataset.html = actions; $('actions').innerHTML = actions; }
}
/* Muebles: se arrastran por la habitación y se quedan donde los sueltes. */
let moving = null, decorKey = '';
function decor() {
  if (moving) return;
  const list = trying && trying.slot === 'mueble' ? [...state.decor, { id: trying.id, ...trying.at, trying: true }] : state.decor;
  const k = JSON.stringify([list, state.dark, list.some((d) => d.id === 'reloj') && Math.floor(Date.now() / 60000)]);
  if (k === decorKey) return;
  decorKey = k;
  const id = document.activeElement?.dataset?.piece;
  $('decor').innerHTML = decorHTML(list, state.dark, (x) => itemById(x).name);
  if (id) $('decor').querySelector(`[data-piece="${id}"]`)?.focus();
}
setInterval(() => { if (data) decor(); }, 10000);
$('decor').addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.piece');
  if (!el || e.button || !state.decor.some((d) => d.id === el.dataset.piece)) return;
  el.setPointerCapture(e.pointerId);
  moving = { el, sx: e.clientX, sy: e.clientY, x: parseFloat(el.style.left), y: parseFloat(el.style.top), moved: false };
});
$('decor').addEventListener('pointermove', (e) => {
  if (!moving) return;
  const b = $('room').getBoundingClientRect(), m = moving;
  m.nx = Math.min(98, Math.max(2, m.x + ((e.clientX - m.sx) / b.width) * 100));
  m.ny = Math.min(78, Math.max(6, m.y + ((e.clientY - m.sy) / b.height) * 100));
  m.moved = true;
  m.el.style.left = m.nx + '%'; m.el.style.top = m.ny + '%';
  m.el.classList.toggle('front', m.ny > 67);
});
for (const ev of ['pointerup', 'pointercancel']) $('decor').addEventListener(ev, () => { const m = moving; moving = null; if (m && m.moved) flufli.moveDecor(m.el.dataset.piece, m.nx, m.ny); });
$('decor').addEventListener('keydown', (e) => {
  const d = state.decor.find((x) => x.id === e.target.dataset.piece), v = { ArrowLeft: [-1.5, 0], ArrowRight: [1.5, 0], ArrowUp: [0, -1.5], ArrowDown: [0, 1.5] }[e.key];
  if (d && v) { e.preventDefault(); flufli.moveDecor(d.id, d.x + v[0], d.y + v[1]); }
});
function visit() {
  const f = link.friend;
  $('vsTitle').textContent = `La habitación de ${f.name}`;
  $('vsRoom').innerHTML = `${drawScene(f.worn.bg || 'habitacion')}${decorHTML(f.decor, state.dark)}<div class="who">${drawFlufli({ face: f.face, worn: f.worn, mood: f.online && f.phase !== 'rest' ? 'ok' : 'sleep', uid: 'visita' })}</div>`;
  $('visit').showModal();
}
/** La otra persona quiere empezar a la vez. Se pregunta una vez por invitación. */
let asked = 0;
function invited() {
  const i = link.invited, d = $('invite');
  if (!i || session) { if (d.open) d.close(); return; }
  if (i.ts === asked) return;
  asked = i.ts;
  $('inTitle').textContent = `${link.friend ? link.friend.name : 'Tu compañía'} te pregunta: ¿estudiamos?`;
  $('inText').textContent = `${i.program.name}: ${i.program.study} minutos y ${i.program.rest} de descanso, ${plural(i.program.blocks, 'bloque', 'bloques')}. Si aceptas, empezáis los dos a la vez.`;
  d.showModal();
}
$('inNo').onclick = () => { $('invite').close(); flufli.answer(false); };
$('inYes').onclick = () => { $('invite').close(); Sound.stop(); if (hearing) hear(false); flufli.answer(true); };
$('rcOk').onclick = () => $('recap').close();
function recap(r) {
  const [y, m, d] = r.best.split('-').map(Number), diff = r.total - r.before;
  $('rcTotal').textContent = hours(r.total * 60000);
  const lines = [`Estudiaste ${plural(r.days, 'día', 'días')}`, `Tu mejor día fue el ${new Date(y, m - 1, d, 12).toLocaleDateString('es', { weekday: 'long' })}, con ${hours(r.bestMin * 60000)}`];
  if (r.before && diff) lines.push(`${hours(Math.abs(diff) * 60000)} ${diff > 0 ? 'más' : 'menos'} que la semana anterior`);
  if (r.weak) lines.push(r.weak.min ? `La que menos tocaste: ${r.weak.name}, ${hours(r.weak.min * 60000)}` : `A ${r.weak.name} no le dedicaste tiempo`);
  $('rcList').innerHTML = lines.map((t) => `<li>${esc(t)}</li>`).join('');
  $('recap').showModal();
}
document.addEventListener('toggle', (e) => { if (e.target.classList && e.target.classList.contains('bulk')) bulk = e.target.open; }, true);
$('panel').addEventListener('click', (e) => { const d = e.target.closest('.bulk > summary'); if (d) bulk = !d.parentElement.open; });
/* Repaso en la ventana: hasta diez seguidas. */
let quiz = null;
async function startQuiz() {
  const list = await flufli.study('quiz', { n: state.cardsDue ? Math.min(10, state.cardsDue) : 10, subjectId: deck });
  if (!list.length) return;
  quiz = { list, i: 0, right: 0 };
  askQuiz(false);
  $('quiz').showModal();
}
function askQuiz(shown) {
  const c = quiz.list[quiz.i], end = !c;
  $('qzTitle').textContent = end ? `${quiz.right} de ${quiz.list.length}` : `Pregunta ${quiz.i + 1} de ${quiz.list.length}`;
  $('qzSubject').textContent = end ? '' : c.subject || '';
  $('qzQ').textContent = end ? (quiz.right === quiz.list.length ? '¡Te las sabes todas!' : 'Las que has fallado volverán a salir hoy.') : c.q;
  $('qzA').textContent = shown ? c.a : '';
  $('qzA').hidden = !shown;
  $('qzShow').hidden = shown || end; $('qzGood').hidden = $('qzBad').hidden = !shown;
  $('qzNo').hidden = shown;
  $('qzNo').textContent = end ? 'Cerrar' : 'Dejarlo';
  (end ? $('qzNo') : shown ? $('qzGood') : $('qzShow')).focus();
}
function gradeQuiz(ok) { const c = quiz.list[quiz.i++]; quiz.right += ok; flufli.study('gradeCard', { id: c.id, ok }); askQuiz(false); }
$('qzShow').onclick = () => askQuiz(true);
$('qzGood').onclick = () => gradeQuiz(true);
$('qzBad').onclick = () => gradeQuiz(false);
$('qzNo').onclick = () => $('quiz').close();
/* Qué tal ha ido la sesión. No tapa nada y se puede ignorar. */
$('rateFaces').innerHTML = RATES.map(([v, t, look]) => `<button data-v="${v}">${drawItem({ slot: 'look', id: look }, null)}${t}</button>`).join('');
$('rateFaces').onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; $('rate').hidden = true; if (await flufli.rate(Number(b.dataset.v))) toast('Apuntado. Lo verás en Calendario, en Mi ritmo.'); };
$('rateNo').onclick = () => { $('rate').hidden = true; };
/* La mañana de Reyes. */
let reyesAsked = false;
function reyes() {
  if (!state.reyesNow || session || reyesAsked || document.querySelector('dialog[open]')) return;
  reyesAsked = true;
  $('ryTitle').textContent = 'Han pasado los Reyes';
  $('ryText').textContent = `Han dejado un paquete para ${state.name}.`;
  $('ryBox').innerHTML = PRESENT;
  $('ryNo').textContent = 'Luego'; $('ryOpen').textContent = 'Abrir';
  $('reyes').dataset.open = '';
  $('reyes').showModal();
}
$('ryNo').onclick = () => $('reyes').close();
$('ryOpen').onclick = async () => {
  if ($('reyes').dataset.open) { for (const id of ['roscon', 'camellito']) if (state.worn[itemById(id).slot] !== id) flufli.wear(id); return $('reyes').close(); }
  const r = await flufli.openReyes();
  if (!r) return $('reyes').close();
  $('reyes').dataset.open = '1';
  $('ryTitle').textContent = '¡Felices Reyes!';
  $('ryText').textContent = r.items.length ? `Una corona de roscón, un camellito que te acompaña y ${r.coins} monedas.` : `${r.coins} monedas para ${state.name}.`;
  $('ryBox').innerHTML = drawFlufli({ face: state.face, worn: { ...state.worn, head: 'roscon', mini: 'camellito' }, mood: 'happy', uid: 'reyes' });
  $('ryNo').textContent = 'Cerrar'; $('ryOpen').textContent = 'Ponérselo';
};
/* La otra mascota viene a la habitación un ratito. */
let guestTimer;
function guest(v) {
  const g = $('guest'), a = $('flufli').getBoundingClientRect(), b = $('room').getBoundingClientRect(), w = a.width * 0.62;
  if (!a.width) return;
  g.style.cssText = `width:${w}px;left:${Math.min(b.width - w - 4, a.right - b.left - w * 0.22)}px;bottom:${b.bottom - a.bottom - 2}px`;
  g.innerHTML = `<div class="bubble">${SOUVENIR_ART[v.gift]}</div>${drawFlufli({ face: v.face, worn: v.worn, mood: 'happy', uid: 'invitada' })}`;
  g.className = '';
  void g.offsetWidth;
  g.className = 'on';
  clearTimeout(guestTimer);
  guestTimer = setTimeout(() => { g.className = ''; g.innerHTML = ''; }, 12000);
}
$('vsOk').onclick = () => $('visit').close();
$('actions').addEventListener('click', async (e) => {
  const what = e.target.dataset.do;
  if (what === 'untry') { trying = null; render(); }
  else if (what === 'buy') {
    const it = trying;
    trying = null;
    toast((await (it.items ? flufli.useSet : flufli.buy)(it.id)) ? `${it.name} ya es de ${state.name}` : 'No tienes monedas suficientes');
    render();
  } else if (what) { Sound.stop(); if (hearing) hear(false); flufli[what](); }
});

/* ---------- Pestañas ---------- */
const views = {
  programas() {
    const list = state.subjects.filter((x) => !x.hidden);
    return `<div class="subjects" role="group" aria-label="Qué vas a estudiar"><span>Estudiar</span>
      <button data-subject="" aria-pressed="${!state.subjectId}">Lo que toque</button>${list.map((x) => `<button data-subject="${x.id}" aria-pressed="${state.subjectId === x.id}" style="--c:${tone(x)}"><i></i>${esc(x.name)}</button>`).join('')}
      <button class="more" data-calview="asignaturas">${list.length ? 'Editar' : 'Añadir asignaturas'}</button></div>
    ${todayPlan()}
    <div role="radiogroup" aria-label="Programa">${programs().map((p) => {
      const bar = Array.from({ length: p.blocks }, (_, i) => `<i style="flex:${p.study}"></i>${i < p.blocks - 1 ? `<i class="r" style="flex:${p.rest}"></i>` : ''}`).join('');
      return `<div class="progrow"><button class="prog" role="radio" aria-checked="${p.id === chosen().id}" data-prog="${esc(p.id)}">
        <strong>${esc(p.name)}</strong><span class="time">${hours(total(p) * 60000)}</span>
        <small>${plural(p.blocks, 'bloque', 'bloques')} de ${p.study} min, con ${p.rest} min de descanso</small>
        <small><span class="coin s"></span>${p.study * p.blocks} + ${Math.round(p.study * p.blocks * 0.2)} al completarlo</small>
        <span class="bar">${bar}</span></button>${p.id.startsWith('mio-') ? `<button class="x" style="bottom:auto;top:36px;right:190px" data-del="${esc(p.id)}" aria-label="Borrar ${esc(p.name)}">Borrar</button>` : ''}</div>`;
    }).join('')}</div>
    <h2>Qué quieres hacer hoy</h2>
    ${state.tasks.map((t) => `<div class="task${t.done ? ' done' : ''}"><label class="check"><input type="checkbox" data-task="${t.id}"${t.done ? ' checked' : ''}> <span>${esc(t.text)}</span></label><button class="x" data-deltask="${t.id}" aria-label="Quitar ${esc(t.text)}">Quitar</button></div>`).join('')}
    <form id="taskForm"><input type="text" name="text" maxlength="60" placeholder="Repasar el tema 3" aria-label="Nueva tarea" required><button class="plain">Añadir</button></form>
    <p class="hint">Mientras estudias, ${esc(state.name)} te enseña la siguiente. Haz clic en ella para tacharla.</p>
    <h2>Crear un programa</h2>
    <form id="newProg">
      <label class="f">Nombre<input type="text" name="name" maxlength="24" placeholder="Tardes de mates"></label>
      <label class="f">Estudio (min)<input type="number" name="study" min="1" max="180" value="40" required></label>
      <label class="f">Descanso (min)<input type="number" name="rest" min="1" max="60" value="10" required></label>
      <label class="f">Bloques<input type="number" name="blocks" min="1" max="12" value="3" required></label>
      <button class="plain">Guardar programa</button>
    </form>`;
  },
  calendario() {
    const tabs = `<div class="chips" role="group" aria-label="Vistas del calendario">${Object.entries(CALS).map(([k, t]) => `<button data-calview="${k}" aria-pressed="${k === cal}">${t}</button>`).join('')}</div>`;
    return tabs + views['cal_' + cal]();
  },
  cal_semana() {
    const now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - weekBack * 7);
    const day = (i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), min = (h, k) => Math.floor(((h || {})[k] || 0) / 60000);
    const days = Array.from({ length: 7 }, (_, i) => { const d = day(i), k = key(d); return { d, k, total: min(state.history, k) }; });
    const total = days.reduce((n, x) => n + x.total, 0), before = Array.from({ length: 7 }, (_, i) => min(state.history, key(day(i - 7)))).reduce((a, b) => a + b, 0);
    // Una serie por asignatura con horas esta semana; las que no tienen color propio van juntas.
    const own = state.subjects.filter((x, i) => i < 8 && days.some((y) => min(state.bySubject[x.id], y.k)));
    const extra = state.subjects.slice(8);
    const series = [...own.map((x) => ({ name: x.name, color: tone(x), at: (k) => min(state.bySubject[x.id], k) })), { name: 'Otras', color: 'var(--s-other)', at: (k) => extra.reduce((n, x) => n + min(state.bySubject[x.id], k), 0) }];
    const subjects = [...series], named = (k) => subjects.reduce((n, x) => n + x.at(k), 0);
    series.push({ name: own.length ? 'Sin asignatura' : 'Estudio', color: own.length ? 'var(--s-none)' : 'var(--pom)', at: (k) => Math.max(0, min(state.history, k) - named(k)) });
    const shown = series.map((x) => ({ ...x, sum: days.reduce((n, y) => n + x.at(y.k), 0) })).filter((x) => x.sum);
    const peak = Math.max(state.goal, ...days.map((x) => x.total)), step = [15, 30, 60, 120, 180, 240, 360].find((x) => peak / x <= 4) || 480, top = Math.ceil(peak / step) * step, y = (m) => (m / top) * 100;
    const short = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) : ''}`);
    const diff = total - before, past = weekBack ? 'la anterior' : 'la semana pasada';
    const line = !before ? '' : diff === 0 ? `Lo mismo que ${past}` : `${short(Math.abs(diff))} ${diff > 0 ? 'más' : 'menos'} que ${past}${weekBack ? '' : ' completa'}`;
    const name = (d, o) => d.toLocaleDateString('es', o), met = days.filter((x) => state.goalDays[x.k]).length;
    return `<div class="calhead"><button class="plain" data-week="1">Anterior</button><h2>${weekBack ? `${name(days[0].d, { day: 'numeric', month: 'short' })} a ${name(days[6].d, { day: 'numeric', month: 'short' })}` : 'Esta semana'}</h2><button class="plain" data-week="-1"${weekBack ? '' : ' disabled style="visibility:hidden"'}>Siguiente</button></div>
      <div class="totals"><div>Total<b>${short(total)}</b>${line ? `<small>${line}</small>` : ''}</div><div>Días con meta<b>${met} de 7</b></div></div>
      ${total ? `<div class="week" role="img" aria-label="Minutos de estudio por día. Los datos están en la tabla de abajo.">
        ${Array.from({ length: Math.round(top / step) + 1 }, (_, i) => `<i class="grid" style="bottom:${y(i * step)}%"><span>${i ? short(i * step) : '0'}</span></i>`).join('')}
        <i class="goalline" style="bottom:${y(state.goal)}%"><span>Meta</span></i>
        <div class="cols">${days.map((x) => { const parts = shown.map((z) => [z, z.at(x.k)]).filter(([, v]) => v); const tip = `<b>${name(x.d, { weekday: 'long', day: 'numeric' })}: ${short(x.total)}</b>${parts.length > 1 || own.length ? parts.map(([z, v]) => `<span><i style="background:${z.color}"></i>${esc(z.name)} ${short(v)}</span>`).join('') : ''}`;
          return `<div class="col" tabindex="0" aria-label="${name(x.d, { weekday: 'long' })}: ${short(x.total)}">${x.total ? `<div class="stack" style="height:${y(x.total)}%">${parts.reverse().map(([z, v]) => `<i style="flex:${v};background:${z.color}"></i>`).join('')}</div>` : ''}<div class="tip${days.indexOf(x) > 4 ? ' l' : ''}">${tip}</div></div>`; }).join('')}</div></div>
      <div class="names">${days.map((x) => `<span${x.k === key(now) ? ' class="now"' : ''}>${name(x.d, { weekday: 'short' })}</span>`).join('')}</div>
      ${shown.length > 1 || own.length ? `<div class="keys">${shown.map((x) => `<span><i style="background:${x.color}"></i>${esc(x.name)} <b>${short(x.sum)}</b></span>`).join('')}</div>` : ''}
      <details><summary>Ver como tabla</summary><table><thead><tr><th>Día</th>${shown.map((x) => `<th>${esc(x.name)}</th>`).join('')}<th>Total</th></tr></thead><tbody>${days.map((x) => `<tr><th>${name(x.d, { weekday: 'long' })}</th>${shown.map((z) => `<td>${z.at(x.k) ? short(z.at(x.k)) : '–'}</td>`).join('')}<td>${x.total ? short(x.total) : '–'}</td></tr>`).join('')}</tbody></table></details>` : `<p class="hint">${weekBack ? 'No hay horas guardadas de esa semana.' : 'Aún no has estudiado esta semana. Cuando lo hagas, aquí verás las horas de cada día.'}</p>`}`;
  },
  cal_examenes() {
    const list = state.upcoming, sub = (id) => state.subjects.find((x) => x.id === id);
    const month30 = (id) => { const b = state.bySubject[id] || {}, from = new Date(); from.setDate(from.getDate() - 30); return Object.entries(b).filter(([k]) => k >= key(from)).reduce((n, [, ms]) => n + ms, 0); };
    return `${list.length ? list.map((e) => { const x = sub(e.subjectId); return `<div class="exam${e.days <= 3 ? ' soon' : ''}"><div class="left"><b>${e.days === 0 ? 'Hoy' : e.days}</b>${e.days ? (e.days === 1 ? 'día' : 'días') : ''}</div>
        <div><strong>${esc(e.title)}</strong><small>${new Date(e.date + 'T12:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}${e.time ? `, ${e.time}` : ''}</small>${x ? `<small><i class="c" style="background:${tone(x)}"></i>${esc(x.name)}: ${hours(month30(x.id))} en los últimos 30 días</small>` : ''}</div>
        <button class="x" data-delexam="${e.id}" aria-label="Borrar ${esc(e.title)}">Borrar</button>${e.days ? examPlan(e, x) : ''}</div>`; }).join('') : '<p class="hint">No hay exámenes a la vista. Añádelos a mano o importa tu calendario.</p>'}
      <h2>Añadir un examen</h2>
      <form id="examForm"><label class="f">Examen<input type="text" name="title" maxlength="60" placeholder="Parcial de Redes" required></label><label class="f">Día<input type="date" name="date" min="${key(new Date())}" required></label><label class="f">Hora<input type="time" name="time"></label>
        <label class="f">Asignatura<select name="subjectId"><option value="">La que diga el nombre</option>${state.subjects.filter((x) => !x.hidden).map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label><button class="plain">Guardar examen</button></form>
      <h2>Importar tu calendario</h2>
      <p>Sirve el archivo .ics que exportan Google Calendar, Outlook, Apple o Moodle. Luego eliges qué eventos son exámenes.</p>
      <div class="row" style="margin:12px 0"><button class="plain" data-pick="ics">Elegir archivo</button>${state.icsUrl ? '<button class="plain" data-icsagain>Actualizar desde mi enlace</button><button class="x" data-icsforget>Olvidar enlace</button>' : ''}</div>
      <form id="icsForm"><label class="f">O pega el enlace del calendario<input type="text" name="url" placeholder="https://…/basic.ics" autocomplete="off" spellcheck="false"></label><button class="plain">Leer enlace</button></form>
      <p class="hint">El enlace privado de tu calendario da acceso a todos tus eventos. Se guarda solo en este ordenador.</p>`;
  },
  cal_asignaturas() {
    const list = state.subjects.filter((x) => !x.hidden), pre = key(new Date()).slice(0, 7);
    const sum = (id, m) => Object.entries(state.bySubject[id] || {}).filter(([k]) => !m || k.startsWith(m)).reduce((n, [, ms]) => n + ms, 0);
    const max = Math.max(1, ...list.map((x) => sum(x.id, pre)));
    return `${list.length ? list.map((x) => `<div class="subj"><i class="c" style="background:${tone(x)}"></i><input type="text" data-subj="${x.id}" maxlength="28" value="${esc(x.name)}" aria-label="Nombre de la asignatura"><button class="x" data-delsubj="${x.id}" aria-label="Quitar ${esc(x.name)}">Quitar</button>
        <div class="track"><b style="width:${(sum(x.id, pre) / max) * 100}%;background:${tone(x)}"></b></div><small>${hours(sum(x.id, pre))} este mes, ${hours(sum(x.id))} en total</small></div>`).join('') : '<p class="hint">Añade tus asignaturas y elige una antes de empezar. Aquí verás las horas de cada una.</p>'}
      <form id="subjForm"><label class="f">Nueva asignatura<input type="text" name="name" maxlength="28" placeholder="Redes" required></label><button class="plain">Añadir</button></form>
      ${list.length ? '<p class="hint">Si quitas una asignatura, sus horas siguen contando en el total.</p>' : ''}`;
  },
  cal_repaso() {
    const list = state.subjects.filter((x) => !x.hidden || state.cards.some((c) => c.s === x.id)), has = (id) => state.cards.filter((c) => c.s === id);
    if (deck && !list.some((x) => x.id === deck)) deck = null;
    const mine = has(deck).slice().reverse(), n = state.cardsDue, f = link.friend, x = list.find((y) => y.id === deck);
    return `<div class="review">${CARD}<div><strong>${!state.cards.length ? 'Aún no hay preguntas' : n ? `Hoy ${n === 1 ? 'toca 1 pregunta' : `tocan ${n} preguntas`}` : 'Por hoy, repaso hecho'}</strong><small>${state.cards.length ? `En los descansos, ${esc(state.name)} te puede hacer tres. Las que fallas vuelven ese día y las que sabes, cada vez más tarde.` : `Escribe las que quieras aprenderte y ${esc(state.name)} te las preguntará en los descansos, si te apetece.`}</small></div>${state.cards.length ? '<button class="go" data-quiz>Repasar</button>' : ''}</div>
      <div class="subjects" role="group" aria-label="Asignatura de las preguntas"><button data-deck="" aria-pressed="${!deck}">Sin asignatura${has(null).length ? ` (${has(null).length})` : ''}</button>${list.map((y) => `<button data-deck="${y.id}" aria-pressed="${deck === y.id}" style="--c:${tone(y)}"><i></i>${esc(y.name)}${has(y.id).length ? ` (${has(y.id).length})` : ''}</button>`).join('')}</div>
      <form id="cardForm"><label class="f">Pregunta<input type="text" name="q" maxlength="160" placeholder="¿Qué hace el protocolo TCP?" autocomplete="off" required></label><label class="f">Respuesta<input type="text" name="a" maxlength="160" autocomplete="off" required></label><button class="plain">Guardar</button></form>
      <details class="bulk"${bulk ? ' open' : ''}><summary>Pegar muchas a la vez</summary><form id="bulkForm"><textarea name="text" rows="5" placeholder="Capital de Francia = París&#10;2 + 2 = 4" aria-label="Preguntas, una por línea" required></textarea><p class="hint">Una por línea, con un signo igual entre la pregunta y la respuesta. También vale copiar dos columnas de una hoja de cálculo.</p><button class="plain">Añadir todas</button></form></details>
      ${mine.length ? `<div class="deckhead"><h2>${x ? esc(x.name) : 'Sin asignatura'}</h2>${f ? `<button class="plain" data-sendcards${f.level >= 9 ? '' : ' disabled'}>Mandar a ${esc(f.name)}</button>` : ''}</div>${f && f.level < 9 ? `<p class="hint">Para recibirlas, ${esc(f.name)} tiene que actualizar su Flufli.</p>` : ''}
        ${mine.slice(0, 150).map((c) => `<div class="qrow"><div><strong>${esc(c.q)}</strong><small>${esc(c.a)}</small></div><span class="lvl" role="img" aria-label="La sabes ${c.box} de 4">${[1, 2, 3, 4].map((i) => `<i${c.box >= i ? ' class="on"' : ''}></i>`).join('')}</span><button class="x" data-delcard="${c.id}" aria-label="Borrar ${esc(c.q)}">Borrar</button></div>`).join('')}` : ''}`;
  },
  cal_ritmo() {
    const r = state.rhythm;
    if (!r.n) return `<h2>A qué horas te va mejor</h2><p class="hint">Al acabar una sesión de 5 minutos o más, ${esc(state.name)} te pregunta qué tal ha ido. Con unas cuantas respuestas, aquí verás a qué horas y con qué asignaturas te concentras mejor.</p>`;
    const row = (name, x, c) => `<div class="mood${x.n ? '' : ' none'}"><span>${name}</span><div class="track"><b style="width:${(x.avg / 4) * 100}%${c ? `;background:${c}` : ''}"></b></div>${x.n ? rateFace(x.avg) : '<i></i>'}<small>${x.n ? plural(x.n, 'vez', 'veces') : 'Sin datos'}</small></div>`;
    const hoursOf = { 'Primera hora': '5 a 9', Mañana: '9 a 13', Mediodía: '13 a 16', Tarde: '16 a 20', Noche: '20 a 5' };
    return `<h2>${r.best ? `Te va mejor ${{ 'Primera hora': 'a primera hora', Mediodía: 'al mediodía' }[r.best] || `por la ${r.best.toLowerCase()}`}` : 'A qué horas te va mejor'}</h2><p class="hint">${r.best ? 'Si puedes, deja lo más difícil para esas horas.' : 'Con unas cuantas sesiones más, a distintas horas, te diré cuál es tu mejor momento.'} ${plural(r.n, 'sesión valorada', 'sesiones valoradas')}.</p>
      ${r.bands.map((b) => row(`${b.name}<em>${hoursOf[b.name]} h</em>`, b)).join('')}
      ${r.subjects.length ? `<h2>Por asignaturas</h2>${r.subjects.map((b) => { const x = state.subjects.find((y) => y.id === b.id); return row(esc(x.name), b, tone(x)); }).join('')}` : ''}`;
  },
  cal_mes() {
    const now = new Date(), H = state.history, y = month.getFullYear(), m = month.getMonth();
    const sum = (from, days) => Array.from({ length: days }, (_, i) => H[key(new Date(from.getFullYear(), from.getMonth(), from.getDate() + i))] || 0).reduce((a, b) => a + b, 0);
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    const days = new Date(y, m + 1, 0).getDate(), lead = (new Date(y, m, 1).getDay() + 6) % 7;
    const cells = Array.from({ length: days }, (_, i) => {
      const d = new Date(y, m, i + 1), ms = H[key(d)] || 0, mins = Math.floor(ms / 60000);
      const met = state.goalDays[key(d)], r = mins ? 13 + 12 * Math.min(1, Math.sqrt(mins / 300)) : 0; // la bola de pelo crece hasta las 5 h
      const ball = r ? `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${fluff(32, 32, r, r, 18, 4)}" fill="var(${met ? '--pom' : '--pom2'})"/></svg>` : '';
      const exams = state.exams.filter((e) => e.date === key(d));
      return `<button data-day="${key(d)}" aria-pressed="${picked === key(d)}" class="day${exams.length ? ' ex' : ''}${mins ? ' on' : ''}${met ? ' met' : ''}${key(d) === key(now) ? ' today' : ''}${d > now ? ' future' : ''}"${key(d) === key(now) ? ' aria-current="date"' : ''}>${ball}<em>${i + 1}</em>${mins ? `<small>${mins >= 60 ? `${Math.floor(mins / 60)} h${mins % 60 ? ' ' + (mins % 60) : ''}` : mins + ' min'}</small>` : exams.length ? '<small>examen</small>' : ''}</button>`;
    }).join('');
    const detail = picked && picked.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`) ? dayDetail(picked) : '';
    const g = state.prog;
    const free = g.restLeft === 1 ? 'Te queda 1 día libre' : `Te quedan ${g.restLeft} días libres`;
    return `<div class="goal"><div><b>${plural(g.streak, 'día', 'días')}</b> de racha<small>Tu mejor racha: ${state.bestStreak}</small></div>
        <div class="nums" role="group" aria-label="Meta diaria"><span>Meta diaria</span><label><input type="number" id="goalH" min="0" max="16" value="${Math.floor(state.goal / 60)}"> h</label><label><input type="number" id="goalM" min="0" max="59" value="${state.goal % 60}"> min</label></div>
        <div class="nums"><span>Días libres por semana</span><label><input type="number" data-num="restDays" min="0" max="6" value="${state.restDays}" aria-label="Días libres por semana"> de 7</label></div>
        <p class="hint">${g.met ? 'Hoy ya has cumplido.' : `Te faltan ${plural(state.goal - g.today, 'minuto', 'minutos')} para la meta de hoy (+10 monedas).`} ${state.restDays ? `${free} esta semana sin perder la racha.` : 'Sin días libres, un día sin cumplir rompe la racha.'}</p></div>
      <div class="totals"><div>Hoy<b>${hours(sum(now, 1))}</b></div><div>Esta semana<b>${hours(sum(monday, 7))}</b></div><div>${month.toLocaleDateString('es', { month: 'long' }).replace(/^./, (c) => c.toUpperCase())}<b>${hours(sum(new Date(y, m, 1), days))}</b></div></div>
      <div class="calhead"><button class="plain" data-month="-1">Anterior</button><h2>${month.toLocaleDateString('es', { month: 'long', year: 'numeric' })}</h2><button class="plain" data-month="1"${y === now.getFullYear() && m === now.getMonth() ? ' disabled style="visibility:hidden"' : ''}>Siguiente</button></div>
      <div class="cal">${['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map((d) => `<span>${d}</span>`).join('')}${'<div></div>'.repeat(lead)}${cells}</div>${detail}
      ${Object.keys(H).length ? '' : '<p class="hint" style="margin-top:14px">Cada día que estudies aparecerá aquí una bola de pelo. Cuanto más estudies, más grande.</p>'}
      <p class="hint legend"><i></i>Meta cumplida<i class="no"></i>Sin llegar a la meta<i class="dotx"></i>Examen</p>`;
  },
  tienda() {
    const chips = `<div class="chips" role="group" aria-label="Secciones de la tienda">${Object.entries(KINDS).map(([k, t]) => `<button data-kind="${k}" aria-pressed="${k === kind}">${t}</button>`).join('')}</div>`;
    const coin = (n) => `<span class="coin s"></span>${n}`;
    if (kind === 'sets') return chips + `<p class="hint">Fondo, pelo, cara y dos complementos a juego, un 15 % más baratos que por separado. Si ya tienes algo, solo pagas el resto.</p>
      <div class="sets">${data.sets.map((x) => {
        const on = wearsSet(x), price = state.setPrices[x.id];
        return `<button class="item set-card${on ? ' worn' : ''}${trying === x ? ' trying' : ''}" data-setid="${x.id}" aria-pressed="${on}"><div class="mini">${drawScene(outfit(x).bg, true)}${drawFlufli({ worn: outfit(x) })}</div><span>${x.name}</span><small>${on ? 'Puesto' : price ? coin(price) : 'Poner'}</small></button>`;
      }).join('')}</div>
      <h2>¿Tienes un código?</h2>
      <form id="codeForm"><input type="text" name="code" placeholder="Escríbelo aquí" aria-label="Código de regalo" autocomplete="off" spellcheck="false" required><button class="plain">Canjear</button></form>`;
    const tip = { bg: `El fondo se ve en esta ventana. Mientras estudias, ${esc(state.name)} sale sin fondo.`, mueble: `Arrástralos por la habitación para colocarlos. Caben ${data.maxDecor}; haz clic aquí en uno para recogerlo.`, look: 'Las gafas y los gorros se pueden combinar con cualquier cara, también con tu foto.', mini: `Una mascota pequeña que acompaña a ${esc(state.name)} a todas partes, también mientras estudias.` }[kind];
    return chips + (tip ? `<p class="hint">${tip}</p>` : '') + `<div class="shop">${data.items.filter((i) => i.slot === kind).map((i) => {
      const worn = kind === 'mueble' ? state.decor.some((d) => d.id === i.id) : state.worn[kind] === i.id;
      const small = worn ? (kind === 'mueble' ? 'Colocado' : 'Puesto') : i.prize && !owns(i.id) ? 'Premio de logro' : i.event && !owns(i.id) ? i.event : i.id === 'foto' && !state.face ? 'Elegir foto' : i.price === 0 ? 'Gratis' : owns(i.id) ? 'Poner' : coin(i.price);
      return `<button class="item k-${kind}${worn ? ' worn' : ''}${trying && trying.id === i.id ? ' trying' : ''}" data-item="${i.id}" aria-pressed="${worn}">${drawItem(i, state.face)}<span>${i.name}</span><small>${small}</small></button>`;
    }).join('')}</div>`;
  },
  logros() {
    const list = state.prog.achievements, got = list.filter((a) => a.date).length;
    const b = state.prog.bond;
    return `<div class="bond"><svg viewBox="-24 -20 48 40" aria-hidden="true">${heart('#f0567a')}</svg><div><strong>Amistad con ${esc(state.name)}: nivel ${b.level}</strong>
        <div class="track"><b style="width:${b.max ? 100 : (b.points / b.next) * 100}%"></b></div><small>${b.max ? 'Has llegado al máximo.' : `${b.points} de ${b.next} para el nivel ${b.level + 1}.`} En los descansos puedes acariciarle, darle de comer y jugar con la pelota.${b.ballBest ? ` Récord: ${plural(b.ballBest, 'toque', 'toques')}.` : ''}</small></div></div>
      <h2>${got} de ${list.length} conseguidos</h2><p class="hint">Algunos dan monedas y otros, cosas que no se venden en la tienda. Los secretos no dicen qué hay que hacer.</p>` + list.map((a) => {
      if (a.secret && !a.date) return '<div class="ach secret"><div class="prize"><span>?</span></div><div><strong>Logro secreto</strong><p>Lo descubrirás cuando lo consigas</p></div><span class="won"></span></div>';
      const it = a.item && itemById(a.item), pct = (a.now / a.goal) * 100, big = a.unit === 'min';
      const n = (x) => (big ? hours(x * 60000) : x);
      return `<div class="ach${a.date ? ' got' : ''}"><div class="prize">${it ? drawItem(it, null) : `<span class="coin big">${a.coins}</span>`}</div>
        <div><strong>${a.name}</strong><p>${a.text}</p>${a.date ? `<small>Conseguido el ${new Date(a.date + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'long' })}</small>` : `<div class="track"><b style="width:${pct}%"></b></div><small>${n(a.now)} de ${n(a.goal)}${big ? '' : ' ' + (a.goal === 1 ? a.unit.replace(/s$/, '') : a.unit)}</small>`}</div>
        <span class="won">${it ? it.name : plural(a.coins, 'moneda', 'monedas')}</span></div>`;
    }).join('');
  },
  juntos() {
    if (!state.room) return `<h2>Estudiad a la vez, cada uno en su casa</h2>
      <p>Verás su mascota al lado de la tuya con su cuenta atrás, podréis mandaros ánimos y compartir una meta semanal.</p>
      <div class="pair"><div><h3>Empezar</h3><p class="hint">Crea un código y pásaselo a la otra persona.</p><button class="go" data-room="create">Crear código</button></div>
      <form id="joinForm"><h3>Ya tengo un código</h3><label class="f">Código<input type="text" name="code" placeholder="FLUFLI-…" autocomplete="off" spellcheck="false" required></label><button class="plain">Conectar</button></form></div>
      <p class="hint">¿Ya usas Juntos en otro aparato tuyo? En ese, abre Juntos, copia el código de «Mi otro aparato» y pégalo aquí.</p>
      <p class="hint">Se comparte el nombre y el aspecto de tu mascota, en qué bloque estás y tus minutos de la semana. Va cifrado: solo lo puede leer quien tenga el código.</p>`;
    const f = link.friend, g = state.prog;
    const net = link.connected ? '' : '<p class="hint warn">Sin conexión ahora mismo. Se vuelve a intentar solo.</p>';
    const code = `<div class="code"><span>${state.roomCode}</span><button class="plain" data-room="copy">Copiar</button></div>`;
    const end = `<h2>Conexión</h2>${f ? `<div class="set"><span>Código</span>${code}</div>
      <div class="set"><span>Ver su mascota</span><div class="row">${toggle('showFriend', state.showFriend, 'Junto a la mía mientras estudio')}</div></div>
      <div class="set"><span>Mi foto</span><div class="row">${toggle('sharePhoto', state.sharePhoto, 'Que se vea en mi mascota')}</div><p class="hint">Si no la compartes, se verá la cara clásica.</p></div>` : ''}
      <div class="set"><span>Mi otro aparato</span>${state.twin ? '<p class="twin">Conectado. Tus horas de la semana se suman.</p>' : `<div class="code mine"><span>${state.myCode}</span><button class="plain" data-room="copymine">Copiar</button></div>
        <form id="joinForm"><label class="f">O pega aquí el del otro<input type="text" name="code" placeholder="FLUFLI-…" autocomplete="off" spellcheck="false" required></label><button class="plain">Unir</button></form>`}
        <p class="hint">${state.twin ? 'Las monedas y la tienda van aparte en cada aparato.' : 'Solo para ti: sirve para usar Juntos a la vez en tu ordenador y en tu móvil o tableta. No se lo pases a nadie.'}</p></div>
      <div class="set"><span>Desconectar</span><div class="row"><button class="plain" data-room="leave">Dejar de estudiar juntos</button></div></div>`;
    if (!f) return `<h2>Pásale este código</h2>${code}<p>En su Flufli tiene que ir a Juntos, pegarlo en «Ya tengo un código» y pulsar Conectar.</p>${net}<p class="hint">Quien tenga este código puede ver tu mascota y tus minutos. No lo publiques.</p>${end}`;
    const name = esc(f.name), theirs = f.week.key === g.weekKey ? f.week.min : 0, sum = g.week + theirs, pc = (x) => Math.min(100, (x / state.joint.min) * 100);
    const mood = f.phase === 'rest' || !f.online ? 'sleep' : 'ok';
    const seen = () => { const d = new Date(f.ts), t = d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }); return key(d) === key(new Date()) ? `hoy a las ${t}` : `el ${d.toLocaleDateString('es', { day: 'numeric', month: 'long' })}`; };
    const busy = f.online && ['study', 'studyDone', 'rest', 'restDone'].includes(f.phase);
    const ask = session || busy ? '' : link.waiting ? '<button class="plain" data-room="uninvite">Cancelar la invitación</button>' : `<button class="go" data-room="invite"${f.invites && link.connected ? '' : ' disabled'}>¿Estudiamos?</button>`;
    const says = link.waiting ? 'esperando a que acepte. Empezaréis a la vez' : !f.online ? `Última vez ${seen()}` : f.paused ? 'En pausa' : { study: `Estudiando, quedan ${ends(f)}`, rest: `Descansando, quedan ${ends(f)}`, studyDone: 'A punto de descansar', restDone: 'A punto de volver', finished: 'Ha terminado un programa', idle: 'Tiene la app abierta' }[f.phase];
    return `<div class="duo">${drawScene(state.worn.bg, true)}<figure>${drawFlufli({ face: state.face, worn: state.worn, uid: 'yo' })}<figcaption>${esc(state.name)}</figcaption></figure><figure class="${f.online ? '' : 'away'}">${drawFlufli({ face: f.face, worn: f.worn, mood, uid: 'el' })}<figcaption>${name}</figcaption></figure></div>
      <p class="says">${name}: ${says}</p>${net}
      <div class="row">${ask}${f.canJoin ? `<button class="go" data-room="with">Unirme a su bloque</button>` : ''}${session && f.canSync ? '<button class="go" data-room="sync">Sincronizar los tiempos</button>' : ''}<button class="plain" data-room="cheer"${f.online && link.connected ? '' : ' disabled'}>Mandar ánimos</button><button class="plain" data-room="note"${f.notes ? '' : ' disabled'}>Escribir una nota</button>${f.level >= 7 ? '<button class="plain" data-room="visit">Ver su habitación</button>' : ''}${f.level >= 9 ? `<button class="plain" data-room="drop"${f.canVisit ? '' : ' disabled'}>Ir de visita</button>` : ''}</div>
      ${session && f.canSync ? `<p class="hint">Vais descuadrados. Al sincronizar, tú pasas al bloque y a la cuenta atrás de ${name}. No pierdes minutos ni monedas.</p>` : ''}
      ${f.invites || session || busy ? '' : `<p class="hint">Para empezar a la vez, ${name} tiene que actualizar su Flufli.</p>`}
      ${f.notes ? '' : `<p class="hint">Para mandar notas, ${name} tiene que actualizar su Flufli.</p>`}
      ${notesPanel(name)}
      ${f.level >= 9 ? shelf(name) : ''}
      ${g.challenge ? challengeCard(g.challenge, name) : ''}
      <h2>Meta de esta semana</h2>
      <div class="joint"><b style="width:${pc(g.week)}%"></b><b class="you" style="width:${Math.min(100 - pc(g.week), pc(theirs))}%"></b></div>
      <p><strong>${hours(sum * 60000)}</strong> de ${hours(state.joint.min * 60000)}. ${esc(state.name)} lleva ${hours(g.week * 60000)} y ${name}, ${hours(theirs * 60000)}.</p>
      <label class="inline">Meta entre los dos <input type="number" id="jointH" min="1" max="100" value="${Math.round(state.joint.min / 60)}"> horas</label>
      <p class="hint">Al llegar, 50 monedas para cada uno. Si uno cambia la meta, cambia para los dos.</p>${end}`;
  },
  ajustes() {
    const seg = (k, opts) => `<div class="seg">${opts.map(([v, t]) => `<button data-set="${k}" data-v="${v}" aria-pressed="${String(state[k]) === String(v)}">${t}</button>`).join('')}</div>`;
    const bell = (k) => `<div class="row"><select data-bell="${k}" aria-label="${k === 'bellStudy' ? 'Timbre al acabar el estudio' : 'Timbre al acabar el descanso'}">${[...data.bells, ...(state.customSound ? ['propio'] : [])].map((b) =>
      `<option value="${b}"${state[k] === b ? ' selected' : ''}>${b === 'propio' ? esc(state.customSound) : BELL_NAMES[b]}</option>`).join('')}</select><button class="plain" data-play="${k}">Escuchar</button></div>`;
    const hhmm = (t) => new Date(t).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
    return `<h2>Tu mascota</h2>
      <div class="set"><span>Nombre</span><input type="text" id="petName" maxlength="18" value="${esc(state.name)}" aria-label="Nombre de la mascota"></div>
      <div class="set"><span>Foto en la cara</span><div class="row"><button class="plain" data-pick="photo">${state.face ? 'Cambiar foto' : 'Elegir foto'}</button>${state.face ? '<button class="plain" data-face="none">Quitar foto</button>' : ''}</div><p class="hint">Hay más caras en la tienda, algunas gratis.</p></div>
      ${data.mobile ? '' : `<div class="set"><span>Tamaño</span><div class="row size"><input type="range" id="petSize" min="0.4" max="2.5" step="0.05" value="${state.petSize}" aria-label="Tamaño de la mascota flotante"><output>${Math.round(state.petSize * 100)} %</output><button class="plain" data-set="petSize" data-v="1"${state.petSize === 1 ? ' disabled' : ''}>Normal</button></div><p class="hint">También puedes tirar de la esquina que sale al pasar el ratón por la mascota flotante, o usar Ctrl y la rueda encima de ella.</p></div>`}
      <div class="set"><span>Mientras estudias</span><div class="row">${toggle('lively', state.lively, 'Que haga algún gesto de vez en cuando')}</div><p class="hint">Lee, mira alrededor o se estira cada pocos minutos, sin ruido. Si lo quitas, solo se mueve cuando le tocas.</p></div>
      ${data.mobile ? '' : `<div class="set"><span>Posición</span><div class="row"><button class="plain" data-reset>Volver a la esquina</button></div><p class="hint">Se queda donde la sueltes. Por defecto, abajo a la izquierda.</p></div>`}
      ${data.mobile ? '' : `<h2>Atajo de teclado</h2>
      <div class="set"><span>Pausar o seguir</span><div class="row"><select data-shortcut aria-label="Atajo de teclado">${data.shortcuts.map((k) => `<option value="${k}"${state.shortcut === k ? ' selected' : ''}>${k ? k.replace('Control', 'Ctrl').replaceAll('+', ' + ') : 'Ninguno'}</option>`).join('')}</select></div><p class="hint${state.shortcutOk ? '' : ' warn'}">${state.shortcutOk ? 'Funciona desde cualquier programa mientras hay una sesión en marcha. Si ha sonado el timbre, pasa al siguiente bloque.' : 'Otro programa ya usa esas teclas. Elige otras.'}</p></div>`}
      <h2>Timbre</h2>
      <div class="set"><span>Al acabar el estudio</span>${bell('bellStudy')}</div>
      <div class="set"><span>Al acabar el descanso</span>${bell('bellRest')}</div>
      <div class="set"><span>Tu sonido</span><div class="row"><button class="plain" data-pick="sound">${state.customSound ? 'Cambiar archivo' : 'Elegir archivo'}</button></div><p class="hint">Un audio de hasta 20 MB. Al añadirlo aparece en las dos listas de arriba.</p></div>
      <div class="set"><span>Volumen</span><input type="range" id="volume" min="0" max="1" step="0.05" value="${state.volume}" aria-label="Volumen"></div>
      ${data.mobile ? mobileSettings() : ''}
      <h2>Sonido de ambiente</h2>
      <div class="set"><span>Mientras estudias</span><div class="row"><select data-ambient aria-label="Sonido de ambiente">${Object.entries(AMBIENTS).map(([k, t]) => `<option value="${k}"${state.ambient === k ? ' selected' : ''}>${t}</option>`).join('')}</select><button class="plain" data-hear${state.ambient === 'no' ? ' disabled' : ''}>${hearing ? 'Parar' : 'Escuchar'}</button></div><p class="hint">Se para solo en los descansos y en las pausas.</p></div>
      <div class="set"><span>Volumen</span><input type="range" id="ambVol" min="0.05" max="1" step="0.05" value="${state.ambientVolume}" aria-label="Volumen del ambiente"></div>
      <h2>Aspecto</h2>
      <div class="set"><span>Tema</span><div class="row">${seg('theme', [['pastel', 'Pastel'], ['oscuro', 'Oscuro'], ['auto', 'Según la hora']])}</div>${state.theme === 'auto' ? `<p class="hint">Hoy se pone oscuro a las ${hhmm(state.sunset)} y vuelve a pastel al amanecer.</p>` : ''}</div>
      <h2>Tus datos</h2>
      <div class="set"><span>Copia</span><div class="row"><button class="plain" data-backup="save"${session ? ' disabled' : ''}>Guardar copia</button><button class="plain" data-backup="load"${session ? ' disabled' : ''}>Recuperar copia</button></div><p class="hint">Sirve para pasar a otro ordenador tus monedas, horas, asignaturas, notas y mascota. Guárdala en un sitio privado: incluye tu foto y el código de Juntos. ${data.mobile ? '' : 'Además, cada día se guarda una copia automática en este ordenador.'}</p></div>
      <h2>Versión</h2>
      <div class="set"><span>${esc(data.version)}</span><div class="row"><button class="plain" data-check${update && ['checking', 'downloading', 'ready'].includes(update.state) ? ' disabled' : ''}>Buscar actualizaciones</button></div><p class="hint">${updateText()}</p></div>`;
  },
};
/** Plan de un examen: horas que se le quieren dedicar y lo que toca hoy. */
function examPlan(e, x) {
  const subs = state.subjects.filter((y) => !y.hidden), p = e.goal;
  if (!x) return `<div class="plan">${subs.length ? `<label class="inline">Asignatura <select data-examsub="${e.id}"><option value="">Elige una</option>${subs.map((y) => `<option value="${y.id}">${esc(y.name)}</option>`).join('')}</select></label><p class="hint">Con una asignatura puedes hacer un plan de estudio.</p>` : '<p class="hint">Añade antes la asignatura en su pestaña y podrás hacer un plan de estudio.</p>'}</div>`;
  const field = `<label class="inline">${p ? 'Plan de' : 'Quiero dedicarle'} <input type="number" data-plan="${e.id}" min="0" max="500" step="1" inputmode="numeric" placeholder="0" value="${p ? Math.round(p.min / 6) / 10 : ''}" aria-label="Horas para ${esc(e.title)}"> horas</label>`;
  if (!p) return `<div class="plan">${field}<p class="hint">Flufli reparte esas horas entre los días que quedan.</p></div>`;
  const says = p.done >= p.min ? '¡Plan completo!' : p.left ? `Hoy ${p.did ? 'te faltan' : 'tocan'} ${hours(p.left * 60000)}` : 'Por hoy, cumplido';
  return `<div class="plan">${field}<div class="track"><b style="width:${Math.min(100, (p.done / p.min) * 100)}%;background:${tone(x)}"></b></div><small><b>${says}</b>. Llevas ${hours(p.done * 60000)} de ${hours(p.min * 60000)}.${p.today > 360 ? ' Es mucho para un día: baja las horas o empieza ya.' : ''}</small></div>`;
}
/** Lo que toca hoy, en Programas. */
function todayPlan() {
  const list = state.upcoming.filter((e) => e.goal && e.goal.today);
  if (!list.length) return '';
  return `<div class="today-plan"><h3>Hoy, para tus exámenes</h3>${list.slice(0, 4).map((e) => { const x = state.subjects.find((y) => y.id === e.subjectId), p = e.goal; return `<button data-subject="${x.id}" aria-pressed="${state.subjectId === x.id}"${session ? ' disabled' : ''} style="--c:${tone(x)}"><i class="c" style="background:${tone(x)}"></i><span>${esc(x.name)}<small>${esc(e.title)}, ${e.days === 1 ? 'mañana' : `en ${e.days} días`}</small></span><b>${p.left ? hours(p.left * 60000) : 'Hecho'}</b></button>`; }).join('')}</div>`;
}
/** Reto de la semana, el mismo para los dos. */
function challengeCard(c, name) {
  const n = (x) => (c.unit === 'min' ? hours(x * 60000) : c.goal === 1 ? x : `${x} de ${c.goal}`), bar = (x) => `<div class="track"><b style="width:${Math.min(100, (x / c.goal) * 100)}%"></b></div>`;
  const rows = c.how === 'each'
    ? [[state.name, c.me], [link.friend.name, c.them]].map(([who, x]) => `<div class="who2"><span>${esc(who)}</span>${bar(x)}<b>${n(Math.min(x, c.unit === 'min' ? x : c.goal))}</b></div>`).join('')
    : `<div class="who2"><span>Juntos</span>${bar(c.total)}<b>${n(c.total)}</b></div>`;
  return `<h2>Reto de la semana</h2><div class="challenge${c.done ? ' won' : ''}"><strong>${c.text}</strong><p class="hint">${c.hint}</p>${rows}
    <p>${c.done ? `¡Conseguido! ${c.coins} monedas para cada uno.` : c.ready ? `${c.coins} monedas para cada uno. ${c.left === 1 ? 'Acaba hoy.' : `Quedan ${c.left} días.`}` : `Para jugarlo, ${name} tiene que actualizar su Flufli.`}</p></div>`;
}
/** Los detalles que ha ido dejando la otra mascota. */
function shelf(name) {
  const all = Object.keys(data.souvenirs), got = all.filter((k) => state.souvenirs[k]).length;
  return `<h2>Detalles de sus visitas</h2><div class="shelf">${all.map((k) => { const n = state.souvenirs[k] || 0; return `<div class="${n ? '' : 'no'}" title="${n ? data.souvenirs[k] : 'Todavía no lo tienes'}">${SOUVENIR_ART[k]}${n > 1 ? `<b>${n}</b>` : ''}</div>`; }).join('')}</div>
    <p class="hint">${got ? `Tienes ${got} de ${all.length}.` : `Cuando la mascota de ${name} venga a verte, te dejará uno.`} Puedes ir de visita cada 20 minutos. Si está estudiando, te verá en su descanso.</p>`;
}
function dayDetail(k) {
  const ms = state.history[k] || 0, per = state.subjects.map((x) => [x, (state.bySubject[x.id] || {})[k] || 0]).filter(([, v]) => v >= 60000).sort((a, b) => b[1] - a[1]);
  const rest = ms - per.reduce((n, [, v]) => n + v, 0), exams = state.exams.filter((e) => e.date === k);
  return `<div class="detail"><strong>${new Date(k + 'T12:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</strong>${exams.map((e) => `<p>Examen: ${esc(e.title)}${e.time ? `, ${e.time}` : ''}</p>`).join('')}
    <p>${ms >= 60000 ? `${hours(ms)} de estudio` : 'Sin estudio'}${per.length ? ': ' + per.map(([x, v]) => `<i class="c" style="background:${tone(x)}"></i>${esc(x.name)} ${hours(v)}`).join(', ') + (rest >= 60000 ? `, sin asignatura ${hours(rest)}` : '') : ''}</p></div>`;
}
/* Importar calendario */
function showIcs(events) {
  if (events === 'url') return toast('Ese enlace no vale. Tiene que empezar por https:// y ser el del calendario en formato iCal.');
  if (events === 'net') return toast('No se ha podido leer ese enlace. Comprueba que es el correcto y que tienes conexión.');
  if (!events) return toast('Eso no es un calendario .ics. Expórtalo otra vez desde tu calendario.');
  if (!events.length) return toast('Ese calendario no tiene eventos a partir de hoy.');
  found = events;
  const n = events.filter((e) => e.exam).length;
  $('icsInfo').textContent = n ? `He marcado ${plural(n, 'evento que parece un examen', 'eventos que parecen exámenes')}. Revisa la lista.` : 'Ningún evento suena a examen. Marca los que lo sean.';
  $('icsList').innerHTML = events.map((e, i) => [e, i]).sort((a, b) => b[0].exam - a[0].exam).map(([e, i]) => `<label class="ev"><input type="checkbox" value="${i}"${e.exam ? ' checked' : ''}><span><b>${esc(e.title)}</b><small>${new Date(e.date + 'T12:00').toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'long' })}${e.time ? `, ${e.time}` : ''}</small></span></label>`).join('');
  $('ics').showModal();
}
$('icsNo').onclick = () => $('ics').close();
$('icsOk').onclick = async () => {
  const list = [...$('icsList').querySelectorAll('input:checked')].map((c) => found[Number(c.value)]);
  if (!list.length) return toast('Marca al menos un examen');
  const n = await flufli.study('import', list);
  $('ics').close();
  toast(n ? `${plural(n, 'examen añadido', 'exámenes añadidos')}` : 'Ya los tenías. Si alguno cambió de fecha, está actualizado.');
};
function notesPanel(name) {
  const unread = mail.in.filter((n) => !n.read), read = mail.in.filter((n) => n.read).reverse(), sent = mail.out.slice(-3).reverse();
  if (!mail.in.length && !mail.out.length) return '';
  const wait = unread.length ? `<button class="mail" data-mail="${unread[0].ts}"${mail.canOpen ? '' : ' disabled'}>${unread[0].gift ? PRESENT : ENVELOPE}<span><b>${unread.length === 1 ? `${esc(unread[0].from)} te ha dejado ${unread[0].gift ? 'un regalo' : 'una nota'}` : `Tienes ${unread.length} notas sin abrir`}</b><small>${mail.canOpen ? `Haz clic para abrir${unread[0].gift ? 'lo' : 'la'}` : `Podrás abrir${unread[0].gift ? 'lo' : 'la'} en el descanso`}</small></span></button>` : '';
  const old = read.length ? `<div class="notes">${read.map((n) => `<button data-mail="${n.ts}" aria-label="Nota de ${esc(n.from)}">${noteHTML(n, 104)}</button>`).join('')}</div>` : '';
  const mine = sent.length ? `<p class="hint">Tus últimas notas: ${sent.map((n) => ({ sent: 'pendiente de entregar', got: 'entregada, sin abrir', read: n.heart ? 'le ha encantado' : 'abierta' }[n.status])).join('; ')}.</p>` : '';
  return `<h2>Notas</h2>${wait}${old}${mine}`;
}
async function readNote(ts) {
  const n = await flufli.openNote(ts);
  if (!n) return toast('Podrás abrirla en el descanso');
  $('rdFrom').textContent = `Nota de ${n.from}`;
  $('rdWhen').textContent = new Date(n.ts).toLocaleString('es', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  $('rdNote').innerHTML = noteHTML(n, 360);
  $('rdWear').hidden = !n.giftView;
  const can = !!(link.friend && link.friend.notes);
  $('rdHeart').setAttribute('aria-pressed', !!n.heart);
  $('rdHeart').innerHTML = `<svg viewBox="-24 -20 48 40" aria-hidden="true">${heart('currentColor')}</svg>${n.heart ? 'Te ha encantado' : 'Me encanta'}`;
  $('rdQuick').innerHTML = data.replies.map((t) => `<button data-say="${esc(t)}">${esc(t)}</button>`).join('');
  $('reader').querySelector('.reply').hidden = !can;
  $('reader').dataset.ts = ts;
  if (!$('reader').open) $('reader').showModal();
}
const toggle = (k, on, text) => `<label class="check"><input type="checkbox" data-check-set="${k}"${on ? ' checked' : ''}> ${text}</label>`;
const clock = (t) => { const s = Math.max(0, Math.ceil((t - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const ends = (f) => `<span data-ends="${f.endsAt}"></span>`;
const tickEnds = () => { for (const e of document.querySelectorAll('[data-ends]')) e.textContent = clock(Number(e.dataset.ends)); };
setInterval(tickEnds, 1000);
/** Copia pequeña de la foto para compartirla. */
const shrink = (face) => new Promise((done) => {
  const img = new Image();
  img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 160; c.getContext('2d').drawImage(img, 0, 0, 160, 160); done(c.toDataURL('image/webp', 0.8)); };
  img.onerror = () => done(null);
  img.src = face;
});
function updateText() {
  if (!update) return 'Las actualizaciones funcionan en la app instalada.';
  return {
    checking: 'Buscando una versión nueva.',
    latest: 'Tienes la última versión.',
    downloading: `Descargando la versión ${esc(update.version)}${update.percent ? `: ${update.percent} %` : ''}`,
    ready: `La versión ${esc(update.version)} está lista. ${data.mobile ? 'Se instala sola al salir de la app, si no estás estudiando.' : 'Se instala al cerrar la app.'}`,
    error: `No se pudo buscar o descargar la actualización. Vuelve a intentarlo en un rato.${data.mobile ? ' Si sigue igual, <a href="https://github.com/mmmmmmmarcos/flufli-pomodoro/releases" target="_blank">descárgala a mano</a>: es la que pone «Android».' : ''}`,
  }[update.state];
}
function render(force) {
  room();
  const ready = update && update.state === 'ready' && !session;
  $('update').hidden = !ready;
  if (ready) $('update').firstElementChild.textContent = `La versión ${update.version} está lista`;
  $('tabs').innerHTML = Object.entries(TABS).map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${t}${k === 'juntos' && mail.in.some((n) => !n.read) ? '<i class="new" title="Tienes una nota"></i>' : ''}</button>`).join('');
  const html = views[tab]();
  // No redibuja el panel mientras escribes en él.
  const typing = held || $('panel').contains(document.activeElement) && document.activeElement.matches('input[type=text], input[type=number], input[type=range], input[type=date], input[type=time], select, textarea');
  if (force || (html !== $('panel').dataset.html && !typing)) {
    const active = document.activeElement, sel = active && $('panel').contains(active) &&
      ['tab', 'item', 'kind', 'setid', 'prog', 'set', 'bell', 'play', 'month', 'num', 'room', 'mail', 'subject', 'calview', 'day', 'task', 'week', 'checkSet', 'deck'].map((a) => active.dataset[a] && `[data-${a.replace(/[A-Z]/, (c) => '-' + c.toLowerCase())}="${CSS.escape(active.dataset[a])}"]${active.dataset.v ? `[data-v="${active.dataset.v}"]` : ''}`).find(Boolean);
    $('panel').innerHTML = html;
    $('panel').dataset.html = html;
    if (sel) $('panel').querySelector(sel)?.focus();
  }
  tickEnds();
}
$('tabs').addEventListener('click', (e) => {
  const t = e.target.dataset.tab;
  if (!t) return;
  if (hearing) hear(false);
  tab = t; trying = null; month = new Date();
  render(true);
  $('panel').scrollTop = 0;
  $('tabs').querySelector('[aria-selected=true]').focus();
});
$('tabs').addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key], ks = Object.keys(TABS);
  if (step) $('tabs').querySelector(`[data-tab="${ks[(ks.indexOf(tab) + step + ks.length) % ks.length]}"]`).click();
});

$('panel').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.prog) flufli.set({ programId: d.prog });
  else if ('subject' in d) flufli.set({ subjectId: d.subject || null });
  else if (d.calview) { tab = 'calendario'; cal = d.calview; weekBack = 0; render(true); $('panel').scrollTop = 0; }
  else if (d.week) { weekBack = Math.max(0, weekBack + Number(d.week)); render(true); }
  else if (d.day) { picked = picked === d.day ? null : d.day; render(true); }
  else if ('deck' in d) { deck = d.deck || null; render(true); }
  else if ('quiz' in d) startQuiz();
  else if (d.delcard) flufli.study('removeCard', d.delcard);
  else if ('sendcards' in d) flufli.sendCards(deck).then((r) => toast({ ok: `Preguntas enviadas a ${link.friend.name}`, later: 'Se enviarán cuando haya conexión', full: 'Espera a que reciba tus otras notas' }[r] || 'No se han podido enviar'));
  else if (d.deltask) flufli.study('removeTask', d.deltask);
  else if ('hear' in d) hear(!hearing);
  else if (d.backup) flufli.backup(d.backup).then((x) => { const t = { saved: 'Copia guardada', restored: 'Datos recuperados', bad: 'Ese archivo no es una copia de Flufli.', error: 'No se ha podido escribir el archivo. Prueba en otra carpeta.', busy: 'Termina la sesión antes de usar las copias.' }[x]; if (t) toast(t); });
  else if (d.delexam) flufli.study('removeExam', d.delexam);
  else if (d.delsubj) flufli.study('removeSubject', d.delsubj);
  else if ('icsagain' in d) { toast('Leyendo tu calendario'); flufli.study('fetchIcs', state.icsUrl).then(showIcs); }
  else if ('icsforget' in d) flufli.study('forgetUrl');
  else if (d.del) flufli.removeProgram(d.del);
  else if (d.month) { month = new Date(month.getFullYear(), month.getMonth() + Number(d.month), 1); render(true); }
  else if (d.item) {
    const it = itemById(d.item);
    if (it.id === 'foto' && !state.face) return pick('photo');
    if (it.slot === 'mueble' && !state.decor.some((x) => x.id === it.id) && state.decor.length >= data.maxDecor) return toast(`Ya hay ${data.maxDecor} muebles. Recoge alguno antes.`);
    if (owns(it.id)) { trying = null; flufli.wear(it.id); }
    else trying = trying && trying.id === it.id ? null : it;
    render();
  } else if (d.mail) readNote(Number(d.mail));
  else if (d.room) roomAction(d.room);
  else if (d.kind) {
    kind = d.kind; trying = null;
    render(true);
    $('panel').scrollTop = 0;
  } else if (d.setid) {
    const x = data.sets.find((y) => y.id === d.setid);
    if (x.items.every(owns)) { trying = null; flufli.useSet(x.id); }
    else trying = trying === x ? null : x;
    render();
  } else if (d.set) flufli.set({ [d.set]: d.set === 'petSize' ? Number(d.v) : d.v });
  else if (d.play) Sound.play(state[d.play], state.volume);
  else if ('check' in d) flufli.checkUpdate();
  else if (d.pick) pick(d.pick);
  else if (d.face) flufli.set({ face: null, faceSmall: null });
  else if ('reset' in d) { flufli.resetPet(); toast('Colocada abajo a la izquierda'); }
});
async function roomAction(what) {
  if (what === 'create') flufli.createRoom();
  if (what === 'copy') { flufli.copyCode(); toast('Código copiado'); }
  if (what === 'copymine') { flufli.copyCode(true); toast('Código copiado. Pégalo en tu otro aparato, en Juntos.'); }
  if (what === 'with') { Sound.stop(); flufli.startWith(); }
  if (what === 'cheer') toast((await flufli.cheer()) ? `Ánimos enviados a ${link.friend.name}` : 'Espera unos segundos antes de mandar más');
  if (what === 'invite') { Sound.stop(); toast((await flufli.invite(true)) ? `${link.friend.name} tiene 10 minutos para aceptar` : 'No se ha podido invitar. Comprueba la conexión.'); }
  if (what === 'sync') toast((await flufli.syncFriend()) ? `Ya vas a la par con ${link.friend.name}` : 'No se ha podido sincronizar');
  if (what === 'uninvite') flufli.invite(false);
  if (what === 'visit') visit();
  if (what === 'drop') { const r = await flufli.visitFriend(); toast(r.ok ? `Has ido a ver a ${link.friend.name} y le has dejado ${r.name}` : 'Ahora no se puede ir. Prueba en un rato.'); }
  if (what === 'note') Editor.open(link.friend.name);
  if (what === 'leave') $('leave').showModal();
}
$('rdWear').onclick = () => { flufli.wearGift(Number($('reader').dataset.ts)); $('reader').close(); toast(`${state.name} ya lo lleva puesto`); };
$('rdOk').onclick = () => $('reader').close();
$('rdHeart').onclick = async () => { const ts = Number($('reader').dataset.ts); if (await flufli.heartNote(ts)) { await readNote(ts); toast(`${link.friend.name} sabrá que te ha encantado`); } };
$('rdQuick').onclick = async (e) => {
  const text = e.target.dataset.say;
  if (!text) return;
  $('reader').close();
  const r = await flufli.sendNote({ text, paper: 1 });
  toast({ ok: 'Respuesta enviada', later: 'Se enviará cuando haya conexión', full: 'Espera a que reciba tus otras notas' }[r] || 'No se ha podido enviar');
};
$('rdWrite').onclick = () => { $('reader').close(); Editor.open(link.friend.name); };
$('rdDel').onclick = () => { flufli.deleteNote(Number($('reader').dataset.ts)); $('reader').close(); };
$('leaveNo').onclick = () => $('leave').close();
$('leaveYes').onclick = () => { $('leave').close(); flufli.leaveRoom(); };
$('exam').onclick = () => { cal = 'examenes'; $('tabs').querySelector('[data-tab=calendario]').click(); };
$('streak').onclick = () => $('tabs').querySelector('[data-tab=calendario]').click();
$('panel').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  document.activeElement.blur();
  if (e.target.id === 'examForm') { if (await flufli.study('addExam', f)) toast('Examen guardado'); else toast('Ese examen ya estaba o la fecha no es válida'); return; }
  if (e.target.id === 'codeForm') {
    const r = await flufli.redeem(f.code);
    if (r === null) return toast('Ese código no vale. Revisa que esté entero.');
    if (r === 'tenido') return toast('Ya tienes ese regalo');
    render(true);
    return toast(`¡Regalo conseguido! ${r.name} ya es tuyo. Haz clic en el conjunto para ponerlo. En Muebles tienes otra sorpresa.`);
  }
  if (e.target.id === 'cardForm') {
    if (await flufli.study('addCard', { ...f, subjectId: deck })) { render(true); $('cardForm').elements.q.focus(); } else toast(state.cards.length >= 500 ? 'Caben 500 preguntas. Borra alguna antes.' : 'Esa pregunta ya la tienes');
    return;
  }
  if (e.target.id === 'bulkForm') {
    const n = await flufli.study('addCards', { text: f.text, subjectId: deck });
    if (n) render(true);
    return toast(n ? `${plural(n, 'pregunta añadida', 'preguntas añadidas')}` : 'No he encontrado preguntas nuevas. Pon una por línea, con un signo igual antes de la respuesta.');
  }
  if (e.target.id === 'taskForm') { if (await flufli.study('addTask', f.text)) { render(true); $('taskForm').firstElementChild.focus(); } else toast('Ya tienes 12 tareas pendientes. Tacha alguna antes.'); return; }
  if (e.target.id === 'subjForm') { if (!(await flufli.study('addSubject', f.name))) toast('Puedes tener hasta 16 asignaturas'); render(true); return; }
  if (e.target.id === 'icsForm') { toast('Leyendo tu calendario'); return showIcs(await flufli.study('fetchIcs', f.url)); }
  if (e.target.id === 'joinForm') {
    if (!(await flufli.joinRoom(f.code))) toast('Ese código no es válido. Cópialo entero, desde FLUFLI hasta el final.');
    return;
  }
  flufli.addProgram(f);
  toast('Programa guardado y seleccionado');
});
$('panel').addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'petName') { if (t.value.trim()) flufli.set({ name: t.value }); else t.value = state.name; }
  if (t.id === 'volume') { flufli.set({ volume: Number(t.value) }); Sound.play(state.bellStudy, Number(t.value)); }
  if (t.id === 'goalH' || t.id === 'goalM') {
    const v = (Number($('goalH').value) || 0) * 60 + (Number($('goalM').value) || 0);
    if (v < 5) toast('La meta mínima son 5 minutos');
    flufli.set({ goal: Math.max(5, v) });
  }
  if (t.id === 'jointH') flufli.set({ joint: Math.max(1, Number(t.value) || 1) * 60 });
  if (t.dataset.subj) flufli.study('renameSubject', { id: t.dataset.subj, name: t.value });
  if (t.dataset.num) flufli.set({ [t.dataset.num]: Number(t.value) });
  if (t.dataset.checkSet) {
    const k = t.dataset.checkSet, on = t.checked;
    if (k === 'sharePhoto' && on && state.face) shrink(state.face).then((faceSmall) => flufli.set({ sharePhoto: true, faceSmall }));
    else flufli.set({ [k]: on });
  }
  if (t.dataset.plan) flufli.study('planExam', { id: t.dataset.plan, min: Math.round((Number(String(t.value).replace(',', '.')) || 0) * 60) });
  if (t.dataset.examsub && t.value) flufli.study('examSubject', { id: t.dataset.examsub, subject: t.value });
  if (t.dataset.task) flufli.study('toggleTask', t.dataset.task);
  if ('shortcut' in t.dataset) flufli.set({ shortcut: t.value });
  if ('ambient' in t.dataset) { flufli.set({ ambient: t.value }); hear(t.value !== 'no', t.value); }
  if (t.id === 'ambVol') { flufli.set({ ambientVolume: Number(t.value) }); if (hearing) Ambient.set(Ambient.playing(), Number(t.value)); }
  if (t.id === 'petSize') flufli.set({ petSize: Number(t.value) });
  if (t.dataset.bell) { flufli.set({ [t.dataset.bell]: t.value }); Sound.play(t.value, state.volume); }
});
$('panel').addEventListener('keydown', (e) => { if (e.target.id === 'petName' && e.key === 'Enter') e.target.blur(); });
$('panel').addEventListener('input', (e) => { if (e.target.id === 'petSize') { e.target.nextElementSibling.textContent = `${Math.round(e.target.value * 100)} %`; flufli.set({ petSize: Number(e.target.value) }); } });
$('panel').addEventListener('focusout', () => setTimeout(render));
// Con el botón del ratón pulsado no se redibuja: si no, el clic que viene justo después de escribir se pierde.
addEventListener('pointerdown', () => { held = true; }, true);
for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, (x) => { if (held && (e !== 'blur' || x.target === window)) { held = false; setTimeout(render); } }, true);

/* ---------- Archivos ---------- */
/** Prueba del sonido de ambiente en Ajustes; se calla sola a los 12 segundos. */
let hearTimer;
function hear(on, id = state.ambient) {
  clearTimeout(hearTimer);
  hearing = on;
  Ambient.set(on ? Ambient.resolve(id, state.worn.bg) : null, state.ambientVolume);
  if (on) hearTimer = setTimeout(() => hear(false), 12000);
  render();
}
function pick(kind) {
  const i = document.createElement('input');
  i.type = 'file';
  i.accept = kind === 'ics' ? '.ics,.ical,text/calendar' : kind === 'photo' ? 'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif' : 'audio/*';
  i.onchange = () => i.files[0] && ({ photo: openCrop, sound: loadSound, ics: loadIcs })[kind](i.files[0]);
  i.click();
}
async function loadIcs(file) {
  if (file.size > 8e6) return toast('Ese calendario es demasiado grande.');
  showIcs(await flufli.study('readIcs', await file.text()));
}
function loadSound(file) {
  if (file.size > 20 * 1024 * 1024) return toast('Ese audio pasa de 20 MB. Elige uno más corto.');
  const r = new FileReader();
  r.onload = () => {
    const test = new Audio(r.result);
    test.onerror = () => toast('No se puede reproducir ese archivo. Prueba con un MP3 o un WAV.');
    test.onloadedmetadata = async () => {
      if (await flufli.setSound(file.name, r.result)) {
        flufli.set({ bellStudy: 'propio' });
        toast('Sonido añadido. Ahora suena al acabar el estudio.');
      } else toast('No se pudo guardar el sonido. Prueba con un MP3 o un WAV.');
    };
  };
  r.readAsDataURL(file);
}

const crop = { img: null, x: 0, y: 0, zoom: 1 };
function openCrop(file) {
  const url = URL.createObjectURL(file), img = new Image();
  img.onerror = () => { URL.revokeObjectURL(url); toast('No se puede abrir esa imagen. Prueba con un JPG o un PNG.'); };
  img.onload = () => {
    URL.revokeObjectURL(url);
    Object.assign(crop, { img, x: 0, y: 0, zoom: 1 });
    $('cropZoom').value = 1;
    paintCrop();
    $('crop').showModal();
  };
  img.src = url;
}
function placeCrop(g, size) {
  const { img } = crop, k = (size / Math.min(img.width, img.height)) * crop.zoom, w = img.width * k, h = img.height * k, u = size / 400;
  const mx = (w - size) / 2 / u, my = (h - size) / 2 / u;
  crop.x = Math.min(mx, Math.max(-mx, crop.x));
  crop.y = Math.min(my, Math.max(-my, crop.y));
  g.drawImage(img, (size - w) / 2 + crop.x * u, (size - h) / 2 + crop.y * u, w, h);
}
function paintCrop() {
  const g = $('cropCanvas').getContext('2d');
  g.clearRect(0, 0, 400, 400);
  placeCrop(g, 400);
  g.fillStyle = 'rgba(43,35,57,.62)';
  g.beginPath(); g.rect(0, 0, 400, 400); g.moveTo(399, 200); g.arc(200, 200, 199, 0, 2 * Math.PI, true); g.fill();
}
$('cropZoom').oninput = (e) => { crop.zoom = Number(e.target.value); paintCrop(); };
let grab = null;
$('cropCanvas').onpointerdown = (e) => { e.target.setPointerCapture(e.pointerId); grab = e; };
$('cropCanvas').onpointermove = (e) => { if (grab && e.buttons & 1) { crop.x += (e.clientX - grab.clientX) * 1.25; crop.y += (e.clientY - grab.clientY) * 1.25; grab = e; paintCrop(); } };
$('cropCanvas').onwheel = (e) => { const z = $('cropZoom'); z.value = Number(z.value) - e.deltaY / 800; z.oninput({ target: z }); };
$('cropCancel').onclick = () => $('crop').close();
$('cropOk').onclick = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 400;
  placeCrop(c.getContext('2d'), 400);
  const face = c.toDataURL('image/webp', 0.9);
  shrink(face).then((faceSmall) => flufli.set({ face, faceSmall }));
  $('crop').close();
};

/* ---------- Arranque ---------- */
flufli.onState((s) => { state = s; if (data) { render(); reyes(); } });
flufli.onVisit(guest);
flufli.onSession((s) => { const swap = !s !== !session; session = s; if (s) $('rate').hidden = true; if (data) swap ? render() : room(); });
function notice(list) {
  if (list.length) toast(list.length > 3 ? `Tienes ${list.length} premios nuevos. Míralos en Logros.` : list.join('\n'));
}
flufli.onNotice(notice);
flufli.onFriend((f) => { link = f; if (data) { render(); invited(); } });
flufli.onRecap(recap);
flufli.onNotes((m) => { mail = m; if (data) render(); });
flufli.onCompose(() => { if (!link.friend) return; $('tabs').querySelector('[data-tab=juntos]').click(); Editor.open(link.friend.name); });
flufli.onUpdate((u) => { update = u; if (data) render(); });
$('update').lastElementChild.onclick = () => flufli.installUpdate();
flufli.onSummary((s) => {
  $('rate').hidden = !s.rate;
  if (s.minutes) toast(`${s.bonus ? '¡Programa completo! ' : ''}Has estudiado ${plural(s.minutes, 'minuto', 'minutos')} y ganado ${plural(s.earned, 'moneda', 'monedas')}`);
});
{ const t = location.hash.slice(1); if (Object.hasOwn(TABS, t)) tab = t; }
flufli.init().then((d) => { data = d; update = d.update; state = d.state; session = d.session; link = d.friend; mail = d.notes; render(true); notice(d.notices); invited(); flufli.ready(); reyes(); });
/** ¿Se puede descargar la ventana sin perder nada? Devuelve la pestaña para volver a ella, o null. */
function resting() {
  const half = document.querySelector('dialog[open]') || Editor.draft() || [...$('panel').querySelectorAll('form input, form textarea')].some((x) => x.value !== x.defaultValue);
  return half ? null : tab;
}
