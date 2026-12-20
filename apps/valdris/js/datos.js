// Valdris: Crónicas del Abismo — Datos puros del juego (sin DOM ni Three.js).
// Reutilizable tanto en el navegador como en Node (node --test).

export const CLAVE_GUARDADO = 'valdris-rpg.v1';
export const VERSION_PARTIDA = 1;
export const MAX_RANURAS = 3;

export const TRIBUS = {
  tarkanos: {
    id: 'tarkanos',
    nombre: 'Tarkanos',
    lema: 'Forjados en ceniza y hierro',
    desc: '+8 % de ataque y +10 de vida máxima.',
    bonos: { ataquePct: 0.08, vidaMax: 10, manaMax: 0, habilidadPct: 0, critico: 0 }
  },
  myrell: {
    id: 'myrell',
    nombre: 'Myrell',
    lema: 'Herederos del cristal antiguo',
    desc: '+8 % daño de habilidades, +12 maná y +4 % crítico.',
    bonos: { ataquePct: 0, vidaMax: 0, manaMax: 12, habilidadPct: 0.08, critico: 0.04 }
  }
};

export const CLASES = {
  templario: {
    id: 'templario',
    nombre: 'Templario',
    modelo: 'paladin_real',
    icono: '🛡️',
    desc: 'Equilibrio entre espada y defensa. Alta vida y parada firme.',
    color: '#d4a84f',
    aDistancia: false,
    bloqueoBono: 0.12,
    base: { vida: 125, mana: 60, estamina: 110, ataque: 13, defensa: 12, critico: 0.07, velocidad: 6.2 },
    armaInicial: { nombre: 'Espada del Alba', tipo: 'arma', ranura: 'arma', ataque: 10, defensa: 0, vida: 0, mana: 0, nivel: 1, rareza: 'comun' },
    armaduraInicial: { nombre: 'Coraza de Hierro', tipo: 'armadura', ranura: 'armadura', ataque: 0, defensa: 10, vida: 15, mana: 0, nivel: 1, rareza: 'comun' },
    amuletoInicial: { nombre: 'Sello de Valdris', tipo: 'amuleto', ranura: 'amuleto', ataque: 2, defensa: 3, vida: 10, mana: 5, nivel: 1, rareza: 'comun' }
  },
  lancero: {
    id: 'lancero',
    nombre: 'Lancero',
    modelo: 'soldado',
    icono: '⚔️',
    desc: 'Ágil y constante. Excelente velocidad de golpe y combos.',
    color: '#7ed387',
    aDistancia: false,
    bloqueoBono: 0.06,
    base: { vida: 112, mana: 65, estamina: 120, ataque: 15, defensa: 9, critico: 0.11, velocidad: 6.8 },
    armaInicial: { nombre: 'Hoja de la Guardia', tipo: 'arma', ranura: 'arma', ataque: 12, defensa: 0, vida: 0, mana: 0, nivel: 1, rareza: 'comun' },
    armaduraInicial: { nombre: 'Brigantina de Cuero', tipo: 'armadura', ranura: 'armadura', ataque: 0, defensa: 8, vida: 10, mana: 0, nivel: 1, rareza: 'comun' },
    amuletoInicial: { nombre: 'Guardapelo del Camino', tipo: 'amuleto', ranura: 'amuleto', ataque: 3, defensa: 1, vida: 5, mana: 8, nivel: 1, rareza: 'comun' }
  },
  arcanista: {
    id: 'arcanista',
    nombre: 'Arcanista',
    modelo: 'elfo_mago',
    icono: '🔮',
    desc: 'Ataques básicos a distancia con orbes arcanos y alto maná.',
    color: '#5fd8ff',
    aDistancia: true,
    bloqueoBono: 0.08,
    base: { vida: 95, mana: 110, estamina: 105, ataque: 14, defensa: 6, critico: 0.10, velocidad: 6.4 },
    armaInicial: { nombre: 'Báculo de Escarcha', tipo: 'arma', ranura: 'arma', ataque: 11, defensa: 0, vida: 0, mana: 15, nivel: 1, rareza: 'comun' },
    armaduraInicial: { nombre: 'Túnica del Círculo', tipo: 'armadura', ranura: 'armadura', ataque: 0, defensa: 6, vida: 0, mana: 20, nivel: 1, rareza: 'comun' },
    amuletoInicial: { nombre: 'Prisma de Myrell', tipo: 'amuleto', ranura: 'amuleto', ataque: 3, defensa: 1, vida: 0, mana: 18, nivel: 1, rareza: 'comun' }
  },
  campeon: {
    id: 'campeon',
    nombre: 'Campeón León',
    modelo: 'guerrero_leon',
    icono: '🦁',
    desc: 'Guerrero colosal con armadura de león y técnicas devastadoras.',
    color: '#ff9642',
    aDistancia: false,
    bloqueoBono: 0.10,
    base: { vida: 132, mana: 55, estamina: 112, ataque: 16, defensa: 11, critico: 0.09, velocidad: 6.1 },
    armaInicial: { nombre: 'Mandoble del León', tipo: 'arma', ranura: 'arma', ataque: 13, defensa: 0, vida: 0, mana: 0, nivel: 1, rareza: 'comun' },
    armaduraInicial: { nombre: 'Placas del Soberano', tipo: 'armadura', ranura: 'armadura', ataque: 0, defensa: 11, vida: 18, mana: 0, nivel: 1, rareza: 'comun' },
    amuletoInicial: { nombre: 'Emblema Solar', tipo: 'amuleto', ranura: 'amuleto', ataque: 4, defensa: 2, vida: 8, mana: 0, nivel: 1, rareza: 'comun' }
  }
};

export const TECLAS_HABILIDADES = ['q', 'e', 'z', 'v'];

export const HABILIDADES = {
  tajo_cruzado: {
    id: 'tajo_cruzado', nombre: 'Tajo Cruzado', icono: '⚔️', nivelReq: 1,
    mana: 10, cd: 3.5, mult: 1.85, rango: 4.4, tipo: 'cono',
    anim: 'slash', color: '#ffd27a', aturde: 0,
    ilustracion: 'hab_acero_torbellino.webp', demoTipo: 'tajo_cruzado',
    desc: 'Doble corte frontal rápido que enlaza combos.',
    tactica: 'Úsala justo después de un ataque básico para subir la cadena de combo (+10 % por golpe distinto hasta +40 %).'
  },
  lanza_arcana: {
    id: 'lanza_arcana', nombre: 'Lanza Arcana', icono: '✦', nivelReq: 1,
    mana: 12, cd: 3.0, mult: 1.75, rango: 28, tipo: 'proyectil',
    anim: 'cast', color: '#5fd8ff', aturde: 0.35,
    ilustracion: 'hab_arcano_nova.webp', demoTipo: 'lanza_arcana',
    desc: 'Proyectil penetrante a distancia; interrumpe conjuros.',
    tactica: 'Perfecta para iniciar el combate a distancia, rematar enemigos que huyen o cortar a arqueros y chamanes.'
  },
  tajo_giratorio: {
    id: 'tajo_giratorio', nombre: 'Tajo Giratorio', icono: '🌀', nivelReq: 3,
    mana: 16, cd: 5.5, mult: 2.1, rango: 4.6, tipo: 'area',
    anim: 'spin', color: '#ffae4a', aturde: 0,
    ilustracion: 'hab_acero_torbellino.webp', demoTipo: 'tajo_giratorio',
    desc: 'Barrido de 360° que golpea a todos los enemigos cercanos.',
    tactica: 'Brilla cuando te rodean manadas de lobos, saqueadores orcos o las oleadas de una Grieta de Kroth.'
  },
  estocada_relampago: {
    id: 'estocada_relampago', nombre: 'Estocada Relámpago', icono: '⚡', nivelReq: 5,
    mana: 15, cd: 5.0, mult: 2.35, rango: 7.5, tipo: 'embestida',
    anim: 'thrust', color: '#8be8ff', aturde: 0.8,
    ilustracion: 'hab_acero_torbellino.webp', demoTipo: 'estocada_relampago',
    desc: 'Avanza velozmente y atraviesa al objetivo con descarga eléctrica.',
    tactica: 'Acorta la distancia hacia arqueros o chamanes en un instante y aprovecha sus 0,8 s de aturdimiento para encadenar combo.'
  },
  impacto_sismico: {
    id: 'impacto_sismico', nombre: 'Impacto Sísmico', icono: '🪨', nivelReq: 7,
    mana: 22, cd: 7.5, mult: 2.65, rango: 6.0, tipo: 'area',
    anim: 'slam', color: '#ffb866', aturde: 1.3,
    ilustracion: 'hab_sismo_alba.webp', demoTipo: 'impacto_sismico',
    desc: 'Quiebra el suelo en área y aturde a las criaturas.',
    tactica: 'Inmoviliza grupos enteros durante 1,3 s: lánzala tras atraer a los enemigos o justo después de una Parada Perfecta.'
  },
  explosion_nova: {
    id: 'explosion_nova', nombre: 'Explosión Nova', icono: '💥', nivelReq: 10,
    mana: 28, cd: 9.5, mult: 3.0, rango: 7.8, tipo: 'area',
    anim: 'nova', color: '#78d8ff', aturde: 0.9,
    ilustracion: 'hab_arcano_nova.webp', demoTipo: 'explosion_nova',
    desc: 'Onda expansiva arcana de gran alcance.',
    tactica: 'Su radio enorme (7,8 m) limpia oleadas completas y daña varios Cristales de Enlace de Kroth al mismo tiempo.'
  },
  torbellino_valdris: {
    id: 'torbellino_valdris', nombre: 'Torbellino de Valdris', icono: '🌪️', nivelReq: 13,
    mana: 30, cd: 10.5, mult: 3.35, rango: 5.8, tipo: 'area',
    anim: 'whirlwind', color: '#ff8a3d', aturde: 0.6,
    ilustracion: 'hab_acero_torbellino.webp', demoTipo: 'torbellino_valdris',
    desc: 'Tormenta de acero que golpea dos veces alrededor.',
    tactica: 'Alcanza su máximo potencial con combo ×1.40 o tras un Contraataque ×2.5 contra élites y jefes.'
  },
  sentencia_abismo: {
    id: 'sentencia_abismo', nombre: 'Sentencia del Alba', icono: '☀️', nivelReq: 16,
    mana: 36, cd: 13.0, mult: 4.1, rango: 8.5, tipo: 'area',
    anim: 'nova', color: '#ffe57a', aturde: 1.8,
    ilustracion: 'hab_sismo_alba.webp', demoTipo: 'sentencia_abismo',
    desc: 'Invoca un pilar solar que purga al Abismo.',
    tactica: 'Tu técnica definitiva: guárdala para el pico del combo o cuando un jefe esté aturdido tras una Parada Perfecta.'
  }
};

export const INTRO_COMBATE = [
  {
    id: 'combate_combo',
    nombre: 'Cadena de Combo (+40 %)',
    icono: '🔥',
    ilustracion: 'hab_combate_parry.webp',
    demoTipo: 'combate_combo',
    resumen: 'Alterna ataques básicos (Clic izq. / J) y habilidades distintas (Q, E, Z, V) en menos de 4,5 s.',
    tactica: 'Cada acción diferente eleva tu multiplicador: ×1.00 → ×1.10 → ×1.20 → ×1.30 → ×1.40. No repitas siempre la misma técnica.'
  },
  {
    id: 'parry_contra',
    nombre: 'Parada Perfecta y Contraataque (×2.5)',
    icono: '🛡️',
    ilustracion: 'hab_combate_parry.webp',
    demoTipo: 'parry_contra',
    resumen: 'Cuando un enemigo anuncia su golpe devastador con anillo rojo y el aviso ⚠️ ¡DEFIENDE!, mantén Clic derecho.',
    tactica: 'Una Parada Perfecta anula el 100 % del daño, aturde al rival 2,2 s y enciende tu anillo dorado de Contraataque ×2.5.'
  }
];

export const BARRA_INICIAL = { q: 'tajo_cruzado', e: 'lanza_arcana', z: 'tajo_giratorio', v: 'estocada_relampago' };

export const ATRIBUTOS = {
  vitalidad: { id: 'vitalidad', nombre: 'Vitalidad', icono: '❤️', desc: '+14 vida máx. por punto', max: 15 },
  fuerza: { id: 'fuerza', nombre: 'Fuerza', icono: '💪', desc: '+2.5 ataque por punto', max: 15 },
  destreza: { id: 'destreza', nombre: 'Destreza', icono: '🎯', desc: '+1.2 % crítico y +0.06 vel. por punto', max: 15 },
  entereza: { id: 'entereza', nombre: 'Entereza', icono: '🛡️', desc: '+2 defensa y +1 % bloqueo por punto', max: 15 },
  intelecto: { id: 'intelecto', nombre: 'Intelecto', icono: '✨', desc: '+10 maná máx. y +2 % daño hab. por punto', max: 15 }
};

export const GEMAS = {
  rubi: { id: 'rubi', nombre: 'Rubí', icono: '🔴', color: '#ff5252', stat: 'ataque', valores: [4, 9, 16, 26], sufijo: 'ATQ' },
  esmeralda: { id: 'esmeralda', nombre: 'Esmeralda', icono: '🟢', color: '#45d483', stat: 'vida', valores: [20, 45, 80, 130], sufijo: 'VIDA' },
  zafiro: { id: 'zafiro', nombre: 'Zafiro', icono: '🔵', color: '#49b8ff', stat: 'mana', valores: [15, 32, 58, 95], sufijo: 'MANÁ' },
  topacio: { id: 'topacio', nombre: 'Topacio', icono: '🟡', color: '#ffcf48', stat: 'critico', valores: [0.02, 0.04, 0.07, 0.11], sufijo: 'CRIT' }
};

export const GRADOS_ROMANOS = ['I', 'II', 'III', 'IV'];

export const ALAS = [
  {
    grado: 0, id: 'ninguna', nombre: 'Sin alas', costo: 0, color: '#888888', escala: 0,
    bonos: { velocidad: 0, ataquePct: 0, vidaMax: 0, critico: 0 },
    desc: 'Reúne Fragmentos de Grieta cerrando Grietas de Kroth.'
  },
  {
    grado: 1, id: 'ceniza', nombre: 'Alas de Ceniza', costo: 5, color: '#ff9648', escala: 0.9,
    bonos: { velocidad: 0.5, ataquePct: 0.05, vidaMax: 25, critico: 0.02 },
    desc: '+0.5 vel., +5 % ataque, +25 vida, +2 % crítico.'
  },
  {
    grado: 2, id: 'cristal', nombre: 'Alas de Cristal', costo: 12, color: '#5fd8ff', escala: 1.12,
    bonos: { velocidad: 0.9, ataquePct: 0.10, vidaMax: 55, critico: 0.05 },
    desc: '+0.9 vel., +10 % ataque, +55 vida, +5 % crítico.'
  },
  {
    grado: 3, id: 'alba', nombre: 'Alas del Alba de Valdris', costo: 25, color: '#ffe17a', escala: 1.38,
    bonos: { velocidad: 1.4, ataquePct: 0.18, vidaMax: 100, critico: 0.09 },
    desc: '+1.4 vel., +18 % ataque, +100 vida, +9 % crítico.'
  }
];

// Tabla de refinado +0 → +20: el nivel es el objetivo (nivel 1 = pasar de +0 a +1).
// nivelBrillo: 0 normal, 1 ámbar (+7), 2 cian (+11), 3 fuego dorado (+15)
export function infoRefinado(nivelActual) {
  const obj = Math.min(20, Math.max(1, Math.floor(nivelActual) + 1));
  if (nivelActual >= 20) return null;
  let prob = 1.0;
  let riesgo = false;
  if (obj <= 5) { prob = 1.0; riesgo = false; }
  else if (obj <= 10) { prob = Math.round((0.85 - (obj - 6) * 0.06) * 100) / 100; riesgo = false; }
  else if (obj <= 15) { prob = Math.round((0.48 - (obj - 11) * 0.05) * 100) / 100; riesgo = true; }
  else { prob = Math.round((0.24 - (obj - 16) * 0.035) * 100) / 100; riesgo = true; }
  const oro = Math.round(18 + obj * obj * 4.5);
  const piedras = obj <= 5 ? 1 : obj <= 10 ? 2 : obj <= 15 ? 3 : 4;
  return { objetivo: obj, prob: Math.max(0.08, prob), oro, piedras, riesgoBaja: riesgo };
}

export function brilloPorRefinado(nivel) {
  if (nivel >= 15) return { grado: 3, nombre: 'Fuego del Alba', color: '#ffae38', color2: '#ff4848', intensidad: 3.0 };
  if (nivel >= 11) return { grado: 2, nombre: 'Arcano Radiante', color: '#45d8ff', color2: '#9ef2ff', intensidad: 2.3 };
  if (nivel >= 7) return { grado: 1, nombre: 'Ámbar Templado', color: '#ffbb55', color2: '#ffe49e', intensidad: 1.5 };
  return { grado: 0, nombre: 'Sin brillo', color: null, color2: null, intensidad: 0 };
}

export function multiplicadorRefinado(nivel) {
  const n = Math.max(0, Math.min(20, nivel || 0));
  return 1 + n * 0.09 + (n >= 7 ? 0.08 : 0) + (n >= 11 ? 0.14 : 0) + (n >= 15 ? 0.22 : 0) + (n >= 20 ? 0.30 : 0);
}

export const RAREZAS = {
  comun: { id: 'comun', nombre: 'Común', color: '#c8ccd4', mult: 1.0, huecos: 1 },
  raro: { id: 'raro', nombre: 'Raro', color: '#5fb8ff', mult: 1.25, huecos: 2 },
  epico: { id: 'epico', nombre: 'Épico', color: '#c77dff', mult: 1.55, huecos: 2 },
  legendario: { id: 'legendario', nombre: 'Legendario', color: '#ffbe47', mult: 1.9, huecos: 3 }
};

// Bestiario enlazado 1:1 con los modelos .glb de salon-3d-mejoras copiados en apps/valdris/modelos/
export const BESTIARIO = {
  lobo: {
    id: 'lobo', nombre: 'Lobo de Ceniza', modelo: 'lobo', nivel: 1,
    vida: 56, dano: 7, xp: 24, oro: 9, vel: 6.2, vista: 18, alcance: 2.5,
    cuadrupedo: true, esDistancia: false, esJefe: false, tieneGolpeDevastador: false
  },
  lobo_rojizo: {
    id: 'lobo_rojizo', nombre: 'Lobo Brasas', modelo: 'lobo_rojizo', nivel: 2,
    vida: 78, dano: 10, xp: 34, oro: 12, vel: 6.8, vista: 20, alcance: 2.6,
    cuadrupedo: true, esDistancia: false, esJefe: false, tieneGolpeDevastador: false
  },
  carnero: {
    id: 'carnero', nombre: 'Ariete del Páramo', modelo: 'carnero', nivel: 4,
    vida: 320, dano: 19, xp: 140, oro: 55, vel: 6.0, vista: 24, alcance: 3.1,
    cuadrupedo: true, esDistancia: false, esJefe: true, tieneGolpeDevastador: true
  },
  orco_hacha: {
    id: 'orco_hacha', nombre: 'Saqueador Orco', modelo: 'orco_hacha', nivel: 5,
    vida: 125, dano: 15, xp: 52, oro: 18, vel: 5.5, vista: 20, alcance: 2.9,
    cuadrupedo: false, esDistancia: false, esJefe: false, tieneGolpeDevastador: true
  },
  orco_arquero: {
    id: 'orco_arquero', nombre: 'Arquero Orco', modelo: 'orco_arquero', nivel: 6,
    vida: 105, dano: 16, xp: 58, oro: 20, vel: 4.8, vista: 26, alcance: 17,
    cuadrupedo: false, esDistancia: true, proyectil: 'flecha', colorProy: '#ffaa55', esJefe: false, tieneGolpeDevastador: false
  },
  tiburon_patas: {
    id: 'tiburon_patas', nombre: 'Fauce del Pantano', modelo: 'tiburon_patas', nivel: 7,
    vida: 165, dano: 19, xp: 70, oro: 24, vel: 6.5, vista: 21, alcance: 2.9,
    cuadrupedo: true, esDistancia: false, esJefe: false, tieneGolpeDevastador: true
  },
  oso: {
    id: 'oso', nombre: 'Ursa de la Marisma', modelo: 'oso', nivel: 9,
    vida: 620, dano: 30, xp: 260, oro: 110, vel: 5.6, vista: 24, alcance: 3.6,
    cuadrupedo: true, esDistancia: false, esJefe: true, tieneGolpeDevastador: true
  },
  orco_chaman: {
    id: 'orco_chaman', nombre: 'Chamán de la Ventisca', modelo: 'orco_chaman', nivel: 10,
    vida: 190, dano: 26, xp: 92, oro: 30, vel: 4.6, vista: 26, alcance: 18,
    cuadrupedo: false, esDistancia: true, proyectil: 'orbe', colorProy: '#66d9ff', esJefe: false, tieneGolpeDevastador: true
  },
  lobo_acorazado: {
    id: 'lobo_acorazado', nombre: 'Sabueso Acorazado', modelo: 'lobo_acorazado', nivel: 11,
    vida: 240, dano: 28, xp: 108, oro: 36, vel: 6.9, vista: 22, alcance: 2.9,
    cuadrupedo: true, esDistancia: false, esJefe: false, tieneGolpeDevastador: false
  },
  ciervo_felino: {
    id: 'ciervo_felino', nombre: 'Cazador Astral', modelo: 'ciervo_felino', nivel: 12,
    vida: 270, dano: 31, xp: 122, oro: 40, vel: 7.1, vista: 22, alcance: 3.0,
    cuadrupedo: true, esDistancia: false, esJefe: false, tieneGolpeDevastador: true
  },
  tortuga_rino: {
    id: 'tortuga_rino', nombre: 'Baluarte de Granito', modelo: 'tortuga_rino', nivel: 14,
    vida: 1050, dano: 42, xp: 460, oro: 190, vel: 4.8, vista: 25, alcance: 4.2,
    cuadrupedo: true, esDistancia: false, esJefe: true, tieneGolpeDevastador: true
  },
  esqueleto_guerrero: {
    id: 'esqueleto_guerrero', nombre: 'Centinela de los Reyes', modelo: 'esqueleto_guerrero', nivel: 15,
    vida: 330, dano: 37, xp: 152, oro: 50, vel: 5.7, vista: 22, alcance: 3.1,
    cuadrupedo: false, esDistancia: false, esJefe: false, tieneGolpeDevastador: true
  },
  arquero_esqueleto: {
    id: 'arquero_esqueleto', nombre: 'Arquero Real Caído', modelo: 'arquero_esqueleto', nivel: 16,
    vida: 275, dano: 38, xp: 162, oro: 52, vel: 4.9, vista: 27, alcance: 19,
    cuadrupedo: false, esDistancia: true, proyectil: 'flecha', colorProy: '#9ef2ff', esJefe: false, tieneGolpeDevastador: false
  },
  titan: {
    id: 'titan', nombre: 'Titán de los Reyes', modelo: 'titan', nivel: 17,
    vida: 1580, dano: 54, xp: 680, oro: 280, vel: 4.7, vista: 28, alcance: 4.8,
    cuadrupedo: false, esDistancia: false, esJefe: true, tieneGolpeDevastador: true
  },
  dragon: {
    id: 'dragon', nombre: 'Kroth, Devorador del Abismo', modelo: 'dragon', nivel: 20,
    vida: 2850, dano: 68, xp: 1400, oro: 650, vel: 5.6, vista: 34, alcance: 6.2,
    cuadrupedo: true, esDistancia: true, proyectil: 'fuego', colorProy: '#ff5d2e', esJefe: true, tieneGolpeDevastador: true, esFinal: true
  }
};

export const REGIONES = [
  {
    id: 'llanura',
    orden: 1,
    nombre: 'Llanura de Ceniza',
    subtitulo: 'Villa de Valdris · Nivel 1–4',
    nivelMin: 1, nivelMax: 4,
    blueprint: '01-llanura-ceniza.blueprint.json',
    ilustracion: 'region_llanura.webp',
    introTexto: 'El último bastión libre de Valdris se alza entre murallas doradas. Equípate en la forja de Brann y despeja el Páramo de Ceniza.',
    colorMapa: '#d4a84f',
    posMapa: { x: 20, y: 78 },
    luzLinterna: 0.9,
    portalAnt: null,
    portalSig: { id: 'bosque', poi: 'portal_bosque', nombre: 'Bosque Umbrío' },
    hoguera: 'hoguera_villa',
    altarGrieta: 'altar_grieta',
    cofres: ['cofre_1', 'cofre_2'],
    npcs: [
      { id: 'elara', rol: 'oraculo', nombre: 'Sabia Elara', modelo: 'npc_oraculo', x: -8, z: 149, yaw: 0.35, puesto: 'puesto_libros' },
      { id: 'brann', rol: 'herrero', nombre: 'Herrero Brann', modelo: 'npc_herrero', x: 11, z: 148, yaw: -0.45, puesto: 'puesto_armas' },
      { id: 'lyra', rol: 'mercader', nombre: 'Mercader Lyra', modelo: 'npc_mercader', x: -19, z: 140, yaw: 0.65, puesto: 'puesto_armaduras' }
    ],
    spawns: [
      { tipo: 'lobo', x: -32, z: 36 }, { tipo: 'lobo', x: -24, z: 28 }, { tipo: 'lobo', x: 28, z: 22 },
      { tipo: 'lobo', x: -72, z: 26 }, { tipo: 'lobo_rojizo', x: -92, z: 12 }, { tipo: 'lobo_rojizo', x: 86, z: -2, elite: true },
      { tipo: 'lobo', x: 64, z: 26 }, { tipo: 'lobo_rojizo', x: -46, z: -44 }, { tipo: 'lobo_rojizo', x: 24, z: -42 }
    ],
    jefe: { tipo: 'carnero', x: 0, z: -146 },
    grietaPool: ['lobo', 'lobo_rojizo'],
    grietaJefe: 'carnero',
    contrato: { titulo: 'Limpiar el Páramo', desc: 'Derrota 5 criaturas en la Llanura de Ceniza.', objetivo: 5, recompensaOro: 70, recompensaXP: 110, piedras: 2 }
  },
  {
    id: 'bosque',
    orden: 2,
    nombre: 'Bosque Umbrío',
    subtitulo: 'Marisma de Óxido · Nivel 5–9',
    nivelMin: 5, nivelMax: 9,
    blueprint: '02-bosque-marisma.blueprint.json',
    ilustracion: 'region_bosque.webp',
    introTexto: 'Luciérnagas doradas guían tus pasos entre la bruma otoñal y la cascada esmeralda. Los saqueadores orcos custodian la primera Grieta.',
    colorMapa: '#73b868',
    posMapa: { x: 35, y: 58 },
    luzLinterna: 3.4,
    portalAnt: { id: 'llanura', poi: 'portal_villa', nombre: 'Llanura de Ceniza' },
    portalSig: { id: 'cumbres', poi: 'portal_cumbres', nombre: 'Cumbres de la Arpía' },
    hoguera: 'hoguera_marisma',
    altarGrieta: 'altar_grieta',
    cofres: ['cofre_1', 'cofre_2'],
    npcs: [
      { id: 'brann_b', rol: 'herrero', nombre: 'Brann (Avanzada)', modelo: 'npc_herrero', x: 9, z: 158, yaw: -0.6 }
    ],
    spawns: [
      { tipo: 'orco_hacha', x: -18, z: 98 }, { tipo: 'orco_hacha', x: 16, z: 94 }, { tipo: 'orco_arquero', x: 24, z: 68 },
      { tipo: 'orco_hacha', x: -58, z: 24 }, { tipo: 'orco_arquero', x: -72, z: -18 }, { tipo: 'tiburon_patas', x: 8, z: 22 },
      { tipo: 'tiburon_patas', x: -16, z: -32 }, { tipo: 'orco_hacha', x: -94, z: -86, elite: true }, { tipo: 'orco_arquero', x: 22, z: -86 }
    ],
    jefe: { tipo: 'oso', x: 0, z: -136 },
    grietaPool: ['orco_hacha', 'orco_arquero', 'tiburon_patas'],
    grietaJefe: 'oso',
    contrato: { titulo: 'Asalto a la Marisma', desc: 'Derrota 6 enemigos en el Bosque Umbrío.', objetivo: 6, recompensaOro: 130, recompensaXP: 240, piedras: 3 }
  },
  {
    id: 'cumbres',
    orden: 3,
    nombre: 'Cumbres de la Arpía',
    subtitulo: 'Bastión Caído · Nivel 10–14',
    nivelMin: 10, nivelMax: 14,
    blueprint: '03-cumbres-bastion.blueprint.json',
    ilustracion: 'region_cumbres.webp',
    introTexto: 'Tormentas de nieve envuelven el Bastión Caído. Solo el acero refinado y las gemas rúnicas podrán quebrar la coraza de granito.',
    colorMapa: '#8fd8ff',
    posMapa: { x: 52, y: 42 },
    luzLinterna: 1.8,
    portalAnt: { id: 'bosque', poi: 'portal_bosque', nombre: 'Bosque Umbrío' },
    portalSig: { id: 'cripta', poi: 'portal_cripta', nombre: 'Cripta de los Reyes' },
    hoguera: 'hoguera_bastion',
    altarGrieta: 'altar_grieta',
    cofres: ['cofre_1', 'cofre_2'],
    npcs: [
      { id: 'lyra_c', rol: 'mercader', nombre: 'Lyra (Campamento)', modelo: 'npc_mercader', x: -10, z: 156, yaw: 0.5 }
    ],
    spawns: [
      { tipo: 'lobo_acorazado', x: -24, z: 96 }, { tipo: 'orco_chaman', x: 22, z: 88 }, { tipo: 'lobo_acorazado', x: -58, z: 32 },
      { tipo: 'ciervo_felino', x: 64, z: 34 }, { tipo: 'orco_chaman', x: -18, z: 8 }, { tipo: 'lobo_acorazado', x: 24, z: 2, elite: true },
      { tipo: 'ciervo_felino', x: 82, z: 16 }, { tipo: 'orco_chaman', x: -22, z: -98 }, { tipo: 'ciervo_felino', x: 26, z: -96 }
    ],
    jefe: { tipo: 'tortuga_rino', x: 0, z: -108 },
    grietaPool: ['lobo_acorazado', 'orco_chaman', 'ciervo_felino'],
    grietaJefe: 'tortuga_rino',
    contrato: { titulo: 'Escarcha y Acero', desc: 'Derrota 6 enemigos en las Cumbres de la Arpía.', objetivo: 6, recompensaOro: 210, recompensaXP: 410, piedras: 4 }
  },
  {
    id: 'cripta',
    orden: 4,
    nombre: 'Cripta de los Reyes',
    subtitulo: 'Mar de Cristal · Nivel 15–17',
    nivelMin: 15, nivelMax: 17,
    blueprint: '04-cripta-cristal.blueprint.json',
    ilustracion: 'region_cripta.webp',
    introTexto: 'Bajo la luna y los cristales mithril, los guardianes eternos custodian el Mar de Cristal y la Llave del Abismo.',
    colorMapa: '#9d8cff',
    posMapa: { x: 68, y: 26 },
    luzLinterna: 5.5,
    portalAnt: { id: 'cumbres', poi: 'portal_cumbres', nombre: 'Cumbres de la Arpía' },
    portalSig: { id: 'abismo', poi: 'portal_abismo', nombre: 'Grieta de Kroth' },
    hoguera: 'hoguera_cripta',
    altarGrieta: 'circulo_reyes',
    cofres: ['cofre_1', 'cofre_2'],
    npcs: [
      { id: 'elara_k', rol: 'oraculo', nombre: 'Elara (Proyección)', modelo: 'npc_oraculo', x: -10, z: 156, yaw: 0.45 }
    ],
    spawns: [
      { tipo: 'esqueleto_guerrero', x: -18, z: 96 }, { tipo: 'arquero_esqueleto', x: 22, z: 86 },
      { tipo: 'esqueleto_guerrero', x: -64, z: 38 }, { tipo: 'arquero_esqueleto', x: -76, z: 14 },
      { tipo: 'esqueleto_guerrero', x: 26, z: 18, elite: true }, { tipo: 'arquero_esqueleto', x: -24, z: -48 },
      { tipo: 'esqueleto_guerrero', x: 24, z: -44 }, { tipo: 'esqueleto_guerrero', x: -34, z: -98 }
    ],
    jefe: { tipo: 'titan', x: 0, z: -98 },
    grietaPool: ['esqueleto_guerrero', 'arquero_esqueleto'],
    grietaJefe: 'titan',
    contrato: { titulo: 'Vigilia de la Cripta', desc: 'Derrota 6 no-muertos en la Cripta de los Reyes.', objetivo: 6, recompensaOro: 320, recompensaXP: 620, piedras: 5 }
  },
  {
    id: 'abismo',
    orden: 5,
    nombre: 'Grieta de Kroth',
    subtitulo: 'El Abismo · Nivel 18–20',
    nivelMin: 18, nivelMax: 20,
    blueprint: '05-grieta-kroth.blueprint.json',
    ilustracion: 'region_abismo.webp',
    introTexto: 'El cielo arde en ceniza sobre el altar volcánico. Despliega tus alas y sella al Devorador del Abismo para devolver el alba a Valdris.',
    colorMapa: '#ff5d42',
    posMapa: { x: 84, y: 12 },
    luzLinterna: 4.5,
    portalAnt: { id: 'cripta', poi: 'portal_cripta', nombre: 'Cripta de los Reyes' },
    portalSig: null,
    hoguera: 'hoguera_abismo',
    altarGrieta: 'altar_kroth',
    cofres: ['cofre_1', 'cofre_2'],
    npcs: [
      { id: 'brann_a', rol: 'herrero', nombre: 'Brann (Forja Final)', modelo: 'npc_herrero', x: -10, z: 158, yaw: 0.4 }
    ],
    spawns: [
      { tipo: 'esqueleto_guerrero', x: -26, z: 98 }, { tipo: 'orco_chaman', x: 26, z: 94 },
      { tipo: 'ciervo_felino', x: -36, z: 48, elite: true }, { tipo: 'lobo_acorazado', x: 34, z: 42, elite: true },
      { tipo: 'arquero_esqueleto', x: -28, z: 6 }, { tipo: 'orco_chaman', x: 30, z: 4 }
    ],
    jefe: { tipo: 'dragon', x: 0, z: -135 },
    grietaPool: ['esqueleto_guerrero', 'orco_chaman', 'lobo_acorazado'],
    grietaJefe: 'titan',
    contrato: { titulo: 'Purgatorio del Abismo', desc: 'Derrota 5 guardianes en la Grieta de Kroth.', objetivo: 5, recompensaOro: 500, recompensaXP: 950, piedras: 6 }
  }
];

export const REGION_POR_ID = Object.fromEntries(REGIONES.map(r => [r.id, r]));

export const TIENDA = [
  { id: 'pocion_vida', nombre: 'Poción de Vida', icono: '🧪', precio: 18, desc: 'Recupera el 45 % de tu vida máxima.', tipo: 'consumible' },
  { id: 'pocion_mana', nombre: 'Poción de Maná', icono: '💧', precio: 16, desc: 'Recupera el 45 % de tu maná máximo.', tipo: 'consumible' },
  { id: 'piedra_forja', nombre: 'Piedra de Forja', icono: '⛏️', precio: 45, desc: 'Material para refinar equipo de +0 a +20.', tipo: 'material' },
  { id: 'amuleto_forja', nombre: 'Amuleto Protector', icono: '🧿', precio: 140, desc: 'Evita que el equipo baje -1 al fallar (+11 a +20).', tipo: 'material' },
  { id: 'gema_rubi_1', nombre: 'Rubí I (+4 ATQ)', icono: '🔴', precio: 90, desc: 'Gema de ataque lista para engastar o fusionar.', tipo: 'gema', gema: { tipo: 'rubi', grado: 1 } },
  { id: 'gema_esmeralda_1', nombre: 'Esmeralda I (+20 VIDA)', icono: '🟢', precio: 90, desc: 'Gema vital lista para engastar o fusionar.', tipo: 'gema', gema: { tipo: 'esmeralda', grado: 1 } },
  { id: 'gema_zafiro_1', nombre: 'Zafiro I (+15 MANÁ)', icono: '🔵', precio: 85, desc: 'Gema arcana lista para engastar o fusionar.', tipo: 'gema', gema: { tipo: 'zafiro', grado: 1 } },
  { id: 'gema_topacio_1', nombre: 'Topacio I (+2 % CRIT)', icono: '🟡', precio: 110, desc: 'Gema de precisión lista para engastar o fusionar.', tipo: 'gema', gema: { tipo: 'topacio', grado: 1 } }
];

export const NOMBRES_EQUIPO = {
  arma: ['Espada de Ceniza', 'Filo del Bastión', 'Hoja de Cristal', 'Lanza del Alba', 'Mandoble de Kroth'],
  armadura: ['Cota de Ceniza', 'Coraza del Guardián', 'Placas de Escarcha', 'Armadura Real', 'Égida del Alba'],
  amuleto: ['Talismán de Óxido', 'Sello de Myrell', 'Colgante Astral', 'Reliquia de Reyes', 'Corazón de Valdris']
};
