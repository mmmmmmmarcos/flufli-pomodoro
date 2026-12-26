// Editor de notas: texto encima de un lienzo para dibujar. Usa $, toast, link y flufli de app.js.
const Editor = (() => {
  const el = (id) => document.getElementById(id), INKS = ['#3b3157', '#f0567a', '#f28a3c', '#49a86b', '#4b8fdb', '#9a6bdc'];
  const ink = el('ink'), g = ink.getContext('2d', { willReadFrequently: true }), text = el('edText');
  let tool = 'write', color = INKS[0], width = 5, paper = 0, last = null, undo = [], prev = '', gift = null;
  el('inks').innerHTML = INKS.map((c, i) => `<button class="dot" data-ink="${c}" style="--c:${c}" aria-label="Color ${i + 1}"></button>`).join('');
  el('papers').innerHTML = ['Rayas', 'Lunares', 'Cuadros', 'Marco'].map((t, i) => `<button class="sheet" data-paper="${i}"><i class="note paper-${i}"></i>${t}</button>`).join('');
  function sync() {
    const mark = (sel, on) => { for (const b of el('editor').querySelectorAll(sel)) b.setAttribute('aria-pressed', on(b.dataset)); };
    mark('[data-tool]', (d) => d.tool === tool);
    mark('[data-ink]', (d) => d.ink === color);
    mark('[data-w]', (d) => Number(d.w) === width);
    mark('[data-paper]', (d) => Number(d.paper) === paper);
    el('paper').className = `note paper-${paper} t-${tool}`;
    el('edUndo').disabled = !undo.length;
    el('edGift').innerHTML = gift ? `<span class="picked">${giftArt(gift)}<b>${clean(gift.name)}</b></span><button data-gift="no">Quitar regalo</button>` : '<button data-gift="pick">Añadir un regalo</button>';
  }
  /** Lo que se le puede regalar, con lo que cuesta según lo que ya tiene. */
  function options() {
    const theirs = link.friend.owned, knows = (i) => (i.since || 0) <= link.friend.level, view = (x, items, set, price) => ({ id: x.id, name: x.name, items, set, price });
    const sets = data.sets.filter((x) => x.items.every((i) => knows(itemById(i)))).map((x) => { const left = x.items.filter((i) => !theirs.includes(i)); return left.length ? view(x, x.items.map(itemById), true, Math.round(left.reduce((n, i) => n + itemById(i).price, 0) * 0.85)) : null; }).filter(Boolean);
    return [...sets, ...data.items.filter((i) => i.price > 0 && knows(i) && !theirs.includes(i.id)).map((i) => view(i, [i], false, i.price)).sort((a, b) => a.price - b.price)];
  }
  let shown = [];
  function pickGift() {
    shown = options().sort((a, b) => (a.price > state.coins) - (b.price > state.coins)); // primero lo que puedes pagar
    el('gfTitle').textContent = `Un regalo para ${link.friend.name}`;
    el('gfList').innerHTML = `<div class="shop">${shown.map((o, i) => `<button class="item k-${o.set ? 'fur' : o.items[0].slot}" data-i="${i}"${o.price > state.coins ? ' disabled' : ''}>${giftArt(o)}<span>${clean(o.name)}</span><small><span class="coin s"></span>${o.price}</small></button>`).join('')}</div>`;
    el('gifts').showModal();
  }
  el('gfList').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { gift = shown[Number(b.dataset.i)]; el('gifts').close(); sync(); } });
  el('gfNo').onclick = () => el('gifts').close();
  const snap = () => { undo.push(g.getImageData(0, 0, 400, 400)); if (undo.length > 25) undo.shift(); };
  const blank = () => !g.getImageData(0, 0, 400, 400).data.some((v, i) => i % 4 === 3 && v);
  function pos(e) { const r = ink.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 400, y: ((e.clientY - r.top) / r.height) * 400 }; }
  function stroke(a, b) {
    g.globalCompositeOperation = tool === 'erase' ? 'destination-out' : 'source-over';
    g.strokeStyle = color;
    g.lineWidth = tool === 'erase' ? width * 3 : width;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y + 0.01); g.stroke();
  }
  ink.addEventListener('pointerdown', (e) => { if (e.button) return; ink.setPointerCapture(e.pointerId); snap(); last = pos(e); stroke(last, last); sync(); });
  ink.addEventListener('pointermove', (e) => { if (!last) return; for (const q of e.getCoalescedEvents?.() || [e]) { const p = pos(q); stroke(last, p); last = p; } });
  for (const ev of ['pointerup', 'pointercancel']) ink.addEventListener(ev, () => { last = null; });
  // Si el texto ya no cabe en el papel, no deja seguir.
  text.addEventListener('input', () => { if (text.scrollHeight > text.clientHeight + 2) { const at = text.selectionStart - (text.value.length - prev.length); text.value = prev; text.setSelectionRange(at, at); } else prev = text.value; });
  el('editor').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.gift === 'pick') pickGift();
    if (d.gift === 'no') { gift = null; sync(); }
    if (d.tool) { tool = d.tool; sync(); if (tool === 'write') text.focus(); }
    if (d.ink) { color = d.ink; if (tool !== 'draw') tool = 'draw'; sync(); }
    if (d.w) { width = Number(d.w); if (tool === 'write') tool = 'draw'; sync(); }
    if (d.paper) { paper = Number(d.paper); sync(); }
  });
  el('edUndo').onclick = () => { if (undo.length) g.putImageData(undo.pop(), 0, 0); sync(); };
  el('edClear').onclick = () => { snap(); g.clearRect(0, 0, 400, 400); text.value = prev = ''; sync(); };
  el('edNo').onclick = () => el('editor').close(); // el borrador se queda por si vuelves
  function picture() {
    if (blank()) return null;
    for (const [size, q] of [[400, 0.85], [400, 0.6], [320, 0.6], [260, 0.5], [200, 0.4]]) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d').drawImage(ink, 0, 0, size, size);
      const url = c.toDataURL('image/webp', q);
      if (url.length <= 45000) return url;
    }
    return null;
  }
  el('edSend').onclick = async () => {
    const note = { text: text.value.trimEnd(), img: picture(), paper, gift: gift && gift.id };
    if (!note.text.trim() && !note.img && !gift) return toast('La nota está vacía. Escribe o dibuja algo.');
    const r = await flufli.sendNote(note), name = link.friend ? link.friend.name : '';
    if (r === 'full') return toast(`${name} aún no ha recibido tus tres últimas notas. Espera a que se conecte.`);
    if (r === 'poor') { gift = null; sync(); return toast('No te llegan las monedas para ese regalo.'); }
    if (r === 'no') return toast('No se ha podido enviar. Vuelve a intentarlo.');
    const sent = gift ? 'Regalo enviado' : 'Nota enviada';
    gift = null;
    el('editor').close();
    g.clearRect(0, 0, 400, 400); text.value = prev = ''; undo = []; tool = 'write'; sync();
    toast(r === 'ok' ? `${sent}. ${name} lo verá en su descanso.` : 'Nota guardada. Se enviará cuando vuelva la conexión.');
  };
  return { draft: () => !!(text.value.trim() || gift || !blank()), open(name) { el('edTitle').textContent = `Nota para ${name}`; sync(); if (!el('editor').open) el('editor').showModal(); if (tool === 'write') text.focus(); } };
})();
