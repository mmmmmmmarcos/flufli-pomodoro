// Versiones nuevas de Android. Se publican en GitHub con la etiqueta android-vX.Y.Z y siempre como Pre-release,
// para que las apps de Windows (que miran la Latest) no las vean. La firma la comprueba Android al instalar.
const LIST = 'https://api.github.com/repos/mmmmmmmarcos/flufli-pomodoro/releases?per_page=40';
const num = (v) => { const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v); return m ? m.slice(1).reduce((n, x) => n * 1000 + +x, 0) : -1; };
/** La versión más nueva que `version` que ya tenga su APK, o null. */
function pick(list, version) {
  let best = null;
  for (const r of Array.isArray(list) ? list : []) {
    const v = /^android-v(.+)$/.exec(r.tag_name || ''), apk = (r.assets || []).find((a) => /\.apk$/.test(a.name));
    if (!v || r.draft || !apk || !/^sha256:[0-9a-f]{64}$/.test(apk.digest || '')) continue;
    if (num(v[1]) > num(best ? best.version : version)) best = { version: v[1], url: apk.browser_download_url, sha256: apk.digest.slice(7) };
  }
  return best;
}
/** busy(): hay una sesión en marcha. flush(): espera a que todo esté guardado. */
function start({ Nativo, version, fetchText, onChange, busy, flush, perms, refresh }) {
  let status = null, wanted = false, manual = false;
  const set = (s) => { status = s; onChange(s); };
  const needsTap = () => localStorage.getItem('toque') === status.version; // el sistema pidió confirmarla
  async function check() {
    if (perms().debug || (status && ['checking', 'downloading', 'ready'].includes(status.state))) return;
    set({ state: 'checking' });
    try {
      const next = pick(JSON.parse(await fetchText(LIST)), version);
      if (!next) return set({ state: 'latest' });
      set({ state: 'downloading', version: next.version, percent: 0 });
      await Nativo.update({ url: next.url, sha256: next.sha256 });
      set({ state: 'ready', version: next.version });
      quiet();
    } catch (e) { console.warn('Actualización:', e.message); set({ state: 'error' }); }
  }
  const ready = () => status && status.state === 'ready' && !busy();
  /** Sin molestar: solo con la app en segundo plano y sin estudiar. */
  async function quiet() {
    if (!ready() || !document.hidden || !perms().install || manual || needsTap()) return;
    await flush();
    if (ready() && document.hidden) await Nativo.install({ ask: false });
  }
  /** Botón Actualizar. Si falta el permiso, lo pide y sigue al volver. */
  async function install() {
    if (!ready()) return;
    wanted = !perms().install;
    if (wanted) return Nativo.open({ what: 'install' });
    await flush();
    await Nativo.install({ ask: true, manual });
  }
  Nativo.addListener('actualizacion', ({ state }) => {
    if (!status || status.state !== 'ready') return;
    if (state === 'tap') localStorage.setItem('toque', status.version);
    if (state === 'error') manual = true; // la próxima vez, con el instalador del sistema
  });
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) return quiet();
    if (wanted) { await refresh(); if (perms().install) install(); wanted = false; }
  });
  check();
  setInterval(check, 4 * 3600e3);
  return { get: () => status, check, install };
}
module.exports = { LIST, pick, start };
