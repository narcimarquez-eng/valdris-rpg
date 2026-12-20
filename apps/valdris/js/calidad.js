// Calidad gráfica de Valdris RPG: reutiliza los niveles del motor Mundos 2.0.
export const CLAVE_CALIDAD = 'valdris-rpg.calidad';

export const NIVELES = {
  baja: {
    nombre: 'Baja', desc: 'Móviles y equipos modestos: sin sombras ni hierba, resolución reducida y sin bloom.',
    base: 'baja', perfil: 'movil', pixelRatio: 0.85, bloom: false, ssao: false, hierba: false
  },
  media: {
    nombre: 'Media', desc: 'Equilibrada: sombras en cascada, hierba y bloom a resolución estándar.',
    base: 'media', perfil: 'equilibrado', pixelRatio: 1.25, bloom: true, ssao: false, hierba: true
  },
  alta: {
    nombre: 'Alta', desc: 'Máxima: resolución nativa (hasta 2×), SSAO y todos los efectos.',
    base: 'media', perfil: 'cinematografico', pixelRatio: 2, bloom: true, ssao: true, hierba: true
  }
};

export const OPCIONES = ['auto', 'baja', 'media', 'alta'];

export function resolverCalidad(pref, tactil) {
  if (NIVELES[pref]) return pref;
  return tactil ? 'baja' : 'media';
}

export function leerPreferencia() {
  try {
    const v = localStorage.getItem(CLAVE_CALIDAD);
    return OPCIONES.includes(v) ? v : 'auto';
  } catch { return 'auto'; }
}

export function guardarPreferencia(pref) {
  try { localStorage.setItem(CLAVE_CALIDAD, OPCIONES.includes(pref) ? pref : 'auto'); } catch {}
}

export function requiereRecarga(desde, hasta) {
  return NIVELES[desde].base !== NIVELES[hasta].base;
}

export function aplicarCalidad(escena, nivel) {
  const n = NIVELES[nivel] || NIVELES.media;
  if (!escena) return n;
  escena.o.pradera = n.hierba;
  if (escena.setFotorrealismo) {
    escena.setFotorrealismo({ perfil: n.perfil, pixelRatio: n.pixelRatio, bloom: n.bloom, ssao: n.ssao, autoFps: false }, { sinReconstruir: true });
  }
  if (escena.pradera && escena.pradera.setVisible) escena.pradera.setVisible(n.hierba);
  return n;
}
