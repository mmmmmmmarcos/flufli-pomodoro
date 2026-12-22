// Dibuja a Flufli en SVG. La cara está centrada en (100,124) con radio 41.
const FURS = {
  lila: ['#cdbdf6', '#b39fe9', '#efe8ff'],
  menta: ['#a9e3cb', '#80cbae', '#e2f8ee'],
  melocoton: ['#ffc6a6', '#f3a47e', '#ffeadd'],
  nube: ['#fbfaff', '#cfd3ea', '#eef0fb'],
  medianoche: ['#5d5a94', '#454278', '#d9d6f5'],
};
const INK = '#3b3157';

// Contorno peludo: mechones alrededor de una elipse, siempre iguales (sin azar).
function fluff(cx, cy, rx, ry, n, depth, lean = 0.35) {
  const p = (i, k) => {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    return [(cx + (rx + k) * Math.cos(a)).toFixed(1), (cy + (ry + k) * Math.sin(a)).toFixed(1)].join(' ');
  };
  let d = 'M' + p(0, 0);
  for (let i = 0; i < n; i++) {
    const k = depth * (1 + 0.28 * Math.sin(i * 2.4));
    d += `C${p(i + 0.05, k)} ${p(i + 0.55 + lean, k * 1.35)} ${p(i + 1, 0)}`;
  }
  return d + 'Z';
}
const tufts = (list, color) => list.map(([x, y, s = 1]) =>
  `<path d="M${x} ${y}q${3 * s} ${6 * s} ${7 * s} ${1 * s}q${2 * s} ${6 * s} ${7 * s} 0" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`).join('');

const WEAR = {
  flor: `<g transform="translate(142 78) rotate(14)">${[0, 60, 120, 180, 240, 300].map((a) =>
    `<ellipse cx="0" cy="-10" rx="6.5" ry="9" fill="#fff" stroke="#e2d9ee" transform="rotate(${a})"/>`).join('')}<circle r="6.5" fill="#ffcf5c"/></g>`,
  gorrolana: `<path d="M56 84C54 46 78 34 100 34s46 12 44 50Z" fill="#ff9db4"/>
    <path d="M78 41q-8 18-7 40M100 35v46M122 41q8 18 7 40" stroke="#ef7f9b" stroke-width="3" fill="none"/>
    <rect x="49" y="74" width="102" height="19" rx="9.5" fill="#fff3f0"/><path d="M62 78v11M75 78v11M88 78v11M101 78v11M114 78v11M127 78v11M139 78v11" stroke="#f3d3d3" stroke-width="2.5" stroke-linecap="round"/>
    <path d="${fluff(100, 29, 11, 11, 11, 4)}" fill="#fff3f0"/>`,
  navidad: `<path d="M56 84C58 48 84 26 118 26c22 0 36 14 41 38-9-9-17-11-25-8 8 8 11 18 10 28Z" fill="#e5506a"/><path d="M132 55c-6-6-14-9-22-9" stroke="#bd3a55" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="${fluff(100, 84, 48, 7, 18, 4)}" fill="#fff"/><path d="${fluff(160, 69, 8, 8, 9, 4)}" fill="#fff"/>`,
  dormir: `<path d="M56 84C52 50 72 30 96 30c34 0 58 22 66 62-14-20-24-24-34-20 6 4 14 8 16 12Z" fill="#7f8fe0"/>
    <path d="M78 56l2.4 5 5.4.7-4 3.8 1 5.5-4.8-2.7-4.8 2.7 1-5.5-4-3.8 5.4-.7ZM112 46l2 4 4.5.6-3.3 3.1.8 4.5-4-2.2-4 2.2.8-4.5-3.3-3.1 4.5-.6Z" fill="#ffe08a"/>
    <rect x="50" y="76" width="100" height="15" rx="7.5" fill="#dfe4ff"/><circle cx="163" cy="97" r="8" fill="#ffe08a"/>`,
  birrete: `<path d="M66 62v20q34 15 68 0V62Z" fill="#383154"/><path d="M100 30l64 25-64 25-64-25Z" fill="#4c4370"/>
    <path d="M100 55q36 2 50 9v20" stroke="#ffcf5c" stroke-width="3" fill="none"/><path d="M145 82h10l2 16h-14Z" fill="#ffcf5c"/>`,
  chistera: `<path d="M68 80l-5-62q37-10 74 0l-5 62Z" fill="#413961"/><path d="M66.5 58l1.7 20h63.6l1.7-20q-33 8-67 0Z" fill="#ff9db4"/><ellipse cx="100" cy="80" rx="54" ry="9" fill="#413961"/><path d="M75 24l3 30" stroke="#665c8f" stroke-width="5" stroke-linecap="round"/>`,
  corona: `<path d="M60 84l-7-44 24 19 23-31 23 31 24-19-7 44q-40 11-80 0Z" fill="#ffd05f" stroke="#e8a93a" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="53" cy="39" r="5" fill="#ffe9a8"/><circle cx="147" cy="39" r="5" fill="#ffe9a8"/><circle cx="100" cy="27" r="6" fill="#ffe9a8"/><circle cx="100" cy="72" r="6" fill="#f0708f"/><circle cx="76" cy="71" r="4.5" fill="#80cbe0"/><circle cx="124" cy="71" r="4.5" fill="#80cbe0"/>`,
  redondas: `<g fill="#ffffff55" stroke="#5a4a78" stroke-width="4"><circle cx="80" cy="118" r="15"/><circle cx="120" cy="118" r="15"/><path d="M95 116q5-4 10 0M65 115l-9-4M135 115l9-4" fill="none" stroke-linecap="round"/></g>`,
  corazones: `<g fill="#f2607f" stroke="#c93f62" stroke-width="2.5">${[79, 121].map((x) => `<path d="M${x} 134c-22-14-20-31-9-31 5 0 8 3 9 7 1-4 4-7 9-7 11 0 13 17-9 31Z"/>`).join('')}<path d="M96 113q4-3 8 0" fill="none"/></g><path d="M69 111q0-4 4-4M111 111q0-4 4-4" stroke="#ffd0da" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  pajarita: `<path d="M97 173l-24-12q-5 12 0 25ZM103 173l24-12q5 12 0 25Z" fill="#f2708d" stroke="#d24f70" stroke-width="2.5" stroke-linejoin="round"/><rect x="92" y="166" width="16" height="14" rx="6" fill="#d24f70"/>`,
  bufanda: `<path d="M116 170l22 3 3 27q-11 5-21 1Z" fill="#54b8a0"/><path d="M121 194l19-2" stroke="#d9f5ea" stroke-width="4"/><path d="M42 158q58 32 116 0l3 13q-60 32-122 0Z" fill="#6ccab2"/><path d="M62 168l-3 13M84 174l-1 13M110 174l2 13M136 169l5 12" stroke="#d9f5ea" stroke-width="5"/>`,
  cascabel: `<path d="M45 160q55 29 110 0l1 8q-56 28-112 0Z" fill="#e5506a"/><circle cx="100" cy="184" r="11" fill="#ffd05f" stroke="#dc9f33" stroke-width="2.5"/><path d="M90 182h20M100 186v7" stroke="#a9741d" stroke-width="2.5"/><circle cx="100" cy="186" r="2.8" fill="#a9741d"/>`,
};

const clean = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** mood: 'ok' | 'sleep' | 'happy' */
function drawFlufli({ face, worn = {}, mood = 'ok', uid = 'f' } = {}) {
  const [fur, shade, light] = FURS[worn.fur] || FURS.lila;
  const eyes = {
    ok: `<g class="blink"><ellipse cx="82" cy="118" rx="5.5" ry="7.5" fill="${INK}"/><ellipse cx="118" cy="118" rx="5.5" ry="7.5" fill="${INK}"/><circle cx="84" cy="115" r="2.2" fill="#fff"/><circle cx="120" cy="115" r="2.2" fill="#fff"/></g>
      <path d="M93 131q3.5 5 7 0q3.5 5 7 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
    sleep: `<path d="M75 119q7 6 14 0M111 119q7 6 14 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="100" cy="134" rx="4" ry="4.5" fill="${INK}"/>`,
    happy: `<path d="M75 121q7-10 14 0M111 121q7-10 14 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><path d="M89 128q11 3 22 0q-1 14-11 14t-11-14Z" fill="${INK}"/><path d="M94 138q6-5 12 0q-6 6-12 0Z" fill="#ff8fa6"/>`,
  }[mood];
  const ear = (x, r) => `<g transform="rotate(${r} ${x} 82)"><path d="${fluff(x, 74, 17, 25, 13, 5)}" fill="${shade}"/><ellipse cx="${x}" cy="74" rx="9" ry="16" fill="#ffb9c8"/></g>`;
  const inner = face
    ? `<clipPath id="${uid}c"><circle cx="100" cy="124" r="43"/></clipPath>
       <circle cx="100" cy="124" r="43" fill="${light}"/>
       <image href="${clean(face)}" x="57" y="81" width="86" height="86" preserveAspectRatio="xMidYMid slice" clip-path="url(#${uid}c)"/>
       <path fill-rule="evenodd" d="${fluff(100, 124, 46, 46, 26, 4)}${fluff(100, 124, 43, 43, 26, -4)}" fill="${fur}"/>`
    : `<path d="${fluff(100, 125, 45, 37, 24, 3.5)}" fill="${light}"/>
       <ellipse cx="69" cy="130" rx="7.5" ry="5" fill="#ff9db4" opacity=".75"/><ellipse cx="131" cy="130" rx="7.5" ry="5" fill="#ff9db4" opacity=".75"/>${eyes}`;
  return `<svg viewBox="0 0 200 208" class="flufli mood-${mood}" aria-hidden="true">
    <ellipse cx="100" cy="199" rx="56" ry="6" fill="#2b2339" opacity=".16"/>
    <g class="body">
      ${ear(56, -24)}${ear(144, 24)}
      <ellipse cx="76" cy="193" rx="17" ry="9" fill="${shade}"/><ellipse cx="124" cy="193" rx="17" ry="9" fill="${shade}"/>
      <path d="${fluff(100, 129, 66, 60, 30, 9)}" fill="${shade}"/>
      <path d="${fluff(100, 126, 62, 57, 28, 8)}" fill="${fur}"/>
      ${tufts([[93, 72], [70, 84, 0.8], [118, 84, 0.8]], shade)}
      ${inner}
      ${WEAR[worn.neck] || ''}
      <path d="${fluff(41, 154, 11, 15, 10, 4)}" fill="${fur}" stroke="${shade}" stroke-width="2"/><path d="${fluff(159, 154, 11, 15, 10, 4)}" fill="${fur}" stroke="${shade}" stroke-width="2"/>
      ${WEAR[worn.eyes] || ''}${WEAR[worn.head] || ''}
    </g></svg>`;
}

/** Miniatura de un artículo para la tienda. */
function drawItem(item) {
  if (item.slot === 'fur') {
    const [a, b, c] = FURS[item.id];
    return `<svg viewBox="0 0 80 64" aria-hidden="true"><path d="${fluff(40, 33, 23, 22, 18, 5)}" fill="${b}"/><path d="${fluff(40, 31, 20, 19, 17, 5)}" fill="${a}"/>${tufts([[33, 26]], b)}<circle cx="32" cy="24" r="3" fill="${c}"/></svg>`;
  }
  const box = { head: '34 6 142 102', eyes: '48 92 104 54', neck: '34 146 132 62' }[item.slot];
  return `<svg viewBox="${item.id === 'flor' ? '112 50 60 56' : box}" aria-hidden="true">${WEAR[item.id]}</svg>`;
}
