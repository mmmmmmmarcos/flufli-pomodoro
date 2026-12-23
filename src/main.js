const { app, BrowserWindow, Menu, clipboard, dialog, net, ipcMain, screen, powerMonitor, nativeTheme } = require('electron');
const fs = require('fs');
const path = require('path');
const core = require('./core');
const openStore = require('./store');
const startUpdates = require('./updates');
const progress = require('./progress');
const bond = require('./bond');
const together = require('./together');
const notes = require('./notes');
const gifts = require('./gifts');
const study = require('./study');
const tasks = require('./tasks');
const backup = require('./backup');
const codes = require('./codes');
const { LEVEL } = require('./catalog');

if (process.env.FLUFLI_DATA) app.setPath('userData', process.env.FLUFLI_DATA);
const SPEED = app.isPackaged ? 1 : Number(process.env.FLUFLI_SPEED) || 1; // solo para probar rápido
const BASE = { w: 250, h: 330, friend: 140 };
const AMBIENTS = { no: 'Ninguno', auto: 'A juego con el fondo', lluvia: 'Lluvia', chimenea: 'Chimenea', bosque: 'Bosque', olas: 'Olas', noche: 'Noche de verano', marron: 'Ruido suave' };
const BROKERS = !app.isPackaged && process.env.FLUFLI_BROKERS ? process.env.FLUFLI_BROKERS.split(',') : undefined;
const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
const ui = (f) => path.join(__dirname, 'ui', f);

let store, state, win, pet, session, drag, dark, updates, link, box, winReady = false, quitting = false;
const pending = [];

const send = (w, ch, v) => { if (w && !w.isDestroyed()) w.webContents.send(ch, v); };
const both = (ch, v) => { send(win, ch, v); send(pet, ch, v); };

function publicState() {
  const { petPos, carryMs, friend, deviceId, faceSmall, ...s } = state;
  s.roomCode = s.room && together.showCode(s.room);
  s.prog = progress.summary(state);
  s.upcoming = study.upcoming(state, new Date()).map((e) => ({ ...e, says: study.countdown(e) }));
  s.setPrices = Object.fromEntries(core.SETS.map((x) => [x.id, core.setPrice(state, x)]));
  const sun = core.sunTimes(new Date(), ZONE);
  return { ...s, dark, sunset: +sun.set, sunrise: +sun.rise };
}
function refreshTheme() {
  dark = core.isDark(state.theme, new Date(), ZONE);
  nativeTheme.themeSource = dark ? 'dark' : 'light';
}
function changed() {
  const news = progress.check(state);
  refreshTheme();
  store.save();
  both('state', publicState());
  if (link) link.publish();
  notify(news);
}
function notify(list) {
  if (!list.length) return;
  if (winReady) send(win, 'notice', list); else pending.push(...list);
  send(pet, 'notice', list);
}
/* ---------- Asignaturas y exámenes ---------- */
async function fetchIcs(url) {
  const r = await net.fetch(url, { signal: AbortSignal.timeout(20000), credentials: 'omit' });
  if (!r.ok || Number(r.headers.get('content-length')) > 8e6) throw new Error('respuesta ' + r.status);
  const t = await r.text();
  if (t.length > 8e6) throw new Error('demasiado grande');
  return t;
}
async function studyAction(_e, what, arg) {
  if (what === 'readIcs') return study.readIcs(arg);
  if (what === 'fetchIcs') {
    const url = study.icsUrl(arg);
    if (!url) return 'url';
    let events;
    try { events = study.readIcs(await fetchIcs(url)); } catch (e) { console.error('Calendario:', e.message); return 'net'; }
    if (events) { state.icsUrl = url; changed(); }
    return events;
  }
  let out = true;
  if (what === 'addSubject') { const x = study.addSubject(state, arg); if (x) state.subjectId = x.id; out = !!x; }
  if (what === 'renameSubject') study.renameSubject(state, arg.id, arg.name);
  if (what === 'removeSubject') study.removeSubject(state, arg);
  if (what === 'addExam') out = study.addExam(state, arg);
  if (what === 'removeExam') study.removeExam(state, arg);
  if (what === 'import') out = Array.isArray(arg) ? arg.slice(0, 200).filter((e) => study.addExam(state, e)).length : 0;
  if (what === 'addTask') out = tasks.add(state, arg);
  if (what === 'toggleTask') out = tasks.toggle(state, arg, study.dayKey(new Date()));
  if (what === 'removeTask') tasks.remove(state, arg);
  if (what === 'forgetUrl') state.icsUrl = null;
  changed();
  pushSession();
  return out;
}
/* ---------- Copias ---------- */
const COPY = [{ name: 'Copia de Flufli', extensions: ['flufli'] }];
async function backupAction(_e, what) {
  if (session) return 'busy';
  if (what === 'save') {
    const file = process.env.FLUFLI_COPY && !app.isPackaged ? process.env.FLUFLI_COPY
      : (await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), `Flufli ${study.dayKey(new Date())}.flufli`), filters: COPY })).filePath;
    if (!file) return null;
    let sound = null;
    try { sound = state.customSound ? fs.readFileSync(store.soundFile, 'utf8') : null; } catch {}
    try { fs.writeFileSync(file, backup.pack(state, box, sound)); return 'saved'; } catch (e) { console.error('Copia:', e.message); return 'error'; }
  }
  const file = process.env.FLUFLI_COPY && !app.isPackaged ? process.env.FLUFLI_COPY
    : ((await dialog.showOpenDialog(win, { filters: COPY, properties: ['openFile'] })).filePaths || [])[0];
  if (!file) return null;
  let d = null;
  try { if (fs.statSync(file).size < 6e7) d = backup.unpack(fs.readFileSync(file, 'utf8')); } catch (e) { console.error('Copia:', e.message); }
  if (!d) return 'bad';
  const ask = app.isPackaged || !process.env.FLUFLI_COPY
    ? await dialog.showMessageBox(win, { type: 'question', buttons: ['Cancelar', 'Recuperar'], defaultId: 0, cancelId: 0, title: 'Recuperar copia', message: `¿Cambiar tus datos por los de esta copia?`, detail: `La copia tiene ${d.state.coins} monedas y ${Object.keys(d.state.history).length} días de estudio. Los datos de ahora se guardan aparte, por si te arrepientes.` })
    : { response: 1 };
  if (ask.response !== 1) return null;
  // Antes de nada, una copia de lo que hay ahora.
  try {
    const dir = path.join(app.getPath('userData'), 'copias');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `antes-de-recuperar-${Date.now()}.flufli`), backup.pack(state, box, null));
    if (d.sound) fs.writeFileSync(store.soundFile, d.sound);
  } catch (e) { console.error('Copia:', e.message); return 'error'; }
  if (link) link.stop();
  link = null;
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, d.state);
  box = d.notes;
  store.saveNotes(box);
  lastCoins = state.coins;
  openRoom();
  changed();
  shownNotes = '';
  pushNotes();
  pushFriend(true);
  return 'restored';
}
/** Una vez al día, al empezar, recuerda el examen más cercano si quedan dos semanas o menos. */
function tellExam() {
  const e = study.upcoming(state, new Date())[0], k = study.dayKey(new Date());
  if (!e || e.days > 14 || state.examTold === k) return;
  state.examTold = k;
  store.save();
  setTimeout(() => notify([study.countdown(e)]), 1500);
}
let lastPhase = '';
function pushSession() {
  both('session', session ? { ...session.view(), subject: (study.subject(state, state.subjectId) || {}).name || null } : null);
  const k = session ? [session.phase, session.paused, session.done, session.program.id].join() : '';
  if (k !== lastPhase) {
    lastPhase = k;
    if (link) link.publish();
    pushNotes();
    if (session && session.phase === 'rest' && !session.paused && session.toldNotes !== session.done) { session.toldNotes = session.done; tellNote(); }
  }
}

/* ---------- Estudiar juntos ---------- */
/** Lo único que se comparte: nombre, aspecto, en qué bloque estás y los minutos de la semana. */
function myStatus() {
  const p = session ? session.program : null, now = new Date();
  return {
    name: state.name, worn: state.worn, decor: state.decor, face: state.sharePhoto && state.worn.look === 'foto' ? state.faceSmall : null,
    phase: session ? session.phase : 'idle', paused: !!session && session.paused,
    endsAt: session && !session.waiting ? Date.now() + session.left : 0, done: session ? session.done : 0,
    program: p && { name: p.name, study: p.study, rest: p.rest, blocks: p.blocks },
    week: { key: progress.weekKey(now), min: progress.weekMinutes(state, now) }, joint: state.joint,
    notes: true, level: LEVEL, owned: state.owned, ...notes.acks(box),
  };
}
const friendOnline = () => !!state.room && together.isOnline(state.friend);
const friendStudying = () => friendOnline() && state.friend.phase === 'study' && !state.friend.paused && state.friend.endsAt > Date.now();
const canJoin = () => !session && friendStudying() && state.friend.endsAt - Date.now() > 60000;
/* Notas: se pueden abrir en cualquier momento menos mientras estudias. */
const withGift = (n) => ({ ...n, giftView: n.gift ? gifts.view(n.gift) : null });
const canOpenNotes = () => !session || session.phase !== 'study';
const notesView = () => ({
  canOpen: canOpenNotes(),
  in: box.in.map((n) => (n.read ? withGift(n) : { ts: n.ts, from: n.from, read: false, gift: !!n.gift })),
  out: box.out.map(withGift),
});
let shownNotes = '';
function pushNotes() {
  const v = notesView(), k = JSON.stringify([v.canOpen, v.in.map((n) => [n.ts, n.read]), v.out.map((n) => [n.ts, n.status])]);
  if (k !== shownNotes) { shownNotes = k; both('notes', v); }
}
const tellNote = () => { const n = box.in.filter((x) => !x.read); if (n.length && canOpenNotes()) notify([n.length === 1 ? `${n[0].from} te ha dejado ${n[0].gift ? 'un regalo' : 'una nota'}` : `Tienes ${n.length} notas sin abrir`]); };
let shownFriend = '', beside = false;
function pushFriend(force) {
  const v = state.room ? { linked: true, connected: !!link && link.connected(), friend: state.friend && { ...state.friend, online: friendOnline(), canJoin: canJoin() } } : { linked: false };
  const k = JSON.stringify(v);
  if (!force && k === shownFriend) return;
  shownFriend = k;
  both('friend', v);
  const b = petFriend();
  if (b !== beside) { beside = b; if (!drag) placePet(); }
}
const petFriend = () => !!session && state.showFriend && friendOnline();
function openRoom() {
  if (link) link.stop();
  link = null;
  if (!state.room) return;
  state.deviceId ||= require('crypto').randomBytes(8).toString('hex');
  link = together.connect({
    code: state.room, id: state.deviceId, me: myStatus, brokers: BROKERS, onStatus: () => pushFriend(),
    onFriend(f) {
      const first = !state.friend, newGoal = f.joint.at > state.joint.at;
      state.friend = f;
      if (newGoal) state.joint = f.joint; // manda la última persona que cambió la meta
      const news = progress.check(state);
      store.save();
      const r = notes.settle(box, f.got, f.read);
      for (const slot of r.free) link.clearNote(slot);
      if (r.changed) { store.saveNotes(box); pushNotes(); }
      if (first) news.push(`${f.name} ya está contigo`);
      if (news.length || first || newGoal) both('state', publicState());
      notify(news);
      pushFriend();
    },
    pendingNotes: () => box.out.filter((n) => n.status === 'sent'),
    onNote(raw) {
      if (!notes.receive(box, raw, state.friend ? state.friend.name : 'Tu compañía')) return;
      store.saveNotes(box);
      link.publish(); // confirma que ha llegado
      pushNotes();
      tellNote();
    },
    onCheer() { if (state.friend) { notify([`${state.friend.name} te manda ánimos`]); send(pet, 'react', 'hop'); } },
  });
}
function setRoom(code) {
  if (link) link.stop(true);
  link = null;
  // Los regalos que no llegaron a entregarse se devuelven.
  for (const n of box.out) if (n.status === 'sent' && n.paid) state.coins += n.paid;
  box.out = [];
  box.seen = [];
  store.saveNotes(box);
  Object.assign(state, { room: code, friend: null, deviceId: null, joint: { min: state.joint.min, at: 0 } });
  openRoom();
  changed();
  pushFriend(true);
  pushNotes();
}
let lastCheerSent = 0;
function cheer() {
  if (!link || !link.connected() || !friendOnline() || Date.now() - lastCheerSent < 10000) return false;
  lastCheerSent = Date.now();
  link.cheer();
  return true;
}

function webPreferences() {
  return { preload: path.join(__dirname, 'preload.js'), autoplayPolicy: 'no-user-gesture-required', backgroundThrottling: false, spellcheck: false };
}
function lockDown(w) {
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.webContents.on('will-navigate', (e) => e.preventDefault());
}

function createWindow() {
  win = new BrowserWindow({
    width: 1060, height: 720, minWidth: 940, minHeight: 620, show: false,
    title: 'Flufli Pomodoro', icon: path.join(__dirname, '../build/icon.png'),
    backgroundColor: dark ? '#2b2339' : '#dff1ea', webPreferences: webPreferences(),
  });
  win.removeMenu();
  lockDown(win);
  win.loadFile(ui('index.html'));
  win.once('ready-to-show', () => win.show());
  // Con una sesión en marcha, cerrar la ventana solo la esconde: Flufli sigue contando.
  win.on('close', (e) => { if (session && !quitting) { e.preventDefault(); win.hide(); } });
  win.on('closed', () => { win = null; winReady = false; });
}
function showWindow() {
  if (!win) return createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

/* ---------- Mascota flotante ---------- */
let zoomed = false; // al leer una nota o jugar, una mascota pequeña crece un momento
const petScale = () => (zoomed ? Math.max(1, state.petSize) : state.petSize);
const petSize = (k = petScale()) => ({ width: Math.round((BASE.w + (petFriend() ? BASE.friend : 0)) * k), height: Math.round(BASE.h * k) });
/** La posición se guarda por la esquina de abajo a la izquierda: al cambiar de tamaño, los pies no se mueven. */
function petBounds(pos) {
  const size = petSize();
  const b = pos && (Number.isFinite(pos.b) ? pos.b : pos.y + 356 * state.petSize); // antes se guardaba la de arriba
  const area = pos
    ? screen.getDisplayNearestPoint({ x: Math.round(pos.x + size.width / 2), y: Math.round(b - size.height / 2) }).workArea
    : screen.getPrimaryDisplay().workArea;
  const p = pos ? { x: pos.x, y: b - size.height } : { x: area.x, y: area.y + area.height - size.height };
  return {
    x: Math.round(Math.max(area.x, Math.min(p.x, area.x + area.width - size.width))),
    y: Math.round(Math.min(Math.max(p.y, area.y), area.y + area.height - size.height)),
    ...size,
  };
}
const placePet = () => { if (pet) pet.setBounds(petBounds(state.petPos)); };
function setSize(k) {
  const was = state.petSize;
  core.applySettings(state, { petSize: k });
  if (was === state.petSize) return;
  placePet();
  send(pet, 'scale', petScale());
}

function createPet() {
  pet = new BrowserWindow({
    ...petBounds(state.petPos), transparent: true, frame: false, resizable: false, maximizable: false,
    minimizable: false, fullscreenable: false, skipTaskbar: true, hasShadow: false, show: false,
    alwaysOnTop: true, title: 'Flufli', webPreferences: webPreferences(),
  });
  pet.setAlwaysOnTop(true, 'screen-saver');
  lockDown(pet);
  pet.loadFile(ui('pet.html'));
  pet.once('ready-to-show', () => { if (pet) pet.showInactive(); });
  const own = pet;
  pet.on('closed', () => {
    if (pet !== own) return;
    pet = null;
    endDrag();
    if (session && !quitting) finish(); // p. ej. Alt+F4 sobre la mascota
  });
}
function endDrag() { if (drag) clearInterval(drag.timer); drag = null; }

/* ---------- Sesión ---------- */
function startSession(withFriend) {
  if (session) return win && win.hide();
  if (withFriend === true) {
    if (!canJoin()) return pushFriend(true);
    const f = state.friend;
    session = new core.Session(state, { id: 'juntos', ...f.program }, { left: f.endsAt - Date.now(), done: f.done });
  } else session = new core.Session(state, core.findProgram(state, state.programId));
  beside = petFriend();
  last = Date.now();
  zoomed = false;
  createPet();
  pushSession();
  tellExam();
  if (win) win.hide();
}
function finish() {
  if (!session) return;
  const summary = session.view();
  session = null;
  const p = pet; pet = null;
  endDrag();
  if (p && !p.isDestroyed()) p.destroy();
  changed();
  pushSession();
  showWindow();
  send(win, 'summary', summary);
}
function clickPet() {
  if (!session) return;
  const r = session.click();
  if (r === 'end') return finish();
  if (r === 'pet') return send(pet, 'react', 'touch');
  send(pet, 'hush');
  last = Date.now();
  pushSession();
}
function togglePause() {
  if (!session || session.waiting) return;
  session.paused = !session.paused;
  last = Date.now();
  store.save();
  pushSession();
}
function switchTo(id) {
  if (!session || !session.switchProgram(core.findProgram(state, id))) return;
  state.programId = id;
  changed();
  pushSession();
}
function petMenu(onlyPrograms) {
  if (!session || !pet) return;
  const programs = core.allPrograms(state).map((p) => ({
    label: `${p.name}  (${p.study}/${p.rest} min, ${p.blocks} bloques)`, type: 'radio',
    checked: p.id === session.program.id, click: () => switchTo(p.id),
  }));
  const menu = onlyPrograms ? programs : [
    { label: session.paused ? 'Reanudar' : 'Pausar', enabled: !session.waiting, click: togglePause },
    session.canSwitch
      ? { label: 'Cambiar programa', submenu: programs }
      : { label: 'Cambiar programa (en el descanso)', enabled: false },
    ...(friendOnline() ? [{ label: `Mandar ánimos a ${state.friend.name}`, click: cheer }] : []),
    ...(state.friend && state.friend.notes ? [{ label: `Escribir una nota a ${state.friend.name}`, click: () => { showWindow(); send(win, 'compose'); } }] : []),
    ...(state.subjects.some((x) => !x.hidden) ? [{ label: 'Asignatura', submenu: [{ id: null, name: 'Ninguna en concreto' }, ...state.subjects.filter((x) => !x.hidden)].map((x) => ({ label: x.name, type: 'radio', checked: x.id === state.subjectId, click: () => { state.subjectId = x.id; changed(); pushSession(); } })) }] : []),
    { label: 'Tamaño', submenu: [['Mini', 0.5], ['Pequeña', 0.75], ['Normal', 1], ['Grande', 1.5], ['Enorme', 2.2]].map(([label, k]) => ({ label, type: 'checkbox', checked: state.petSize === k, click: () => { setSize(k); changed(); } })) },
    { label: 'Sonido de ambiente', submenu: Object.entries(AMBIENTS).map(([k, t]) => ({ label: t, type: 'radio', checked: k === state.ambient, click: () => { core.applySettings(state, { ambient: k }); changed(); } })) },
    { label: 'Abrir la ventana', click: showWindow },
    { type: 'separator' },
    { label: 'Terminar la sesión', click: finish },
  ];
  Menu.buildFromTemplate(menu).popup({ window: pet });
}

let last = Date.now(), lastSecond = null, lastCoins = 0, lastSave = 0;
function loop() {
  const now = Date.now(), dt = now - last;
  last = now;
  if (!session) return;
  // Un salto grande significa que el ordenador ha dormido: ese rato no cuenta como estudio.
  if (dt > 15000 && !session.waiting) {
    session.paused = true;
    return pushSession();
  }
  if (session.phase === 'study' && !session.paused && friendStudying()) state.togetherMs += Math.min(Math.max(0, dt) * SPEED, session.left);
  const rang = session.tick(Math.max(0, dt) * SPEED);
  if (rang) {
    changed();
    pushSession();
    if (pet) pet.moveTop();
    return send(pet, 'ring', session.phase === 'restDone' ? 'bellRest' : 'bellStudy');
  }
  const sec = Math.ceil(session.left / 1000);
  if (sec !== lastSecond) { lastSecond = sec; pushSession(); }
  if (state.coins !== lastCoins) { changed(); lastCoins = state.coins; }
  if (now - lastSave > 20000 && session.phase === 'study') { lastSave = now; store.save(); }
}

/* ---------- Mensajes de las ventanas ---------- */
const on = (ch, fn) => ipcMain.on(ch, (_e, ...a) => fn(...a));
function wire() {
  ipcMain.handle('init', (e) => {
    const main = !!win && e.sender === win.webContents;
    if (main) winReady = true;
    return {
    friend: JSON.parse(shownFriend || '{"linked":false}'), notices: main ? pending.splice(0) : [],
    notes: notesView(), snacks: bond.SNACKS, ideas: bond.IDEAS,
    colors: study.COLORS, maxDecor: core.MAX_DECOR, scale: petScale(),
    state: publicState(), session: session ? session.view() : null,
    items: core.ITEMS, sets: core.SETS, bells: core.BELLS,
    programs: core.PROGRAMS, version: app.getVersion(), update: updates.get(),
    };
  });
  on('set', (patch) => {
    const size = state.petSize;
    core.applySettings(state, patch);
    if (size !== state.petSize) { placePet(); send(pet, 'scale', petScale()); }
    changed();
    pushFriend();
  });
  ipcMain.handle('buy', (_e, id) => { const ok = core.buy(state, id); if (ok) changed(); return ok; });
  ipcMain.handle('useSet', (_e, id) => { const ok = core.useSet(state, id); if (ok) changed(); return ok; });
  on('wear', (id) => { if (core.wear(state, id)) changed(); });
  on('moveDecor', (id, x, y) => { if (core.moveDecor(state, id, x, y)) changed(); });
  on('addProgram', (p) => { core.addProgram(state, p || {}); changed(); });
  on('removeProgram', (id) => { core.removeProgram(state, id); changed(); });
  ipcMain.handle('setSound', (_e, name, data) => {
    if (typeof data !== 'string' || !/^data:(audio|video)\//.test(data) || data.length > 3e7) return false;
    try { fs.writeFileSync(store.soundFile, data); } catch { return false; }
    state.customSound = String(name).slice(0, 60);
    changed();
    return true;
  });
  ipcMain.handle('getSound', () => { try { return fs.readFileSync(store.soundFile, 'utf8'); } catch { return null; } });
  on('resetPet', () => { state.petPos = null; placePet(); changed(); });
  on('checkUpdate', () => updates.check());
  on('installUpdate', () => { if (!session) { quitting = true; store.save(); updates.install(); } });
  on('start', () => startSession());
  on('startWith', () => startSession(true));
  on('createRoom', () => { if (!state.room) setRoom(together.newCode()); });
  ipcMain.handle('joinRoom', (_e, text) => { const c = together.parseCode(text); if (c) setRoom(c); return !!c; });
  on('leaveRoom', () => setRoom(null));
  on('copyCode', () => state.room && clipboard.writeText(together.showCode(state.room)));
  ipcMain.handle('cheer', cheer);
  ipcMain.handle('sendNote', (_e, raw) => {
    if (!link || !state.friend) return 'no';
    if (box.out.filter((n) => n.status === 'sent').length >= notes.SLOTS) return 'full';
    const cost = raw && raw.gift ? gifts.price(raw.gift, state.friend.owned, state.friend.level) : 0;
    if (cost === null || cost > state.coins) return 'poor';
    const n = notes.write(box, raw);
    if (!n) return 'no';
    if (n.gift) { n.paid = cost; state.coins -= cost; lastCoins = state.coins; changed(); }
    store.saveNotes(box);
    link.sendNote(n);
    pushNotes();
    return link.connected() ? 'ok' : 'later';
  });
  ipcMain.handle('openNote', (_e, ts) => {
    const n = box.in.find((x) => x.ts === ts);
    if (!n || (!n.read && !canOpenNotes())) return null;
    if (!n.read) {
      n.read = true;
      if (n.gift) { const extra = gifts.accept(state, n.gift); lastCoins = state.coins; changed(); if (extra) notify([`Ya tenías parte del regalo: +${extra} monedas`]); }
      store.saveNotes(box); if (link) link.publish(); pushNotes();
    }
    return withGift(n);
  });
  on('wearGift', (ts) => { const n = box.in.find((x) => x.ts === ts && x.read && x.gift); if (n) { gifts.wear(state, n.gift); changed(); } });
  ipcMain.handle('study', studyAction);
  ipcMain.handle('backup', backupAction);
  ipcMain.handle('redeem', (_e, code) => { const r = codes.redeem(state, code); if (r && r.items) changed(); return r && r.items ? { id: r.id, name: r.name } : r; });
  on('deleteNote', (ts) => { box.in = box.in.filter((x) => x.ts !== ts); store.saveNotes(box); pushNotes(); });
  on('hide', () => win && win.hide());
  on('pause', togglePause);
  on('stop', finish);
  on('petClick', clickPet);
  ipcMain.handle('interact', (_e, kind, arg) => {
    const r = bond.interact(state, session, kind, arg);
    if (r.ok) { lastCoins = state.coins; changed(); pushSession(); notify(r.news); }
    return r;
  });
  on('petMenu', petMenu);
  on('petHover', (over) => {
    // Los huecos transparentes dejan pasar el clic a lo que haya detrás.
    if (pet && process.platform === 'win32' && !drag) pet.setIgnoreMouseEvents(!over, { forward: true });
  });
  on('petDown', () => {
    if (!pet) return;
    endDrag();
    const c = screen.getCursorScreenPoint(), b = pet.getBounds();
    drag = { c, moved: false };
    drag.timer = setInterval(() => {
      const n = screen.getCursorScreenPoint(), dx = n.x - c.x, dy = n.y - c.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      // setBounds con tamaño fijo: setPosition agranda la ventana con el escalado de Windows.
      pet.setBounds({ x: b.x + dx, y: b.y + dy, ...petSize() });
    }, 12);
  });
  /* Tirador: mientras se arrastra, la ventana (transparente) ocupa ya el máximo y solo cambia el dibujo; así no parpadea. */
  on('sizeDown', () => {
    if (!pet) return;
    endDrag();
    const c = screen.getCursorScreenPoint(), now = pet.getBounds(), k0 = petScale(), big = petSize(core.SIZE.max), at = { x: 225, y: 185 };
    drag = { size: k0, foot: { x: now.x, b: now.y + now.height } };
    pet.setBounds({ x: now.x, y: now.y + now.height - big.height, ...big });
    drag.timer = setInterval(() => {
      const n = screen.getCursorScreenPoint(), k = k0 + ((n.x - c.x) * at.x - (n.y - c.y) * at.y) / (at.x ** 2 + at.y ** 2);
      drag.size = Math.min(core.SIZE.max, Math.max(core.SIZE.min, k));
      send(pet, 'scale', drag.size);
    }, 12);
  });
  on('sizeUp', () => {
    if (!drag || !drag.foot) return;
    const { size, foot } = drag;
    endDrag();
    if (state.petPos || size !== state.petSize) state.petPos = state.petPos ? foot : null;
    core.applySettings(state, { petSize: size });
    placePet();
    send(pet, 'scale', petScale());
    changed();
  });
  let sizeSave;
  on('sizeBy', (f) => {
    if (!pet || drag || !Number.isFinite(f)) return;
    setSize(state.petSize * Math.min(1.5, Math.max(0.6, f)));
    clearTimeout(sizeSave);
    sizeSave = setTimeout(changed, 500);
  });
  on('petZoom', (v) => { if (zoomed === !!v || !pet) return; zoomed = !!v; if (!drag) placePet(); send(pet, 'scale', petScale()); });
  on('petUp', (cancel) => {
    if (!drag || drag.foot) return;
    const moved = drag.moved;
    endDrag();
    if (moved && pet) {
      const { x, y } = pet.getBounds();
      const b = petBounds({ x, b: y + petSize().height });
      state.petPos = { x: b.x, b: b.y + b.height };
      placePet();
      store.save();
    } else if (!cancel) clickPet();
  });
}

app.commandLine.appendSwitch('lang', 'es'); // fechas y horas en formato español
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('app.flufli.pomodoro');
  app.on('second-instance', showWindow);
  app.whenReady().then(() => {
    backup.daily(app.getPath('userData'), study.dayKey(new Date()));
    store = openStore(app.getPath('userData'));
    state = store.state;
    box = store.readNotes(notes.empty());
    tasks.tidyUp(state, study.dayKey(new Date()));
    lastCoins = state.coins;
    refreshTheme();
    updates = startUpdates({ app, onChange: (s) => send(win, 'update', s) });
    wire();
    notify(progress.check(state));
    lastCoins = state.coins;
    openRoom();
    pushFriend(true);
    createWindow();
    setInterval(() => pushFriend(), 5000);
    setInterval(loop, 200);
    let today = study.dayKey(new Date());
    setInterval(() => { const was = dark, k = study.dayKey(new Date()), next = k !== today; today = k; if (next) tasks.tidyUp(state, k); refreshTheme(); if (was !== dark || next) both('state', publicState()); }, 30000);
    powerMonitor.on('suspend', () => {
      if (session && !session.waiting && !session.paused) togglePause();
    });
    for (const ev of ['display-removed', 'display-metrics-changed']) screen.on(ev, placePet);
  });
  app.on('before-quit', () => { quitting = true; if (store) store.save(); if (link) link.bye(); });
  app.on('window-all-closed', () => app.quit());
}
