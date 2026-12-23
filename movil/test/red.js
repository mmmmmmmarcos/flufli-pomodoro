// Un ordenador (MQTT) y un móvil (WebSocket) se encuentran por cada servidor público. HiveMQ tiene que responder; los demás, se informa.
const t = require('../../src/together'), { defaults } = require('../../src/core');
const PAIRS = [['mqtts://broker.hivemq.com:8883', 'wss://broker.hivemq.com:8884/mqtt'], ['mqtts://broker.emqx.io:8883', 'wss://broker.emqx.io:8084/mqtt'], ['mqtts://test.mosquitto.org:8886', 'wss://test.mosquitto.org:8081']];
const me = (name) => () => ({ name, worn: defaults().worn, decor: [], phase: 'idle', joint: { min: 600, at: 0 }, notes: true, owned: [], got: [], read: [] });
const nada = () => {};
Promise.all(PAIRS.map((pair) => new Promise((done) => {
  const code = t.newCode(), seen = {}, links = [];
  const end = (ok) => { clearTimeout(limit); console.log(pair[1], ok ? 'se ven los dos' : 'no responde'); links.forEach((l) => l.stop(true)); setTimeout(() => done(ok), 500); };
  const limit = setTimeout(() => end(false), 40000);
  ['ordenador', 'movil'].forEach((id, i) => links.push(t.connect({ code, id, me: me(id), brokers: [pair[i]], onStatus: nada, onCheer: nada, onFriend(f) { seen[id] = f.name; if (seen.ordenador === 'movil' && seen.movil === 'ordenador') end(true); } })));
}))).then((r) => process.exit(r[0] ? 0 : 1));
