// El motor de Flufli: sesión, notas, compañía y datos. Lo comparten el ordenador y el móvil.
// Cada plataforma pasa `store` (datos guardados) y `host` (ventanas, archivos y todo lo propio del sistema).
const core = require('./core');
const progress = require('./progress');
const bond = require('./bond');
const together = require('./together');
const notes = require('./notes');
const gifts = require('./gifts');
const study = require('./study');
const tasks = require('./tasks');
const cards = require('./cards');
const fun = require('./fun');
const backup = require('./backup');
const codes = require('./codes');
const { LEVEL } = require('./catalog');

const AMBIENTS = { no: 'Ninguno', auto: 'A juego con el fondo', lluvia: 'Lluvia', chimenea: 'Chimenea', bosque: 'Bosque', olas: 'Olas', noche: 'Noche de verano', marron: 'Ruido suave' };

/* host: version, scale(), openPet(), closePet(), placePet(), raisePet(), showWindow(), hideWindow(), theme(dark),
   fetchText(url), copy(texto), saveSound(datos), readSound(), updates { get, check, install }.
   Opcionales: menuExtras(), openLabel, sync(sesión), mobile.
   countSleep: en el móvil el sistema congela la app; lo que marque el reloj cuenta y se recupera con catchUp(). */
module.exports = function createEngine({ store, send: emit, host, speed: SPEED = 1, brokers, countSleep = false, zone = Intl.DateTimeFormat().resolvedOptions().timeZone }) {
const win = 'win', pet = 'pet';
const state = store.state;
let session = null, dark, link, box = store.readNotes(notes.empty()), winReady = false;
const pending = [];
const send = (to, ch, v) => emit(to, ch, v);
const both = (ch, v) => { send(win, ch, v); send(pet, ch, v); };

function publicState() {
  const { petPos, carryMs, friend, deviceId, faceSmall, others, person, elsewhere, brought, weekly, planTold, moods, feats, visitIn, visitAt, visitSeen, ...s } = state;
  s.roomCode = s.room && together.showCode(s.room);
  s.myCode = s.room && person && together.showPersonal(s.room, person);
  s.twin = twins().length > 0;
  s.rhythm = fun.rhythm(state);
  s.reyesNow = fun.reyesNow(state, new Date());
  s.cardsDue = cards.due(state, new Date()).length;
  s.shortcutOk = host.shortcutOk ? host.shortcutOk() : true;
  s.prog = progress.summary(state);
  s.upcoming = study.upcoming(state, new Date()).map((e) => ({ ...e, says: study.countdown(e), goal: study.planOf(state, e, new Date()) }));
  s.setPrices = Object.fromEntries(core.SETS.map((x) => [x.id, core.setPrice(state, x)]));
  const sun = core.sunTimes(new Date(), zone);
  return { ...s, dark, sunset: +sun.set, sunrise: +sun.rise };
}
function refreshTheme() {
  dark = core.isDark(state.theme, new Date(), zone);
  host.theme(dark);
}
function changed() {
  const news = [...progress.check(state), ...study.planNews(state, new Date())];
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
async function studyAction(what, arg) {
  if (what === 'quiz') return cards.pick(state, new Date(), { subjectId: state.subjectId, ...arg }).map((c) => ({ id: c.id, q: c.q, a: c.a, subject: (study.subject(state, c.s) || {}).name || null }));
  if (what === 'readIcs') return study.readIcs(arg);
  if (what === 'fetchIcs') {
    const url = study.icsUrl(arg);
    if (!url) return 'url';
    let events;
    try { events = study.readIcs(await host.fetchText(url)); } catch (e) { console.error('Calendario:', e.message); return 'net'; }
    if (events) { state.icsUrl = url; changed(); }
    return events;
  }
  let out = true;
  if (what === 'addSubject') { const x = study.addSubject(state, arg); if (x) state.subjectId = x.id; out = !!x; }
  if (what === 'renameSubject') study.renameSubject(state, arg.id, arg.name);
  if (what === 'removeSubject') study.removeSubject(state, arg);
  if (what === 'addExam') out = study.addExam(state, arg);
  if (what === 'removeExam') study.removeExam(state, arg);
  if (what === 'planExam') out = study.planExam(state, arg.id, arg.min);
  if (what === 'examSubject') study.examSubject(state, arg.id, arg.subject);
  if (what === 'addCard') out = cards.add(state, arg);
  if (what === 'addCards') out = cards.addMany(state, arg.text, arg.subjectId);
  if (what === 'removeCard') cards.remove(state, arg);
  if (what === 'gradeCard') out = cards.grade(state, arg.id, !!arg.ok, new Date());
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
const pack = (sound) => backup.pack(state, box, sound);
/** Cambia todos los datos por los de una copia ya leída con backup.unpack. */
function restore(d) {
  if (link) link.stop();
  link = null;
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, d.state);
  box = d.notes;
  if (state.room) state.brought = progress.rawWeek(state, new Date()); // eso ya lo cuenta el aparato de la copia
  store.saveNotes(box);
  lastCoins = state.coins;
  openRoom();
  changed();
  shownNotes = '';
  pushNotes();
  pushFriend(true);
}
/** Una vez al día, al empezar, recuerda el examen más cercano si quedan dos semanas o menos. */
function tellExam() {
  const list = study.upcoming(state, new Date()), k = study.dayKey(new Date());
  const plans = list.map((x) => [x, study.planOf(state, x, new Date())]).filter(([, p]) => p && p.left), e = list[0];
  if (!e || (e.days > 14 && !plans.length) || state.examTold === k) return;
  state.examTold = k;
  store.save();
  const today = plans.length ? `Hoy tocan ${plans[0][1].left} min de ${study.subject(state, plans[0][0].subjectId).name}` : null;
  setTimeout(() => notify([...(e.days <= 14 ? [study.countdown(e)] : []), ...(today ? [today] : [])]), 1500);
}
let lastPhase = '';
function pushSession() {
  both('session', session ? { ...session.view(), subject: (study.subject(state, state.subjectId) || {}).name || null } : null);
  const k = session ? [session.phase, session.paused, session.done, session.program.id].join() : '';
  if (k !== lastPhase) {
    lastPhase = k;
    if (host.sync) host.sync(session);
    if (link) link.publish();
    pushNotes();
    if (session && session.phase === 'rest' && !session.paused && session.toldNotes !== session.done) { session.toldNotes = session.done; tellNote(); }
    tellVisit();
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
    person: state.person, week: progress.deviceWeek(state, now), joint: state.joint,
    notes: true, invites: true, level: LEVEL, owned: state.owned, ...notes.acks(box),
  };
}
/* Aparatos: los míos (misma marca de persona) solo suman horas; los demás son la otra persona. */
const twins = () => (state.person ? Object.values(state.others).filter((f) => f.person === state.person) : []);
function gather() {
  const key = progress.weekKey(new Date()), mine = twins();
  state.elsewhere = mine.length ? mine.map((f) => f.week).filter((w) => w.key === key && w.daily).reduce((a, w) => progress.joinWeeks(a, w), { key, min: 0, daily: Array(7).fill(0), together: 0, programs: 0 }) : null;
  const f = together.merge(state.others, state.person);
  if (f) state.friend = f;
}
/** Lo último de un aparato. Se olvidan los que llevan dos semanas callados si esa persona tiene otro más nuevo. */
function heard(id, f) {
  state.others[id] = f;
  const all = Object.entries(state.others).sort((a, b) => b[1].ts - a[1].ts);
  state.others = Object.fromEntries(all.filter(([, x], i) => i < 8 && (Date.now() - x.ts < 14 * 864e5 || !all.slice(0, i).some(([, y]) => x.person && y.person === x.person))));
  gather();
}
/** La otra persona ahora mismo; si su móvil está bloqueado, se supone que sigue. */
const friendNow = () => (state.room ? together.presume(state.friend) : null);
const friendOnline = () => { const f = friendNow(); return !!f && f.online; };
const friendStudying = () => { const f = friendNow(); return !!f && f.online && f.phase === 'study' && !f.paused && f.endsAt > Date.now(); };
const canJoin = () => !session && friendStudying() && !friendNow().guess && state.friend.endsAt - Date.now() > 60000;
/** Los dos en marcha y descuadrados más de 5 segundos. Solo con lo que ha dicho la otra persona, no con lo que suponemos. */
function canSync() {
  const f = session && session.phase !== 'finished' ? friendNow() : null, p = session && session.program;
  if (!f || !f.online || f.guess || f.paused || !['study', 'rest'].includes(f.phase) || f.endsAt - Date.now() < 5000) return false;
  return session.paused || session.phase !== f.phase || session.done !== f.done || ['study', 'rest', 'blocks'].some((k) => p[k] !== f.program[k])
    || Math.abs(f.endsAt - last - session.left) > 5000;
}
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
  const v = notesView(), k = JSON.stringify([v.canOpen, v.in.map((n) => [n.ts, n.read, n.heart]), v.out.map((n) => [n.ts, n.status, n.heart])]);
  if (k !== shownNotes) { shownNotes = k; both('notes', v); }
  tellHearts();
}
/** Le ha gustado una nota tuya: se dice cuando no estés estudiando. */
function tellHearts() {
  const n = box.out.filter((x) => x.heart && !x.heartTold);
  if (!n.length || !canOpenNotes()) return;
  for (const x of n) x.heartTold = true;
  store.saveNotes(box);
  notify([`A ${state.friend ? state.friend.name : 'tu compañía'} le ha encantado ${n.length === 1 ? 'tu nota' : 'lo que le has escrito'}`]);
}
const tellNote = () => { const n = box.in.filter((x) => !x.read); if (n.length && canOpenNotes()) notify([n.length === 1 ? `${n[0].from} te ha dejado ${n[0].gift ? 'un regalo' : 'una nota'}` : `Tienes ${n.length} notas sin abrir`]); };
/* Visitas: la mascota de la otra persona pasa a saludar y deja un detalle. Nunca mientras estudias: espera al descanso. */
function tellVisit() {
  const v = state.visitIn, f = state.friend;
  if (!v || !f || (session ? session.phase !== 'rest' : !winReady)) return;
  state.visitIn = null;
  state.souvenirs[v.gift] = (state.souvenirs[v.gift] || 0) + 1;
  const news = bond.grow(state, fun.VISIT_BOND);
  lastCoins = state.coins;
  both('visit', { gift: v.gift, name: f.name, face: f.face, worn: f.worn });
  notify([`${f.name} ha venido a verte y te ha dejado ${fun.SOUVENIRS[v.gift]}`]);
  changed();
  notify(news);
}
const canVisit = () => !!link && link.connected() && !!state.friend && state.friend.level >= 9 && Date.now() - state.visitAt >= fun.VISIT_EVERY;
function visitFriend() {
  if (!link || !state.friend || !link.connected()) return { ok: false, why: 'net' };
  if (!canVisit()) return { ok: false, why: state.friend.level < 9 ? 'old' : 'wait' };
  const gift = fun.souvenir();
  state.visitAt = Date.now();
  link.visit({ ts: state.visitAt, gift });
  store.save();
  pushFriend(true);
  return { ok: true, gift, name: fun.SOUVENIRS[gift] };
}
/* Piedra, papel o tijera. Contra la otra persona, cada app espera a tener las dos manos antes de enseñar nada. */
const DUEL = 45000, resting = () => !!session && session.phase === 'rest' && !session.paused;
let mineHand = null, theirHand = null;
const canDuel = () => { const f = resting() && link && link.connected() ? friendNow() : null; return !!f && f.online && !f.guess && !f.paused && f.phase === 'rest' && f.level >= 9; };
function scored(res) {
  fun.played(state, res);
  const r = bond.interact(state, session, 'ppt');
  lastCoins = state.coins;
  changed();
  pushSession();
  if (r.news) notify(r.news);
}
function settleDuel() {
  const now = Date.now(), ok = (h) => h && now - h.at < DUEL;
  if (!ok(mineHand) || !ok(theirHand) || !resting()) return;
  const mine = mineHand.hand, theirs = theirHand.hand, res = fun.beats(mine, theirs);
  mineHand = theirHand = null;
  state.duel[res > 0 ? 'win' : res < 0 ? 'lose' : 'draw']++;
  scored(res);
  send(pet, 'duel', { mine, theirs, res, win: state.duel.win, lose: state.duel.lose });
}
function ppt(hand, rival) {
  if (!resting() || !fun.HANDS.includes(hand)) return null;
  if (rival) {
    if (!canDuel()) return null;
    mineHand = { hand, at: Date.now() };
    link.game({ hand });
    settleDuel();
    return { wait: true };
  }
  const theirs = fun.HANDS[Math.floor(Math.random() * 3)], res = fun.beats(hand, theirs);
  scored(res);
  return { mine: hand, theirs, res };
}
let shownFriend = '', beside = false, inviteIn = null;
/** La invitación que hemos mandado y sigue en pie. */
const inviteOut = () => (state.invite && state.invite.until > Date.now() ? state.invite : null);
function pushFriend(force) {
  if (state.room) gather(); // el aparato que se ve puede cambiar con el tiempo
  const v = state.room ? { linked: true, connected: !!link && link.connected(), friend: state.friend && { ...friendNow(), canJoin: canJoin(), canSync: canSync(), canVisit: canVisit(), canDuel: canDuel() }, invited: inviteIn && !session && inviteIn.until > Date.now() ? { ts: inviteIn.ts, program: inviteIn.program } : null, waiting: !!inviteOut() } : { linked: false };
  const k = JSON.stringify(v);
  if (!force && k === shownFriend) return;
  shownFriend = k;
  both('friend', v);
  const b = petFriend();
  if (b !== beside) { beside = b; host.placePet(); }
}
const petFriend = () => !!session && state.showFriend && friendOnline();
function openRoom() {
  if (link) link.stop();
  link = null;
  if (!state.room) return;
  state.deviceId ||= require('crypto').randomBytes(8).toString('hex');
  state.person ||= together.newPerson();
  link = together.connect({
    code: state.room, id: state.deviceId, me: myStatus, person: () => state.person, brokers, onStatus: () => pushFriend(),
    onGone(id) {
      if (!state.others[id]) return;
      delete state.others[id];
      gather();
      store.save();
      both('state', publicState());
      pushFriend();
    },
    onFriend(said, id) {
      const own = said.person === state.person && !!said.person, first = !state.friend && !own, newGoal = said.joint.at > state.joint.at, twin = twins().length;
      heard(id, said);
      const f = own ? said : state.friend;
      if (!f) return;
      if (newGoal) state.joint = f.joint; // manda la última persona que cambió la meta
      const news = progress.check(state);
      store.save();
      if (own) { // mi otro aparato: lo que ya he abierto allí, aquí también cuenta como abierto
        const old = box.in.filter((n) => !n.read && said.read.includes(n.ts));
        for (const n of old) n.read = true;
        if (old.length) { store.saveNotes(box); link.publish(); pushNotes(); }
        both('state', publicState());
        if (!twin) news.push('Conectado con tu otro aparato');
        notify(news);
        return pushFriend();
      }
      const r = notes.settle(box, f.got, f.read, f.hearts);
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
    onVisit(raw) {
      const v = fun.cleanVisit(raw);
      if (!v || v.ts <= state.visitSeen) return;
      state.visitSeen = v.ts;
      state.visitIn = v;
      store.save();
      tellVisit();
    },
    onGame(raw) {
      if (!fun.HANDS.includes(raw.hand) || !resting()) return;
      theirHand = { hand: raw.hand, at: Date.now() };
      if (!mineHand || Date.now() - mineHand.at >= DUEL) { mineHand = null; send(pet, 'duel', { asked: true }); }
      settleDuel();
    },
    onInvite(i) {
      if (!i) return;
      inviteIn = i.cancel || i.ts <= state.inviteSeen ? null : i;
      pushFriend();
      if (inviteIn && !session && host.attention) host.attention();
    },
    onAnswer(a) {
      const out = state.invite, name = state.friend ? state.friend.name : 'Tu compañía';
      if (a.own) { if (inviteIn && a.to === inviteIn.ts) inviteIn = null; state.inviteSeen = Math.max(state.inviteSeen, a.to); return pushFriend(); } // contestada en mi otro aparato
      if (!out || a.to !== out.ts) return;
      state.invite = null;
      store.save();
      pushFriend();
      if (!a.yes) return notify([`${name} no puede ahora`]);
      const late = Date.now() - a.at;
      if (session || late > 5 * 60000 || late >= out.program.study * 60000) return notify([`${name} ha empezado a estudiar`]);
      begin(new core.Session(state, out.program), late);
    },
    onCheer() { if (state.friend) { notify([`${state.friend.name} te manda ánimos`]); send(pet, 'react', 'hop'); } },
  });
}
function setRoom(code, person = null) {
  if (link) link.stop(code !== state.room);
  link = null;
  // Los regalos que no llegaron a entregarse se devuelven.
  for (const n of box.out) if (n.status === 'sent' && n.paid) state.coins += n.paid;
  box.out = [];
  box.seen = [];
  store.saveNotes(box);
  Object.assign(state, { room: code, friend: null, person, others: {}, elsewhere: null, joint: { min: state.joint.min, at: 0 }, invite: null });
  inviteIn = null;
  openRoom();
  changed();
  pushFriend(true);
  pushNotes();
}
/** «¿Estudiamos?»: al aceptar, empezáis los dos a la vez con el programa de quien invita. */
function invite(on) {
  if (!link || session) return false;
  if (on === false) { state.invite = null; link.invite({ cancel: true }); } else {
    if (!state.friend || !state.friend.invites || !link.connected()) return false;
    const { id, name, study: s, rest, blocks } = core.findProgram(state, state.programId), ts = Date.now();
    state.invite = { ts, until: ts + 600000, program: { id, name, study: s, rest, blocks } };
    link.invite({ ts, program: { name, study: s, rest, blocks } });
  }
  store.save();
  pushFriend();
  return true;
}
function answer(yes) {
  const i = inviteIn;
  inviteIn = null;
  if (!i || !link) return false;
  state.inviteSeen = i.ts;
  store.save();
  const late = i.until <= Date.now();
  if (!late) link.answer({ to: i.ts, yes: !!yes });
  pushFriend();
  if (!yes || late || session) return false;
  begin(new core.Session(state, { id: 'juntos', ...i.program }));
  return true;
}
let lastCheerSent = 0;
function cheer() {
  if (!link || !link.connected() || !friendOnline() || Date.now() - lastCheerSent < 10000) return false;
  lastCheerSent = Date.now();
  link.cheer();
  return true;
}

/* ---------- Sesión ---------- */
function startSession(withFriend) {
  if (session) return host.hideWindow();
  let next;
  if (withFriend === true) {
    if (!canJoin()) return pushFriend(true);
    const f = state.friend;
    next = new core.Session(state, { id: 'juntos', ...f.program }, { left: f.endsAt - Date.now(), done: f.done });
  } else next = new core.Session(state, core.findProgram(state, state.programId));
  if (inviteOut()) invite(false); // ya no se espera a nadie
  begin(next);
}
/** late: lo que hace que empezó la otra persona, para ir a la par. */
function begin(next, late = 0) {
  session = next;
  if (late > 0) session.left = Math.max(1000, session.left - late);
  beside = petFriend();
  last = Date.now();
  host.openPet();
  pushSession();
  tellExam();
  host.hideWindow();
}
let lastRun = null; // la última sesión, hasta que digas qué tal ha ido
function finish() {
  if (!session) return;
  const summary = session.view();
  lastRun = summary.minutes >= 5 ? { at: Date.now() - summary.minutes * 30000, min: summary.minutes, subjectId: state.subjectId } : null;
  summary.rate = !!lastRun;
  session = null;
  host.closePet();
  changed();
  pushSession();
  host.showWindow();
  send(win, 'summary', summary);
  recap();
  tellVisit();
}
function clickPet(at = Date.now()) {
  if (!session) return;
  const r = session.click();
  if (r === 'end') return finish();
  if (r === 'pet') return send(pet, 'react', 'touch');
  send(pet, 'hush');
  last = at;
  pushSession();
}
function togglePause(at = Date.now()) {
  if (!session || session.waiting) return;
  session.paused = !session.paused;
  last = at;
  store.save();
  pushSession();
}
function extend(at = Date.now()) {
  if (!session) return false;
  const rang = session.waiting;
  if (!session.extend()) return false;
  if (rang) { send(pet, 'hush'); last = at; }
  store.save();
  lastPhase = ''; // se cuenta a la notificación y a la otra persona
  pushSession();
  return true;
}
/** Botón «Sincronizar»: yo me pongo donde va la otra persona. */
function syncFriend() {
  if (!canSync()) return false;
  if (session.waiting) send(pet, 'hush');
  last = Date.now();
  session.align(friendNow(), last);
  store.save();
  lastPhase = '';
  pushSession();
  pushFriend();
  return true;
}
function switchTo(id) {
  if (!session || !session.switchProgram(core.findProgram(state, id))) return;
  state.programId = id;
  changed();
  pushSession();
}
/** Opciones del menú de la mascota, con la forma que entiende Electron. */
function menu(onlyPrograms) {
  if (!session) return [];
  const programs = core.allPrograms(state).map((p) => ({
    label: `${p.name}  (${p.study}/${p.rest} min, ${p.blocks} bloques)`, type: 'radio',
    checked: p.id === session.program.id, click: () => switchTo(p.id),
  }));
  return onlyPrograms ? programs : [
    { label: session.paused ? 'Reanudar' : 'Pausar', enabled: !session.waiting, click: () => togglePause() },
    ...(session.canExtend ? [{ label: '5 minutos más', click: () => extend() }] : []),
    session.canSwitch
      ? { label: 'Cambiar programa', submenu: programs }
      : { label: 'Cambiar programa (en el descanso)', enabled: false },
    ...(canSync() ? [{ label: `Sincronizar con ${state.friend.name}`, click: syncFriend }] : []),
    ...(friendOnline() ? [{ label: `Mandar ánimos a ${state.friend.name}`, click: cheer }] : []),
    ...(state.friend && state.friend.notes ? [{ label: `Escribir una nota a ${state.friend.name}`, click: () => { host.showWindow(); send(win, 'compose'); } }] : []),
    ...(state.subjects.some((x) => !x.hidden) ? [{ label: 'Asignatura', submenu: [{ id: null, name: 'Ninguna en concreto' }, ...state.subjects.filter((x) => !x.hidden)].map((x) => ({ label: x.name, type: 'radio', checked: x.id === state.subjectId, click: () => { state.subjectId = x.id; changed(); pushSession(); } })) }] : []),
    ...(host.menuExtras ? host.menuExtras() : []),
    { label: 'Sonido de ambiente', submenu: Object.entries(AMBIENTS).map(([k, t]) => ({ label: t, type: 'radio', checked: k === state.ambient, click: () => { core.applySettings(state, { ambient: k }); changed(); } })) },
    { label: host.openLabel || 'Abrir la ventana', click: host.showWindow },
    { type: 'separator' },
    { label: 'Terminar la sesión', click: () => finish() },
  ];
}


let last = Date.now(), lastSecond = null, lastCoins = 0, lastSave = 0;
/** Avanza el reloj hasta la hora `now`. Devuelve true si ha sonado el timbre. */
function advance(now) {
  const from = last, dt = Math.max(0, now - last);
  last = now;
  if (session.phase === 'study' && !session.paused && friendStudying()) { const ms = Math.min(dt * SPEED, session.left); state.togetherMs += ms; progress.mark(state, new Date(now)).togetherMs += ms; }
  // Si por medio ha pasado la medianoche, cada día se lleva sus minutos.
  const d = new Date(now), midnight = +new Date(d.getFullYear(), d.getMonth(), d.getDate());
  let rang = false;
  if (from < midnight && dt) rang = session.tick(Math.min(midnight - from, dt) * SPEED, new Date(from));
  if (!rang) rang = session.tick((from < midnight ? now - midnight : dt) * SPEED, d);
  if (rang) {
    changed();
    pushSession();
    host.raisePet();
    send(pet, 'ring', session.phase === 'restDone' ? 'bellRest' : 'bellStudy');
  }
  return rang;
}
function loop() {
  const now = Date.now(), dt = now - last;
  if (!session) { last = now; return; }
  if (countSleep && dt > 2500) return void host.catchUp();
  // Un salto grande significa que el ordenador ha dormido: ese rato no cuenta como estudio.
  if (!countSleep && dt > 15000 && !session.waiting) {
    last = now;
    session.paused = true;
    return pushSession();
  }
  if (advance(now)) return;
  tell(now);
}
function tell(now) {
  const sec = Math.ceil(session.left / 1000);
  if (sec !== lastSecond) { lastSecond = sec; pushSession(); }
  if (state.coins !== lastCoins) { changed(); lastCoins = state.coins; }
  if (now - lastSave > 20000 && session.phase === 'study') { lastSave = now; store.save(); }
}
/** Lo que se pulsó en la notificación mientras la app dormía, en orden y a su hora: [{ at, what: 'click' | 'pause' }]. */
function replay(events) {
  for (const e of events) {
    if (!session) break;
    advance(Math.max(last, Math.min(e.at, Date.now())));
    if (e.what === 'more') extend(e.at);
    else if (e.what === 'pause') { if (!session.paused) togglePause(e.at); } else if (session.phase !== 'finished' && (session.waiting || session.paused)) clickPet(e.at);
  }
  if (session) { const now = Date.now(); if (!advance(now)) tell(now); }
}
/** Sesión en marcha para guardarla junto a los datos, y para seguirla si el sistema cierra la app. */
const live = () => session && { ...session.snapshot(), at: last };
function resume(snap) {
  if (session || !snap) return;
  session = core.Session.restore(state, snap);
  last = snap.at;
  lastPhase = '';
  beside = petFriend();
  host.openPet();
  host.hideWindow();
}

/** Los lunes, o la primera vez que se abre esa semana: cómo fue la anterior. */
function recap() {
  const now = new Date(), week = progress.weekKey(now);
  if (state.weekSeen === week || session) return;
  if (!state.weekSeen) { state.weekSeen = week; return store.save(); } // recién instalado
  if (!winReady) return;
  state.weekSeen = week;
  store.save();
  const r = progress.lastWeek(state, now);
  if (r) send(win, 'recap', r);
}
/** En el móvil, con la app a la vista o no. A oscuras no corre nada: el reloj lo lleva Android. */
let timers = [];
function awake(on) {
  timers.forEach(clearInterval);
  timers = on ? [setInterval(() => pushFriend(), 5000), setInterval(loop, countSleep ? 500 : 200), setInterval(daily, 30000)] : [];
  if (on) { daily(); pushFriend(); }
}
let today;
function daily() {
  const was = dark, k = study.dayKey(new Date()), next = k !== today;
  today = k;
  if (next) tasks.tidyUp(state, k);
  refreshTheme();
  if (was !== dark || next) both('state', publicState());
  recap();
}

/** El atajo de teclado: pausa, sigue, o pasa al siguiente bloque si ha sonado el timbre. */
function hotkey() {
  if (!session) return;
  if (session.waiting) clickPet(); else togglePause();
}
const calls = {
  init(who) {
    if (who === win) { winReady = true; setTimeout(() => { recap(); tellVisit(); }, 1200); }
    return {
      friend: JSON.parse(shownFriend || '{"linked":false}'), notices: who === win ? pending.splice(0) : [],
      notes: notesView(), replies: notes.REPLIES, souvenirs: fun.SOUVENIRS, shortcuts: core.SHORTCUTS, snacks: bond.SNACKS, ideas: bond.IDEAS,
      colors: study.COLORS, maxDecor: core.MAX_DECOR, scale: host.scale(), mobile: !!host.mobile,
      state: publicState(), session: session ? session.view() : null,
      items: core.ITEMS, sets: core.SETS, bells: core.BELLS,
      programs: core.PROGRAMS, version: host.version, update: host.updates.get(),
    };
  },
  set(patch) {
    const size = state.petSize;
    core.applySettings(state, patch);
    if (patch && 'shortcut' in patch && host.shortcut) host.shortcut();
    if (size !== state.petSize) host.placePet(true);
    changed();
    pushFriend();
    if (session && host.sync) host.sync(session);
  },
  buy(id) { const ok = core.buy(state, id); if (ok) changed(); return ok; },
  useSet(id) { const ok = core.useSet(state, id); if (ok) changed(); return ok; },
  wear(id) { if (core.wear(state, id)) changed(); },
  moveDecor(id, x, y) { if (core.moveDecor(state, id, x, y)) changed(); },
  addProgram(p) { core.addProgram(state, p || {}); changed(); },
  removeProgram(id) { core.removeProgram(state, id); changed(); },
  async setSound(name, data) {
    if (typeof data !== 'string' || !/^data:(audio|video)\//.test(data) || data.length > 3e7) return false;
    if (!(await host.saveSound(data))) return false;
    state.customSound = String(name).slice(0, 60);
    changed();
    return true;
  },
  getSound: () => host.readSound(),
  checkUpdate: () => host.updates.check(),
  start: () => startSession(),
  startWith: () => startSession(true),
  createRoom() { if (!state.room) setRoom(together.newCode()); },
  /** Vale el código de la pareja y el personal, que además dice quién soy. */
  joinRoom(text) {
    const mine = together.parsePersonal(text), c = mine ? mine.room : together.parseCode(text);
    if (!c) return false;
    if (state.room !== c) setRoom(c, mine && mine.person);
    else if (mine && mine.person !== state.person) { state.person = mine.person; state.friend = null; gather(); changed(); link.publish(); pushFriend(true); }
    return true;
  },
  leaveRoom: () => setRoom(null),
  copyCode(mine) { if (state.room) host.copy(mine === true ? together.showPersonal(state.room, state.person) : together.showCode(state.room)); },
  cheer,
  sendNote(raw) {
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
  },
  openNote(ts) {
    const n = box.in.find((x) => x.ts === ts);
    if (!n || (!n.read && !canOpenNotes())) return null;
    if (!n.read) {
      n.read = true;
      if (n.gift) { const extra = gifts.accept(state, n.gift); lastCoins = state.coins; changed(); if (extra) notify([`Ya tenías parte del regalo: +${extra} monedas`]); }
      if (n.cards) {
        const x = n.cards.subject ? study.addSubject(state, n.cards.subject) : null, got = n.cards.list.filter((c) => cards.add(state, { ...c, subjectId: x && x.id })).length;
        changed();
        notify([got ? `${got === 1 ? 'Una pregunta más' : `${got} preguntas más`} para repasar` : 'Ya tenías esas preguntas']);
      }
      store.saveNotes(box); if (link) link.publish(); pushNotes();
    }
    return withGift(n);
  },
  heartNote(ts) {
    const n = box.in.find((x) => x.ts === ts && x.read);
    if (!n) return false;
    n.heart = true;
    store.saveNotes(box);
    if (link) link.publish();
    pushNotes();
    return true;
  },
  /** Manda las preguntas de una asignatura dentro de una nota. */
  sendCards(sid) {
    const list = cards.of(state, sid || null).slice(-cards.SEND), x = study.subject(state, sid);
    if (!list.length || !state.friend) return 'no';
    if (state.friend.level < 9) return 'old';
    return calls.sendNote({ text: `Te mando ${list.length === 1 ? 'una pregunta' : `${list.length} preguntas`}${x ? ` de ${x.name}` : ''} para repasar`, paper: 2, cards: { subject: x ? x.name : '', list } });
  },
  visitFriend, ppt,
  rate(v) { const ok = fun.rate(state, lastRun, v); lastRun = null; if (ok) changed(); return ok; },
  openReyes() { const r = fun.openReyes(state, new Date()); if (r) { lastCoins = state.coins; changed(); } return r; },
  wearGift(ts) { const n = box.in.find((x) => x.ts === ts && x.read && x.gift); if (n) { gifts.wear(state, n.gift); changed(); } },
  study: studyAction,
  redeem(code) { const r = codes.redeem(state, code); if (r && r.items) changed(); return r && r.items ? { id: r.id, name: r.name } : r; },
  deleteNote(ts) { box.in = box.in.filter((x) => x.ts !== ts); store.saveNotes(box); pushNotes(); },
  extend: () => extend(), syncFriend, invite, answer,
  hide: () => host.hideWindow(),
  pause: () => togglePause(),
  stop: () => finish(),
  petClick: () => clickPet(),
  interact(kind, arg) {
    const r = bond.interact(state, session, kind, arg);
    if (r.ok) { lastCoins = state.coins; changed(); pushSession(); notify(r.news); }
    return r;
  },
};
function start() {
  tasks.tidyUp(state, study.dayKey(new Date()));
  lastCoins = state.coins;
  refreshTheme();
  notify(progress.check(state));
  lastCoins = state.coins;
  openRoom();
  pushFriend(true);
  today = study.dayKey(new Date());
  awake(true);
}
return {
  calls, start, hotkey, menu, changed, finish, togglePause, pack, restore, replay, live, resume, petFriend, state,
  get session() { return session; }, get dark() { return dark; },
  windowClosed() { winReady = false; }, bye() { if (link) link.bye(); }, awake, inviting: () => !!inviteOut(),
  reconnect() { if (link) link.wake(); }, disconnect(after) { if (link) link.sleep(after); },
};
};
module.exports.AMBIENTS = AMBIENTS;
