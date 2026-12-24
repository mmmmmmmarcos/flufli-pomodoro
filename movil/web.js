// Prepara www/ con la misma interfaz del ordenador más lo propio del móvil: npm run web
const fs = require('fs'), path = require('path');
const at = (...p) => path.join(__dirname, ...p), WWW = at('www'), UI = at('../src/ui');
const words = [ // en el móvil no hay ratón ni ventanas
  [/Haz clic en mí/g, 'Tócame'], [/haz clic para/g, 'toca para'], [/Haz clic para/g, 'Toca para'], [/Haz clic en /g, 'Toca '], [/haz clic en /g, 'toca '], [/haz clic aquí en uno/g, 'toca aquí uno'],
  [/>Ocultar</g, '>Volver<'], [/en esta ventana/g, 'en su habitación'], [/(este|otro) ordenador/g, '$1 dispositivo'],
];
function put(html, from, to) { if (!html.includes(from)) throw new Error('Ha cambiado la página: no encuentro ' + from); return html.replace(from, to); }
fs.rmSync(WWW, { recursive: true, force: true });
fs.cpSync(UI, WWW, { recursive: true });
for (const f of fs.readdirSync(WWW).filter((x) => /\.(js|html)$/.test(x))) {
  let t = fs.readFileSync(at('www', f), 'utf8');
  for (const [a, b] of words) t = t.replace(a, b);
  t.split('\n').forEach((l, i) => { if (/\b[Hh]az clic\b|\bordenador\b/.test(l.replace(/\/\/.*|\/\*.*/, ''))) console.warn(`Revisar texto en ${f}:${i + 1}`); });
  fs.writeFileSync(at('www', f), t);
}
const VIEW = '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">';
let index = fs.readFileSync(at('www/index.html'), 'utf8');
index = put(index, "default-src 'self';", "default-src 'self'; connect-src 'self' wss: ws://127.0.0.1:*;");
index = put(index, '<title>', VIEW + '<title>');
index = put(index, '</head>', '<link rel="stylesheet" href="movil.css"></head>');
index = put(index, '<div id="toast"', `<div id="estudio"><div id="mandos"></div></div>
<dialog id="menu"><div id="menuList"></div><div class="row"><button class="plain" onclick0>Cerrar</button></div></dialog>
<dialog id="guia"><h2>Antes de empezar</h2><p>Con la pantalla apagada, Android puede cerrar Flufli y el timbre no sonaría. Se arregla con esto, una sola vez.</p><div id="guiaList" class="permisos"></div><div class="row"><button class="go">Empezar</button></div></dialog>
<div id="toast"`).replace(' onclick0', '');
index = put(index, '<script src="mascot.js">', '<script src="movil.js"></script><script src="mascot.js">');
fs.writeFileSync(at('www/index.html'), index);
index = put(index, 'Reiniciar y actualizar', 'Actualizar');
fs.writeFileSync(at('www/index.html'), index);
let pet = fs.readFileSync(at('www/pet.html'), 'utf8');
pet = put(pet, '<title>', VIEW + '<title>');
pet = put(pet, '</head>', '<link rel="stylesheet" href="mascota.css"></head>');
pet = put(pet, '<script src="mascot.js">', '<script src="mascota.js"></script><script src="mascot.js">');
fs.writeFileSync(at('www/pet.html'), pet);
for (const f of ['mascota.js', 'mascota.css', 'movil.css']) fs.copyFileSync(at('src', f), at('www', f));
require('esbuild').buildSync({
  entryPoints: [at('src/movil.js')], outfile: at('www/movil.js'), bundle: true, platform: 'browser', target: 'chrome100', legalComments: 'none', charset: 'utf8',
  inject: [at('src/buffer.js')], define: { global: 'globalThis' },
  alias: { crypto: at('src/crypto.js'), fs: at('src/vacio.js'), path: at('src/vacio.js'), mqtt: at('src/mqtt.js') },
  nodePaths: [at('node_modules')], logLevel: 'warning',
});
let js = fs.readFileSync(at('www/movil.js'), 'utf8');
for (const [a, b] of words) js = js.replace(a, b);
fs.writeFileSync(at('www/movil.js'), js);
console.log('www lista');
