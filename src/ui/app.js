const $ = (id) => document.getElementById(id);
const esc = clean;
let data, state, link = { linked: false }, mail = { in: [], out: [], canOpen: true }, update = null, session = null, tab = 'programas', trying = null, month = new Date(), drawn;
const TABS = { programas: 'Programas', calendario: 'Calendario', tienda: 'Tienda', logros: 'Logros', juntos: 'Juntos', ajustes: 'Ajustes' };
const KINDS = { sets: 'Conjuntos', bg: 'Fondos', look: 'Caras', fur: 'Pelo', head: 'Cabeza', eyes: 'Gafas', neck: 'Cuello', back: 'Espalda' };
let kind = 'sets';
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
  const worn = !trying ? state.worn : trying.items ? outfit(trying) : { ...state.worn, [trying.slot]: trying.id };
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
  const g = state.prog;
  $('streak').lastElementChild.textContent = g.streak;
  $('streak').setAttribute('aria-label', `Racha de ${plural(g.streak, 'día', 'días')}`);
  $('streak').classList.toggle('off', !g.met);
  $('today').firstElementChild.textContent = g.met ? `Meta de hoy cumplida: ${hours(g.today * 60000)}` : `Hoy ${g.today} de ${state.goal} min`;
  $('today').querySelector('b').style.width = `${Math.min(100, (g.today / state.goal) * 100)}%`;

  let status, actions;
  if (trying) {
    if (trying.prize) {
      status = `Se consigue con el logro «${g.achievements.find((a) => a.id === trying.prize).name}»`;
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
    status = `${p.name}: ${p.study} min de estudio y ${p.rest} de descanso`;
    actions = '<button class="go" data-do="start">Empezar a estudiar</button>';
  }
  $('status').textContent = status;
  if ($('actions').dataset.html !== actions) { $('actions').dataset.html = actions; $('actions').innerHTML = actions; }
}
$('actions').addEventListener('click', async (e) => {
  const what = e.target.dataset.do;
  if (what === 'untry') { trying = null; render(); }
  else if (what === 'buy') {
    const it = trying;
    trying = null;
    toast((await (it.items ? flufli.useSet : flufli.buy)(it.id)) ? `${it.name} ya es de ${state.name}` : 'No tienes monedas suficientes');
    render();
  } else if (what) { Sound.stop(); flufli[what](); }
});

/* ---------- Pestañas ---------- */
const views = {
  programas() {
    return `<div role="radiogroup" aria-label="Programa">${programs().map((p) => {
      const bar = Array.from({ length: p.blocks }, (_, i) => `<i style="flex:${p.study}"></i>${i < p.blocks - 1 ? `<i class="r" style="flex:${p.rest}"></i>` : ''}`).join('');
      return `<div class="progrow"><button class="prog" role="radio" aria-checked="${p.id === chosen().id}" data-prog="${esc(p.id)}">
        <strong>${esc(p.name)}</strong><span class="time">${hours(total(p) * 60000)}</span>
        <small>${plural(p.blocks, 'bloque', 'bloques')} de ${p.study} min, con ${p.rest} min de descanso</small>
        <small><span class="coin s"></span>${p.study * p.blocks} + ${Math.round(p.study * p.blocks * 0.2)} al completarlo</small>
        <span class="bar">${bar}</span></button>${p.id.startsWith('mio-') ? `<button class="x" style="bottom:auto;top:36px;right:190px" data-del="${esc(p.id)}" aria-label="Borrar ${esc(p.name)}">Borrar</button>` : ''}</div>`;
    }).join('')}</div>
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
    const now = new Date(), H = state.history, y = month.getFullYear(), m = month.getMonth();
    const sum = (from, days) => Array.from({ length: days }, (_, i) => H[key(new Date(from.getFullYear(), from.getMonth(), from.getDate() + i))] || 0).reduce((a, b) => a + b, 0);
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    const days = new Date(y, m + 1, 0).getDate(), lead = (new Date(y, m, 1).getDay() + 6) % 7;
    const cells = Array.from({ length: days }, (_, i) => {
      const d = new Date(y, m, i + 1), ms = H[key(d)] || 0, mins = Math.floor(ms / 60000);
      const met = state.goalDays[key(d)], r = mins ? 13 + 12 * Math.min(1, Math.sqrt(mins / 300)) : 0; // la bola de pelo crece hasta las 5 h
      const ball = r ? `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${fluff(32, 32, r, r, 18, 4)}" fill="var(${met ? '--pom' : '--pom2'})"/></svg>` : '';
      return `<div class="day${mins ? ' on' : ''}${met ? ' met' : ''}${key(d) === key(now) ? ' today' : ''}${d > now ? ' future' : ''}"${key(d) === key(now) ? ' aria-current="date"' : ''}>${ball}<em>${i + 1}</em>${mins ? `<small>${mins >= 60 ? `${Math.floor(mins / 60)} h${mins % 60 ? ' ' + (mins % 60) : ''}` : mins + ' min'}</small>` : ''}</div>`;
    }).join('');
    const g = state.prog, opt = (list, v, t) => list.map((x) => `<option value="${x}"${x === v ? ' selected' : ''}>${t(x)}</option>`).join('');
    const free = g.restLeft === 1 ? 'Te queda 1 día libre' : `Te quedan ${g.restLeft} días libres`;
    return `<div class="goal"><div><b>${plural(g.streak, 'día', 'días')}</b> de racha<small>Tu mejor racha: ${state.bestStreak}</small></div>
        <label>Meta diaria<select data-num="goal">${opt(data.goals, state.goal, (x) => hours(x * 60000))}</select></label>
        <label>Días libres por semana<select data-num="restDays">${opt([0, 1, 2, 3], state.restDays, String)}</select></label>
        <p class="hint">${g.met ? 'Hoy ya has cumplido.' : `Te faltan ${plural(state.goal - g.today, 'minuto', 'minutos')} para la meta de hoy (+10 monedas).`} ${state.restDays ? `${free} esta semana sin perder la racha.` : 'Sin días libres, un día sin cumplir rompe la racha.'}</p></div>
      <div class="totals"><div>Hoy<b>${hours(sum(now, 1))}</b></div><div>Esta semana<b>${hours(sum(monday, 7))}</b></div><div>${month.toLocaleDateString('es', { month: 'long' }).replace(/^./, (c) => c.toUpperCase())}<b>${hours(sum(new Date(y, m, 1), days))}</b></div></div>
      <div class="calhead"><button class="plain" data-month="-1">Anterior</button><h2>${month.toLocaleDateString('es', { month: 'long', year: 'numeric' })}</h2><button class="plain" data-month="1"${y === now.getFullYear() && m === now.getMonth() ? ' disabled style="visibility:hidden"' : ''}>Siguiente</button></div>
      <div class="cal">${['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map((d) => `<span>${d}</span>`).join('')}${'<div></div>'.repeat(lead)}${cells}</div>
      ${Object.keys(H).length ? '' : '<p class="hint" style="margin-top:14px">Cada día que estudies aparecerá aquí una bola de pelo. Cuanto más estudies, más grande.</p>'}
      <p class="hint legend"><i></i>Meta cumplida<i class="no"></i>Sin llegar a la meta</p>`;
  },
  tienda() {
    const chips = `<div class="chips" role="group" aria-label="Secciones de la tienda">${Object.entries(KINDS).map(([k, t]) => `<button data-kind="${k}" aria-pressed="${k === kind}">${t}</button>`).join('')}</div>`;
    const coin = (n) => `<span class="coin s"></span>${n}`;
    if (kind === 'sets') return chips + `<p class="hint">Fondo, pelo, cara y dos complementos a juego, un 15 % más baratos que por separado. Si ya tienes algo, solo pagas el resto.</p>
      <div class="sets">${data.sets.map((x) => {
        const on = wearsSet(x), price = state.setPrices[x.id];
        return `<button class="item set-card${on ? ' worn' : ''}${trying === x ? ' trying' : ''}" data-setid="${x.id}" aria-pressed="${on}"><div class="mini">${drawScene(outfit(x).bg, true)}${drawFlufli({ worn: outfit(x) })}</div><span>${x.name}</span><small>${on ? 'Puesto' : price ? coin(price) : 'Poner'}</small></button>`;
      }).join('')}</div>`;
    const tip = { bg: `El fondo se ve en esta ventana. Mientras estudias, ${esc(state.name)} sale sin fondo.`, look: 'Las gafas y los gorros se pueden combinar con cualquier cara, también con tu foto.' }[kind];
    return chips + (tip ? `<p class="hint">${tip}</p>` : '') + `<div class="shop">${data.items.filter((i) => i.slot === kind).map((i) => {
      const worn = state.worn[kind] === i.id;
      const small = worn ? 'Puesto' : i.prize && !owns(i.id) ? 'Premio de logro' : i.id === 'foto' && !state.face ? 'Elegir foto' : i.price === 0 ? 'Gratis' : owns(i.id) ? 'Poner' : coin(i.price);
      return `<button class="item k-${kind}${worn ? ' worn' : ''}${trying && trying.id === i.id ? ' trying' : ''}" data-item="${i.id}" aria-pressed="${worn}">${drawItem(i, state.face)}<span>${i.name}</span><small>${small}</small></button>`;
    }).join('')}</div>`;
  },
  logros() {
    const list = state.prog.achievements, got = list.filter((a) => a.date).length;
    const b = state.prog.bond;
    return `<div class="bond"><svg viewBox="-24 -20 48 40" aria-hidden="true">${heart('#f0567a')}</svg><div><strong>Amistad con ${esc(state.name)}: nivel ${b.level}</strong>
        <div class="track"><b style="width:${b.max ? 100 : (b.points / b.next) * 100}%"></b></div><small>${b.max ? 'Has llegado al máximo.' : `${b.points} de ${b.next} para el nivel ${b.level + 1}.`} En los descansos puedes acariciarle, darle de comer y jugar con la pelota.${b.ballBest ? ` Récord: ${plural(b.ballBest, 'toque', 'toques')}.` : ''}</small></div></div>
      <h2>${got} de ${list.length} conseguidos</h2><p class="hint">Algunos dan monedas y otros, cosas que no se venden en la tienda.</p>` + list.map((a) => {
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
      <p class="hint">Se comparte el nombre y el aspecto de tu mascota, en qué bloque estás y tus minutos de la semana. Va cifrado: solo lo puede leer quien tenga el código.</p>`;
    const f = link.friend, g = state.prog;
    const net = link.connected ? '' : '<p class="hint warn">Sin conexión ahora mismo. Se vuelve a intentar solo.</p>';
    const code = `<div class="code"><span>${state.roomCode}</span><button class="plain" data-room="copy">Copiar</button></div>`;
    const end = `<h2>Conexión</h2>${f ? `<div class="set"><span>Código</span>${code}</div>
      <div class="set"><span>Ver su mascota</span><div class="row">${toggle('showFriend', state.showFriend, 'Junto a la mía mientras estudio')}</div></div>
      <div class="set"><span>Mi foto</span><div class="row">${toggle('sharePhoto', state.sharePhoto, 'Que se vea en mi mascota')}</div><p class="hint">Si no la compartes, se verá la cara clásica.</p></div>` : ''}
      <div class="set"><span>Desconectar</span><div class="row"><button class="plain" data-room="leave">Dejar de estudiar juntos</button></div></div>`;
    if (!f) return `<h2>Pásale este código</h2>${code}<p>En su Flufli tiene que ir a Juntos, pegarlo en «Ya tengo un código» y pulsar Conectar.</p>${net}<p class="hint">Quien tenga este código puede ver tu mascota y tus minutos. No lo publiques.</p>${end}`;
    const name = esc(f.name), theirs = f.week.key === g.weekKey ? f.week.min : 0, sum = g.week + theirs, pc = (x) => Math.min(100, (x / state.joint.min) * 100);
    const mood = f.phase === 'rest' || !f.online ? 'sleep' : 'ok';
    const seen = () => { const d = new Date(f.ts), t = d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }); return key(d) === key(new Date()) ? `hoy a las ${t}` : `el ${d.toLocaleDateString('es', { day: 'numeric', month: 'long' })}`; };
    const says = !f.online ? `Última vez ${seen()}` : f.paused ? 'En pausa' : { study: `Estudiando, quedan ${ends(f)}`, rest: `Descansando, quedan ${ends(f)}`, studyDone: 'A punto de descansar', restDone: 'A punto de volver', finished: 'Ha terminado un programa', idle: 'Tiene la app abierta' }[f.phase];
    return `<div class="duo">${drawScene(state.worn.bg, true)}<figure>${drawFlufli({ face: state.face, worn: state.worn, uid: 'yo' })}<figcaption>${esc(state.name)}</figcaption></figure><figure class="${f.online ? '' : 'away'}">${drawFlufli({ face: f.face, worn: f.worn, mood, uid: 'el' })}<figcaption>${name}</figcaption></figure></div>
      <p class="says">${name}: ${says}</p>${net}
      <div class="row">${f.canJoin ? `<button class="go" data-room="with">Unirme a su bloque</button>` : ''}<button class="plain" data-room="cheer"${f.online && link.connected ? '' : ' disabled'}>Mandar ánimos</button><button class="plain" data-room="note"${f.notes ? '' : ' disabled'}>Escribir una nota</button></div>
      ${f.notes ? '' : `<p class="hint">Para mandar notas, ${name} tiene que actualizar su Flufli.</p>`}
      ${notesPanel(name)}
      <h2>Meta de esta semana</h2>
      <div class="joint"><b style="width:${pc(g.week)}%"></b><b class="you" style="width:${Math.min(100 - pc(g.week), pc(theirs))}%"></b></div>
      <p><strong>${hours(sum * 60000)}</strong> de ${hours(state.joint.min * 60000)}. ${esc(state.name)} lleva ${hours(g.week * 60000)} y ${name}, ${hours(theirs * 60000)}.</p>
      <label class="inline">Meta entre los dos <select data-num="joint">${data.jointGoals.map((x) => `<option value="${x}"${x === state.joint.min ? ' selected' : ''}>${x / 60} h</option>`).join('')}</select></label>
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
      <div class="set"><span>Tamaño</span><div class="row">${seg('petSize', [[0.8, 'Pequeña'], [1, 'Normal'], [1.3, 'Grande']])}</div></div>
      <div class="set"><span>Posición</span><div class="row"><button class="plain" data-reset>Volver a la esquina</button></div><p class="hint">Se queda donde la sueltes. Por defecto, abajo a la izquierda.</p></div>
      <h2>Timbre</h2>
      <div class="set"><span>Al acabar el estudio</span>${bell('bellStudy')}</div>
      <div class="set"><span>Al acabar el descanso</span>${bell('bellRest')}</div>
      <div class="set"><span>Tu sonido</span><div class="row"><button class="plain" data-pick="sound">${state.customSound ? 'Cambiar archivo' : 'Elegir archivo'}</button></div><p class="hint">Un audio de hasta 20 MB. Al añadirlo aparece en las dos listas de arriba.</p></div>
      <div class="set"><span>Volumen</span><input type="range" id="volume" min="0" max="1" step="0.05" value="${state.volume}" aria-label="Volumen"></div>
      <h2>Aspecto</h2>
      <div class="set"><span>Tema</span><div class="row">${seg('theme', [['pastel', 'Pastel'], ['oscuro', 'Oscuro'], ['auto', 'Según la hora']])}</div>${state.theme === 'auto' ? `<p class="hint">Hoy se pone oscuro a las ${hhmm(state.sunset)} y vuelve a pastel al amanecer.</p>` : ''}</div>
      <h2>Versión</h2>
      <div class="set"><span>${esc(data.version)}</span><div class="row"><button class="plain" data-check${update && ['checking', 'downloading', 'ready'].includes(update.state) ? ' disabled' : ''}>Buscar actualizaciones</button></div><p class="hint">${updateText()}</p></div>`;
  },
};
function notesPanel(name) {
  const unread = mail.in.filter((n) => !n.read), read = mail.in.filter((n) => n.read).reverse(), sent = mail.out.slice(-3).reverse();
  if (!mail.in.length && !mail.out.length) return '';
  const wait = unread.length ? `<button class="mail" data-mail="${unread[0].ts}"${mail.canOpen ? '' : ' disabled'}>${ENVELOPE}<span><b>${unread.length === 1 ? `${esc(unread[0].from)} te ha dejado una nota` : `Tienes ${unread.length} notas sin abrir`}</b><small>${mail.canOpen ? 'Haz clic para abrirla' : 'Podrás abrirla en el descanso'}</small></span></button>` : '';
  const old = read.length ? `<div class="notes">${read.map((n) => `<button data-mail="${n.ts}" aria-label="Nota de ${esc(n.from)}">${noteHTML(n, 104)}</button>`).join('')}</div>` : '';
  const mine = sent.length ? `<p class="hint">Tus últimas notas: ${sent.map((n) => ({ sent: 'pendiente de entregar', got: 'entregada, sin abrir', read: 'abierta' }[n.status])).join('; ')}.</p>` : '';
  return `<h2>Notas</h2>${wait}${old}${mine}`;
}
async function readNote(ts) {
  const n = await flufli.openNote(ts);
  if (!n) return toast('Podrás abrirla en el descanso');
  $('rdFrom').textContent = `Nota de ${n.from}`;
  $('rdWhen').textContent = new Date(n.ts).toLocaleString('es', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  $('rdNote').innerHTML = noteHTML(n, 360);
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
    downloading: `Descargando la versión ${esc(update.version)}: ${update.percent} %`,
    ready: `La versión ${esc(update.version)} está lista. Se instala al cerrar la app.`,
    error: 'No se pudo buscar o descargar la actualización. Comprueba tu conexión y vuelve a intentarlo.',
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
  const typing = $('panel').contains(document.activeElement) && document.activeElement.matches('input[type=text], input[type=number], input[type=range], select');
  if (force || (html !== $('panel').dataset.html && !typing)) {
    const active = document.activeElement, sel = active && $('panel').contains(active) &&
      ['tab', 'item', 'kind', 'setid', 'prog', 'set', 'bell', 'play', 'month', 'num', 'room', 'mail', 'checkSet'].map((a) => active.dataset[a] && `[data-${a.replace(/[A-Z]/, (c) => '-' + c.toLowerCase())}="${CSS.escape(active.dataset[a])}"]${active.dataset.v ? `[data-v="${active.dataset.v}"]` : ''}`).find(Boolean);
    $('panel').innerHTML = html;
    $('panel').dataset.html = html;
    if (sel) $('panel').querySelector(sel)?.focus();
  }
  tickEnds();
}
$('tabs').addEventListener('click', (e) => {
  const t = e.target.dataset.tab;
  if (!t) return;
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
  else if (d.del) flufli.removeProgram(d.del);
  else if (d.month) { month = new Date(month.getFullYear(), month.getMonth() + Number(d.month), 1); render(true); }
  else if (d.item) {
    const it = itemById(d.item);
    if (it.id === 'foto' && !state.face) return pick('photo');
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
  if (what === 'with') { Sound.stop(); flufli.startWith(); }
  if (what === 'cheer') toast((await flufli.cheer()) ? `Ánimos enviados a ${link.friend.name}` : 'Espera unos segundos antes de mandar más');
  if (what === 'note') Editor.open(link.friend.name);
  if (what === 'leave') $('leave').showModal();
}
$('rdOk').onclick = () => $('reader').close();
$('rdDel').onclick = () => { flufli.deleteNote(Number($('reader').dataset.ts)); $('reader').close(); };
$('leaveNo').onclick = () => $('leave').close();
$('leaveYes').onclick = () => { $('leave').close(); flufli.leaveRoom(); };
$('streak').onclick = () => $('tabs').querySelector('[data-tab=calendario]').click();
$('panel').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  document.activeElement.blur();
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
  if (t.dataset.num) flufli.set({ [t.dataset.num]: Number(t.value) });
  if (t.dataset.checkSet) {
    const k = t.dataset.checkSet, on = t.checked;
    if (k === 'sharePhoto' && on && state.face) shrink(state.face).then((faceSmall) => flufli.set({ sharePhoto: true, faceSmall }));
    else flufli.set({ [k]: on });
  }
  if (t.dataset.bell) { flufli.set({ [t.dataset.bell]: t.value }); Sound.play(t.value, state.volume); }
});
$('panel').addEventListener('keydown', (e) => { if (e.target.id === 'petName' && e.key === 'Enter') e.target.blur(); });
$('panel').addEventListener('focusout', () => setTimeout(render));

/* ---------- Archivos ---------- */
function pick(kind) {
  const i = document.createElement('input');
  i.type = 'file';
  i.accept = kind === 'photo' ? 'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif' : 'audio/*';
  i.onchange = () => i.files[0] && (kind === 'photo' ? openCrop : loadSound)(i.files[0]);
  i.click();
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
$('cropCanvas').onpointerdown = (e) => e.target.setPointerCapture(e.pointerId);
$('cropCanvas').onpointermove = (e) => { if (e.buttons & 1) { crop.x += e.movementX * 1.25; crop.y += e.movementY * 1.25; paintCrop(); } };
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
flufli.onState((s) => { state = s; if (data) render(); });
flufli.onSession((s) => { const swap = !s !== !session; session = s; if (data) swap ? render() : room(); });
function notice(list) {
  if (list.length) toast(list.length > 3 ? `Tienes ${list.length} premios nuevos. Míralos en Logros.` : list.join('\n'));
}
flufli.onNotice(notice);
flufli.onFriend((f) => { link = f; if (data) render(); });
flufli.onNotes((m) => { mail = m; if (data) render(); });
flufli.onCompose(() => { if (!link.friend) return; $('tabs').querySelector('[data-tab=juntos]').click(); Editor.open(link.friend.name); });
flufli.onUpdate((u) => { update = u; if (data) render(); });
$('update').lastElementChild.onclick = () => flufli.installUpdate();
flufli.onSummary((s) => {
  if (s.minutes) toast(`${s.bonus ? '¡Programa completo! ' : ''}Has estudiado ${plural(s.minutes, 'minuto', 'minutos')} y ganado ${plural(s.earned, 'moneda', 'monedas')}`);
});
flufli.init().then((d) => { data = d; update = d.update; state = d.state; session = d.session; link = d.friend; mail = d.notes; render(true); notice(d.notices); });
