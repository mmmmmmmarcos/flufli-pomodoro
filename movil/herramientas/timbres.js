// Graba los timbres de src/ui/sounds.js en res/raw para que los toque Android: node herramientas/timbres.js (necesita Chrome y ffmpeg)
const { chromium } = require('../../node_modules/playwright-core'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const OUT = path.join(__dirname, '../android/app/src/main/res/raw');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage();
  await p.addScriptTag({ content: `var off; AudioContext = function () { return off; }; OfflineAudioContext.prototype.close = () => {};\n` + fs.readFileSync(path.join(__dirname, '../../src/ui/sounds.js'), 'utf8') + '\nwindow.Sound = Sound;' });
  for (const id of ['campanita', 'marimba', 'cuco', 'digital', 'cuenco']) {
    const pcm = await p.evaluate(async (id) => {
      off = new OfflineAudioContext(1, 44100 * (id === 'cuenco' ? 5.3 : 3), 44100);
      Sound.play(id, 1);
      const d = (await off.startRendering()).getChannelData(0), peak = d.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
      return [peak, ...Int16Array.from(d, (x) => (x / Math.max(1, peak)) * 32000)];
    }, id);
    const peak = pcm.shift(), f = path.join(OUT, id + '.ogg');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '44100', '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '5', f], { input: Buffer.from(Int16Array.from(pcm).buffer) });
    console.log(id, 'pico', peak.toFixed(2), fs.statSync(f).size, 'bytes');
  }
  await b.close();
})();
