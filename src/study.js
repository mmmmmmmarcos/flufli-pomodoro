// Asignaturas, exámenes e importación de calendarios (.ics). Lógica pura.
const COLORS = ['#f0708f', '#f29a4a', '#e3b934', '#5fb878', '#48b3b8', '#5b95e0', '#9a7be0', '#c77bc0'];
const EXAM = /ex[aà]me?n|parcial|\bfinal(es)?\b|prueba|\bcontrol\b|\btests?\b|recuperaci|evaluaci|\bquiz\b|midterm|\bPAU\b|selectividad|EBAU|EvAU/i;
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const validDay = (t) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t); return !!m && dayKey(new Date(+m[1], m[2] - 1, +m[3], 12)) === t; };
const plain = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const id = (p, list) => p + Date.now().toString(36) + list.length;
const title = (t, max = 60) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, max);

function addSubject(s, name) {
  const n = title(name, 28);
  if (!n) return null;
  const old = s.subjects.find((x) => plain(x.name) === plain(n));
  if (old) { old.hidden = false; return old; }
  if (s.subjects.filter((x) => !x.hidden).length >= 16) return null;
  const x = { id: id('a', s.subjects), name: n, color: COLORS[s.subjects.length % COLORS.length], hidden: false };
  s.subjects.push(x);
  return x;
}
function renameSubject(s, sid, name) { const x = s.subjects.find((y) => y.id === sid), n = title(name, 28); if (x && n) x.name = n; }
/** Se quita de las listas, pero sus horas se conservan. */
function removeSubject(s, sid) { const x = s.subjects.find((y) => y.id === sid); if (x) x.hidden = true; if (s.subjectId === sid) s.subjectId = null; }
const subject = (s, sid) => s.subjects.find((x) => x.id === sid) || null;

const guess = (s, text) => {
  const t = plain(text);
  const hit = s.subjects.filter((x) => !x.hidden && t.includes(plain(x.name))).sort((a, b) => b.name.length - a.name.length)[0];
  return hit ? hit.id : null;
};
function addExam(s, e) {
  const t = title(e && e.title), date = e && e.date;
  if (!t || !validDay(date)) return false;
  const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time) ? e.time : null, uid = e.uid ? String(e.uid).slice(0, 200) : null;
  const sid = subject(s, e.subjectId) ? e.subjectId : guess(s, t);
  // Al volver a importar: si cambió de fecha se mueve, y nunca se duplica.
  const old = s.exams.find((x) => (uid && x.uid === uid) || (x.title === t && x.date === date));
  if (old) { Object.assign(old, { title: t, date, time, uid: uid || old.uid }); return false; }
  if (s.exams.length >= 200) return false;
  s.exams.push({ id: id('e', s.exams) + Math.random().toString(36).slice(2, 5), title: t, date, time, uid, subjectId: sid });
  return true;
}
const removeExam = (s, eid) => { s.exams = s.exams.filter((x) => x.id !== eid); };
const daysTo = (date, now) => { const [y, m, d] = date.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); };
const upcoming = (s, now) => s.exams.map((e) => ({ ...e, days: daysTo(e.date, now) })).filter((e) => e.days >= 0).sort((a, b) => a.days - b.days || (a.time || '').localeCompare(b.time || ''));
const countdown = (e) => (e.days === 0 ? `Hoy: ${e.title}. ¡Mucha suerte!` : e.days === 1 ? `Mañana: ${e.title}` : `Quedan ${e.days} días: ${e.title}`);

/* ---------- .ics ---------- */
const unescape = (t) => t.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1');
function when(line) {
  const v = line.slice(line.lastIndexOf(':') + 1).trim(), m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?/.exec(v);
  if (!m) return null;
  if (m[7]) { const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])); return { date: dayKey(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }; }
  return { date: `${m[1]}-${m[2]}-${m[3]}`, time: m[4] ? `${m[4]}:${m[5]}` : null };
}
/** Eventos de hoy en adelante, ordenados. exam: true si el título suena a examen. null si no es un calendario. */
function readIcs(text, now = new Date()) {
  if (typeof text !== 'string' || !/BEGIN:VCALENDAR/i.test(text)) return null;
  const out = [], today = dayKey(now);
  let e = null, depth = 0;
  for (const line of text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    const name = line.split(/[:;]/, 1)[0].toUpperCase();
    if (/^BEGIN:VEVENT/i.test(line)) { e = {}; depth = 0; }
    else if (!e) continue;
    else if (name === 'BEGIN') depth++; // avisos dentro del evento
    else if (/^END:VEVENT/i.test(line)) {
      if (e.title && e.at && validDay(e.at.date) && e.at.date >= today && !e.cancelled) out.push({ uid: e.uid ? e.uid + (e.rec || '') : null, title: e.title, ...e.at, exam: EXAM.test(e.title) });
      e = null;
    } else if (name === 'END') depth--;
    else if (depth) continue;
    else if (name === 'SUMMARY') e.title = title(unescape(line.slice(line.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/) + 1)));
    else if (name === 'DTSTART') e.at = when(line);
    else if (name === 'UID') e.uid = line.slice(4).trim();
    else if (name === 'RECURRENCE-ID') e.rec = '#' + line.slice(line.lastIndexOf(':') + 1).trim();
    else if (name === 'STATUS') e.cancelled = /CANCELLED/i.test(line);
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '')).slice(0, 400);
}
function icsUrl(text) {
  try { const u = new URL(String(text).trim().replace(/^webcals?:/i, 'https:')); return u.protocol === 'https:' ? u.href : null; } catch { return null; }
}
module.exports = { COLORS, addSubject, renameSubject, removeSubject, subject, addExam, removeExam, upcoming, countdown, readIcs, icsUrl, dayKey };
