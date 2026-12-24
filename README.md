# Flufli Pomodoro

Necesitas Node.js 22 o superior.

    npm install      # la primera vez
    npm start        # abrir la app
    npm test         # pruebas del temporizador, monedas y tienda
    npm run dist     # crear el instalador de Windows en dist/

Para probar rápido (300 veces más deprisa), en PowerShell:

    $env:FLUFLI_SPEED=300; npm start

Esos minutos acelerados sí suman monedas y horas. Para no mezclarlos con los tuyos:

    $env:FLUFLI_DATA="$env:TEMP\flufli-pruebas"

- `src/catalog.js`: artículos, precios y conjuntos de la tienda.
- `src/ui/furniture.js`: muebles.
- `src/ui/scenes.js`: fondos.
- `src/core.js`: programas, monedas, fases y anochecer. Aquí se cambian los tiempos.
- `src/main.js`: ventanas, mascota flotante y menú.
- `src/progress.js`: meta diaria, racha y logros.
- `src/bond.js`: comida, juegos y amistad en los descansos.
- `src/study.js`: asignaturas, exámenes e importar calendarios.
- `src/gifts.js`: regalos.
- `src/codes.js`: códigos de regalo (solo su huella).
- `src/tasks.js`: tareas de la sesión.
- `src/backup.js`: copias de seguridad.
- `src/ui/ambient.js`: sonidos de ambiente.
- `src/notes.js` y `src/ui/editor.js`: notas para la otra persona.
- `src/together.js`: estudiar juntos.
- `src/ui/mascot.js`: dibujo de Flufli y de los complementos.
- `src/ui/acts.js`: gestos mientras estudias.
- `src/ui/sounds.js`: timbres.

Los datos se guardan en `%APPDATA%\flufli-pomodoro\flufli.json`.

## Sacar una versión nueva

1. Sube el número de `version` en `package.json` (por ejemplo, de 0.2.0 a 0.3.0) y haz commit.
2. Crea la etiqueta con el mismo número y súbela:

       git tag v0.3.0
       git push origin main v0.3.0

GitHub prueba la app en Windows, crea el instalador y lo publica en Releases.
Las apps instaladas lo detectan al abrirse o en menos de 4 horas.
Si alguna prueba falla, no se publica nada.

## Estudiar juntos

No hay servidor propio. Las dos apps se hablan a través de varios servidores MQTT públicos y gratuitos
(HiveMQ, EMQX y Mosquitto), usados a la vez por si alguno falla. Son servidores de prueba, sin garantía de servicio.
Todo va cifrado (AES-256-GCM) con una clave que sale del código que compartís. Para usar otros
servidores, cambia `BROKERS` en `src/together.js`.

## Autor

Creada por [Marcos](https://github.com/mmmmmmmarcos): suya es la idea y suyas las decisiones de cómo es Flufli.
Programada con la ayuda de Claude.
