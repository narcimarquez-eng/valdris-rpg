// Valdris: Crónicas del Abismo — Estado del héroe, estadísticas, combate, forja +20,
// gemas, alas, botín, tienda y guardado. Puro (sin DOM ni Three.js).

import {
  CLAVE_GUARDADO, VERSION_PARTIDA, MAX_RANURAS,
  TRIBUS, CLASES, HABILIDADES, BARRA_INICIAL, ATRIBUTOS, GEMAS, ALAS,
  RAREZAS, NOMBRES_EQUIPO, TIENDA,
  infoRefinado, multiplicadorRefinado, brilloPorRefinado
} from './datos.js';

let _uid = 1;
export function nuevoId(pref = 'it') {
  return `${pref}_${Date.now().toString(36)}_${(_uid++).toString(36)}`;
}

export function xpParaNivel(nivel) {
  return Math.round(90 + nivel * nivel * 34);
}

export function crearObjetoEquipo(plantilla) {
  const rareza = plantilla.rareza || 'comun';
  const rDef = RAREZAS[rareza] || RAREZAS.comun;
  return {
    id: plantilla.id || nuevoId('eq'),
    nombre: plantilla.nombre,
    ranura: plantilla.ranura || plantilla.tipo || 'arma',
    nivel: plantilla.nivel || 1,
    rareza,
    ataque: Math.round(plantilla.ataque || 0),
    defensa: Math.round(plantilla.defensa || 0),
    vida: Math.round(plantilla.vida || 0),
    mana: Math.round(plantilla.mana || 0),
    refinado: plantilla.refinado || 0,
    huecos: plantilla.huecos != null ? plantilla.huecos : rDef.huecos,
    gemas: Array.isArray(plantilla.gemas) ? plantilla.gemas.map(g => ({ ...g })) : []
  };
}

export function crearPartida(opciones) {
  const o = opciones || {};
  const tribuId = TRIBUS[o.tribu] ? o.tribu : 'tarkanos';
  const claseId = CLASES[o.clase] ? o.clase : 'templario';
  const c = CLASES[claseId];
  const nombre = String(o.nombre || 'Héroe de Valdris').trim().slice(0, 24) || 'Héroe de Valdris';
  const partida = {
    version: VERSION_PARTIDA,
    nombre,
    tribu: tribuId,
    clase: claseId,
    nivel: 1,
    xp: 0,
    oro: 120,
    regionActual: 'llanura',
    regionesDesbloqueadas: ['llanura'],
    pos: { x: 0, z: 168 },
    puntosAttr: 2,
    puntosHab: 0,
    atributos: { vitalidad: 0, fuerza: 0, destreza: 0, entereza: 0, intelecto: 0 },
    habNiveles: { tajo_cruzado: 1, lanza_arcana: 1 },
    barra: { ...BARRA_INICIAL },
    equipo: {
      arma: crearObjetoEquipo(c.armaInicial),
      armadura: crearObjetoEquipo(c.armaduraInicial),
      amuleto: crearObjetoEquipo(c.amuletoInicial)
    },
    inventario: [],
    gemas: [{ id: nuevoId('gm'), tipo: 'rubi', grado: 1 }],
    alasGrado: 0,
    materiales: { piedrasForja: 4, amuletoForja: 1, fragmentosGrieta: 0 },
    consumibles: { pocionVida: 4, pocionMana: 3 },
    cofresAbiertos: [],
    grietasCerradas: 0,
    contratosProgreso: {},
    contratosCompletados: [],
    historia: { paso: 0, progreso: 0, completada: false, victoria: false },
    regionesVistas: ['llanura'],
    prologoVisto: false,
    habsPresentadas: ['tajo_cruzado', 'lanza_arcana'],
    diario: { ultimoDia: null, racha: 0 },
    kills: 0,
    muertes: 0,
    tiempoSeg: 0,
    actualizado: Date.now()
  };
  const st = calcularStats(partida);
  partida.vida = st.vidaMax;
  partida.mana = st.manaMax;
  return partida;
}

export function statsDePieza(pieza) {
  if (!pieza) return { ataque: 0, defensa: 0, vida: 0, mana: 0, critico: 0 };
  const mult = multiplicadorRefinado(pieza.refinado || 0);
  const out = {
    ataque: Math.round((pieza.ataque || 0) * mult),
    defensa: Math.round((pieza.defensa || 0) * mult),
    vida: Math.round((pieza.vida || 0) * mult),
    mana: Math.round((pieza.mana || 0) * mult),
    critico: 0
  };
  for (const g of pieza.gemas || []) {
    const def = GEMAS[g.tipo];
    if (!def) continue;
    const val = def.valores[Math.max(0, Math.min(3, (g.grado || 1) - 1))];
    out[def.stat] = (out[def.stat] || 0) + val;
  }
  return out;
}

export function calcularStats(partida) {
  const c = CLASES[partida.clase] || CLASES.templario;
  const t = TRIBUS[partida.tribu] || TRIBUS.tarkanos;
  const a = partida.atributos || {};
  const alas = ALAS[Math.max(0, Math.min(ALAS.length - 1, partida.alasGrado || 0))] || ALAS[0];
  const nv = Math.max(1, partida.nivel || 1);

  let vidaMax = c.base.vida + (nv - 1) * 18 + (a.vitalidad || 0) * 14 + t.bonos.vidaMax + alas.bonos.vidaMax;
  let manaMax = c.base.mana + (nv - 1) * 9 + (a.intelecto || 0) * 10 + t.bonos.manaMax;
  const estaminaMax = c.base.estamina + (nv - 1) * 3;
  let ataque = c.base.ataque + (nv - 1) * 3.5 + (a.fuerza || 0) * 2.5;
  let defensa = c.base.defensa + (nv - 1) * 1.8 + (a.entereza || 0) * 2;
  let critico = c.base.critico + (a.destreza || 0) * 0.012 + t.bonos.critico + alas.bonos.critico;
  const velocidad = c.base.velocidad + (a.destreza || 0) * 0.06 + alas.bonos.velocidad;
  const bloqueo = Math.min(0.65, 0.35 + c.bloqueoBono + (a.entereza || 0) * 0.01);
  const habilidadMult = 1 + t.bonos.habilidadPct + (a.intelecto || 0) * 0.02;

  for (const r of ['arma', 'armadura', 'amuleto']) {
    const s = statsDePieza(partida.equipo && partida.equipo[r]);
    ataque += s.ataque;
    defensa += s.defensa;
    vidaMax += s.vida;
    manaMax += s.mana;
    critico += s.critico;
  }

  ataque = Math.round(ataque * (1 + t.bonos.ataquePct + alas.bonos.ataquePct));
  defensa = Math.round(defensa);
  vidaMax = Math.round(vidaMax);
  manaMax = Math.round(manaMax);
  critico = Math.min(0.75, critico);
  const brilloArma = brilloPorRefinado((partida.equipo && partida.equipo.arma && partida.equipo.arma.refinado) || 0);

  return { vidaMax, manaMax, estaminaMax, ataque, defensa, critico, velocidad, bloqueo, habilidadMult, brilloArma, aDistancia: !!c.aDistancia };
}

// Experiencia con penalización suave si el enemigo está muy por debajo del jugador (inspirado en Creador-de-mundos-Rpg)
export function calcularXPEnemigo(xpBase, nivelHeroe, nivelEnemigo) {
  const diff = nivelHeroe - nivelEnemigo;
  let mult = 1;
  if (diff >= 7) mult = 0.15;
  else if (diff >= 5) mult = 0.45;
  else if (diff >= 4) mult = 0.7;
  else if (diff <= -2) mult = 1.2;
  return Math.max(1, Math.round(xpBase * mult));
}

export function ganarXP(partida, cantidad) {
  partida.xp = (partida.xp || 0) + Math.max(0, Math.round(cantidad || 0));
  let subidos = 0;
  while (partida.nivel < 40 && partida.xp >= xpParaNivel(partida.nivel)) {
    partida.xp -= xpParaNivel(partida.nivel);
    partida.nivel++;
    partida.puntosAttr += 3;
    partida.puntosHab += 1;
    subidos++;
    // Auto-desbloquea habilidades por nivel si están en nivel 0
    for (const h of Object.values(HABILIDADES)) {
      if (partida.nivel >= h.nivelReq && !partida.habNiveles[h.id]) {
        partida.habNiveles[h.id] = 1;
      }
    }
  }
  if (subidos > 0) {
    const st = calcularStats(partida);
    partida.vida = st.vidaMax;
    partida.mana = st.manaMax;
  }
  return { subidos, nivel: partida.nivel };
}

export function gastarPuntoAtributo(partida, attrId) {
  const def = ATRIBUTOS[attrId];
  if (!def || partida.puntosAttr <= 0) return false;
  const actual = partida.atributos[attrId] || 0;
  if (actual >= def.max) return false;
  partida.atributos[attrId] = actual + 1;
  partida.puntosAttr--;
  const st = calcularStats(partida);
  partida.vida = Math.min(st.vidaMax, (partida.vida || 0) + (attrId === 'vitalidad' ? 14 : 0));
  partida.mana = Math.min(st.manaMax, (partida.mana || 0) + (attrId === 'intelecto' ? 10 : 0));
  return true;
}

export function mejorarHabilidad(partida, habId) {
  const h = HABILIDADES[habId];
  if (!h || partida.puntosHab <= 0 || partida.nivel < h.nivelReq) return false;
  const actual = partida.habNiveles[habId] || 1;
  if (actual >= 5) return false;
  partida.habNiveles[habId] = actual + 1;
  partida.puntosHab--;
  return true;
}

export function asignarHabilidadBarra(partida, tecla, habId) {
  if (!['q', 'e', 'z', 'v'].includes(tecla) || !HABILIDADES[habId]) return false;
  if (partida.nivel < HABILIDADES[habId].nivelReq) return false;
  const previa = partida.barra[tecla];
  for (const k of ['q', 'e', 'z', 'v']) {
    if (partida.barra[k] === habId) partida.barra[k] = previa;
  }
  partida.barra[tecla] = habId;
  return true;
}

// --- Combate puro ---
export function crearEstadoCombo() {
  return { racha: 0, ultimoId: null, venceEn: 0, mult: 1.0 };
}

// Encadena distintas habilidades o ataques en <4.5s para escalar hasta +40 % de daño
export function registrarCombo(combo, idAccion, ahoraSeg) {
  if (ahoraSeg > combo.venceEn) {
    combo.racha = 1;
  } else if (combo.ultimoId !== idAccion) {
    combo.racha = Math.min(5, combo.racha + 1);
  }
  combo.ultimoId = idAccion;
  combo.venceEn = ahoraSeg + 4.5;
  combo.mult = Math.round((1 + Math.max(0, combo.racha - 1) * 0.10) * 100) / 100;
  return combo.mult;
}

export function calcularDanoHeroe(stats, multBase, opciones) {
  const o = opciones || {};
  const rng = o.rng || Math.random;
  const comboMult = o.comboMult || 1.0;
  const contraMult = o.contraataque ? 2.5 : 1.0;
  const habMult = o.esHabilidad ? (stats.habilidadMult || 1) * (1 + Math.max(0, (o.nivelHab || 1) - 1) * 0.18) : 1.0;
  const critico = o.contraataque || rng() < (stats.critico || 0.05);
  const variacion = 0.92 + rng() * 0.16;
  const raw = stats.ataque * (multBase || 1) * habMult * comboMult * contraMult * (critico ? 1.65 : 1.0) * variacion;
  return { dano: Math.max(1, Math.round(raw)), critico, contraataque: !!o.contraataque };
}

export function calcularDanoRecibido(stats, danoEntrante, opciones) {
  const o = opciones || {};
  if (o.parryPerfecto) return { dano: 0, bloqueado: true, parryPerfecto: true };
  const mitigacion = stats.defensa / (stats.defensa + 70);
  let d = danoEntrante * (1 - mitigacion);
  if (o.defendiendo) {
    d *= (1 - (stats.bloqueo || 0.4));
    return { dano: Math.max(1, Math.round(d)), bloqueado: true, parryPerfecto: false };
  }
  return { dano: Math.max(1, Math.round(d)), bloqueado: false, parryPerfecto: false };
}

// --- Forja +0 → +20 ---
export function intentarRefinar(partida, ranura, opciones) {
  const o = opciones || {};
  const pieza = partida.equipo && partida.equipo[ranura];
  if (!pieza) return { ok: false, motivo: 'Sin pieza equipada' };
  const info = infoRefinado(pieza.refinado || 0);
  if (!info) return { ok: false, motivo: 'Ya está al máximo (+20)' };
  if (partida.oro < info.oro) return { ok: false, motivo: `Necesitas ${info.oro} de oro` };
  if (partida.materiales.piedrasForja < info.piedras) return { ok: false, motivo: `Necesitas ${info.piedras} Piedras de Forja` };
  const usarAmuleto = !!(o.usarAmuleto && info.riesgoBaja && partida.materiales.amuletoForja > 0);
  partida.oro -= info.oro;
  partida.materiales.piedrasForja -= info.piedras;
  if (usarAmuleto) partida.materiales.amuletoForja--;
  const rng = o.rng || Math.random;
  if (rng() < info.prob) {
    pieza.refinado = (pieza.refinado || 0) + 1;
    return { ok: true, exito: true, nivel: pieza.refinado, pieza, protegido: usarAmuleto };
  }
  let bajo = false;
  if (info.riesgoBaja && !usarAmuleto && (pieza.refinado || 0) > 10) {
    pieza.refinado--;
    bajo = true;
  }
  return { ok: true, exito: false, bajo, nivel: pieza.refinado || 0, pieza, protegido: usarAmuleto };
}

// --- Gemas (engastar, quitar, fusionar 3→1) ---
export function engastarGema(partida, ranura, gemaId) {
  const pieza = partida.equipo && partida.equipo[ranura];
  if (!pieza) return { ok: false, motivo: 'Sin pieza' };
  const maxH = pieza.huecos || 1;
  if ((pieza.gemas || []).length >= maxH) return { ok: false, motivo: 'Sin huecos libres' };
  const idx = partida.gemas.findIndex(g => g.id === gemaId);
  if (idx < 0) return { ok: false, motivo: 'Gema no encontrada' };
  const [g] = partida.gemas.splice(idx, 1);
  pieza.gemas = pieza.gemas || [];
  pieza.gemas.push({ tipo: g.tipo, grado: g.grado });
  return { ok: true, gema: g, pieza };
}

export function quitarGema(partida, ranura, idxGema) {
  const pieza = partida.equipo && partida.equipo[ranura];
  if (!pieza || !pieza.gemas || !pieza.gemas[idxGema]) return { ok: false, motivo: 'Sin gema' };
  const [g] = pieza.gemas.splice(idxGema, 1);
  partida.gemas.push({ id: nuevoId('gm'), tipo: g.tipo, grado: g.grado });
  return { ok: true, gema: g };
}

export function fusionarGemas(partida, tipo, grado) {
  if (!GEMAS[tipo] || grado >= 4) return { ok: false, motivo: 'Grado máximo alcanzado' };
  const matches = partida.gemas.filter(g => g.tipo === tipo && g.grado === grado);
  if (matches.length < 3) return { ok: false, motivo: 'Necesitas 3 gemas iguales' };
  let quitadas = 0;
  partida.gemas = partida.gemas.filter(g => {
    if (quitadas < 3 && g.tipo === tipo && g.grado === grado) { quitadas++; return false; }
    return true;
  });
  const nueva = { id: nuevoId('gm'), tipo, grado: grado + 1 };
  partida.gemas.push(nueva);
  return { ok: true, gema: nueva };
}

// --- Alas de Grieta ---
export function forjarAlas(partida) {
  const sigGrado = (partida.alasGrado || 0) + 1;
  const def = ALAS[sigGrado];
  if (!def) return { ok: false, motivo: 'Ya posees las alas supremas' };
  if (partida.materiales.fragmentosGrieta < def.costo) {
    return { ok: false, motivo: `Necesitas ${def.costo} Fragmentos de Grieta` };
  }
  partida.materiales.fragmentosGrieta -= def.costo;
  partida.alasGrado = sigGrado;
  return { ok: true, alas: def };
}

// --- Botín, Inventario y Tienda ---
export function generarBotin(nivel, esElite, esJefe, rng = Math.random) {
  const rRoll = rng();
  let rareza = 'comun';
  if (esJefe) rareza = rRoll < 0.35 ? 'legendario' : 'epico';
  else if (esElite) rareza = rRoll < 0.35 ? 'epico' : 'raro';
  else if (rRoll < 0.05) rareza = 'epico';
  else if (rRoll < 0.25) rareza = 'raro';

  const rDef = RAREZAS[rareza];
  const ranuras = ['arma', 'armadura', 'amuleto'];
  const ranura = ranuras[Math.floor(rng() * ranuras.length)];
  const tier = Math.min(4, Math.floor((nivel - 1) / 4));
  const nombres = NOMBRES_EQUIPO[ranura];
  const pref = rareza === 'legendario' ? 'Mítico ' : rareza === 'epico' ? 'Real ' : rareza === 'raro' ? 'Reforzado ' : '';
  const nombre = `${pref}${nombres[tier]}`;
  const escala = (1 + nivel * 0.22) * rDef.mult;

  const pieza = crearObjetoEquipo({
    nombre,
    ranura,
    nivel,
    rareza,
    ataque: ranura === 'arma' ? 11 * escala : ranura === 'amuleto' ? 4 * escala : 0,
    defensa: ranura === 'armadura' ? 9 * escala : ranura === 'amuleto' ? 3 * escala : 0,
    vida: ranura === 'armadura' ? 18 * escala : ranura === 'amuleto' ? 10 * escala : 0,
    mana: ranura === 'amuleto' ? 10 * escala : 0,
    huecos: rDef.huecos
  });

  const gemaTipos = Object.keys(GEMAS);
  const gema = (esJefe || esElite || rng() < 0.16)
    ? { id: nuevoId('gm'), tipo: gemaTipos[Math.floor(rng() * gemaTipos.length)], grado: esJefe && nivel >= 12 ? 2 : 1 }
    : null;
  const piedras = esJefe ? 3 : esElite ? 2 : rng() < 0.35 ? 1 : 0;
  return { pieza, gema, piedras };
}

export function valorVenta(pieza) {
  const rMult = { comun: 1, raro: 1.8, epico: 3.2, legendario: 6 }[pieza.rareza] || 1;
  return Math.max(8, Math.round((12 + (pieza.nivel || 1) * 7 + (pieza.refinado || 0) * 14) * rMult));
}

export function equiparObjeto(partida, itemId) {
  const idx = partida.inventario.findIndex(i => i.id === itemId);
  if (idx < 0) return { ok: false, motivo: 'Objeto no encontrado' };
  const [nuevo] = partida.inventario.splice(idx, 1);
  const prev = partida.equipo[nuevo.ranura];
  // Conserva nivel de refinado si el jugador equipa un arma de la misma ranura con menor refinado no; es decisión limpia:
  if (prev) partida.inventario.push(prev);
  partida.equipo[nuevo.ranura] = nuevo;
  return { ok: true, equipado: nuevo, anterior: prev };
}

export function venderObjeto(partida, itemId) {
  const idx = partida.inventario.findIndex(i => i.id === itemId);
  if (idx < 0) return { ok: false, motivo: 'No encontrado' };
  const [it] = partida.inventario.splice(idx, 1);
  const oro = valorVenta(it);
  partida.oro += oro;
  return { ok: true, oro, objeto: it };
}

export function venderSobrantes(partida) {
  let oro = 0, n = 0;
  partida.inventario = partida.inventario.filter(it => {
    if (it.rareza === 'comun' || it.rareza === 'raro') {
      oro += valorVenta(it); n++; return false;
    }
    return true;
  });
  partida.oro += oro;
  return { oro, cantidad: n };
}

export function comprarTienda(partida, itemId) {
  const item = TIENDA.find(t => t.id === itemId);
  if (!item) return { ok: false, motivo: 'Artículo no disponible' };
  if (partida.oro < item.precio) return { ok: false, motivo: `Necesitas ${item.precio} de oro` };
  partida.oro -= item.precio;
  if (item.id === 'pocion_vida') partida.consumibles.pocionVida++;
  else if (item.id === 'pocion_mana') partida.consumibles.pocionMana++;
  else if (item.id === 'piedra_forja') partida.materiales.piedrasForja++;
  else if (item.id === 'amuleto_forja') partida.materiales.amuletoForja++;
  else if (item.tipo === 'gema' && item.gema) {
    partida.gemas.push({ id: nuevoId('gm'), tipo: item.gema.tipo, grado: item.gema.grado });
  }
  return { ok: true, item };
}

export function usarPocionVida(partida) {
  const st = calcularStats(partida);
  if (partida.consumibles.pocionVida <= 0 || partida.vida >= st.vidaMax) return 0;
  partida.consumibles.pocionVida--;
  const cura = Math.round(st.vidaMax * 0.45);
  partida.vida = Math.min(st.vidaMax, partida.vida + cura);
  return cura;
}

export function usarPocionMana(partida) {
  const st = calcularStats(partida);
  if (partida.consumibles.pocionMana <= 0 || partida.mana >= st.manaMax) return 0;
  partida.consumibles.pocionMana--;
  const rec = Math.round(st.manaMax * 0.45);
  partida.mana = Math.min(st.manaMax, partida.mana + rec);
  return rec;
}

export function descansar(partida) {
  const st = calcularStats(partida);
  partida.vida = st.vidaMax;
  partida.mana = st.manaMax;
  return st;
}

export function aplicarMuerte(partida) {
  const perdido = Math.floor((partida.xp || 0) * 0.05);
  partida.xp = Math.max(0, (partida.xp || 0) - perdido);
  partida.muertes = (partida.muertes || 0) + 1;
  descansar(partida);
  return perdido;
}

// --- Persistencia (3 ranuras + exportar/importar JSON) ---
export function leerRanuras(almacen) {
  try {
    const raw = (almacen || globalThis.localStorage).getItem(CLAVE_GUARDADO);
    if (!raw) return [null, null, null];
    const arr = JSON.parse(raw);
    const out = [null, null, null];
    for (let i = 0; i < MAX_RANURAS; i++) out[i] = arr[i] || null;
    return out;
  } catch { return [null, null, null]; }
}

export function guardarRanura(idx, partida, almacen) {
  try {
    const ranuras = leerRanuras(almacen);
    partida.actualizado = Date.now();
    ranuras[Math.max(0, Math.min(MAX_RANURAS - 1, idx))] = partida;
    (almacen || globalThis.localStorage).setItem(CLAVE_GUARDADO, JSON.stringify(ranuras));
    return true;
  } catch { return false; }
}

export function borrarRanura(idx, almacen) {
  try {
    const ranuras = leerRanuras(almacen);
    ranuras[Math.max(0, Math.min(MAX_RANURAS - 1, idx))] = null;
    (almacen || globalThis.localStorage).setItem(CLAVE_GUARDADO, JSON.stringify(ranuras));
    return true;
  } catch { return false; }
}

export function serializarPartida(partida) {
  return JSON.stringify(partida, null, 2);
}

export function deserializarPartida(texto) {
  const p = typeof texto === 'string' ? JSON.parse(texto) : texto;
  if (!p || typeof p !== 'object' || !p.clase || !p.equipo) {
    throw new Error('Archivo de partida .valdris.json inválido');
  }
  const base = crearPartida({ nombre: p.nombre, tribu: p.tribu, clase: p.clase });
  return Object.assign(base, p, {
    atributos: Object.assign(base.atributos, p.atributos),
    materiales: Object.assign(base.materiales, p.materiales),
    consumibles: Object.assign(base.consumibles, p.consumibles),
    historia: Object.assign(base.historia, p.historia),
    regionesVistas: Array.isArray(p.regionesVistas) ? p.regionesVistas : base.regionesVistas,
    prologoVisto: Boolean(p.prologoVisto),
    habsPresentadas: Array.isArray(p.habsPresentadas) ? p.habsPresentadas : base.habsPresentadas,
    diario: Object.assign(base.diario, p.diario),
    barra: Object.assign(base.barra, p.barra)
  });
}
