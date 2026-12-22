const fs = require('fs');
const path = require('path');
const { defaults, migrate } = require('./core');

// Se escribe en un archivo temporal y se renombra: un apagón no puede dejarlo a medias.
module.exports = function openStore(dir) {
  const file = path.join(dir, 'flufli.json');
  fs.mkdirSync(dir, { recursive: true });
  let state = defaults();
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    state = migrate({ ...state, v: 1, ...saved, worn: { ...state.worn, ...saved.worn } });
  } catch (e) {
    if (e.code !== 'ENOENT') {
      try { fs.copyFileSync(file, file + '.dañado-' + Date.now()); } catch {}
    }
  }
  return {
    state,
    save() {
      try {
        fs.writeFileSync(file + '.tmp', JSON.stringify(state));
        fs.renameSync(file + '.tmp', file);
      } catch (e) { console.error('No se pudo guardar:', e.message); }
    },
    soundFile: path.join(dir, 'timbre-propio.txt'),
  };
};
