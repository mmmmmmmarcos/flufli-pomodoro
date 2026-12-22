// Actualizaciones automáticas desde las versiones publicadas en GitHub.
// status: null | { state: 'checking' | 'latest' | 'downloading' | 'ready' | 'error', version?, percent? }
module.exports = function startUpdates({ app, onChange, updater }) {
  let status = null;
  const set = (s) => { status = s; onChange(s); };
  // En desarrollo (npm start) no hay nada que actualizar.
  if (!app.isPackaged && !updater) return { get: () => null, check() {}, install() {} };
  const up = updater || require('electron-updater').autoUpdater;
  up.autoDownload = true;
  up.autoInstallOnAppQuit = true; // si no pulsas el botón, se instala al cerrar la app
  up.on('update-available', (i) => set({ state: 'downloading', version: i.version, percent: 0 }));
  up.on('download-progress', (p) => {
    const percent = Math.floor(p.percent / 10) * 10;
    if (status && status.state === 'downloading' && status.percent !== percent) set({ ...status, percent });
  });
  up.on('update-not-available', () => set({ state: 'latest' }));
  up.on('update-downloaded', (i) => set({ state: 'ready', version: i.version }));
  up.on('error', (e) => { console.error('Actualización:', e && e.message); set({ state: 'error' }); });
  const check = () => {
    if (status && ['checking', 'downloading', 'ready'].includes(status.state)) return;
    set({ state: 'checking' });
    Promise.resolve(up.checkForUpdates()).catch(() => {}); // el evento 'error' ya lo cuenta
  };
  check();
  setInterval(check, 4 * 3600 * 1000).unref();
  return { get: () => status, check, install: () => status && status.state === 'ready' && up.quitAndInstall(true, true) };
};
