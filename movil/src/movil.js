/* Flufli en Android. Ofrece el mismo `window.flufli` que el ordenador, sobre el mismo motor (src/engine.js).
   La página principal es index.html; la mascota de estudio es pet.html dentro de un marco.
   La cuenta atrás de verdad la lleva la parte nativa (Reloj.java): Android congela esta página con la pantalla apagada.
   Al volver, catchUp() repasa lo que se pulsó en la notificación y pone el reloj en hora. */
const { registerPlugin, CapacitorHttp } = require('@capacitor/core');
const createEngine = require('../../src/engine');
const { defaults, migrate, dayKey } = require('../../src/core');
const backup = require('../../src/backup');
const { version } = require('../package.json');
const actualizar = require('./actualizar');
const Nativo = window.FlufliNativo || registerPlugin('Flufli');
const BROKERS = window.FLUFLI_BROKERS || ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081'];
const $ = (id) => document.getElementById(id);
const copy = (v) => (v === undefined ? v : structuredClone(v));

/* ---------- Puente ---------- */
let engine, ready;
const heard = { win: {}, pet: {} };
function send(to, ch, v) {
  if (to === 'pet' && ch === 'ring') return; // el timbre lo toca la parte nativa, también con la pantalla apagada
  if (to === 'win' && ch === 'session') bar(v);
  for (const fn of heard[to][ch] || []) fn(copy(v));
}
const nothing = () => {};
/** `flufli.loQueSea(...)` llama al motor; `flufli.onAlgo(fn)` se apunta a los avisos. */
const bridge = (who, own) => new Proxy({}, {
  get(_, name) {
    if (/^on[A-Z]/.test(name)) return (fn) => { const ch = name.slice(2).toLowerCase(); (heard[who][ch] ||= []).push(fn); };
    return async (...a) => { await ready; const fn = own[name] || engine.calls[name] || nothing; return copy(await fn(...a)); };
  },
});

/* ---------- Datos ---------- */
let ack = 0;
const writing = {};
/** Escribe sin solaparse: si llegan varios cambios seguidos, solo se guarda el último. */
function write(name, text) {
  const w = (writing[name] ||= { busy: false, next: null });
  w.next = text;
  if (w.busy) return;
  w.busy = true;
  (async () => {
    while (w.next !== null) { const t = w.next; w.next = null; try { await Nativo.writeFile({ name, text: t }); } catch (e) { console.error('No se pudo guardar:', e.message); } }
    w.busy = false;
  })();
}
const flush = async () => { store.save(); while (Object.values(writing).some((w) => w.busy)) await new Promise((r) => setTimeout(r, 50)); };
const read = async (name) => (await Nativo.readFile({ name })).text ?? null;
const parse = (t) => { try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; } };
async function openStore() {
  const text = await read('flufli.json'), base = defaults();
  let saved = text ? parse(text) : null;
  if (text && !saved) { console.error('Datos dañados: se usa la última copia'); await Nativo.writeFile({ name: 'danado.json', text }); saved = parse(await read('copia.json')); }
  const { live = null, ack: seen = 0, ...rest } = saved || {};
  const state = saved ? migrate({ ...base, v: 1, ...rest, worn: { ...base.worn, ...rest.worn } }) : base;
  ack = seen;
  const today = dayKey(new Date());
  if (saved && localStorage.getItem('copia') !== today) { localStorage.setItem('copia', today); write('copia.json', JSON.stringify(rest)); }
  const notes = parse(await read('notas.json'));
  return {
    state, live,
    save() { write('flufli.json', JSON.stringify({ ...state, live: engine ? engine.live() : live, ack })); },
    readNotes: (empty) => ({ ...empty, ...notes }),
    saveNotes(box) { write('notas.json', JSON.stringify(box)); },
  };
}

/* ---------- Reloj nativo ---------- */
let store, replaying = false, busy = false;
async function sync(session) {
  if (replaying) return;
  store.save();
  const s = store.state, now = session && { ...engine.live(), state: undefined };
  const r = await Nativo.sync(session ? {
    on: true, ack, phase: now.phase, paused: now.paused, at: now.at, left: Math.round(now.left), done: now.done,
    extra: now.extra || 0, blocks: now.program.blocks, study: now.program.study, rest: now.program.rest, earned: now.earned,
    name: s.name, bellStudy: s.bellStudy, bellRest: s.bellRest, volume: s.volume, loud: s.loudBell,
  } : { on: false, ack });
  if (r && r.stale) catchUp(); // se pulsó algo en la notificación justo ahora
}
async function catchUp() {
  if (busy || !engine) return;
  busy = true;
  let events = [];
  try { events = (await Nativo.drain({ ack })).events; } catch (e) { console.error('Reloj:', e.message); }
  if (events.length) ack = events[events.length - 1].id;
  replaying = true;
  try { engine.replay(events); } finally { replaying = false; busy = false; }
  if (events.length || engine.session) sync(engine.session);
  if (document.hidden) { engine.reconnect(); engine.disconnect(9000); } // se avisa a la otra persona y a dormir
}

/* ---------- Flufli en la notificación ---------- */
let faceKey = '';
/** Guarda tres dibujos de la mascota tal como va vestida: estudiando, dormida y contenta. Reloj.java elige cuál enseña. */
async function faces() {
  const { face, worn } = store.state, k = JSON.stringify([face, worn]);
  if (k === faceKey) return;
  try {
    for (const mood of ['ok', 'sleep', 'happy']) {
      const box = document.createElement('div');
      box.innerHTML = drawFlufli({ face, worn, mood, uid: 'aviso' });
      const svg = box.firstElementChild, img = new Image(), c = document.createElement('canvas');
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', 256); svg.setAttribute('height', 256);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      await img.decode();
      c.width = c.height = 256;
      c.getContext('2d').drawImage(img, 0, 0, 256, 256);
      await Nativo.writeFile({ name: `cara-${mood}.png`, text: c.toDataURL('image/png') });
    }
    faceKey = k;
  } catch (e) { console.error('Dibujo de la notificación:', e.message); } // sin dibujo, la notificación sale igual
}

/* ---------- Pantalla de estudio ---------- */
let zoomK = 1;
function layout() {
  const f = $('mascota');
  if (!engine) return;
  const w = 250 + (engine.petFriend() ? 140 : 0), k = Math.min((innerWidth - 12) / w, (innerHeight * 0.62) / 330, 2.4);
  zoomK = Math.round(k * 100) / 100;
  if (f) { f.style.width = w * zoomK + 'px'; f.style.height = 330 * zoomK + 'px'; }
  send('pet', 'scale', zoomK);
}
const studying = (on) => { document.body.classList.toggle('estudiando', on); keepOn(); };
/** Pantalla encendida solo si se ha pedido. Al minuto sin tocarla baja el brillo: es lo que más gasta. */
let dimTimer;
function keepOn() {
  const on = !!engine && !!engine.session && store.state.keepOn && document.body.classList.contains('estudiando');
  clearTimeout(dimTimer);
  Nativo.keepOn({ on, dim: false });
  if (on) dimTimer = setTimeout(() => Nativo.keepOn({ on: true, dim: true }), 60000);
}
/** Flufli respira un rato y descansa otro: animarlo sin parar obliga a redibujar la pantalla 60 veces por segundo o más. */
setInterval(() => {
  if (document.hidden) return;
  const f = $('mascota'), study = document.body.classList.contains('estudiando'), doc = study ? f && f.contentDocument : document;
  if (!doc || !doc.body) return;
  doc.body.classList.add('vivo');
  setTimeout(() => doc.body && doc.body.classList.remove('vivo'), 5500);
}, 20000);
let shown = '';
function bar(s) {
  const html = !s ? '' : `${s.canExtend && (s.phase === 'studyDone' || (s.long && s.left <= 300 && !s.paused)) ? '<button class="plain" data-movil="mas">+5 min</button>' : ''}${s.waiting ? '' : `<button class="plain" data-movil="pausa">${s.paused ? 'Reanudar' : 'Pausar'}</button>`}<button class="plain" data-movil="menu">Opciones</button><button class="plain" data-movil="app">Ver la app</button>`;
  if (html !== shown) { shown = html; $('mandos').innerHTML = html; }
}
/** Las mismas opciones que el menú del botón derecho en el ordenador. */
function openMenu(onlyPrograms) {
  const items = engine.menu(onlyPrograms), acts = [];
  const row = (i) => {
    if (i.type === 'separator') return '<hr>';
    if (i.submenu) return `<details><summary>${esc(i.label)}</summary>${i.submenu.map(row).join('')}</details>`;
    acts.push(i.click);
    return `<button data-n="${acts.length - 1}"${i.enabled === false ? ' disabled' : ''}${i.type ? ` aria-pressed="${!!i.checked}"` : ''}>${esc(i.label)}</button>`;
  };
  if (!items.length) return;
  $('menuList').innerHTML = (onlyPrograms ? '<h2>Cambiar programa</h2>' : '') + items.map(row).join('');
  $('menuList').onclick = (e) => { const b = e.target.closest('[data-n]'); if (b) { $('menu').close(); acts[b.dataset.n](); } };
  $('menu').showModal();
}
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/* ---------- Copias ---------- */
const pick = () => new Promise((done) => {
  const i = document.createElement('input');
  i.type = 'file';
  i.onchange = () => done(i.files[0] || null);
  i.oncancel = () => done(null);
  i.click();
});
async function backupAction(what) {
  if (engine.session) return 'busy';
  if (what === 'save') {
    const sound = store.state.customSound ? await read('timbre-propio.txt') : null;
    try { return (await Nativo.saveCopy({ name: `Flufli ${dayKey(new Date())}.flufli`, text: engine.pack(sound) })).saved ? 'saved' : null; } catch (e) { console.error('Copia:', e.message); return 'error'; }
  }
  const file = await pick();
  if (!file) return null;
  const d = file.size < 6e7 ? backup.unpack(await file.text()) : null;
  if (!d) return 'bad';
  if (!confirm(`¿Cambiar tus datos por los de esta copia? Tiene ${d.state.coins} monedas y ${Object.keys(d.state.history).length} días de estudio.`)) return null;
  try { await Nativo.writeFile({ name: 'antes-de-recuperar.flufli', text: engine.pack(null) }); if (d.sound) await host.saveSound(d.sound); } catch (e) { console.error('Copia:', e.message); return 'error'; }
  engine.restore(d);
  return 'restored';
}

/* ---------- Permisos y ajustes propios del móvil ---------- */
let perms = { notifications: true, exact: true, battery: true, xiaomi: false };
async function refreshPerms() { perms = await Nativo.status(); $('guiaList').innerHTML = permRows(); if (window.render && document.querySelector('[data-tab=ajustes][aria-selected=true]')) window.render(true); }
const permRow = (ok, title, why, act, label) => `<div class="permiso${ok === true ? ' ok' : ''}"><div><strong>${title}</strong><small>${why}</small></div>${ok === true ? '<b>Listo</b>' : `<button class="plain" data-movil="${act}">${label}</button>`}</div>`;
const permRows = () => permRow(perms.notifications, 'Notificaciones', 'Para ver la cuenta atrás y el aviso al acabar.', 'p-notif', 'Permitir')
  + (perms.exact ? '' : permRow(false, 'Alarmas exactas', 'Para que el timbre suene a su hora.', 'p-exacta', 'Permitir'))
  + (perms.debug ? '' : permRow(!!perms.install, 'Actualizarse sola', 'Para que Flufli instale sus versiones nuevas, siempre fuera del estudio.', 'p-instalar', 'Permitir'))
  + permRow(perms.battery, 'Batería sin restricciones', 'Para que el sistema no cierre Flufli a mitad de un bloque.', 'p-bateria', 'Permitir')
  + (perms.xiaomi ? permRow(null, 'Inicio automático', 'En Xiaomi, Redmi y POCO: busca Flufli en la lista y actívalo.', 'p-auto', 'Abrir') + permRow(null, 'Ahorro de batería', 'En Xiaomi, Redmi y POCO: elige «Sin restricciones».', 'p-ahorro', 'Abrir') : '');
window.mobileSettings = () => {
  const s = store.state, check = (k, t) => `<label class="check"><input type="checkbox" data-check-set="${k}"${s[k] ? ' checked' : ''}> ${t}</label>`;
  return `<div class="set"><span>En silencio</span><div class="row">${check('loudBell', 'Que suene aunque el móvil esté en silencio')}</div><p class="hint">Si no, en silencio solo vibra. Con auriculares, el timbre suena solo por ellos.</p></div>
    <div class="set"><span>Pantalla</span><div class="row">${check('keepOn', 'No apagarla mientras se ve la mascota de estudio')}</div><p class="hint">Gasta más batería. Al minuto baja el brillo; toca la pantalla para verla bien.</p></div>
    <h2>Permisos</h2><div class="permisos">${permRows()}</div>`;
};
const actions = {
  pausa: () => engine.calls.pause(), mas: () => engine.calls.extend(), menu: () => openMenu(false), app: () => studying(false),
  'p-notif': () => Nativo.askNotifications(), 'p-exacta': () => Nativo.open({ what: 'exact' }), 'p-bateria': () => Nativo.open({ what: 'battery' }),
  'p-instalar': () => Nativo.open({ what: 'install' }),
  'p-auto': () => Nativo.open({ what: 'autostart' }), 'p-ahorro': () => Nativo.open({ what: 'saver' }),
};
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-movil]');
  if (!b || !actions[b.dataset.movil]) return;
  await ready;
  await actions[b.dataset.movil]();
  if (b.dataset.movil.startsWith('p-')) refreshPerms();
});
/** La primera vez que se estudia, antes de empezar, se explican los permisos. */
async function firstTime() {
  if (localStorage.getItem('guia')) return;
  await refreshPerms();
  const d = $('guia');
  d.showModal();
  await new Promise((done) => d.addEventListener('close', done, { once: true }));
  localStorage.setItem('guia', '1');
}

/* ---------- Plataforma ---------- */
let updates = null;
const host = {
  version, mobile: true, openLabel: 'Ver la app', scale: () => zoomK, sync, catchUp,
  theme(dark) { document.documentElement.classList.toggle('dark', dark); Nativo.theme({ dark }); },
  openPet() {
    heard.pet = {};
    const f = document.createElement('iframe');
    f.id = 'mascota'; f.title = 'Flufli'; f.src = 'pet.html';
    $('estudio').prepend(f);
    layout();
  },
  closePet() { const f = $('mascota'); if (f) f.remove(); heard.pet = {}; },
  placePet: layout, raisePet: nothing,
  showWindow: () => studying(false), hideWindow: () => studying(!!engine.session),
  async fetchText(url) {
    const r = await (Nativo === window.FlufliNativo ? Nativo : CapacitorHttp).get({ url, responseType: 'text', connectTimeout: 20000, readTimeout: 20000 });
    // Capacitor entrega ya leído lo que llega como JSON, aunque se le pida texto.
    const text = typeof r.data === 'string' ? r.data : JSON.stringify(r.data);
    if (r.status !== 200 || text.length > 8e6) throw new Error('respuesta ' + r.status);
    return text;
  },
  copy: (t) => navigator.clipboard.writeText(t),
  async saveSound(text) { try { await Nativo.writeFile({ name: 'timbre-propio.txt', text }); return true; } catch { return false; } },
  readSound: () => read('timbre-propio.txt'),
  updates: { get: () => (updates ? updates.get() : null), check: () => updates && updates.check() },
};
const starting = (name) => async () => { await firstTime(); await faces(); await engine.calls[name](); };
window.flufli = bridge('win', {
  init: () => engine.calls.init('win'), backup: backupAction, start: starting('start'), startWith: starting('startWith'),
  installUpdate: () => updates && updates.install(), hide: () => studying(true), set(p) { engine.calls.set(p); keepOn(); },
});
/* En la mascota, un toque es un clic y pasar el dedo es una caricia. */
let from = null, stroke = false;
window.flufliPet = bridge('pet', {
  init: () => engine.calls.init('pet'), petMenu: openMenu,
  petDown() { stroke = false; }, petUp(cancel) { if (!cancel && !stroke) engine.calls.petClick(); },
});
window.flufliDedo = { down(e) { keepOn(); from = e; stroke = false; }, move(e) { if (from && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > 14) stroke = true; }, up() { from = null; } };
/** Botón Atrás. false: no hay nada que cerrar y la app se va al fondo. */
window.flufliAtras = () => {
  const d = [...document.querySelectorAll('dialog[open]')].pop();
  if (d) { d.close(); return true; }
  if (!document.body.classList.contains('estudiando')) return false;
  studying(false);
  return true;
};

ready = (async () => {
  store = await openStore();
  engine = createEngine({ store, host, brokers: BROKERS, countSleep: true, send });
  const { live } = store;
  // Una sesión olvidada hace mucho no se cuenta: se deja en pausa.
  if (live && Date.now() - live.at > 6 * 3600e3) { live.at = Date.now(); if (!['studyDone', 'restDone', 'finished'].includes(live.phase)) live.paused = true; ack = Math.max(ack, (await Nativo.drain({ ack })).events.reduce((n, e) => e.id, 0)); }
  engine.resume(live);
  engine.start();
  if (document.hidden) engine.awake(false);
  await catchUp();
  if (!engine.session) sync(null);
  await refreshPerms();
  // Solo en la app de prueba: el emulador busca en GitHub por el mismo camino que la app de verdad.
  if (perms.debug) window.probarBusqueda = async () => actualizar.pick(JSON.parse(await host.fetchText(actualizar.LIST)), '0.0.1');
  updates = actualizar.start({ Nativo, version, fetchText: host.fetchText, onChange: (s) => send('win', 'update', s), busy: () => !!engine.session, flush, perms: () => perms, refresh: refreshPerms });
})();
$('menu').querySelector('.row button').onclick = () => $('menu').close();
$('guia').querySelector('.go').onclick = () => $('guia').close();
ready.catch((e) => console.error('Al arrancar:', e && e.stack));
Nativo.addListener('accion', catchUp);
addEventListener('resize', layout);
document.addEventListener('pointerdown', keepOn, true);
document.addEventListener('visibilitychange', () => { if (!engine) return;
  if (document.hidden) { store.save(); engine.awake(false); engine.disconnect(engine.inviting() ? 600000 : 4000); clearTimeout(dimTimer); return; }
  catchUp(); engine.awake(true); engine.reconnect(); refreshPerms(); keepOn(); });
