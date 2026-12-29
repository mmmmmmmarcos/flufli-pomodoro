const { app, globalShortcut, BrowserWindow, Menu, clipboard, dialog, net, ipcMain, screen, powerMonitor, nativeTheme } = require('electron');
const fs = require('fs');
const path = require('path');
const core = require('./core');
const openStore = require('./store');
const startUpdates = require('./updates');
const backup = require('./backup');
const createEngine = require('./engine');
const { dayKey } = core;

if (process.env.FLUFLI_DATA) app.setPath('userData', process.env.FLUFLI_DATA);
const SPEED = app.isPackaged ? 1 : Number(process.env.FLUFLI_SPEED) || 1; // solo para probar rápido
const BASE = { w: 250, h: 330, friend: 140 };
const BROKERS = !app.isPackaged && process.env.FLUFLI_BROKERS ? process.env.FLUFLI_BROKERS.split(',') : undefined;
const ui = (f) => path.join(__dirname, 'ui', f);

let store, state, win, pet, drag, updates, engine, quitting = false;

// La ventana escondida mientras se estudia se descarga (libera su memoria) y se vuelve a crear, igual que estaba, al abrirla.
const REST = app.isPackaged ? 45000 : Number(process.env.FLUFLI_REST) || 0; // en desarrollo, apagado salvo que se pida
let restTimer, ready = false, later = [], was = {};
const send = (w, ch, v) => { if (w && !w.isDestroyed()) w.webContents.send(ch, v); };
/** Lo que no viene en init espera a que la ventana esté lista. */
const sendWin = (ch, v) => { if (!ready && ['summary', 'compose'].includes(ch)) later.push([ch, v]); else send(win, ch, v); };
async function restWindow() {
  const w = win, idle = () => w && w === win && !w.isDestroyed() && engine.session && !w.isVisible();
  if (!idle()) return;
  const tab = await w.webContents.executeJavaScript('resting()').catch(() => null); // null: hay algo a medio escribir
  if (!idle()) return;
  if (!tab) { restTimer = setTimeout(restWindow, REST); return; }
  was = { tab, bounds: w.getNormalBounds(), max: w.isMaximized() };
  w.destroy();
}
/* ---------- Calendarios por enlace ---------- */
async function fetchIcs(url) {
  const r = await net.fetch(url, { signal: AbortSignal.timeout(20000), credentials: 'omit' });
  if (!r.ok || Number(r.headers.get('content-length')) > 8e6) throw new Error('respuesta ' + r.status);
  const t = await r.text();
  if (t.length > 8e6) throw new Error('demasiado grande');
  return t;
}
/* ---------- Copias ---------- */
const COPY = [{ name: 'Copia de Flufli', extensions: ['flufli'] }];
async function backupAction(_e, what) {
  if (engine.session) return 'busy';
  if (what === 'save') {
    const file = process.env.FLUFLI_COPY && !app.isPackaged ? process.env.FLUFLI_COPY
      : (await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), `Flufli ${dayKey(new Date())}.flufli`), filters: COPY })).filePath;
    if (!file) return null;
    let sound = null;
    try { sound = state.customSound ? fs.readFileSync(store.soundFile, 'utf8') : null; } catch {}
    try { fs.writeFileSync(file, engine.pack(sound)); return 'saved'; } catch (e) { console.error('Copia:', e.message); return 'error'; }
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
    fs.writeFileSync(path.join(dir, `antes-de-recuperar-${Date.now()}.flufli`), engine.pack(null));
    if (d.sound) fs.writeFileSync(store.soundFile, d.sound);
  } catch (e) { console.error('Copia:', e.message); return 'error'; }
  engine.restore(d);
  return 'restored';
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
    width: 1060, height: 720, ...was.bounds, minWidth: 940, minHeight: 620, show: false,
    title: 'Flufli Pomodoro', icon: path.join(__dirname, '../build/icon.png'),
    backgroundColor: engine.dark ? '#2b2339' : '#dff1ea', webPreferences: webPreferences(),
  });
  win.removeMenu();
  lockDown(win);
  ready = false;
  const own = win, { tab, max } = was;
  was = {};
  win.loadFile(ui('index.html'), { hash: tab });
  win.once('ready-to-show', () => { if (own.isDestroyed()) return; if (max) own.maximize(); own.show(); });
  win.on('show', () => clearTimeout(restTimer));
  win.on('hide', () => { clearTimeout(restTimer); if (REST && engine.session) restTimer = setTimeout(restWindow, REST); });
  // Con una sesión en marcha, cerrar la ventana solo la esconde: Flufli sigue contando.
  win.on('close', (e) => { if (engine.session && !quitting) { e.preventDefault(); win.hide(); } });
  win.on('closed', () => { if (win !== own) return; clearTimeout(restTimer); win = null; ready = false; engine.windowClosed(); });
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
const petSize = (k = petScale()) => ({ width: Math.round((BASE.w + (engine.petFriend() ? BASE.friend : 0)) * k), height: Math.round(BASE.h * k) });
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
    if (engine.session && !quitting) engine.finish(); // p. ej. Alt+F4 sobre la mascota
  });
}
function endDrag() { if (drag) clearInterval(drag.timer); drag = null; }

/* Atajo de teclado: solo está cogido mientras hay una sesión. */
let keyOk = true;
function shortcut() {
  globalShortcut.unregisterAll();
  keyOk = true;
  if (!state.shortcut) return;
  try { keyOk = globalShortcut.register(state.shortcut, () => engine.hotkey()); } catch { keyOk = false; }
  if (!engine.session) globalShortcut.unregisterAll();
}

const host = {
  shortcut, shortcutOk: () => keyOk,
  version: app.getVersion(), scale: () => petScale(), theme: (dark) => { nativeTheme.themeSource = dark ? 'dark' : 'light'; },
  openPet() { zoomed = false; createPet(); setImmediate(shortcut); },
  closePet() { globalShortcut.unregisterAll(); if (!win && !quitting) createWindow(); const p = pet; pet = null; endDrag(); if (p && !p.isDestroyed()) p.destroy(); },
  placePet(resized) { if (!drag || resized) placePet(); if (resized) send(pet, 'scale', petScale()); },
  attention() { if (win) win.flashFrame(true); },
  raisePet() { if (pet) pet.moveTop(); },
  showWindow, hideWindow() { if (win) win.hide(); },
  fetchText: fetchIcs, copy: (t) => clipboard.writeText(t),
  saveSound(data) { try { fs.writeFileSync(store.soundFile, data); return true; } catch { return false; } },
  readSound() { try { return fs.readFileSync(store.soundFile, 'utf8'); } catch { return null; } },
  updates: { get: () => updates.get(), check: () => updates.check() },
  menuExtras: () => [{ label: 'Tamaño', submenu: [['Mini', 0.5], ['Pequeña', 0.75], ['Normal', 1], ['Grande', 1.5], ['Enorme', 2.2]].map(([label, k]) => ({ label, type: 'checkbox', checked: state.petSize === k, click: () => { setSize(k); engine.changed(); } })) }],
};

/* ---------- Mensajes de las ventanas ---------- */
const on = (ch, fn) => ipcMain.on(ch, (_e, ...a) => fn(...a));
function wire() {
  // Cada llamada del motor se atiende igual si la ventana espera respuesta (invoke) o no (send).
  const { init, ...calls } = engine.calls;
  ipcMain.handle('init', (e) => init(win && e.sender === win.webContents ? 'win' : 'pet'));
  for (const [name, fn] of Object.entries(calls)) { ipcMain.handle(name, (_e, ...a) => fn(...a)); on(name, fn); }
  ipcMain.handle('backup', backupAction);
  on('ready', () => { ready = true; for (const [ch, v] of later.splice(0)) send(win, ch, v); });
  on('resetPet', () => { state.petPos = null; placePet(); engine.changed(); });
  on('installUpdate', () => { if (!engine.session) { quitting = true; store.save(); updates.install(); } });
  on('petMenu', (programs) => { if (engine.session && pet) Menu.buildFromTemplate(engine.menu(programs)).popup({ window: pet }); });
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
    engine.changed();
  });
  let sizeSave;
  on('sizeBy', (f) => {
    if (!pet || drag || !Number.isFinite(f)) return;
    setSize(state.petSize * Math.min(1.5, Math.max(0.6, f)));
    clearTimeout(sizeSave);
    sizeSave = setTimeout(engine.changed, 500);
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
    } else if (!cancel) engine.calls.petClick();
  });
}

app.commandLine.appendSwitch('lang', 'es'); // fechas y horas en formato español
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('app.flufli.pomodoro');
  app.on('second-instance', showWindow);
  app.whenReady().then(() => {
    backup.daily(app.getPath('userData'), dayKey(new Date()));
    store = openStore(app.getPath('userData'));
    state = store.state;
    updates = startUpdates({ app, onChange: (s) => send(win, 'update', s) });
    engine = createEngine({ store, host, brokers: BROKERS, speed: SPEED, send: (to, ch, v) => (to === 'win' ? sendWin(ch, v) : send(pet, ch, v)) });
    wire();
    engine.start();
    createWindow();
    powerMonitor.on('suspend', () => {
      const s = engine.session;
      if (s && !s.waiting && !s.paused) engine.togglePause();
    });
    for (const ev of ['display-removed', 'display-metrics-changed']) screen.on(ev, placePet);
  });
  app.on('before-quit', () => { quitting = true; if (store) store.save(); if (engine) engine.bye(); });
  // Un momento después: al acabar una sesión puede que la ventana se esté volviendo a crear.
  app.on('window-all-closed', () => setImmediate(() => { if (!BrowserWindow.getAllWindows().length) app.quit(); }));
}
