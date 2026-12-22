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
    // Las notas van aparte: pesan más y cambian poco.
    readNotes(empty) { try { return { ...empty, ...JSON.parse(fs.readFileSync(path.join(dir, 'notas.json'), 'utf8')) }; } catch { return empty; } },
    saveNotes(box) {
      const n = path.join(dir, 'notas.json');
      try { fs.writeFileSync(n + '.tmp', JSON.stringify(box)); fs.renameSync(n + '.tmp', n); } catch (e) { console.error('No se pudieron guardar las notas:', e.message); }
    },
    soundFile: path.join(dir, 'timbre-propio.txt'),
  };
};
