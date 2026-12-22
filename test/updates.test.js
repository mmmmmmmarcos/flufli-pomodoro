const test = require('node:test'), assert = require('node:assert');
const { EventEmitter } = require('events');
const start = require('../src/updates');
test('descarga, avisa y solo instala cuando está lista', () => {
  const up = new EventEmitter(); let checks = 0, installs = 0;
  up.checkForUpdates = () => { checks++; return Promise.resolve(); }; up.quitAndInstall = () => installs++;
  const seen = [], u = start({ app: {}, updater: up, onChange: (s) => seen.push(s.state) });
  u.install(); assert.equal(installs, 0);
  up.emit('update-available', { version: '0.3.0' }); u.check(); assert.equal(checks, 1);
  up.emit('download-progress', { percent: 57 }); assert.equal(u.get().percent, 50);
  up.emit('update-downloaded', { version: '0.3.0' }); u.install(); assert.equal(installs, 1);
  assert.deepEqual(seen, ['checking', 'downloading', 'downloading', 'ready']);
});
test('sin conexión no se rompe y se puede reintentar', () => {
  const up = new EventEmitter(); let checks = 0;
  up.checkForUpdates = () => { checks++; return Promise.reject(new Error('sin red')); };
  const u = start({ app: {}, updater: up, onChange() {} });
  up.emit('error', new Error('sin red')); assert.equal(u.get().state, 'error');
  u.check(); assert.equal(checks, 2);
});
test('en desarrollo no hace nada', () => assert.equal(start({ app: { isPackaged: false }, onChange() {} }).get(), null));
