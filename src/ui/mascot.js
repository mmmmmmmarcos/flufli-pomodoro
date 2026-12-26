// Dibuja a Flufli en SVG. La cara está centrada en (100,124) con radio 41.
// [pelo, sombra, parche de la cara, extras]. dots se dibuja sobre el cuerpo, fuera de la cara.
const FURS = {
  lila: ['#cdbdf6', '#b39fe9', '#efe8ff'],
  rosa: ['#ffbfd0', '#f29db4', '#ffeaf0'],
  cielo: ['#aed8f5', '#86bce4', '#e5f4fd'],
  menta: ['#a9e3cb', '#80cbae', '#e2f8ee'],
  melocoton: ['#ffc6a6', '#f3a47e', '#ffeadd'],
  nube: ['#fbfaff', '#cfd3ea', '#eef0fb'],
  medianoche: ['#5d5a94', '#454278', '#d9d6f5'],
  'pelo-elfo': ['#6dbb7b', '#4a9a62', '#ffe6cf', { ears: 'elf', feet: '#e5506a' }],
  'pelo-buho': ['#b98a66', '#94684a', '#ffeed6', { ears: 'owl', feet: '#f0a94e' }],
  'pelo-musgo': ['#9cc777', '#77a857', '#f3f8dc', { ears: 'leaf', feet: '#8a6a50' }],
  'pelo-galaxia': ['#5a49a6', '#41338a', '#d8f5e4', { feet: '#ff9db4' }],
  'pelo-marea': ['#6fcfdb', '#46adc4', '#e6fbf7', { ears: 'fin', feet: '#ff9f8a' }],
  'pelo-calabaza': ['#f7a04f', '#d97c2c', '#ffedd3', { ears: 'bat', feet: '#5b4a80' }],
  'pelo-fresa': ['#f4708b', '#d24a68', '#fff0f0', { ears: 'leaf', feet: '#7cc36a' }],
  'pelo-sandia': ['#74c983', '#3f9a5b', '#ffb9bd', { feet: '#ff8f98' }],
  'pelo-barbara': ['#ffffff', '#d5d9e6', '#ffffff', { ears: 'panda', feet: '#2f3448', paws: ['#3a4058', '#23273a'] }],
  'pelo-capuchino': ['#d9b48c', '#b68a60', '#fff4e4', { ears: 'bean', feet: '#7a5138' }],
  'pelo-neon': ['#4b3d8f', '#33296b', '#ffe3f4', { ears: 'star', feet: '#ff7ac0' }],
  'pelo-castana': ['#c47a4a', '#9c5a33', '#ffeeda', { ears: 'maple', feet: '#e0913c' }],
  'pelo-dorado': ['#f8d272', '#dba93f', '#fff6dc', { feet: '#c98a2e' }],
  'pelo-algodon': ['#ffb8d6', '#f394bd', '#fff3e4', { ears: 'candy', feet: '#a9e3cb' }],
};
const spots = (f) => [[46, 104], [43, 128], [52, 150], [154, 104], [157, 128], [148, 150], [84, 75], [116, 75], [74, 172], [126, 172], [100, 176]].map(([x, y], i) => f(x, y, i)).join('');
const spark = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-6Q1-1 6 0 1 1 0 6-1 1-6 0-1-1 0-6Z" fill="${c}"/>`;
const flower = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-5" r="4.4" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="3.4" fill="#ffd05f"/></g>`;
const DOTS = {
  'pelo-elfo': () => '',
  'pelo-buho': () => spots((x, y) => `<path d="M${x - 5} ${y - 2}q5 7 10 0" fill="none" stroke="#f3d7b0" stroke-width="3" stroke-linecap="round"/>`),
  'pelo-musgo': () => flower(46, 112, '#fff', 0.8) + flower(150, 146, '#ffc2dc', 0.8) + flower(76, 172, '#ffc2dc', 0.7) +
    [[152, 112], [50, 146], [124, 174]].map(([x, y]) => `<path d="M${x - 2.5} ${y + 7}v-7h5v7Z" fill="#fff4e0"/><path d="M${x - 8} ${y}q0-9 8-9t8 9Z" fill="#e8616f"/><circle cx="${x - 2}" cy="${y - 4}" r="1.6" fill="#fff"/>`).join(''),
  'pelo-galaxia': () => spots((x, y, i) => i % 2 ? `<circle cx="${x}" cy="${y}" r="2" fill="#fff"/>` : spark(x, y, 1, ['#ffe9a0', '#ffb3d6', '#a8f0e0'][i % 3])),
  'pelo-marea': () => spots((x, y) => `<path d="M${x - 9} ${y}q4.5 8 9 0q4.5 8 9 0" fill="none" stroke="#d3f7f4" stroke-width="2.6" stroke-linecap="round"/>`),
  'pelo-calabaza': () => '<g fill="none" stroke="#e08433" stroke-width="4" stroke-linecap="round"><path d="M72 76Q52 98 50 128T68 172M128 76Q148 98 150 128T132 172M88 71q-4 4-6 9M112 71q4 4 6 9M88 183q-4-5-6-10M112 183q4-5 6-10"/></g>',
  'pelo-fresa': () => spots((x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.3" ry="3.6" fill="#ffe6a0"/>`),
  'pelo-sandia': () => '<g fill="none" stroke="#3f9a5b" stroke-width="6" stroke-linecap="round"><path d="M44 104q8 6 1 13t3 14M156 104q-8 6-1 13t-3 14M66 80q8 2 9 9M134 80q-8 2-9 9M62 164q8 0 11 8M138 164q-8 0-11 8M100 174v8"/></g>' + [[70, 104], [130, 104], [66, 144], [134, 144], [100, 95], [88, 157], [112, 157]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3.4" fill="#5a3140"/>`).join(''),
  'pelo-barbara': () => '<path d="M37 146q-1 13 6 27 57 13 114 0 7-14 6-27-63 12-126 0Z" fill="#2f3448"/><path d="M40 151q60 11 120 0" fill="none" stroke="#454c68" stroke-width="3" stroke-linecap="round"/>',
  'pelo-capuchino': () => '<path d="M45 96q12-20 30-26 8 9 25 9t25-9q18 6 30 26-9 9-17 0-9 8-17-2-10 8-21 0-11 8-21 0-8 10-17 2-8 9-17 0Z" fill="#fff4e4"/>' + spots((x, y, i) => (y > 100 ? `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="5" fill="#8a5a3c" transform="rotate(${i * 40} ${x} ${y})"/><path d="M${x} ${y - 3.5}q1.6 3.5 0 7" stroke="#d9b48c" stroke-width="1.4" fill="none" transform="rotate(${i * 40} ${x} ${y})"/>` : '')),
  'pelo-neon': () => spots((x, y, i) => { const c = ['#ff7ac0', '#6ff0e0', '#ffe66b'][i % 3]; return i % 2 ? `<ellipse cx="${x - 2}" cy="${y + 4}" rx="3.4" ry="2.6" fill="${c}" transform="rotate(-20 ${x} ${y})"/><path d="M${x + 1} ${y + 3}v-10q5 1 5 5" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>` : spark(x, y, 0.9, c); }),
  'pelo-castana': () => '<path d="M52 158q48 24 96 0-6 26-48 28-42-2-48-28Z" fill="#f3d2a8"/>' + spots((x, y, i) => (y < 155 ? `<path d="M${x - 5} ${y - 3}q5 8 10 0" fill="none" stroke="#e7a26e" stroke-width="2.6" stroke-linecap="round"/>` : '')),
  'pelo-dorado': () => spots((x, y, i) => spark(x, y, i % 2 ? 0.8 : 1.2, '#fffbe6')),
  'pelo-algodon': () => spots((x, y, i) => `<rect x="${x - 5}" y="${y - 2}" width="10" height="4" rx="2" fill="${['#fff', '#8fd8ff', '#ffe08a', '#a9e3cb'][i % 4]}" transform="rotate(${i * 50} ${x} ${y})"/>`),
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

// Caras. Cada una son ojos y boca; extra se ve también al dormir y al celebrar.
const mouthW = `<path d="M93 131q3.5 5 7 0q3.5 5 7 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
const smile = `<path d="M91 131q9 9 18 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
const eye = (x, rx = 5.5, ry = 7.5) => `<ellipse cx="${x}" cy="118" rx="${rx}" ry="${ry}" fill="${INK}"/><circle cx="${x + 2}" cy="${118 - ry * 0.4}" r="${(rx * 0.4).toFixed(1)}" fill="#fff"/>`;
const eyes2 = (rx, ry) => `<g class="blink">${eye(82, rx, ry)}${eye(118, rx, ry)}</g>`;
const stroke = (d, w = 3, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const HAPPY_EYES = stroke('M75 121q7-10 14 0M111 121q7-10 14 0', 3.5);
const OPEN = `<path d="M89 128q11 3 22 0q-1 14-11 14t-11-14Z" fill="${INK}"/><path d="M94 138q6-5 12 0q-6 6-12 0Z" fill="#ff8fa6"/>`;
const LOOKS = {
  clasica: { ok: eyes2() + mouthW },
  sonrisa: { ok: eyes2(5, 6.5) + OPEN },
  timida: { ok: eyes2(4, 4.5) + `<ellipse cx="100" cy="132" rx="3" ry="2.6" fill="${INK}"/>`, blush: 10 },
  somnolienta: { ok: [82, 118].map((x) => `<path d="M${x - 7} 119q7-4 14 0-1 8-7 8t-7-8Z" fill="${INK}"/><circle cx="${x + 2}" cy="121" r="1.8" fill="#fff"/>`).join('') + stroke('M73 121q7-6 17-3M127 121q-7-6-17-3') + `<ellipse cx="100" cy="134" rx="3.5" ry="3" fill="${INK}"/>` },
  guino: { ok: eye(82) + stroke('M111 117q7 7 14 0', 3.5) + smile + '<path d="M102 135q7 0 6-4 5 9-2 10-5 0-4-6Z" fill="#ff8fa6"/>' },
  gato: { ok: `<g class="blink">${[82, 118].map((x) => `<ellipse cx="${x}" cy="118" rx="7.5" ry="8" fill="#8fd18a"/><ellipse cx="${x}" cy="118" rx="2.4" ry="7" fill="${INK}"/><circle cx="${x + 2}" cy="114.5" r="1.8" fill="#fff"/>`).join('')}</g>` + mouthW, extra: '<path d="M96 126h8l-4 4.5Z" fill="#ff8fa6"/>' + stroke('M72 128l-14-3M72 133l-14 2M128 128l14-3M128 133l14 2', 2) },
  colmillo: { ok: eyes2() + `<path d="M88 129q12 5 24 0-2 11-12 11t-12-11Z" fill="${INK}"/><path d="M91 130.5l2.5 6 3-5ZM103.5 131.5l3 5 2.5-6Z" fill="#fff"/>` },
  enamorada: { ok: [82, 118].map((x) => `<path d="M${x} 127c-13-8-11-18-5.5-18 3 0 4.5 2 5.5 4 1-2 2.5-4 5.5-4 5.5 0 7.5 10-5.5 18Z" fill="#f0567a"/>`).join('') + smile, blush: 9 },
  estrellas: { ok: [82, 118].map((x) => `<circle cx="${x}" cy="118" r="9" fill="${INK}"/>` + spark(x, 118, 1.3, '#ffe08a')).join('') + OPEN },
  'cara-elfo': { ok: eyes2(5, 7) + stroke('M88 132q12 9 24-2M111 128q4 1 4 4'), extra: '<circle cx="100" cy="126" r="4.6" fill="#f0607a"/>' + [[70, 124], [75, 127], [66, 129], [130, 124], [125, 127], [134, 129]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="#c97f56"/>`).join('') + stroke('M74 104q7-6 14-2M112 102q7-4 14 2', 3, '#4a9a62') },
  'cara-lectora': { ok: `<g class="blink">${[82, 118].map((x) => `<circle cx="${x}" cy="118" r="10" fill="#fff"/><circle cx="${x}" cy="120" r="6" fill="${INK}"/><circle cx="${x + 2}" cy="117.5" r="2" fill="#fff"/>`).join('')}</g>`, extra: '<path d="M94 126q6-4 12 0l-6 9Z" fill="#f0a94e"/>' + stroke('M71 104q9-6 18-2M129 104q-9-6-18-2', 4, '#94684a') },
  'cara-hada': { ok: `<g class="blink">${[82, 118].map((x) => `<ellipse cx="${x}" cy="118" rx="6.5" ry="8.5" fill="#3f8f74"/><ellipse cx="${x}" cy="119" rx="4" ry="6" fill="${INK}"/><circle cx="${x + 2}" cy="114.5" r="2.5" fill="#fff"/>`).join('')}${stroke('M75 113l-6-3M74 118l-6 0M125 113l6-3M126 118l6 0', 2.5)}</g>` + smile, extra: spark(70, 132, 1, '#ffc93f') + spark(130, 132, 1, '#ffc93f') + spark(100, 97, 0.9, '#ff9dc0'), blush: 0 },
  'cara-alien': { ok: `<g class="blink"><ellipse cx="80" cy="118" rx="9" ry="13" fill="#2b2350" transform="rotate(-18 80 118)"/><ellipse cx="120" cy="118" rx="9" ry="13" fill="#2b2350" transform="rotate(18 120 118)"/><circle cx="80" cy="111" r="3" fill="#fff"/><circle cx="123" cy="111" r="3" fill="#fff"/></g>` + stroke('M95 137q5 4 10 0'), extra: '<circle cx="93" cy="98" r="2.5" fill="#8fd3b0"/><circle cx="104" cy="95" r="1.8" fill="#8fd3b0"/>' },
  'cara-pez': { ok: `<g class="blink">${[80, 120].map((x) => `<circle cx="${x}" cy="117" r="9.5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="${x}" cy="117" r="5" fill="${INK}"/><circle cx="${x + 2}" cy="115" r="1.8" fill="#fff"/>`).join('')}</g><ellipse cx="100" cy="135" rx="5.5" ry="6" fill="#ff8f7a"/><ellipse cx="100" cy="135" rx="2.6" ry="3" fill="${INK}"/>`, extra: '<g fill="#fff" stroke="#6fcfdb" stroke-width="1.5"><circle cx="117" cy="138" r="3.5"/><circle cx="124" cy="131" r="2.5"/></g>' },
  'cara-monstruo': { ok: `<g class="blink">${[82, 118].map((x) => `<circle cx="${x}" cy="116" r="8" fill="#ffe08a"/><ellipse cx="${x}" cy="116" rx="2.6" ry="6.5" fill="${INK}"/>`).join('')}</g><path d="M80 129q20 9 40 0-3 16-20 16t-20-16Z" fill="${INK}"/><path d="M87 131.5l3.5 6 4-4.5ZM105.5 133l4 4.5 3.5-6ZM97 145l3-5 3 5Z" fill="#fff"/>`, extra: stroke('M71 104l15 5M129 104l-15 5', 3.5), blush: 0 },
  'cara-beso': { ok: eye(82) + stroke('M111 117q7 7 14 0', 3.5) + '<path d="M97 128q8-2 7 3-1 2-4 2 5 0 4 4-2 4-7 1" fill="none" stroke="#d24a68" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>', extra: '<path d="M122 137c-8-5-7-11-3.5-11 2 0 3 1.2 3.5 2.5.5-1.3 1.5-2.5 3.5-2.5 3.5 0 4.5 6-3.5 11Z" fill="#f0567a"/>', blush: 9.5 },
  'cara-fresca': { ok: eyes2(5, 7) + OPEN, extra: '<g fill="#fff" opacity=".85"><path d="M66 124l12-2M65 129l12-2" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M134 124l-12-2M135 129l-12-2" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>', blush: 0 },
  'cara-barbara': {
    under: '<path d="M58 121C60 98 78 89 100 89s40 9 42 32c-6-13-16-17-25-13-8 3-11 10-17 10s-9-7-17-10c-9-4-19 0-25 13Z" fill="#9aa1b5"/>',
    ok: stroke('M71 124q6-7 12 0M117 124q6-7 12 0', 3.5) + '<path d="M83 125q8-10 17-10t17 10q-8 10-17 10t-17-10Z" fill="#ffc94a"/><path d="M84 125q16 4 32 0" fill="none" stroke="#dd9a2c" stroke-width="2.5" stroke-linecap="round"/>',
    sleep: stroke('M71 121q6 6 12 0M117 121q6 6 12 0', 3.5) + '<path d="M83 125q8-10 17-10t17 10q-8 10-17 10t-17-10Z" fill="#ffc94a"/><path d="M84 125q16 4 32 0" fill="none" stroke="#dd9a2c" stroke-width="2.5" stroke-linecap="round"/>',
    happy: stroke('M71 124q6-7 12 0M117 124q6-7 12 0', 3.5) + '<path d="M85 127h30q-3 15-15 15t-15-15Z" fill="#e28f2a"/><path d="M92 134q8-4 16 0-3 6-8 6t-8-6Z" fill="#ff8fa6"/><path d="M82 126q9-12 18-12t18 12q-18 6-36 0Z" fill="#ffc94a"/>', blush: 6.5,
  },
  'cara-cafe': { ok: eyes2(5.5, 7), sleep: stroke('M75 119q7 6 14 0M111 119q7 6 14 0', 3.5), happy: HAPPY_EYES + `<path d="M92 137q8 9 16 0Z" fill="${INK}"/>`, extra: '<path d="M100 130q-6-7-13-3-8-1-9 5 5 6 12 4 6 3 10-1 4 4 10 1 7 2 12-4-1-6-9-5-7-4-13 3Z" fill="#fff" stroke="#e6cdb0" stroke-width="1.8" stroke-linejoin="round"/><path d="M96.500 125q3.500-3 7 0-3.500 4-7 0Z" fill="#8a5a3c"/>'.replaceAll('.500', '.5'), blush: 8 },
  'cara-cantarina': { ok: HAPPY_EYES + `<ellipse cx="100" cy="135" rx="7.5" ry="8" fill="${INK}"/><path d="M94 139q6-5 12 0-6 7-12 0Z" fill="#ff8fa6"/>`, extra: '<path d="M126 104v-13l9-2.500v12" fill="none" stroke="#ff5fae" stroke-width="2.600" stroke-linejoin="round"/><ellipse cx="123.500" cy="104" rx="3.400" ry="2.600" fill="#ff5fae"/><ellipse cx="132.500" cy="101.500" rx="3.400" ry="2.600" fill="#ff5fae"/>'.replace(/(\.\d)00/g, '$1') + spark(71, 101, 0.9, '#ffb52e'), blush: 9 },
  'cara-otono': { ok: `<g class="blink">${[82, 118].map((x) => `<ellipse cx="${x}" cy="118" rx="6.5" ry="8" fill="#8a4f2a"/><ellipse cx="${x}" cy="118.5" rx="4" ry="5.8" fill="${INK}"/><circle cx="${x + 2}" cy="114.5" r="2.4" fill="#fff"/>`).join('')}</g>` + stroke('M92 134q8 7 16 0'), extra: '<ellipse cx="100" cy="126.5" rx="5" ry="3.8" fill="#f0705a"/><circle cx="98.5" cy="125.3" r="1.2" fill="#fff"/>' + [[70, 125], [75, 128], [66, 130], [130, 125], [125, 128], [134, 130]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#c97f56"/>`).join(''), blush: 9 },
  'cara-golosa': { ok: HAPPY_EYES + smile + '<path d="M101 135.5q7-1 7-4 6 10-1 11-6 0-6-7Z" fill="#ff7d95"/>', extra: '<circle cx="118" cy="135" r="2" fill="#8a5a44"/><circle cx="123" cy="132" r="1.5" fill="#8a5a44"/><path d="M96 126q4-5 8 0-4 4-8 0Z" fill="#fff"/>', blush: 9 },
};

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
  'gorro-elfo': `<path d="M52 84C58 52 80 22 128 12c-4 14 2 22 10 30 10 12 11 28 10 42Z" fill="#4fa568"/><path d="M80 45l54-8M66 62l78-4" stroke="#e5506a" stroke-width="7"/><path d="M48 76h104v8l-9 13-9-11-8 12-9-11-9 12-9-11-9 12-9-12-8 11-9-12-9 11-8-13Z" fill="#e5506a"/><circle cx="130" cy="13" r="8" fill="#ffd05f" stroke="#dc9f33" stroke-width="2"/>`,
  boina: `<path d="M44 78C36 48 78 34 112 38c36 4 54 24 44 40-16 12-92 14-112 0Z" fill="#9c3f4c"/><path d="M58 60q22-16 56-14" stroke="#b95a66" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M108 40q0-9 7-12" stroke="#7d2e3a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M58 80q42 12 84 0v7q-42 12-84 0Z" fill="#7d2e3a"/>`,
  'corona-flores': `<path d="M50 90Q100 58 150 90" fill="none" stroke="#5e9a52" stroke-width="6" stroke-linecap="round"/>${[[56, 78, -50], [78, 66, -25], [122, 66, 25], [144, 78, 50]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="10" fill="#77b765" transform="rotate(${r} ${x} ${y})"/>`).join('')}${flower(54, 88, '#ff9dc0', 1.3)}${flower(75, 77, '#fff', 1.4)}${flower(100, 73, '#b9a5f5', 1.8)}${flower(125, 77, '#fff', 1.4)}${flower(146, 88, '#ff9dc0', 1.3)}`,
  antenas: `<path d="M54 86Q100 50 146 86" fill="none" stroke="#e9e6ff" stroke-width="8" stroke-linecap="round"/><path d="M76 68q-14-8-4-16t-4-20M124 68q14-8 4-16t4-20" fill="none" stroke="#a79fd6" stroke-width="4" stroke-linecap="round"/><circle cx="67" cy="26" r="11" fill="#7ee0b8"/><circle cx="133" cy="26" r="11" fill="#7ee0b8"/><circle cx="63" cy="22" r="3.5" fill="#fff"/><circle cx="129" cy="22" r="3.5" fill="#fff"/>`,
  'tiara-mar': `<path d="M52 88Q100 62 148 88" fill="none" stroke="#ffd98a" stroke-width="6" stroke-linecap="round"/>${[[56, 84], [70, 77], [130, 77], [144, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff" stroke="#d9d3ec" stroke-width="1.5"/>`).join('')}<path d="M100 82L74 58q-3-10 7-12 2-11 12-10 7-9 14 0 10-1 12 10 10 2 7 12Z" fill="#ff9f8a" stroke="#e67f6c" stroke-width="2.5" stroke-linejoin="round"/><path d="M100 78L83 52M100 78L94 42M100 78l6-36M100 78l17-26" stroke="#ffd0c2" stroke-width="3" stroke-linecap="round"/><circle cx="100" cy="80" r="6" fill="#fff" stroke="#d9d3ec" stroke-width="1.5"/>`,
  cupcake: `<path d="M60 64h80l-8 27q-32 8-64 0Z" fill="#8fd8ff"/><path d="M73 66l4 26M87 66l2 28M100 66v29M113 66l-2 28M127 66l-4 26" stroke="#fff" stroke-width="3.5"/><path d="M54 68q-6-16 10-19-2-15 16-15 4-14 20-14t20 14q18 0 16 15 16 3 10 19-46 10-92 0Z" fill="#fff3e2"/><path d="M66 52q34 9 68 0M82 36q18 6 36 0" fill="none" stroke="#f3d6b8" stroke-width="3.5" stroke-linecap="round"/><circle cx="100" cy="15" r="9" fill="#e5506a"/><path d="M100 8q2-7 9-8" stroke="#5e9a52" stroke-width="3" fill="none" stroke-linecap="round"/>${[[72, 60, '#ff8fa6'], [92, 48, '#8fd8ff'], [112, 60, '#ffd05f'], [126, 46, '#a9e3cb'], [100, 32, '#ff8fa6']].map(([x, y, c], i) => `<rect x="${x - 4}" y="${y - 2}" width="9" height="3.6" rx="1.8" fill="${c}" transform="rotate(${i * 55} ${x} ${y})"/>`).join('')}`,
  buceo: `<path d="M150 122q20-8 16-40V54" fill="none" stroke="#ff9f5a" stroke-width="8" stroke-linecap="round"/><path d="M166 62V48" stroke="#ffe08a" stroke-width="9" stroke-linecap="round"/><path d="M58 112l-14-4M142 112l14-4" stroke="#3b4a7a" stroke-width="7" stroke-linecap="round"/><path d="M72 100h56q15 0 15 18t-17 18q-12 0-18-8-8-8-16 0-6 8-18 8-17 0-17-18t15-18Z" fill="#c9f2ff" fill-opacity=".4" stroke="#ffb03f" stroke-width="6"/><path d="M68 110l7-4M120 110l7-4" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  'cuello-elfo': `<path d="M42 156q58 32 116 0l4 12-13 16-11-6-9 16-13-9-16 15-16-15-13 9-9-16-11 6-13-16Z" fill="#e5506a"/><path d="M42 156q58 32 116 0l2 7q-60 32-120 0Z" fill="#fff"/>${[[51, 183], [71, 193], [100, 199], [129, 193], [149, 183]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#ffd05f" stroke="#dc9f33" stroke-width="1.5"/>`).join('')}`,
  corbata: `<path d="M56 163q44 22 88 0l2 8q-46 22-92 0Z" fill="#fff"/><path d="M92 172h16l-3 9 8 17-13 9-13-9 8-17Z" fill="#3f6f68" stroke="#2f5650" stroke-width="2" stroke-linejoin="round"/><path d="M91 190l18 6M95 182l10 3" stroke="#e8c77a" stroke-width="3"/>`,
  babero: `<path d="M56 160q44 24 88 0l-4 8q8 30-40 32-48-2-40-32Z" fill="#fff" stroke="#ffb8d6" stroke-width="3"/><circle cx="100" cy="186" r="9" fill="#d99a5b"/><circle cx="97" cy="183" r="1.8" fill="#6b4030"/><circle cx="103" cy="186" r="1.8" fill="#6b4030"/><circle cx="98" cy="190" r="1.8" fill="#6b4030"/>`,
  alas: `<g stroke="#a7dcd8" stroke-width="2.5"><path d="M50 130C10 60-24 66-16 100s40 40 66 36Z" fill="#dcf8f4"/><path d="M50 136C6 134-14 160 4 178s42-14 50-34Z" fill="#ffe3f1"/><path d="M150 130c40-70 74-64 66-30s-40 40-66 36Z" fill="#dcf8f4"/><path d="M150 136c44-2 64 24 46 42s-42-14-50-34Z" fill="#ffe3f1"/></g><path d="M40 124Q12 88-4 92M160 124q28-36 44-32" stroke="#a7dcd8" stroke-width="2.5" fill="none"/>${spark(0, 108, 1, '#ffd05f')}${spark(200, 108, 1, '#ffd05f')}${spark(18, 164, 0.8, '#ff9dc0')}${spark(182, 164, 0.8, '#ff9dc0')}`,
  cohete: [22, 178].map((x) => `<path d="M${x - 11} 172l-3 14 8-4 6 20 6-20 8 4-3-14Z" fill="#ffb03f"/><path d="M${x - 5} 174l5 18 5-18Z" fill="#fff0b8"/><path d="M${x - 14} 172v-48q0-24 14-32 14 8 14 32v48Z" fill="#ece9ff" stroke="#b9b1e0" stroke-width="2.5"/><path d="M${x - 13} 116q1-17 13-24 12 7 13 24Z" fill="#ff7d8f"/><circle cx="${x}" cy="134" r="6" fill="#6fcfdb" stroke="#b9b1e0" stroke-width="2.5"/>`).join(''),
  cinta: `<path d="M150 84l24-6-4 12 12 6-26 4Z" fill="#c9405a"/><path d="M50 78Q100 58 150 78l3 14Q100 72 47 92Z" fill="#e5506a"/><path d="M50 84Q100 64 151 84" fill="none" stroke="#fff" stroke-width="3"/>${spark(100, 75, 1.5, '#ffe08a')}`,
  'gorro-mago': `<path d="M60 82Q82 50 92 8q28 6 26 22-6-6-12-5 24 28 34 57Z" fill="#4b3f94"/><ellipse cx="100" cy="82" rx="62" ry="11" fill="#5c4eb0"/><path d="M62 78q38 12 76 0l-3-9q-34 10-68 0Z" fill="#ffd05f"/>${spark(94, 42, 1.4, '#ffe08a')}${spark(112, 58, 1, '#fff')}${spark(80, 62, 0.9, '#fff')}<path d="M106 40a7 7 0 1 0 6 10 6 6 0 0 1-6-10Z" fill="#ffe08a"/>`,
  aureola: `<ellipse cx="100" cy="42" rx="40" ry="11" fill="none" stroke="#fff2b8" stroke-width="13" opacity=".55"/><ellipse cx="100" cy="42" rx="40" ry="11" fill="none" stroke="#ffd05f" stroke-width="7"/><path d="M66 38q14-8 34-8" fill="none" stroke="#fffbe6" stroke-width="3" stroke-linecap="round"/>${spark(150, 30, 1.2, '#ffd05f')}${spark(48, 28, 0.9, '#ffd05f')}`,
  'collar-corazon': `<path d="M46 160q54 30 108 0" fill="none" stroke="#fff" stroke-width="6"/><path d="M46 160q54 30 108 0" fill="none" stroke="#ff9db4" stroke-width="6" stroke-dasharray="1 9" stroke-linecap="round"/><path d="M100 200c-22-13-19-28-9-28 5 0 8 3 9 7 1-4 4-7 9-7 10 0 13 15-9 28Z" fill="#f0567a" stroke="#c93f62" stroke-width="2"/><path d="M89 180q0-4 4-4" stroke="#ffd0da" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  medalla: `<path d="M56 160L92 184h16l36-24-8-4-36 20-36-20Z" fill="#5fa9dc"/><path d="M60 158l36 22M140 158l-36 22" stroke="#fff" stroke-width="3"/><circle cx="100" cy="188" r="14" fill="#ffd05f" stroke="#dc9f33" stroke-width="3"/>${spark(100, 188, 1.6, '#fffbe6')}`,
  bruja: `<path d="M64 80Q84 54 82 34 88 14 118 6q18-2 20 10-10-3-16 4 4 32 16 60Z" fill="#4a3a78"/><ellipse cx="100" cy="82" rx="66" ry="11" fill="#5b4a90"/><path d="M64 78q36 13 74 0l-4-12q-34 11-66 0Z" fill="#f59a4a"/><rect x="92" y="68" width="17" height="15" rx="3" fill="none" stroke="#ffe08a" stroke-width="4"/>${spark(96, 40, 1.1, '#ffe08a')}`,
  diadema: `<path d="M52 88Q100 46 148 88" fill="none" stroke="#d24a68" stroke-width="7" stroke-linecap="round"/>${[[78, 66, -12], [122, 66, 12]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0V-16" stroke="#d24a68" stroke-width="4"/><path d="M0-14c-20-13-17-28-8-28 5 0 7 3 8 7 1-4 3-7 8-7 9 0 12 15-8 28Z" fill="#ff7d9c" stroke="#e0567a" stroke-width="2"/><path d="M-9-35q0-4 4-4" stroke="#ffd6e0" stroke-width="3" fill="none" stroke-linecap="round"/></g>`).join('')}`,
  paja: `<ellipse cx="100" cy="82" rx="68" ry="13" fill="#e8bf6c"/><path d="M64 80Q62 42 100 42t36 38q-36 12-72 0Z" fill="#f5d489"/><path d="M63 79q37 13 74 0l-1-12q-36 12-72 0Z" fill="#ff8f98"/><path d="M76 56q24 6 48 0M84 47q16 4 32 0M44 82q10 7 24 9M156 82q-10 7-24 9" stroke="#e0b75f" stroke-width="2.5" fill="none" stroke-linecap="round"/>${flower(134, 72, '#fff', 1.2)}`,
  sol: `<path d="M62 106h76" stroke="#2f2a4a" stroke-width="6" stroke-linecap="round"/><path d="M63 105h33q2 22-15 23-17 0-18-23ZM104 105h33q-1 23-18 23-17-1-15-23Z" fill="#3a3560" stroke="#2f2a4a" stroke-width="2.5"/><path d="M69 110l8 0M110 110l8 0" stroke="#9f97d8" stroke-width="4" stroke-linecap="round"/><path d="M62 106l-9-5M138 106l9-5" stroke="#2f2a4a" stroke-width="5" stroke-linecap="round"/>`,
  capucha: `<circle cx="55" cy="72" r="17" fill="#2f3448"/><circle cx="145" cy="72" r="17" fill="#2f3448"/><circle cx="54" cy="71" r="9" fill="#4a516e"/><circle cx="146" cy="71" r="9" fill="#4a516e"/><path d="M47 103C43 66 66 50 100 50s57 16 53 53c-10-13-28-20-53-20s-43 7-53 20Z" fill="#fff" stroke="#d5d9e6" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="82" cy="67" rx="9" ry="6.5" fill="#2f3448" transform="rotate(-24 82 67)"/><ellipse cx="118" cy="67" rx="9" ry="6.5" fill="#2f3448" transform="rotate(24 118 67)"/><circle cx="84" cy="66" r="2.2" fill="#fff"/><circle cx="116" cy="66" r="2.2" fill="#fff"/><ellipse cx="100" cy="73" rx="4.5" ry="3" fill="#2f3448"/>`,
  pescadito: `<g transform="translate(100 181) rotate(-10)"><path d="M-25 0Q-6-17 17-2L31-12q-4 12 0 24L17 3Q-6 17-25 0Z" fill="#7cc4ea" stroke="#4e9fcd" stroke-width="2.5" stroke-linejoin="round"/><path d="M-9-7q6 7 0 14" fill="none" stroke="#4e9fcd" stroke-width="2.5" stroke-linecap="round"/><circle cx="-16" cy="-2" r="2.4" fill="${INK}"/><path d="M0-4q5-3 9 0M0 4q5 3 9 0" fill="none" stroke="#d8f0fc" stroke-width="2.5" stroke-linecap="round"/></g>`,
  ramo: `<path d="M86 172l14 32 14-32Z" fill="#fff3e2" stroke="#e8d3b4" stroke-width="2"/><path d="M92 190h16" stroke="#ff8fa6" stroke-width="5" stroke-linecap="round"/><path d="M78 172q-8-4-6-12 8 0 10 8ZM122 172q8-4 6-12-8 0-10 8Z" fill="#7cc36a"/>${[[86, 168, '#e5506a'], [114, 168, '#e5506a'], [100, 162, '#ff8fa6'], [93, 176, '#ff8fa6'], [108, 176, '#e5506a']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/><path d="M${x - 4} ${y}q0-5 4-5t4 4-4 4-3-3" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>`).join('')}`,
  murcielago: [1, -1].map((k) => `<g transform="translate(100 0) scale(${k} 1)"><path d="M48 128Q70 84 110 78q-6 14 2 24-14 2-18 14-12-4-20 8-10 0-26 20Z" fill="#4a3a78" stroke="#3a2d60" stroke-width="2.5" stroke-linejoin="round"/><path d="M52 126Q76 96 106 84M56 130q22-14 36-14" stroke="#6d5aa6" stroke-width="3" fill="none" stroke-linecap="round"/></g>`).join(''),
  globos: `<path d="M160 150Q184 104 176 52M160 150Q196 116 206 86" fill="none" stroke="#b9a9d6" stroke-width="2.5"/>${[[176, 26, '#ff8fa6'], [206, 60, '#ffc48f']].map(([x, y, c]) => `<path d="M${x} ${y + 27}c-27-17-24-36-11-36 6 0 10 4 11 9 1-5 5-9 11-9 13 0 16 19-11 36Z" fill="${c}"/><path d="M${x - 13} ${y + 1}q0-5 5-5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}`,
  taza: `<path d="M140 42q24-4 22 15-2 17-24 16" fill="none" stroke="#ff9f8a" stroke-width="8" stroke-linecap="round"/><path d="M58 38h84q0 34-12 50-30 9-60 0Q58 72 58 38Z" fill="#ffb7a3"/><path d="M62 60q38 10 76 0l-2 9q-36 10-72 0Z" fill="#fff"/><ellipse cx="100" cy="38" rx="42" ry="10" fill="#fff4ec"/><ellipse cx="100" cy="38" rx="36" ry="7.5" fill="#8a5a3c"/><path d="M100 43c-13-4-11-10-5-10 3 0 4 1 5 2.500 1-1.500 2-2.500 5-2.500 6 0 8 6-5 10Z" fill="#fff4e4"/><path d="M84 25q-7-8 0-15M101 22q-7-9 0-18M118 25q-7-8 0-15" stroke="#cdbfe0" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M68 48q0 14 4 24" stroke="#fff" stroke-opacity=".7" stroke-width="4" fill="none" stroke-linecap="round"/>`.replaceAll('.500', '.5'),
  auriculares: `<path d="M40 112C34 40 166 40 160 112" fill="none" stroke="#ff7ac0" stroke-width="11" stroke-linecap="round"/><path d="M52 82C66 50 134 50 148 82" fill="none" stroke="#ffc0e2" stroke-width="4" stroke-linecap="round"/>${[[40, 1], [160, -1]].map(([x, k]) => `<rect x="${x - 13}" y="92" width="26" height="42" rx="13" fill="#6ff0e0" stroke="#37c4b6" stroke-width="2.5"/><rect x="${x + k * 9 - 6}" y="96" width="12" height="34" rx="6" fill="#33296b"/>${spark(x - k * 4, 113, 1, '#fff')}`).join('')}`,
  bellota: `<path d="M100 40q-4-16 10-24" stroke="#6d452c" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M50 86Q48 38 100 36t50 50q-50 16-100 0Z" fill="#8f5f3c"/>${[[72, 52], [92, 47], [112, 47], [130, 53], [62, 66], [81, 62], [101, 61], [121, 62], [140, 67], [60, 81], [79, 78], [100, 77], [121, 78], [141, 81]].map(([x, y]) => `<path d="M${x - 9} ${y - 3}q9 12 18 0" fill="none" stroke="#b98558" stroke-width="3" stroke-linecap="round"/>`).join('')}<path d="M112 26q8-20 30-16-4 20-30 16Z" fill="#f29a3c"/><path d="M114 25q12-6 20-11" stroke="#c96f25" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  delantal: `<path d="M62 158q38 16 76 0l6 8q8 26-14 33-30 6-60 0-22-7-14-33Z" fill="#4f8a72"/><path d="M62 158q38 16 76 0l3 5q-41 17-82 0Z" fill="#3c6f5a"/><path d="M80 178h40v11q-20 8-40 0Z" fill="#3c6f5a"/><path d="M91 172h15l-2 11q-6 2-11 0Z" fill="#fff"/><path d="M106 174q7 0 5 5t-7 3" stroke="#fff" stroke-width="2.5" fill="none"/><path d="M96 169q-3-3 0-6M102 169q-3-3 0-6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  'bufanda-otono': `<path d="M66 170l25 4-3 29q-12 3-24-2Z" fill="#c8553d"/><path d="M42 158q58 32 116 0l3 13q-60 32-122 0Z" fill="#d9674a"/><path d="M60 167l-3 13M82 173l-1 14M106 174l1 14M130 171l4 13" stroke="#ffd08a" stroke-width="5"/><path d="M42 165q58 31 117 0" stroke="#8f3a2c" stroke-width="2.5" fill="none"/><path d="M66 182l23 3M65 192l23 3" stroke="#ffd08a" stroke-width="4"/><path d="M76 173l-2 28" stroke="#8f3a2c" stroke-width="2.5"/><path d="M65 201l-1 6M72 203l-1 6M80 204v6M87 203l1 6" stroke="#c8553d" stroke-width="3" stroke-linecap="round"/>`,
  guitarra: `<g transform="rotate(38 100 120)"><path d="M93-6h14v156H93Z" fill="#6d452c"/><path d="M89-30h22l-3 26H92Z" fill="#4a2f22"/><g fill="#ffe08a"><circle cx="87" cy="-23" r="3.500"/><circle cx="87" cy="-11" r="3.500"/><circle cx="113" cy="-23" r="3.500"/><circle cx="113" cy="-11" r="3.500"/></g><path d="M94 12h12M94 28h12M94 44h12" stroke="#ffe08a" stroke-width="2.500"/><path d="M100 138c-34 0-40 20-46 38-6 22 12 38 46 38s52-16 46-38c-6-18-12-38-46-38Z" fill="#ff7ac0" stroke="#d94b98" stroke-width="3"/><circle cx="100" cy="166" r="13" fill="#33296b"/><rect x="86" y="190" width="28" height="7" rx="3" fill="#ffe08a"/><path d="M97-28V192M103-28V192" stroke="#fff" stroke-width="1.300"/></g>`.replace(/(\.\d)00/g, '$1'),
  mariposas: `${[[58, 62, -18, '#ffb0cf', '#ff8fb8'], [128, 52, 12, '#a8dcf7', '#6fbde8'], [156, 92, 30, '#ffe08a', '#f5b94a']].map(([x, y, r, a, b]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 2C-8-18-26-16-22-3-20 6-8 6 0 2 8 6 20 6 22-3 26-16 8-18 0 2Z" fill="${a}"/><path d="M0 3C-6 6-18 8-15 16-10 23-2 14 0 5 2 14 10 23 15 16 18 8 6 6 0 3Z" fill="${b}"/><path d="M0-4V14M0-4l-4-7M0-4l4-7" stroke="#4a3b66" stroke-width="2.8" stroke-linecap="round"/></g>`).join('')}`,
  capa: `<path d="M52 150Q14 176 8 206q18-10 32-2 20-12 60-6 40-6 60 6 14-8 32 2-6-30-44-56Z" fill="#c9405a"/><path d="M40 176q-12 12-16 24M160 176q12 12 16 24" stroke="#9c2d44" stroke-width="4" fill="none" stroke-linecap="round"/>`,
};

const clean = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Orejas del lado izquierdo; el derecho es su reflejo.
const EARS = {
  normal: (fur, shade) => `<g transform="rotate(-24 56 82)"><path d="${fluff(56, 74, 17, 25, 13, 5)}" fill="${shade}"/><ellipse cx="56" cy="74" rx="9" ry="16" fill="#ffb9c8"/></g>`,
  elf: () => '<path d="M56 100Q30 88 2 90q8 34 48 36Z" fill="#ffd9b8" stroke="#eab389" stroke-width="2.5"/><path d="M46 108q-16-8-30-9" stroke="#eab389" stroke-width="3" fill="none" stroke-linecap="round"/>',
  owl: (fur, shade) => `<path d="M46 96Q30 66 34 40q8 14 20 18 14 6 26 16Z" fill="${shade}"/><path d="M50 84q-8-14-9-26 8 10 20 16Z" fill="#f3d7b0"/>`,
  leaf: () => '<path d="M60 88Q18 80 20 38q42 2 46 42Z" fill="#6faa4e"/><path d="M58 82Q42 66 30 50M46 70l-12-2M50 74l0-15" stroke="#a9d57f" stroke-width="3" fill="none" stroke-linecap="round"/>',
  fin: (fur, shade) => `<path d="M52 92L18 62l10 24-22-2 14 18-16 8 40 10Z" fill="#ff9f8a" stroke="#ff9f8a" stroke-width="6" stroke-linejoin="round"/><path d="M50 98L26 74M48 106L16 90" stroke="#ffd0c2" stroke-width="3" stroke-linecap="round"/>`,
  panda: () => '<circle cx="55" cy="74" r="17" fill="#2f3448"/><circle cx="54" cy="73" r="9" fill="#4a516e"/>',
  bean: () => '<g transform="rotate(-28 54 74)"><ellipse cx="54" cy="74" rx="17" ry="24" fill="#7a5138"/><path d="M54 52q-9 11 0 22t0 22" fill="none" stroke="#d9b48c" stroke-width="4" stroke-linecap="round"/></g>',
  star: () => '<path d="M48 40l9 20 22 1-17 14 7 22-21-12-20 13 6-23-18-14 23-2Z" fill="#ffe66b" stroke="#ffe66b" stroke-width="6" stroke-linejoin="round"/><path d="M48 54l4 11 12 1" stroke="#fffbd0" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  maple: () => '<path d="M62 92L46 88 24 92l6-13-20-9 12-7-6-19 16 5 4-17 14 16 12-10 1 20 9 14Z" fill="#e8803a" stroke="#e8803a" stroke-width="5" stroke-linejoin="round"/><path d="M60 88L34 52M48 72l-20-2M50 72l0-22" stroke="#ffc27a" stroke-width="3" fill="none" stroke-linecap="round"/>',
  bat: () => '<path d="M40 98Q24 66 30 34q20 8 26 24 8-6 16-4-2 18-6 26Z" fill="#4a3a78"/><path d="M46 88q-10-20-8-38 10 6 15 18Z" fill="#8a74c4"/>',
  candy: (fur, shade) => '<circle cx="54" cy="74" r="20" fill="#a9e3cb"/><path d="M54 74q5-5 8 1t-8 8-13-8 13-14 19 14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
};
const BODY = fluff(100, 126, 62, 57, 28, 8), SHADOW = fluff(100, 129, 66, 60, 30, 9), FACE = fluff(100, 125, 45, 37, 24, 3.5), PAW = [fluff(41, 154, 11, 15, 10, 4), fluff(159, 154, 11, 15, 10, 4)];

const BOOK = `<g class="book"><path d="M58 160q22-7 42 4 20-11 42-4v31q-22-7-42 4-20-11-42-4Z" fill="#e5506a"/><path d="M63 157q20-6 37 5 17-11 37-5v29q-20-6-37 5-17-11-37-5Z" fill="#fffaf0"/><path d="M100 162v29M70 166q12-2 22 3M70 174q12-2 22 3M108 169q10-5 22-3M108 177q10-5 22-3" stroke="#d8c9b4" stroke-width="2.5" fill="none" stroke-linecap="round"/><path class="page" d="M100 162q17-11 37-5v29q-20-6-37 5Z" fill="#fff" stroke="#eadfce"/></g>`;

/** mood: 'ok' | 'sleep' | 'happy'. La foto solo se usa si la cara elegida es 'foto'. */
function drawFlufli({ face, worn = {}, mood = 'ok', uid = 'f', book = false } = {}) {
  const [fur, shade, light, opt = {}] = FURS[worn.fur] || FURS.lila;
  const look = LOOKS[worn.look] || LOOKS.clasica, blush = look.blush ?? 7.5;
  const eyes = look[mood] || {
    sleep: stroke('M75 119q7 6 14 0M111 119q7 6 14 0', 3.5) + `<ellipse cx="100" cy="135" rx="4" ry="4.5" fill="${INK}"/>`,
    happy: HAPPY_EYES + OPEN,
  }[mood];
  const ear = EARS[opt.ears || 'normal'](fur, shade), foot = opt.feet || shade;
  const inner = face && worn.look === 'foto'
    ? `<clipPath id="${uid}c"><circle cx="100" cy="124" r="43"/></clipPath>
       <circle cx="100" cy="124" r="43" fill="${light}"/>
       <image href="${clean(face)}" x="57" y="81" width="86" height="86" preserveAspectRatio="xMidYMid slice" clip-path="url(#${uid}c)"/>
       <path fill-rule="evenodd" d="${fluff(100, 124, 46, 46, 26, 4)}${fluff(100, 124, 43, 43, 26, -4)}" fill="${fur}"/>`
    : `<path d="${FACE}" fill="${light}"/>${look.under || ''}${blush ? `<g fill="#ff9db4" opacity=".75"><ellipse cx="69" cy="130" rx="${blush}" ry="${blush * 0.67}"/><ellipse cx="131" cy="130" rx="${blush}" ry="${blush * 0.67}"/></g>` : ''}${eyes}${look.extra || ''}`;
  return `<svg viewBox="0 0 200 208" class="flufli mood-${mood}" aria-hidden="true">
    <ellipse cx="100" cy="199" rx="56" ry="6" fill="#2b2339" opacity=".16"/>
    <g class="body">${WEAR[worn.back] || ''}
      ${ear}<g transform="matrix(-1 0 0 1 200 0)">${ear}</g>
      <ellipse cx="76" cy="193" rx="17" ry="9" fill="${foot}"/><ellipse cx="124" cy="193" rx="17" ry="9" fill="${foot}"/>
      <path d="${SHADOW}" fill="${shade}"/><path d="${BODY}" fill="${fur}"/>
      ${tufts([[93, 72], [70, 84, 0.8], [118, 84, 0.8]], shade)}${DOTS[worn.fur] ? DOTS[worn.fur]() : ''}
      ${inner}
      ${WEAR[worn.neck] || ''}
      ${book ? BOOK : ''}${PAW.map((d, i) => `<path class="paw p${i}" d="${d}" fill="${opt.paws ? opt.paws[0] : fur}" stroke="${opt.paws ? opt.paws[1] : shade}" stroke-width="2"/>`).join('')}
      ${WEAR[worn.eyes] || ''}${WEAR[worn.head] || ''}
    </g>${book ? '<ellipse class="zone hit" cx="100" cy="132" rx="66" ry="62" fill="transparent"/>' : ''}</svg>`;
}

/** Miniatura de un artículo para la tienda. */
function drawItem(item, photo) {
  if (item.slot === 'mueble') return drawFurniture(item.id, false);
  if (item.slot === 'bg') return drawScene(item.id, true);
  if (item.slot === 'fur') return drawFlufli({ worn: { fur: item.id } }).replace('0 0 200 208', '0 34 200 172');
  if (item.slot === 'look') return item.id === 'foto' && !photo
    ? `<svg viewBox="0 0 100 82" aria-hidden="true"><rect x="16" y="20" width="68" height="48" rx="10" fill="var(--pom)"/><rect x="36" y="12" width="28" height="14" rx="5" fill="var(--pom)"/><circle cx="50" cy="44" r="16" fill="var(--paper)"/><circle cx="50" cy="44" r="9" fill="var(--pom)"/></svg>`
    : drawFlufli({ worn: { look: item.id }, face: photo, uid: 'mini' }).replace('0 0 200 208', '48 78 104 92');
  const box = { head: '34 0 142 106', eyes: '40 78 134 66', neck: '34 146 132 66', back: '-24 58 248 156' }[item.slot];
  return `<svg viewBox="${{ flor: '112 50 60 56', buceo: '36 44 140 100', auriculares: '18 36 164 106', guitarra: '-20 -40 250 270', delantal: '34 150 132 56', 'bufanda-otono': '34 150 132 66' }[item.id] || box}" aria-hidden="true">${WEAR[item.id]}</svg>`;
}
