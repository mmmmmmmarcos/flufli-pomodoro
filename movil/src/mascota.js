// Va dentro del marco de la mascota, antes que pet.js.
window.flufli = parent.flufliPet;
document.documentElement.classList.toggle('dark', parent.document.documentElement.classList.contains('dark'));
for (const [ev, fn] of [['pointerdown', 'down'], ['pointermove', 'move'], ['pointercancel', 'up']]) document.addEventListener(ev, (e) => parent.flufliDedo[fn](e), true);
document.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, true); // mantener pulsado no abre nada
