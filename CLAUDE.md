# Flufli Pomodoro: contexto para seguir trabajando

App de escritorio (Electron, Windows 10 y 11 x64) para estudiar con pomodoros. El centro es **Flufli**, una mascota peluda
que flota sobre la pantalla mientras estudias. La usan Marcos y su pareja, cada uno en su ordenador, con actualizaciones automáticas.
Lee este archivo antes de abrir código: evita releerlo todo. El README explica el uso; aquí están las decisiones y las trampas.

## Estado (23 dic 2026)
- Última versión: **0.7.0**. Compilada y probada en Windows por GitHub. Se publicó como *Pre-release*: **comprobar que esté marcada como Latest**
  (`gh api repos/mmmmmmmarcos/flufli-pomodoro/releases/latest`). Si no, las apps instaladas no la reciben.
- Siguiente trabajo acordado: **versión de Android** (plan abajo).
- Sin confirmar en un ordenador real: tirador de tamaño sin parpadeos, cómo suenan los ambientes, importar calendario por enlace.

## Cómo trabajar con Marcos
- Escribe en español, informal y con prisa. Responder en español claro, sin jerga, empezando por el resultado.
- Le gustan las propuestas con una recomendación. Decidir los detalles menores y contárselos, no preguntar por todo.
- **Pedir su sí antes de publicar cada versión** (les llega a los dos). Enseñarle antes una imagen de lo nuevo.
- Decir qué no se ha podido comprobar. Al acabar, indicar qué probar en su ordenador.
- Este repositorio es **público**: nada de códigos secretos, fotos ni datos personales, tampoco en este archivo.

## Mapa del código (JavaScript sin framework ni compilación)
Principal (`src/`), lógica pura separada de Electron para poder probarla:
| Archivo | Qué hace |
|---|---|
| `main.js` | Ventanas, mascota flotante (arrastre, tamaño), sesión, IPC, menú, reloj de 200 ms |
| `core.js` | Estado por defecto, `migrate`, compras, conjuntos, muebles, clase `Session`, ajustes validados, anochecer |
| `catalog.js` | Artículos, precios, conjuntos (`SETS`), muebles, `LEVEL`/`since` |
| `progress.js` | Meta diaria, racha con días libres, 16 logros y sus premios |
| `bond.js` | Descansos: caricias, comida, pelota, ideas; niveles de amistad |
| `study.js` | Asignaturas, exámenes, lectura de `.ics` |
| `tasks.js` · `backup.js` · `codes.js` | Tareas · copias diarias y `.flufli` · códigos de regalo |
| `together.js` | «Juntos»: MQTT cifrado, `clean()` de lo que llega |
| `notes.js` · `gifts.js` | Notas con 3 huecos y confirmación · regalos |
| `store.js` · `updates.js` · `preload.js` | Guardado atómico · electron-updater · puente `window.flufli` |

Interfaz (`src/ui/`): `index.html`+`app.js`+`app.css` es la ventana; `pet.html`+`pet.js`+`pet.css` la mascota flotante.
Compartidos: `mascot.js` (dibujo SVG: `FURS`, `LOOKS`, `WEAR`, `EARS`), `scenes.js` (fondos), `furniture.js`, `note.js`, `sounds.js` (timbres), `ambient.js`, `base.css` (temas).
Solo mascota: `play.js` (descansos), `acts.js` (gestos al estudiar). Solo ventana: `editor.js` (notas).

Datos en `%APPDATA%\flufli-pomodoro\`: `flufli.json`, `notas.json`, `timbre-propio.txt`, `copias/` (7 diarias).

## Reglas del producto
- Fases de `Session`: `study → studyDone → rest → restDone → study …`, y `finished` al acabar el último bloque. En cada cambio **suena el timbre y se espera un clic**.
- 1 moneda por minuto; 20 % extra al completar el programa. Parar a medias conserva los minutos. Un salto de más de 15 s (ordenador dormido) pausa y no cuenta.
- Solo se cambia de programa fuera del estudio, y el nuevo empieza desde el bloque 1. Al unirse a la otra persona (`joined`), el extra es sobre lo estudiado.
- Precios: conjunto de 5 piezas = 1000, con 15 % de descuento = **850**. Colores lisos de fondo y pelo, gratis.
- `fur`, `look` y `bg` nunca se quedan vacíos (`BASE`). La foto solo se ve si `worn.look === 'foto'`. Los muebles van en `state.decor`, no en `worn`.
- Mientras se estudia, nada debe distraer: gestos suaves, sin ruido, mensajes solo cuando hacen falta. Las notas y regalos **no se abren en fase de estudio**.
- La mascota se sienta sobre su reloj. Tamaño libre de 0,4 a 2,5. La posición se guarda por los pies: `petPos {x, b}`.
- Estilo: tierno, pastel (tema claro) y ciruela cálido (oscuro); automático al anochecer según la zona horaria. Tipografías Grandstander y Nunito Sans. Iconos dibujados en SVG, sin emojis.
- Colores de asignaturas `--s0…--s7` validados para daltonismo en los dos temas: no cambiarlos a ojo.
- Fuera de lugar por decisión: vender monedas por dinero real, y anuncios durante el estudio.

## Recetas
**Conjunto nuevo:** 5 artículos en `ITEMS` y uno en `SETS` (`catalog.js`); fondo en `SCENES`; pelo en `FURS` (y `DOTS`/`EARS`); cara en `LOOKS`; complementos en `WEAR`; ambiente en `BY_SCENE`.
Los `id` son únicos en **todo** el catálogo (ya chocó «gato»). La cara está centrada en (100,124) con radio 41; el lienzo de los fondos es 400x700, los pies en y=470 y Flufli tapa el centro.

**Artículos que versiones antiguas no conocen:** ponerles `since: N` y subir `LEVEL`. Así no se regalan a quien no haya actualizado (se perderían).

**Campo nuevo en el estado:** añadirlo en `defaults()`. Si cambia el significado de datos guardados, subir `v` y tratarlo en `migrate()`. Si se ajusta desde la ventana, validarlo en `applySettings`. `backup.tidy` lo recoge solo, pero las listas necesitan su filtro.

**Dato nuevo compartido con la otra persona:** mandarlo en `myStatus()` (`main.js`) y **validarlo en `clean()`** (`together.js`). Nunca fiarse de lo que llega.

**Código de regalo:** `node -e "console.log(require('./src/codes').print('CODIGO'))"` y guardar solo esa huella en `CODES`. Usar códigos largos al azar. El del conjunto Bárbara lo tiene Marcos; da el conjunto y el peluche.

## Probar
```
npm install
node node_modules/electron/install.js   # si falta el binario
npm test                                # lógica, instantáneo
npm run test:app | test:juntos | test:descanso | test:estudio | test:extras | test:tamano
npm run test:red                        # servidores públicos: necesita internet abierto
```
- En Linux sin pantalla: `xvfb-run -a -s "-screen 0 1366x768x24" node test/e2e.js`. Dejan capturas en la carpeta temporal `flufli-*`: **mirarlas**.
- Variables solo en desarrollo: `FLUFLI_DATA` (carpeta de datos), `FLUFLI_SPEED` (acelera el reloj), `FLUFLI_BROKERS`, `FLUFLI_COPY`.
- En la nube de Claude, los avisos de `redirector.gvt1.com` son ruido de Chromium: ignorarlos. Allí tampoco se llega a los servidores MQTT; eso lo prueba GitHub.
- Al sembrar datos en una prueba, poner `v: 3` y todos los logros en `unlocked`, o las monedas no cuadrarán.
- Para el arrastre y el tirador, las pruebas sustituyen `screen.getCursorScreenPoint`.

## Publicar una versión
1. Subir `version` en `package.json`, `npm install`, pruebas, commit y `git push origin main`.
2. Crear la etiqueta `vX.Y.Z`. **Desde la sesión en la nube, `git push` de etiquetas da 403**: se crea en la web, con el navegador de la app de Claude (ordenador encendido) o Marcos desde el móvil:
   `https://github.com/mmmmmmmarcos/flufli-pomodoro/releases/new?tag=vX.Y.Z&target=main&title=X.Y.Z&prerelease=1` y *Publish release*.
3. `publicar.yml` prueba en Windows, crea el instalador, lo instala y lo sube (unos 6 minutos).
4. Si todo va bien, en `/releases/edit/vX.Y.Z` elegir **Latest** y *Update release*. Hasta ese paso no le llega a nadie.
5. Comprobar `releases/latest/download/latest.yml` y el sha512 del instalador.

Mejora pendiente: que el propio flujo la marque como Latest al terminar bien (`gh release edit vX.Y.Z --prerelease=false --latest`), para ahorrar el paso 4.

## Trampas conocidas
- Los guiones de la interfaz comparten ámbito global: dos `const` con el mismo nombre en archivos distintos rompen la ventana entera.
- Ventana transparente en Windows: mover siempre con `setBounds` y tamaño fijo (`setPosition` la agranda con el escalado). Los huecos dejan pasar el clic con `setIgnoreMouseEvents(true, {forward: true})`; lo clicable lleva clase `hit`. `.zone` es la zona de clic fija de Flufli, porque durante los gestos el dibujo se mueve.
- Al redimensionar, la ventana ocupa ya el máximo y solo se escala el dibujo; el «soltar» puede llegar a otro elemento, por eso se escucha en `document`.
- `render()` no redibuja el panel mientras se escribe en un campo.
- El instalador no está firmado: Windows avisa de «editor desconocido». La Microsoft Store firma gratis.
- Las notas usan un mensaje retenido por hueco; se borran al confirmarse la entrega. Límite de imagen: 45 000 caracteres.

## Problemas abiertos
- **Reserva de «Juntos» poco fiable.** HiveMQ responde siempre; EMQX nunca lo ha hecho desde GitHub, y Mosquitto a veces. Son servidores de prueba sin garantía. Solución de verdad: un servidor propio pequeño. Imprescindible si se abre a más gente.
- Mientras la 0.7.0 no sea Latest, el código de Bárbara no les sirve.

## Android: plan
Sin empezar. Propuesta: **Capacitor**, reutilizando `src/ui` y la lógica pura de `src/`.
1. **Primera versión:** toda la app en vertical, notificación fija con la cuenta atrás y timbre fiable con la pantalla apagada (servicio en primer plano y alarma exacta). APK compilado por GitHub Actions, en una **rama aparte**; no tocar el flujo de Windows.
2. **Segunda:** Flufli flotante (permiso «mostrar sobre otras apps»).
3. Google Play solo si se quiere llegar a más gente (cuenta de 25 $, pago único).

A tener en cuenta:
- Hoy `main.js` mezcla Electron con la gestión de la sesión. Primer paso: sacar esa parte a un módulo común con un adaptador para cada plataforma que ofrezca el mismo `window.flufli`.
- `together.js` y `codes.js` usan `crypto` de Node: pasarlos a WebCrypto o a una biblioteca (scrypt no está en WebCrypto) **sin cambiar el formato**, para que móvil y ordenador se entiendan. En una web, MQTT va por WebSocket seguro.
- El reloj debe calcularse con la hora, no contando segundos: Android congela los temporizadores.
- Monedas y horas quedan separadas por dispositivo. La copia `.flufli` sirve para pasarlas; sincronizar es otro proyecto.
- Xiaomi, Huawei y Samsung cierran apps en segundo plano: habrá que guiar para quitar el ahorro de batería.
- Falta saber qué móviles usan. En iPhone no se puede flotar sobre otras apps.

## Ideas pendientes (de más a menos recomendable)
**Estudio**
- Aviso de «faltan 5 minutos» discreto, y opción de alargar el bloque 5 minutos si estás concentrado.
- Plan hasta el examen: con la fecha y las horas que quieres dedicarle, reparte lo que toca cada día.
- Resumen del lunes: horas de la semana, asignatura más floja y mejor día.
- Tareas unidas a una asignatura, y horas por tarea.
- Atajo de teclado global para pausar o seguir.

**Juntos**
- Empezar los dos a la vez con un botón («¿estudiamos?») que el otro acepta.
- Reaccionar a una nota con un corazón, y responder desde la propia mascota.
- Reto semanal con premio para los dos. Visitas en las que las dos mascotas estén en la misma habitación.
- Servidor propio para que la conexión no dependa de servicios de prueba.

**Mascota y tienda**
- Conjuntos: San Juan, otoño, música, videojuego retro (original), astronauta con casco, café.
- Conjuntos de temporada que salen unas semanas al año, y calendario de adviento.
- Más muebles, papel de pared y suelo por separado. Mascotas pequeñas que acompañen a Flufli.
- Más juegos de descanso: pillar burbujas o piedra, papel o tijera. Caras que cambien con la hora.
- Descubrir logros secretos.

**Llegar a más gente**
- Web gratuita (GitHub Pages para probar; Cloudflare Pages si se quiere ganar dinero, porque Pages no permite negocios).
- Si se vende: pago único de 4 a 6 € en itch.io, Microsoft Store o Steam, con versión gratuita. Antes: repositorio privado, servidor propio, política de privacidad y gestoría.
- El conjunto y el peluche Bárbara se inspiran en un peluche comercial: revisarlo antes de cobrar por ellos.
- Probarla antes con 20 o 30 compañeros y ver cuántos siguen a las dos semanas.
