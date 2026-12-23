// La versión de MQTT para navegador trae todo dentro de `default`; together.js espera la forma de Node.
const m = require('../node_modules/mqtt/dist/mqtt.esm.js');
const { connect } = m.connect ? m : m.default;
// Sin esto lleva el latido en un «worker», que la política de seguridad de la página no permite: la conexión se caería al rato.
module.exports = { connect: (url, options) => connect(url, { timerVariant: 'native', ...options }) };
