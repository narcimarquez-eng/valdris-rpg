// Punto de entrada de «Valdris: Crónicas del Abismo» sobre el motor Mundos 2.0 (js/runtime.js).
import { crearMundo } from '../../../js/runtime.js';
import { JuegoValdris } from './juego.js';
import { leerPreferencia, resolverCalidad, NIVELES } from './calidad.js';
import { esTactil } from './tactil.js';

const aviso = document.getElementById('arranque');

async function iniciar() {
  const nivelCalidad = resolverCalidad(leerPreferencia(), esTactil());
  const mundo = await crearMundo({ contenedor: document.getElementById('vista'), calidad: NIVELES[nivelCalidad].base });
  const juego = new JuegoValdris(mundo, nivelCalidad);
  if (aviso) aviso.remove();
  await juego.iniciar();
  window.__valdris = { mundo, juego };
}

iniciar().catch(err => {
  console.error('[Valdris]', err);
  if (aviso) {
    aviso.classList.add('error');
    aviso.textContent = 'No se pudo iniciar Valdris RPG: ' + ((err && err.message) || err);
  }
});
