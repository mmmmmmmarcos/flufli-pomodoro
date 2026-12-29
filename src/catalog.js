// Todo lo que hay en la tienda. price 0 = gratis desde el principio.
// slot: cada hueco admite una sola cosa. fur, look y bg nunca se quedan vacíos.
const BASE = { fur: 'lila', look: 'clasica', bg: 'habitacion' };
// Sin precio y con prize: no se vende, se gana con ese logro (ver progress.js).
const group = (slot, rows) => rows.map(([id, name, price, prize]) => (prize ? { id, slot, name, prize } : { id, slot, name, price }));
const ITEMS = [
  ...group('bg', [
    ['habitacion', 'Habitación', 0], ['liso-rosa', 'Rosa', 0], ['liso-cielo', 'Cielo', 0], ['liso-lila', 'Lila', 0],
    ['liso-menta', 'Menta', 0], ['liso-vainilla', 'Vainilla', 0], ['liso-coral', 'Coral', 0],
    ['lunares', 'Lunares', 90], ['cuadros', 'Mantel de cuadros', 90], ['arcoiris', 'Arcoíris', 180],
    ['atardecer', 'Atardecer en la playa', 250], ['cerezos', 'Cerezos en flor', 300],
    ['taller', 'Taller de Papá Noel', 350], ['biblioteca', 'Biblioteca antigua', 350], ['bosque', 'Bosque de hadas', 350],
    ['espacio', 'Paseo lunar', 350], ['oceano', 'Fondo del mar', 350], ['pasteleria', 'Pastelería', 350],
    ['mansion', 'Mansión encantada', 350], ['feria', 'Feria de noche', 350], ['piscina', 'Día de piscina', 350], ['cuarto', 'La cama de Bárbara', 350],
    ['cafeteria', 'Cafetería con lluvia', 350], ['escenario', 'Noche de concierto', 350], ['parque-otono', 'Parque en otoño', 350],
    ['arcade', 'Mundo de píxeles', 350], ['refugio', 'Refugio en la nieve', 350], ['colmena', 'Campo de girasoles', 350], ['valle-dino', 'Valle de los dinosaurios', 350],
    ['picnic', 'Picnic para dos', null, 'juntos10'],
  ]),
  ...group('look', [
    ['foto', 'Tu foto', 0], ['clasica', 'Clásica', 0], ['sonrisa', 'Sonriente', 0], ['timida', 'Tímida', 0], ['somnolienta', 'Somnolienta', 0],
    ['guino', 'Guiño', 60], ['gato', 'Gatuna', 90], ['colmillo', 'Colmillitos', 90], ['enamorada', 'Enamorada', 110], ['estrellas', 'Emocionada', 140],
    ['cara-elfo', 'Cara de elfo', 120], ['cara-lectora', 'Concentrada', 120], ['cara-hada', 'Cara de hada', 120],
    ['cara-alien', 'Cara de alien', 120], ['cara-pez', 'Glu glu', 120], ['cara-golosa', 'Golosa', 120],
    ['cara-monstruo', 'Monstruito', 120], ['cara-beso', 'Besucona', 120], ['cara-fresca', 'Veraniega', 120], ['cara-barbara', 'Cara de Bárbara', 120],
    ['cara-cafe', 'Bigote de espuma', 120], ['cara-cantarina', 'Cantarina', 120], ['cara-otono', 'Nariz fría', 120],
    ['cara-pixel', 'Pixelada', 120], ['cara-nieve', 'Muerta de frío', 120], ['cara-miel', 'Dulce miel', 120], ['cara-dino', 'Dientecitos', 120],
  ]),
  ...group('fur', [
    ['lila', 'Lila', 0], ['rosa', 'Rosa', 0], ['cielo', 'Cielo', 0], ['menta', 'Menta', 0], ['melocoton', 'Melocotón', 0],
    ['nube', 'Nube', 0], ['medianoche', 'Medianoche', 0],
    ['pelo-elfo', 'Pelo de elfo', 220], ['pelo-buho', 'Plumón de búho', 220], ['pelo-musgo', 'Musgo con setas', 220],
    ['pelo-galaxia', 'Galaxia', 220], ['pelo-marea', 'Marea', 220], ['pelo-algodon', 'Algodón de azúcar', 220],
    ['pelo-calabaza', 'Calabaza', 220], ['pelo-fresa', 'Fresa', 220], ['pelo-sandia', 'Sandía', 220], ['pelo-barbara', 'Peluche de Bárbara', 220],
    ['pelo-capuchino', 'Capuchino', 220], ['pelo-neon', 'Luces de neón', 220], ['pelo-castana', 'Castaña', 220],
    ['pelo-pixel', 'Píxeles', 220], ['pelo-nieve', 'Yeti', 220], ['pelo-abeja', 'Abejita', 220], ['pelo-dino', 'Dinosaurio', 220],
    ['pelo-dorado', 'Pelo dorado', null, 'racha30'],
  ]),
  ...group('head', [
    ['flor', 'Margarita', 40], ['gorrolana', 'Gorro de lana', 90], ['navidad', 'Gorro de Navidad', 120], ['dormir', 'Gorro de dormir', 150],
    ['gorro-elfo', 'Gorro de elfo', 160], ['boina', 'Boina', 160], ['corona-flores', 'Corona de flores', 160],
    ['antenas', 'Antenas', 160], ['tiara-mar', 'Tiara de caracola', 160], ['cupcake', 'Gorro magdalena', 160],
    ['bruja', 'Sombrero de bruja', 160], ['diadema', 'Diadema de corazones', 160], ['paja', 'Sombrero de paja', 160], ['capucha', 'Capucha de panda', 160],
    ['taza', 'Gorro taza', 160], ['auriculares', 'Auriculares', 160], ['bellota', 'Gorro de bellota', 160],
    ['gorra', 'Gorra del revés', 160], ['orejeras', 'Orejeras', 160], ['girasol', 'Gorro girasol', 160], ['cresta', 'Cresta de dino', 160],
    ['birrete', 'Birrete', 300], ['chistera', 'Chistera', 450], ['corona', 'Corona', 1000],
    ['cinta', 'Cinta de campeón', null, 'racha7'], ['gorro-mago', 'Gorro de mago', null, 'cincuenta'], ['aureola', 'Aureola', null, 'cien'], ['mariposas', 'Mariposas', null, 'amistad10'],
  ]),
  ...group('eyes', [['redondas', 'Gafas redondas', 80], ['buceo', 'Gafas de buceo', 150], ['sol', 'Gafas de sol', 150], ['corazones', 'Gafas de corazones', 220]]),
  ...group('neck', [
    ['pajarita', 'Pajarita', 60], ['bufanda', 'Bufanda', 110], ['cuello-elfo', 'Cuello de elfo', 150], ['corbata', 'Corbata de cuadros', 150],
    ['babero', 'Babero de galleta', 150], ['ramo', 'Ramo de rosas', 150], ['pescadito', 'Pescadito', 150], ['delantal', 'Delantal de barista', 150], ['bufanda-otono', 'Bufanda de cuadros', 150], ['mando', 'Mando de consola', 150], ['cascabel', 'Cascabel', 180],
    ['collar-corazon', 'Collar de corazón', null, 'juntos1'], ['medalla', 'Medalla de oro', null, 'programa25'],
  ]),
  ...group('back', [['alas', 'Alas de hada', 150], ['cohete', 'Mochila cohete', 150], ['murcielago', 'Alas de murciélago', 150], ['guitarra', 'Guitarra', 150], ['esquis', 'Esquís', 150], ['alas-abeja', 'Alas de abeja', 150], ['cola-dino', 'Cola de dino', 150], ['capa', 'Capa', 200], ['globos', 'Globos de corazón', null, 'amistad5']]),
  // Compañeros: una mascota pequeña que va siempre a su lado.
  ...group('mini', [
    ['caracol', 'Caracol', 160], ['pollito', 'Pollito', 180], ['ranita', 'Ranita', 200], ['erizo', 'Erizo', 220], ['pinguinito', 'Pingüino', 240], ['fantasmita', 'Fantasmita', 260],
    ['buhito', 'Buhito', null, 'maestro'],
  ]),
  // Ni se venden ni salen de un logro: llegan un día concreto.
  { id: 'roscon', slot: 'head', name: 'Corona de roscón', price: null, event: 'Regalo de Reyes' }, { id: 'camellito', slot: 'mini', name: 'Camellito', price: null, event: 'Regalo de Reyes' },
  // Muebles: se pueden colocar varios. at: dónde aparecen al ponerlos (% de la habitación).
  ...[
    ['planta', 'Planta', 60, 90, 66], ['cuadro', 'Cuadro', 70, 60, 24], ['reloj', 'Reloj de pared', 90, 30, 40], ['puf', 'Puf', 90, 16, 73], ['guirnalda', 'Guirnalda de luces', 100, 50, 10],
    ['globo', 'Globo terráqueo', 110, 88, 72], ['lampara', 'Lámpara de pie', 120, 10, 64], ['arbolito', 'Arbolito de Navidad', 140, 88, 64], ['pecera', 'Pecera', 150, 85, 71],
    ['peluche-barbara', 'Peluche Bárbara', 150, 24, 72], ['tocadiscos', 'Tocadiscos', 160, 16, 70], ['estanteria', 'Estantería', 200, 87, 62], ['mesa', 'Mesa de estudio', 220, 20, 63], ['tipi', 'Tipi', 240, 80, 63], ['gatito', 'Gato dormilón', 300, 22, 73],
  ].map(([id, name, price, x, y]) => ({ id, slot: 'mueble', name, price, at: { x, y }, since: 7 })),
];
const SETS = [
  { id: 'set-navidad', name: 'Elfo de Navidad', items: ['taller', 'pelo-elfo', 'cara-elfo', 'gorro-elfo', 'cuello-elfo'] },
  { id: 'set-biblioteca', name: 'Búho de biblioteca', items: ['biblioteca', 'pelo-buho', 'cara-lectora', 'boina', 'corbata'] },
  { id: 'set-bosque', name: 'Hada del bosque', items: ['bosque', 'pelo-musgo', 'cara-hada', 'corona-flores', 'alas'] },
  { id: 'set-espacio', name: 'Viaje espacial', items: ['espacio', 'pelo-galaxia', 'cara-alien', 'antenas', 'cohete'] },
  { id: 'set-oceano', name: 'Fondo del mar', items: ['oceano', 'pelo-marea', 'cara-pez', 'tiara-mar', 'buceo'] },
  { id: 'set-dulce', name: 'Dulce obrador', items: ['pasteleria', 'pelo-algodon', 'cara-golosa', 'cupcake', 'babero'] },
  { id: 'set-halloween', name: 'Noche de Halloween', items: ['mansion', 'pelo-calabaza', 'cara-monstruo', 'bruja', 'murcielago'] },
  { id: 'set-amor', name: 'Cita en la feria', items: ['feria', 'pelo-fresa', 'cara-beso', 'diadema', 'ramo'] },
  { id: 'set-verano', name: 'Verano en la piscina', items: ['piscina', 'pelo-sandia', 'cara-fresca', 'paja', 'sol'] },
  { id: 'set-barbara', name: 'Bárbara', items: ['cuarto', 'pelo-barbara', 'cara-barbara', 'capucha', 'pescadito'] },
  { id: 'set-cafe', name: 'Tarde de café', items: ['cafeteria', 'pelo-capuchino', 'cara-cafe', 'taza', 'delantal'] },
  { id: 'set-musica', name: 'Estrella del concierto', items: ['escenario', 'pelo-neon', 'cara-cantarina', 'auriculares', 'guitarra'] },
  { id: 'set-otono', name: 'Paseo de otoño', items: ['parque-otono', 'pelo-castana', 'cara-otono', 'bellota', 'bufanda-otono'] },
  { id: 'set-pixel', name: 'Partida retro', items: ['arcade', 'pelo-pixel', 'cara-pixel', 'gorra', 'mando'] },
  { id: 'set-nieve', name: 'Yeti esquiador', items: ['refugio', 'pelo-nieve', 'cara-nieve', 'orejeras', 'esquis'] },
  { id: 'set-abeja', name: 'Abejita feliz', items: ['colmena', 'pelo-abeja', 'cara-miel', 'girasol', 'alas-abeja'] },
  { id: 'set-dino', name: 'Dinosaurio', items: ['valle-dino', 'pelo-dino', 'cara-dino', 'cresta', 'cola-dino'] },
];
// Artículos que las versiones anteriores no conocen: no se pueden regalar a quien no haya actualizado.
for (const s of SETS.filter((x) => ['set-halloween', 'set-amor', 'set-verano', 'set-barbara'].includes(x.id))) for (const id of s.items) ITEMS.find((i) => i.id === id).since = 7;
for (const s of SETS.filter((x) => ['set-cafe', 'set-musica', 'set-otono'].includes(x.id))) for (const id of s.items) ITEMS.find((i) => i.id === id).since = 8;
for (const s of SETS.filter((x) => ['set-pixel', 'set-nieve', 'set-abeja', 'set-dino'].includes(x.id))) for (const id of s.items) ITEMS.find((i) => i.id === id).since = 9;
for (const i of ITEMS) if (i.slot === 'mini' || i.event) i.since = 9;
const LEVEL = 9;
const SET_DISCOUNT = 0.15;
module.exports = { LEVEL, BASE, ITEMS, SETS, SET_DISCOUNT };
