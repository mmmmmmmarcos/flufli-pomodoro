// Fondos de la habitación. Lienzo de 400x700; Flufli apoya los pies en y=470 y tapa el centro.
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; // siempre igual
const rect = (x, y, w, h, c, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const circ = (x, y, r, c, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const oval = (x, y, a, b, c, o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
const line = (d, c, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (x, y, s, body, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
const star = (x, y, s, c) => at(x, y, s, path('M0-10Q1.5-1.5 10 0 1.5 1.5 0 10-1.5 1.5-10 0-1.5-1.5 0-10Z', c));
const mat = (a, b) => oval(200, 474, 165, 40, a) + oval(200, 474, 151, 32, b);

const gift = (w, h, c, ribbon) => rect(0, -h, w, h, c, 4) + rect(w / 2 - 4, -h, 8, h, ribbon) + rect(-3, -h, w + 6, 10, c, 3) + rect(w / 2 - 4, -h, 8, 10, ribbon) +
  line(`M${w / 2} ${-h}c-18-18-22 0 0 0c18-18 22 0 0 0`, ribbon, 4);
const shroom = (c) => path('M-9 0q3-14 0-24h18q-3 10 0 24Z', '#fff4e0') + path('M-26-20Q-22-48 0-48T26-20Q0-12-26-20Z', c) + circ(-10, -31, 4, '#fff6ea') + circ(6, -38, 5, '#fff6ea') + circ(14, -25, 3.5, '#fff6ea');
const fairy = (dress, hair) => circ(0, 0, 30, '#fff7bf', 0.22) + circ(0, 0, 19, '#fff7bf', 0.3) +
  at(0, 0, 1, oval(0, 0, 13, 7, '#e9fbff', 0.9), 0).replace('rotate(0)', 'translate(-10 -6) rotate(35)') + at(0, 0, 1, oval(0, 0, 13, 7, '#e9fbff', 0.9), 0).replace('rotate(0)', 'translate(10 -6) rotate(-35)') +
  path('M0-6L9 11Q0 15-9 11Z', dress) + line('M-3 12v7M3 12v7', '#ffd9bd', 2.5) + circ(0, -10, 6.5, '#ffd9bd') + path('M-7-9Q-8-19 0-19T7-9Q3-14 0-14T-7-9Z', hair) + circ(0, -20, 3.5, hair) + line('M8 0l9-7', '#ffd9bd', 2) + star(20, -10, 0.55, '#fff3a0');
const fish = (a, b) => path('M-20 0Q0-20 20 0 0 20-20 0Z', a) + path('M-16 0l-16-11v22Z', b) + path('M-2-10q6 10 0 20l7-2q5-8 0-16Z', b) + circ(12, -3, 3, '#2d3561');
const cake = (sponge, cream, top) => rect(-24, -30, 48, 26, sponge, 5) + path('M-26-26q0-10 10-10h32q10 0 10 10v5q-6 8-9 0-4 9-9 0-4 9-8 0-4 9-9 0-4 9-8 0-4 9-9 0Z', cream) + circ(0, -40, 5, top) + oval(0, -3, 32, 4, '#fff') + rect(-3, -3, 6, 12, '#fff');

const heart = (c) => path('M0 12C-20 0-17-14-8-14-3-14-1-11 0-8 1-11 3-14 8-14 17-14 20 0 0 12Z', c);
const PLAIN = { rosa: ['#ffd3de', '#ffbccd'], cielo: ['#c6e6f7', '#a9d7ef'], lila: ['#ddd2f7', '#c9b9f0'], menta: ['#c9ecdc', '#aedfc9'], vainilla: ['#fff0c4', '#ffe19a'], coral: ['#ffcdb8', '#ffb598'] };

const SCENES = {
  lunares: () => rect(0, 0, 400, 700, '#ffe3ea') + many(70, (i) => circ((i % 7) * 66 + (Math.floor(i / 7) % 2) * 33, Math.floor(i / 7) * 58 + 12, 13, ['#ffb3c6', '#fff', '#c9b9f0'][i % 3])) + rect(0, 406, 400, 294, '#c9b9f0') + mat('#fff', '#ffe3ea'),
  cuadros: () => rect(0, 0, 400, 700, '#fffaf0') + many(10, (i) => rect(i * 48 - 12, 0, 24, 700, '#7fcbb2" opacity=".45')) + many(16, (i) => rect(0, i * 48 - 12, 400, 24, '#7fcbb2" opacity=".45')) + mat('#ff9f8a', '#ffd0c4'),
  arcoiris: () => rect(0, 0, 400, 700, '#c4e8fa') + many(6, (i) => circ(200, 400, 215 - i * 21, ['#ff9aa8', '#ffc48f', '#ffe791', '#a9e3b5', '#9fd0f5', '#c9b4f3'][i])) + circ(200, 400, 89, '#c4e8fa') +
    [[40, 90, 1], [330, 160, 0.8], [180, 55, 0.7]].map(([x, y, s]) => at(x, y, s, circ(0, 0, 22, '#fff') + circ(25, -8, 27, '#fff') + circ(52, 2, 20, '#fff') + rect(-10, 2, 72, 20, '#fff', 10))).join('') +
    path('M0 410Q100 372 200 402T400 396V700H0Z', '#a6dd9f') + path('M0 440Q160 410 400 446V700H0Z', '#8fd08c') + many(16, (i) => circ(rnd(i) * 400, 450 + rnd(i, 2) * 90, 4, ['#fff', '#ffe791', '#ffb3c6'][i % 3])),
  atardecer: () => ['#7c6bb5', '#b57fbb', '#ea8fa6', '#ffac8f', '#ffd08f'].map((c, i) => rect(0, i * 66, 400, 100, c)).join('') + circ(200, 250, 105, '#ffdf9a', 0.35) + circ(200, 250, 80, '#fff0b8') +
    rect(0, 318, 400, 100, '#5f8fc0') + many(9, (i) => rect(200 - (62 - i * 5), 324 + i * 9, (62 - i * 5) * 2, 3.5, '#fff0b8" opacity=".75', 2)) + path('M0 400Q120 384 220 402T400 394V700H0Z', '#f7d9a6') + line('M0 400Q120 384 220 402T400 394', '#fff', 6) +
    line('M352 470Q372 330 338 170', '#7a4d4a', 15) + many(7, (i) => at(338, 170, 1, path('M0 0Q42-34 88 10 42-8 0 0Z', i % 2 ? '#3d7a6b' : '#4d9480'), -205 + i * 42)) + circ(334, 178, 8, '#6b3f3e') + circ(348, 180, 8, '#6b3f3e') +
    at(48, 500, 1, path('M0-17L5-5 17-5 8 4 11 16 0 9-11 16-8 4-17-5-5-5Z', '#ff9f8a')) + mat('#ff8fa6', '#ffe3c9'),
  cerezos: () => rect(0, 0, 400, 700, '#d5ecf8') + path('M80 406L215 130 350 406Z', '#a9b9dd') + path('M170 222L215 130 260 222 240 208 226 228 210 208 192 226Z', '#fff') + path('M0 360Q90 320 200 362T400 350V700H0Z', '#b5dca8') + path('M0 420Q160 392 400 424V700H0Z', '#9ccf92') +
    line('M-6 460Q40 300 20 190M26 270Q70 200 130 160M20 190Q50 120 110 70', '#6e4a4a', 17) + line('M410 440Q372 290 392 170M386 270Q340 200 330 130', '#6e4a4a', 15) +
    [[10, 150, 46], [66, 96, 48], [120, 56, 40], [140, 150, 32], [30, 40, 50], [90, 170, 26], [392, 130, 50], [336, 110, 40], [372, 60, 46], [310, 160, 22]].map(([x, y, r], i) => path(fluff(x, y, r, r * 0.8, 13, 7), ['#ffc2d4', '#ffb0c8', '#ffd4e1'][i % 3])).join('') +
    many(34, (i) => at(rnd(i) * 400, 190 + rnd(i, 2) * 340, 1, oval(0, 0, 5.5, 3, '#ffa9c4'), rnd(i, 3) * 180)) + mat('#ffb0c8', '#ffe3ec'),

  picnic: () => ['#ffd9c2', '#ffe3cf', '#ffeedd'].map((c, i) => rect(0, i * 130, 400, 180, c)).join('') + circ(290, 210, 48, '#fff3c4') + circ(290, 210, 72, '#fff3c4', 0.35) +
    [[70, 90, 1.7, '#ff9db4'], [150, 60, 1, '#fff'], [232, 104, 1.2, '#ffb8c9'], [186, 118, 0.7, '#fff'], [118, 160, 0.8, '#fff']].map(([x, y, s, c], i) => at(x, y, s, heart(c), i % 2 ? 10 : -10)).join('') +
    path('M0 350Q100 300 210 344T400 330V700H0Z', '#b9dfa0') + path('M0 412Q160 376 400 418V700H0Z', '#9fd18b') + line('M52 440Q44 330 58 230', '#8a5a44', 18) + [[20, 230, 46], [84, 220, 50], [54, 178, 46]].map(([x, y, r]) => path(fluff(x, y, r, r * 0.85, 13, 7), '#79b86e')).join('') +
    [[30, 214], [74, 180], [100, 232], [54, 244]].map(([x, y]) => at(x, y, 0.55, heart('#f0567a'))).join('') + path('M54 446L346 446 392 512 8 512Z', '#fff') + many(7, (i) => path(`M${72 + i * 42} 446h20l${(i - 3) * 6} 66h-26Z`, '#ff8fa6" opacity=".55')) + many(2, (i) => path(`M${42 - i * 24} ${462 + i * 24}H${358 + i * 24}l8 12H${34 - i * 24}Z`, '#ff8fa6" opacity=".55')) +
    at(342, 486, 1, path('M-30-22h60l-7 34h-46Z', '#c98a4f') + line('M-24-12h48M-22-2h44M-22-22Q0-62 22-22', '#a56c39', 4) + rect(-32, -26, 64, 9, '#dba067', 4)) + at(56, 494, 1, circ(0, -8, 11, '#e5506a') + path('M0-19q4-9 10-8', '#5e9a52') + rect(16, -20, 14, 20, '#fff', 4) + rect(16, -10, 14, 10, '#ffb8c9', 3)) + many(18, (i) => circ(rnd(i) * 400, 424 + rnd(i, 2) * 110, 3.4, ['#fff', '#ffe791'][i % 2])),

  cuarto: () => { const leaf = (x, y, r) => at(x, y, 1, path('M0 0Q12-14 30-8 20 8 0 0Z', '#f4efdc'), r), bloom = (x, y, s) => at(x, y, s, circ(-8, -4, 9, '#d9714a') + circ(8, -4, 9, '#d9714a') + circ(0, 8, 9, '#d9714a') + circ(0, 0, 4, '#ffd98a'));
    return rect(0, 0, 400, 430, '#f4e2c4') + many(60, (i) => circ(rnd(i) * 400, rnd(i, 2) * 330, 2.6, '#ead3ae')) +
      at(74, 96, 1, rect(-40, -48, 80, 96, '#a65f3c', 8) + rect(-32, -40, 64, 80, '#c6e4f3', 4) + path('M-32 40V14Q-10-4 8 14T32 8V40Z', '#8fcf9d') + circ(14, -18, 9, '#fff0b0')) + at(286, 92, 1, line('M-62-46Q0-16 62-46', '#a65f3c', 3) + many(5, (i) => at(-46 + i * 23, -32 + 9 * Math.sin((i + 0.5) * 0.63), 0.75, i % 2 ? star(0, 8, 1.3, '#ffcf5c') : at(0, 10, 0.8, heart('#ff8fa6'))))) +
      path('M-10 300Q200 176 410 300V336Q200 214-10 336Z', '#a65f3c') + path('M-10 300Q200 176 410 300V310Q200 187-10 310Z', '#c47a52') + line('M46 420V330Q46 290 86 290T126 330V420M274 420V330Q274 290 314 290T354 330V420', '#a65f3c', 13) + line('M200 420V262', '#a65f3c', 13) + rect(-6, 280, 22, 160, '#8f4f31', 8) + rect(384, 280, 22, 160, '#8f4f31', 8) + circ(5, 280, 15, '#c47a52') + circ(395, 280, 15, '#c47a52') +
      path('M20 418Q22 352 96 356T190 402V430H20Z', '#fff') + path('M380 418Q378 352 304 356T210 402V430H380Z', '#fff') + line('M44 392q26-16 58-14M356 392q-26-16-58-14', '#e4dccb', 4) + path('M-10 420Q100 396 200 412T410 414V700H-10Z', '#a9c9a4') + path('M-10 420Q100 396 200 412T410 414V432Q300 430 200 430T-10 440Z', '#c3dcbd') + many(9, (i) => rect(0, 452 + i * 30, 400, 2, '#9dbf98')) +
      line('M-10 520Q50 440 96 486T60 560M410 500Q352 440 318 492T352 560', '#f4efdc', 5) + [[30, 462, -30], [84, 478, 20], [92, 520, 70], [346, 452, 160], [322, 500, 100], [372, 536, 40]].map(([x, y, r]) => leaf(x, y, r)).join('') + bloom(42, 508, 1.15) + bloom(362, 496, 1.05) + bloom(312, 540, 0.8) + bloom(100, 548, 0.8) + oval(200, 480, 118, 20, '#97b792'); },
  mansion: () => ['#2f2358', '#43306e', '#5e3f83', '#80528f'].map((c, i) => rect(0, i * 100, 400, 120, c)).join('') + circ(300, 112, 74, '#ffe9b0', 0.18) + circ(300, 112, 54, '#ffe9b0') + circ(284, 98, 9, '#f3d590') + circ(318, 126, 12, '#f3d590') + many(22, (i) => circ(rnd(i) * 400, rnd(i, 2) * 220, 1.4, '#fff')) +
    path('M70 410V210l-14 0 34-52 34 52h-12v26h30v-60l-12 0 70-70 70 70-12 0v60h30v-26h-12l34-52 34 52-14 0V410Z', '#2a1f47') + path('M56 210l34-52 34 52ZM130 176l70-70 70 70ZM276 210l34-52 34 52Z', '#3a2b61') +
    [[80, 226], [80, 270], [300, 226], [300, 270], [190, 132]].map(([x, y]) => rect(x, y, 20, 26, '#ffc65c', 9) + rect(x + 8.5, y, 3, 26, '#2a1f47') + rect(x, y + 12, 20, 3, '#2a1f47')).join('') +
    [[60, 90, 1.1], [150, 62, 0.8], [350, 200, 0.7], [226, 70, 0.6]].map(([x, y, s]) => at(x, y, s, path('M0 0Q-8-14-30-12-24-4-26 6-16 0-10 10-4 4 0 12 4 4 10 10 16 0 26 6 24-4 30-12 8-14 0 0Z', '#1c1433'))).join('') +
    path('M0 400Q110 376 220 404T400 392V700H0Z', '#4c3d6b') + path('M0 446Q180 420 400 452V700H0Z', '#5d4b80') + [[42, 424, -4], [350, 420, 5]].map(([x, y, r]) => at(x, y, 1, path('M-20 0v-32a20 20 0 0 1 40 0V0Z', '#8f88a8') + line('M-8-32h16M-6-24h12', '#6d6688', 3), r)).join('') + oval(200, 476, 138, 27, '#4c3d6b') +
    [[34, 510, 1.25], [368, 506, 1.1], [84, 528, 0.75]].map(([x, y, s], i) => at(x, y, s, rect(-3, -46, 7, 13, '#5e9a52', 3) + oval(-14, -17, 16, 19, '#ee8a35') + oval(14, -17, 16, 19, '#ee8a35') + oval(0, -17, 15, 21, '#f9a24e') + (i < 2 ? path('M-13-22l5-8 5 8ZM4-22l5-8 5 8ZM-15-14q15 7 30 0-4 14-15 14t-15-14Z', '#ffe08a') : ''))).join('') + many(4, (i) => oval(60 + i * 100, 440 + (i % 2) * 24, 80, 9, '#cfc4ea', 0.16)),
  feria: () => ['#3a2a66', '#5b3a83', '#8a4f98', '#c56b9c', '#f39a94'].map((c, i) => rect(0, i * 82, 400, 100, c)).join('') + many(26, (i) => circ(rnd(i) * 400, rnd(i, 2) * 200, 1.3, '#fff')) +
    line('M200 210L140 420M200 210L260 420', '#ffe3c4', 8) + `<g fill="none" stroke="#ffe3c4"><circle cx="200" cy="206" r="138" stroke-width="7"/><circle cx="200" cy="206" r="116" stroke-width="3"/></g>` + many(8, (i) => line(`M200 206L${(200 + 138 * Math.cos(i * 0.785)).toFixed(0)} ${(206 + 138 * Math.sin(i * 0.785)).toFixed(0)}`, '#ffe3c4', 3)) + many(24, (i) => circ(200 + 127 * Math.cos(i * 0.262), 206 + 127 * Math.sin(i * 0.262), 3.4, i % 2 ? '#fff3a8' : '#ff9dc0')) +
    many(8, (i) => at(200 + 138 * Math.cos(i * 0.785), 206 + 138 * Math.sin(i * 0.785), 1, path('M-17 4h34v10q0 12-17 12T-17 14Z', ['#ff7d9c', '#ffd05f', '#8fd8ff', '#a9e3cb'][i % 4]) + path('M-19 5Q0-18 19 5Z', '#fff'))) + circ(200, 206, 15, '#ff7d9c') + at(200, 207, 0.5, heart('#fff')) +
    [[52, 64, '#ff9dc0'], [350, 52, '#ffe08a']].map(([x, y, c]) => many(12, (i) => line(`M${(x + 13 * Math.cos(i * 0.524)).toFixed(0)} ${(y + 13 * Math.sin(i * 0.524)).toFixed(0)}L${(x + 28 * Math.cos(i * 0.524)).toFixed(0)} ${(y + 28 * Math.sin(i * 0.524)).toFixed(0)}`, c, 3))).join('') +
    rect(0, 404, 400, 296, '#6b4a78') + many(9, (i) => rect(0, 430 + i * 32, 400, 3, '#5d3f6b')) + [[-14, '#ff7d9c'], [306, '#5fb39b']].map(([x, c]) => rect(x + 8, 338, 92, 110, '#fff3e2', 4) + many(5, (i) => path(`M${x + i * 22} 312h22v22a11 11 0 0 1-22 0Z`, i % 2 ? '#fff' : c)) + rect(x + 2, 386, 104, 12, c, 4)).join('') + many(3, (i) => at(24 + i * 26, 384, 0.6, heart(['#e5506a', '#ff9dc0', '#ffc48f'][i]))) + many(3, (i) => circ(334 + i * 22, 374, 9, ['#ffd05f', '#8fd8ff', '#ff9dc0'][i])) +
    line('M-6 296Q100 336 206 296T406 300', '#ffe3c4', 2) + many(11, (i) => circ(i * 40, 302 + 12 * Math.abs(Math.sin(i * 0.62)), 5, ['#fff3a8', '#ff9dc0', '#8fd8ff'][i % 3])) + mat('#e5506a', '#ffd3de') + at(28, 520, 1.1, heart('#ff7d9c')) + at(374, 516, 0.8, heart('#ffd3de')),
  piscina: () => rect(0, 0, 400, 330, '#a5e0f5') + circ(326, 176, 58, '#fff3b0', 0.45) + circ(326, 176, 38, '#ffe27a') + [[60, 70, 0.9], [220, 60, 0.7]].map(([x, y, s]) => at(x, y, s, circ(0, 0, 20, '#fff') + circ(24, -8, 25, '#fff') + circ(48, 2, 18, '#fff') + rect(-8, 2, 66, 18, '#fff', 9))).join('') +
    many(9, (i) => path(fluff(i * 50, 268 + (i % 2) * 10, 40, 32, 11, 7), i % 2 ? '#6fbf82' : '#7fcc90')) + rect(0, 276, 400, 40, '#fff') + many(20, (i) => rect(i * 21, 276, 4, 40, '#dfeef3')) + rect(0, 312, 400, 100, '#4fc3dd') + many(4, (i) => line(`M${-20 - i * 12} ${332 + i * 21}q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0`, '#a8e8f3', 4)) +
    at(78, 366, 1, oval(0, 0, 42, 15, '#ff9db4') + oval(0, -3, 21, 7, '#4fc3dd') + many(5, (i) => circ(-34 + i * 17, i % 2 ? 9 : 5, 3, '#fff'))) + at(330, 358, 1, path('M-32 0Q-30-20-6-16-10-40 8-42T22-20Q34-14 30 4 0 18-32 0Z', '#ffe07a') + path('M20-34l15 5-14 6Z', '#f59a4a') + circ(12, -32, 2.6, '#3b3157')) +
    rect(0, 404, 400, 296, '#fbe9cf') + many(6, (i) => rect(0, 404 + i * 52, 400, 3, '#ecd3ae')) + many(24, (i) => rect((i % 6) * 76 + (Math.floor(i / 6) % 2) * 38, 404 + Math.floor(i / 6) * 52, 3, 52, '#ecd3ae')) +
    line('M28 520L46 250', '#fff', 7) + path('M-40 268Q-14 186 62 190 134 206 138 282 112 262 92 276 70 256 46 268 22 250 4 264-16 252-40 268Z', '#ff8f98') + path('M46 268Q28 226 62 190 96 214 92 276 70 256 46 268ZM-40 268Q-14 186 62 190 0 206 4 264-16 252-40 268Z', '#fff') +
    mat('#5fc0d8', '#fff6dc') + at(362, 520, 1, path('M-19-52h38l-7 50h-24Z', '#ffd0a0') + path('M-17-38h34l-5 36h-24Z', '#ff9a5c') + line('M4-50l12-28', '#ff7d8f', 5) + circ(-13, -52, 12, '#ffd05f') + circ(-13, -52, 8, '#ffe9a8')) + at(48, 524, 0.9, circ(0, -16, 22, '#fff') + path('M0-38a22 22 0 0 1 19 11L0-16ZM22-16A22 22 0 0 1 11 3L0-16ZM-11 3A22 22 0 0 1-22-16H0Z', '#5fb3e0') + path('M19-27a22 22 0 0 1 3 11H0ZM11 3a22 22 0 0 1-22 0L0-16ZM-22-16a22 22 0 0 1 11-19L0-16Z', '#ff8f98')),

  taller: () => rect(0, 0, 400, 406, '#a4584a') + many(9, (i) => rect(0, i * 48, 400, 3, '#8b473c')) + rect(0, 406, 400, 294, '#d39a68') + many(8, (i) => rect(0, 424 + i * 34, 400, 3, '#bd8354')) +
    // ventana nevada
    rect(26, 72, 124, 122, '#6b3b2c', 10) + rect(35, 81, 106, 104, '#31477e', 5) + path('M35 160q30-20 56-4t50-8v37H35Z', '#eef5ff') + path('M104 162l14-40 14 40Z', '#3f7d63') + circ(60, 104, 10, '#fff3c4') + many(16, (i) => circ(39 + rnd(i) * 98, 85 + rnd(i, 2) * 78, 2.2, '#fff')) + rect(85, 81, 6, 104, '#6b3b2c') + rect(35, 130, 106, 6, '#6b3b2c') + rect(20, 188, 136, 11, '#fff', 5) +
    // guirnalda
    line('M-5 20Q100 78 200 34T405 22', '#3f7d63', 13) + many(13, (i) => circ(i * 33 + 4, 22 + 24 * Math.abs(Math.sin((i * 33 + 4) / 64)) + 9, 6.5, ['#ffd05f', '#ff7d8f', '#8fd8ff', '#fff'][i % 4])) +
    // estantes con juguetes
    rect(262, 158, 126, 10, '#6b3b2c', 3) + at(290, 158, 1, circ(0, -15, 14, '#d9a066') + circ(0, -36, 11, '#d9a066') + circ(-9, -45, 5, '#d9a066') + circ(9, -45, 5, '#d9a066') + oval(0, -33, 5, 4, '#ffe6c4') + circ(-4, -38, 1.6, '#3b3157') + circ(4, -38, 1.6, '#3b3157') + path('M-8-26h16l-3 6h-10Z', '#e5506a')) +
    circ(329, 142, 16, '#ff7d8f') + path('M313 142a16 16 0 0 1 32 0Z', '#ffe08a') + at(358, 158, 1, rect(0, -18, 24, 18, '#5fb39b', 3) + rect(14, -32, 10, 16, '#e5506a', 2) + rect(3, -28, 5, 11, '#e5506a') + circ(6, 0, 5, '#4a3550') + circ(19, 0, 5, '#4a3550')) +
    rect(276, 232, 112, 9, '#6b3b2c', 3) + at(290, 232, 0.7, gift(40, 34, '#5fb39b', '#ffe08a')) + at(330, 232, 0.7, gift(46, 26, '#ffe08a', '#e5506a')) +
    // árbol
    at(346, 470, 1, rect(-8, -22, 16, 22, '#6b3b2c') + path('M-62-18L0-110 62-18Q0-2-62-18Z', '#2f6b52') + path('M-50-68L0-148 50-68Q0-54-50-68Z', '#3a7f62') + path('M-36-114L0-182 36-114Q0-102-36-114Z', '#479474') + [[-34, -34], [4, -30], [36, -38], [-20, -78], [18, -84], [0, -122]].map(([x, y], i) => circ(x, y, 6, ['#ff7d8f', '#ffd05f', '#8fd8ff'][i % 3])).join('') + star(0, -186, 1.9, '#ffe08a')) +
    // banco de trabajo
    rect(-6, 338, 118, 13, '#8a5236', 3) + rect(8, 350, 12, 100, '#754330') + rect(86, 350, 12, 100, '#754330') + at(18, 338, 0.85, gift(44, 38, '#e5506a', '#fff')) + at(84, 334, 1, rect(-3, -34, 6, 34, '#d39a68', 2) + rect(-13, -42, 26, 13, '#6f7690', 3), 20) +
    mat('#c9405a', '#f3dcd2') + at(18, 522, 1, gift(58, 46, '#5fb39b', '#ffe08a')) + at(326, 526, 1, gift(50, 38, '#7f8fe0', '#fff')),

  biblioteca: () => { const cols = ['#a8494a', '#3f6f68', '#c88a3f', '#4b5a8c', '#7d4a6d', '#d9c08a', '#5e7d4a'];
    const shelf = (y, k) => { let x = 6, o = ''; for (let i = 0; x < 392; i++) { const w = 11 + rnd(i, k) * 13, h = 50 + rnd(i, k + 9) * 26, c = cols[Math.floor(rnd(i, k + 4) * 7)]; if (rnd(i, k + 7) > 0.1) o += rect(x.toFixed(1), (y - h).toFixed(1), w.toFixed(1), h.toFixed(1), c, 2) + rect(x.toFixed(1), (y - h + 9).toFixed(1), w.toFixed(1), 4, '#f0d79a'); x += w + 1.5; } return o + rect(0, y, 400, 13, '#6a4130'); };
    return rect(0, 0, 400, 406, '#46291f') + [92, 192, 292, 393].map((y, i) => shelf(y, i + 1)).join('') + rect(-2, 0, 14, 406, '#6a4130') + rect(388, 0, 14, 406, '#6a4130') + rect(0, 406, 400, 294, '#8a5840') + many(6, (i) => rect(i * 70 + 20, 406, 3, 294, '#764834')) +
      line('M300 470L322 20M352 470L362 20', '#d39a68', 8) + many(9, (i) => line(`M${304 + i * 2} ${430 - i * 46}L${351 + i} ${430 - i * 46}`, '#d39a68', 6)) +
      circ(128, 122, 90, '#ffe6a0', 0.16) + circ(128, 122, 54, '#ffe6a0', 0.22) + rect(126, 0, 4, 84, '#e0b050') + path('M92 122Q96 84 128 84T164 122Z', '#3f7d63') + oval(128, 122, 36, 6, '#fff3c4') +
      mat('#3f6f68', '#cfae72') + oval(200, 474, 138, 25, '#3f6f68') +
      at(16, 500, 1, rect(0, -16, 72, 16, '#a8494a', 3) + rect(5, -30, 62, 14, '#4b5a8c', 3) + rect(1, -43, 66, 13, '#d9c08a', 3) + rect(27, -66, 12, 23, '#fff6e0', 2) + path('M33-84q9 10 0 18-9-8 0-18Z', '#ffc45c') + circ(33, -74, 24, '#ffe6a0', 0.25)) +
      at(356, 520, 1, line('M-22-14A30 30 0 0 1 14-74', '#e0b050', 4) + circ(0, -44, 25, '#6fa9c9') + path('M-14-60q14-8 18 2t-8 12-4 12-10-8ZM8-42q12-2 12 6t-10 12Z', '#7fb573') + rect(-3, -20, 6, 14, '#e0b050') + oval(0, -4, 20, 5, '#6a4130')); },

  bosque: () => rect(0, 0, 400, 700, '#a8dccb') + circ(200, 150, 130, '#fdf6cf', 0.35) + circ(200, 150, 80, '#fdf6cf', 0.45) +
    many(9, (i) => rect(i * 48 - 4 + rnd(i) * 14, 0, 14 + rnd(i, 3) * 10, 420, '#7fbfab')) + many(9, (i) => path(fluff(i * 52 - 8, 24 + rnd(i, 4) * 34, 52, 38, 12, 9), '#6fb39a')) +
    path('M-10 480Q34 300 14 0H76Q62 280 104 480Z', '#7a5a48') + line('M40 60Q34 200 48 330M58 200q-4 60 6 110', '#64483a', 4) + path('M410 480Q360 300 378 0H326Q346 280 306 480Z', '#7a5a48') + line('M352 50Q356 200 344 340', '#64483a', 4) +
    many(8, (i) => path(fluff(i * 58 - 6, -2 + (i % 2) * 18, 46, 34, 12, 9), i % 2 ? '#4a9478' : '#57a587')) + path('M0 412Q120 380 220 408T400 398V700H0Z', '#6bb07a') + path('M0 452Q180 428 400 458V700H0Z', '#57a06c') +
    // casita en el tronco
    at(48, 292, 1, circ(0, 0, 21, '#4d372c') + circ(0, 0, 16, '#ffe08a') + rect(-1.5, -16, 3, 32, '#4d372c') + rect(-16, -1.5, 32, 3, '#4d372c')) + at(56, 440, 1, path('M-18 0v-32a18 18 0 0 1 36 0V0Z', '#c9614f') + circ(10, -20, 2.5, '#ffe08a')) +
    at(338, 466, 1.5, shroom('#e8616f')) + at(376, 486, 1, shroom('#f2a24f')) + at(20, 506, 1.15, shroom('#b58be0')) +
    oval(200, 474, 150, 34, '#8fcf88') + many(18, (i) => circ(60 + rnd(i) * 280, 452 + rnd(i, 2) * 48, 3.5, ['#fff', '#ffd3e6', '#fff0a8'][i % 3])) +
    at(128, 132, 1.25, fairy('#ff9dc0', '#a5623c')) + at(262, 190, 1.05, fairy('#9f8df0', '#f3c65a')) + at(330, 258, 0.9, fairy('#7fd6c0', '#5b3a5e')) + many(20, (i) => circ(rnd(i, 5) * 400, 60 + rnd(i, 6) * 380, 2.6, '#fff9c4', 0.95)),

  espacio: () => rect(0, 0, 400, 700, '#262050') + path('M-20 230Q140 100 420 130V230Q160 200-20 330Z', '#3b2f74') + many(80, (i) => circ(rnd(i) * 400, rnd(i, 2) * 410, 0.9 + rnd(i, 3) * 1.4, '#fff')) + many(6, (i) => star(30 + rnd(i, 7) * 340, 30 + rnd(i, 8) * 330, 0.9, '#ffe9b0')) +
    at(96, 236, 1, line('M-54 0a54 13 0 0 1 108 0', '#d9b48f', 6) + circ(0, 0, 32, '#f7b28d') + path('M-30-10q30 10 60 0M-31 7q31 11 62 0', '#ec946c') + line('M-54 0a54 13 0 0 0 108 0', '#ffe0b8', 7), -16) + at(300, 172, 1, circ(0, 0, 42, '#5fa9dc') + path('M-34-22q16-18 32-14t4 18-20 14-12 22q-14-14-12-24ZM8 6q22-8 30 4t-14 26-18-10Z', '#7fcf96') + oval(-8, -30, 18, 4, '#fff', 0.8) + oval(14, 30, 16, 4, '#fff', 0.8)) +
    at(150, 104, 1, path('M-14 18Q-18-20 0-44 18-20 14 18Z', '#f5f3ff') + path('M-10-22Q-6-36 0-44 6-36 10-22Z', '#ff7d8f') + circ(0, -6, 7, '#5fa9dc') + path('M-14 4l-13 20 14-6ZM14 4l13 20-14-6Z', '#ff7d8f') + path('M-8 19h16L0 44Z', '#ffc45c'), 40) + star(48, 330, 1.2, '#ffe9b0') +
    path('M0 408Q110 370 210 402T400 392V700H0Z', '#a79fc9') + path('M0 446Q200 420 400 452V700H0Z', '#bcb5d9') + [[50, 500, 34], [340, 512, 40], [300, 430, 17], [96, 424, 20]].map(([x, y, r]) => oval(x, y, r, r * 0.34, '#958cbb') + oval(x + 2, y + 3, r * 0.8, r * 0.24, '#867caf')).join('') +
    at(352, 474, 1, rect(-2, -86, 4, 86, '#ece9ff') + path('M2-86h42q-8 14 0 28H2Z', '#ff9db4') + star(22, -72, 0.8, '#fff')) + oval(200, 476, 118, 24, '#a79fc9'),

  oceano: () => ['#8fdcea', '#74cbe2', '#5bb7d8', '#48a0c9', '#3c8ab8'].map((c, i) => path(`M0 ${i * 84}q50-16 100 0t100 0 100 0 100 0V700H0Z`, c)).join('') + many(4, (i) => path(`M${50 + i * 92} 0h34l${-46 + i * 26} 420h-74Z`, '#fff" opacity=".1')) +
    at(64, 176, 1.1, fish('#ff9f6b', '#fff')) + at(332, 236, 0.95, fish('#ffd45f', '#f29a4a')).replace('scale(0.95)', 'scale(-.95 .95)') + at(118, 252, 0.6, fish('#c9a4f5', '#f0dcff')) + at(156, 74, 0.7, fish('#ff8fa6', '#ffd3de')) +
    at(304, 122, 1, path('M-30 6Q-30-32 0-32T30 6q-6 8-12 0-6 8-12 0-6 8-12 0-6 8-12 0-6 8-12 0Z', '#f5b5e6') + line('M-18 10q-8 18 0 34t0 28M0 10q8 18 0 34t0 34M18 10q-8 18 0 34t0 24', '#f5b5e6', 4) + circ(-9, -8, 2.5, '#5b3a78') + circ(9, -8, 2.5, '#5b3a78') + line('M-4-2q4 4 8 0', '#5b3a78', 2)) +
    path('M0 416Q100 388 210 410T400 402V700H0Z', '#ecd09a') + path('M0 454Q200 430 400 460V700H0Z', '#f5dfb0') +
    [[24, 440, 170], [46, 446, 120], [376, 440, 150]].map(([x, y, h], i) => line(`M${x} ${y}q-18-${h / 4} 0-${h / 2}t0-${h / 2}`, ['#3f9a7c', '#57b58f', '#3f9a7c'][i], 11)).join('') +
    at(334, 466, 1, line('M0 0V-54M0-22Q-26-28-24-62M0-34Q22-40 22-76M-23-46Q-38-50-38-68', '#ff7d8f', 11)) + at(86, 470, 0.8, line('M0 0V-44M0-18Q-20-24-20-50M0-26Q20-32 20-54', '#b58be0', 12)) +
    oval(200, 476, 140, 27, '#ecd09a') + at(38, 526, 1, rect(-24, -28, 54, 28, '#9a6240', 4) + path('M-24-28a27 20 0 0 1 54 0Z', '#b57a50') + oval(3, -28, 23, 6, '#ffd05f') + rect(-2, -30, 10, 13, '#ffd05f', 2)) + at(356, 522, 1, path('M0-17L5-5 17-5 8 4 11 16 0 9-11 16-8 4-17-5-5-5Z', '#ff9f8a')) +
    many(20, (i) => `<circle cx="${(rnd(i) * 400).toFixed(0)}" cy="${(rnd(i, 2) * 400).toFixed(0)}" r="${(3 + rnd(i, 3) * 6).toFixed(1)}" fill="#fff" fill-opacity=".25" stroke="#fff" stroke-opacity=".8" stroke-width="1.5"/>`),

  pasteleria: () => rect(0, 0, 400, 406, '#ffe0e8') + many(10, (i) => rect(i * 44, 0, 22, 406, '#ffd0dc')) + rect(0, 406, 400, 294, '#fff6ea') + many(40, (i) => { const r = Math.floor(i / 5); return rect((i % 5) * 80 + (r % 2) * 40 - 10, 406 + r * 38, 40, 38, '#f7bccb'); }) +
    many(9, (i) => path(`M${i * 46 - 6} 0h46v36a23 20 0 0 1-46 0Z`, i % 2 ? '#fff' : '#ff8fa6')) +
    rect(18, 170, 132, 9, '#b5785a', 3) + at(52, 162, 0.95, cake('#f3cf97', '#ff9db4', '#e5506a')) + at(112, 162, 0.85, cake('#8a5a44', '#fff6e4', '#e5506a')) +
    rect(258, 200, 128, 9, '#b5785a', 3) + at(292, 192, 0.85, cake('#ffd98f', '#a9e3cb', '#ff8fa6')) + many(4, (i) => at(332 + (i % 2) * 28, 198 - Math.floor(i / 2) * 22, 1, rect(-12, -9, 24, 8, ['#c9b4f3', '#a9e3cb', '#ffc48f', '#ff9db4'][i], 4) + rect(-10, -13, 20, 4, '#fff') + rect(-12, -20, 24, 8, ['#c9b4f3', '#a9e3cb', '#ffc48f', '#ff9db4'][i], 4))) +
    [[56, 250], [330, 122]].map(([x, y], k) => circ(x, y, 34, '#e0a56c') + path(fluff(x, y, 28, 28, 12, 4), k ? '#8a5a44' : '#ff9db4') + circ(x, y, 11, '#ffe0e8') + many(14, (i) => at(x + 20 * Math.cos(i * 0.45), y + 20 * Math.sin(i * 0.45), 1, rect(-4, -1.5, 8, 3, ['#fff', '#ffe08a', '#8fd8ff'][i % 3], 1.5), i * 70))).join('') +
    rect(-4, 336, 112, 118, '#fff', 8) + rect(-10, 326, 124, 16, '#ff8fa6', 6) + many(3, (i) => rect(8 + i * 34, 352, 24, 88, '#ffe6ec', 6)) + at(38, 318, 0.95, cake('#f3cf97', '#c9b4f3', '#ffd05f')) + at(86, 326, 1, path('M-13-26h26l-4 26h-18Z', '#fff') + line('M13-20q12 0 8 10t-12 5', '#fff', 4) + line('M-4-34q-5-7 0-13M5-34q-5-7 0-13', '#fff', 3)) +
    at(350, 470, 1, rect(-4, -84, 8, 84, '#fff', 4) + many(6, (i) => rect(-4, -80 + i * 14, 8, 6, '#ff8fa6')) + circ(0, -100, 32, '#ff9db4') + line('M0-100q8-8 12 2t-14 12-20-14 20-22 28 20-16 28', '#fff', 5)) + mat('#ff9db4', '#fff6ea'),
};

/** crop: recorte cuadrado para las miniaturas. */
function drawScene(id, crop) {
  const plain = PLAIN[id.replace('liso-', '')];
  const body = id === 'habitacion'
    ? rect(0, 0, 400, 406, 'var(--wall)') + rect(0, 406, 400, 294, 'var(--floor)') + mat('var(--rug2)', 'var(--rug)') + circ(92, 116, 60, 'var(--paper)') + circ(92, 116, 51, 'var(--sky)') + circ(104, 104, 19, '#ffdf7e')
    : plain ? rect(0, 0, 400, 700, plain[0]) + oval(200, 474, 160, 38, plain[1]) : SCENES[id]();
  return `<svg class="scene" viewBox="${crop ? '0 60 400 480' : '0 0 400 700'}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
}
