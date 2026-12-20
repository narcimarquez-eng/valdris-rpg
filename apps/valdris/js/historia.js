// Valdris: Crónicas del Abismo — Historia principal de 16 capítulos, contratos y cofre diario.
// Sin DOM ni Three.js (probado en Node).

import { REGION_POR_ID } from './datos.js';

export const ESCENAS_PROLOGO = [
  {
    id: 'p1',
    titulo: 'La Grieta de Kroth',
    subtitulo: 'Prólogo · El Desgarro del Cielo',
    ilustracion: 'prologo_grieta.webp',
    ambiente: 'abismo',
    texto: 'Hace un siglo, los Reyes Antiguos sellaron a Kroth bajo la piedra. Hoy, una grieta violeta y carmesí rasga el atardecer sobre Valdris, vertiendo ceniza y bestias corrompidas sobre los valles.'
  },
  {
    id: 'p2',
    titulo: 'El Último Bastión: Villa de Valdris',
    subtitulo: 'Prólogo · Refugio de Acero y Fuego',
    ilustracion: 'region_llanura.webp',
    ambiente: 'brasas',
    texto: 'Solo las murallas de Villa de Valdris resisten intactas. Junto a la fuente luminosa te aguardan la Sabia Elara, el Herrero Brann con su yunque y la Mercader Lyra para templar tu destino.'
  },
  {
    id: 'p3',
    titulo: 'El Arte del Combate y las Runas',
    subtitulo: 'Prólogo · Combo, Parada y Contraataque',
    ilustracion: 'hab_combate_parry.webp',
    ambiente: 'arcano',
    texto: 'Encadena golpes y técnicas distintas para alcanzar +40 % de daño. Cuando un rival anuncie un ataque devastador, alza tu defensa para desatar una Parada Perfecta y un Contraataque ×2.5.'
  },
  {
    id: 'p4',
    titulo: 'Cinco Tierras, Un Solo Destino',
    subtitulo: 'Prólogo · La Senda hacia el Abismo',
    ilustracion: 'region_abismo.webp',
    ambiente: 'abismo',
    texto: 'Llanuras doradas, marismas brumosas, cumbres heladas, la cripta nocturna y la Grieta de Kroth te esperan. Refina tu acero hasta +20, forja Alas de Grieta y devuelve el alba al reino.'
  }
];

export const ESCENA_VICTORIA = [
  {
    id: 'v1',
    titulo: 'El Caído del Abismo',
    subtitulo: 'Epílogo · La Grieta se Cierra',
    ilustracion: 'hab_sismo_alba.webp',
    ambiente: 'arcano',
    texto: 'Tu último golpe resuena sobre las columnas de basalto. Kroth, el Devorador, se desploma entre destellos de luz solar mientras un pilar del alba purifica la grieta.'
  },
  {
    id: 'v2',
    titulo: 'Leyenda de Valdris',
    subtitulo: 'Epílogo · Un Nuevo Amanecer',
    ilustracion: 'region_llanura.webp',
    ambiente: 'brasas',
    texto: 'La ceniza se disipa sobre los cinco biomas. Las campanas de Villa de Valdris repican al viento: tu nombre queda grabado para siempre en la Crónica del Reino.'
  }
];

export const CAPITULOS = [
  {
    id: 'c1', region: 'llanura', titulo: 'Despertar en Valdris', npc: 'Sabia Elara',
    ilustracion: 'prologo_grieta.webp', hito: true,
    encargo: 'La Grieta de Kroth se ha abierto sobre las tierras libres. Habla con la Sabia Elara o el Herrero Brann en la plaza de Villa de Valdris para recibir tu misión.',
    cierre: 'Elara asiente con gravedad: «Cinco regiones sostienen el Sello Antiguo. Si las bestias de la ceniza conquistan este valle, el Abismo tragará el alba».',
    tipo: 'hablar', meta: 1, recompensa: { oro: 45, xp: 60, piedras: 2, puntosAttr: 1 }
  },
  {
    id: 'c2', region: 'llanura', titulo: 'Colmillos de Ceniza', npc: 'Sabia Elara',
    ilustracion: 'region_llanura.webp',
    encargo: 'Los lobos alterados por la ceniza acechan el camino del norte. Sal de la villa y abate 4 enemigos en la Llanura de Ceniza.',
    cierre: 'Las pieles ennegrecidas confirman la corrupción: Kroth está despertando a las bestias de los páramos.',
    tipo: 'matar', meta: 4, filtroRegion: 'llanura', recompensa: { oro: 65, xp: 100, piedras: 3, puntosHab: 1 }
  },
  {
    id: 'c3', region: 'llanura', titulo: 'El Ariete del Páramo', npc: 'Herrero Brann',
    ilustracion: 'region_llanura.webp', hito: true,
    encargo: 'Refina tu arma a +1 en la Forja (tecla G o hablando con Brann) y derrota al Ariete del Páramo en la meseta del norte.',
    cierre: 'Brann golpea su yunque con orgullo: «¡Ese filo ya canta! El portal hacia el Bosque Umbrío queda abierto a tus pasos».',
    tipo: 'jefe', meta: 1, jefeTipo: 'carnero', requiereRefino: 1, recompensa: { oro: 110, xp: 180, fragmentos: 3, desbloqueaRegion: 'bosque' }
  },
  {
    id: 'c4', region: 'bosque', titulo: 'La Marisma de Óxido', npc: 'Brann (Avanzada)',
    ilustracion: 'region_bosque.webp', hito: true,
    encargo: 'Cruza el portal del norte hacia el Bosque Umbrío y Marisma de Óxido.',
    cierre: 'La bruma espesa y las luciérnagas envuelven la marisma. Aquí la linterna del héroe se convierte en tu guía.',
    tipo: 'visitar', meta: 1, filtroRegion: 'bosque', recompensa: { oro: 80, xp: 140, pocionesVida: 2 }
  },
  {
    id: 'c5', region: 'bosque', titulo: 'Saqueadores y la Primera Grieta', npc: 'Brann (Avanzada)',
    ilustracion: 'region_bosque.webp',
    encargo: 'Abate 5 enemigos en el Bosque Umbrío o cierra una Grieta de Kroth en el altar de piedra.',
    cierre: 'Los tambores de los orcos callan entre los árboles otoñales. Los Fragmentos de Grieta laten en tu mano listos para forjar alas.',
    tipo: 'matar', meta: 5, filtroRegion: 'bosque', recompensa: { oro: 140, xp: 240, fragmentos: 4, piedras: 3, puntosAttr: 2 }
  },
  {
    id: 'c6', region: 'bosque', titulo: 'La Furia de Ursa', npc: 'Brann (Avanzada)',
    ilustracion: 'region_bosque.webp', hito: true,
    encargo: 'Una bestia ancestral guarda el paso norte del Bosque Umbrío. Derrota a Ursa de la Marisma.',
    cierre: 'El rugido final de Ursa sacude el lago. El sendero hacia las Cumbres de la Arpía se despeja bajo la nieve.',
    tipo: 'jefe', meta: 1, jefeTipo: 'oso', recompensa: { oro: 190, xp: 340, fragmentos: 4, desbloqueaRegion: 'cumbres' }
  },
  {
    id: 'c7', region: 'cumbres', titulo: 'Ascenso a las Cumbres', npc: 'Lyra (Campamento)',
    ilustracion: 'region_cumbres.webp', hito: true,
    encargo: 'Atraviesa el portal hacia las Cumbres de la Arpía y el Bastión Caído.',
    cierre: 'El viento glacial corta el rostro y la tormenta de nieve cubre las torres. Lyra te espera junto a la hoguera.',
    tipo: 'visitar', meta: 1, filtroRegion: 'cumbres', recompensa: { oro: 120, xp: 220, piedras: 3 }
  },
  {
    id: 'c8', region: 'cumbres', titulo: 'Asedio en la Escarcha', npc: 'Lyra (Campamento)',
    ilustracion: 'region_cumbres.webp',
    encargo: 'Chamanes de la ventisca y sabuesos acorazados vigilan el acceso. Abate 6 enemigos en las Cumbres.',
    cierre: 'Con los chamanes derrotados, el hechizo que ocultaba la puerta del Bastión se debilita.',
    tipo: 'matar', meta: 6, filtroRegion: 'cumbres', recompensa: { oro: 180, xp: 320, piedras: 4, puntosHab: 1 }
  },
  {
    id: 'c9', region: 'cumbres', titulo: 'Runas de Poder', npc: 'Herrero Brann',
    ilustracion: 'hab_acero_torbellino.webp', hito: true,
    encargo: 'Prepara tu equipo para la élite: alcanza refinado +5 en cualquier pieza o engasta una gema en tu equipo (tecla G).',
    cierre: 'El acero vibra con un resplandor antiguo. Ni la coraza del Baluarte ni las sombras de la Cripta detendrán tu golpe.',
    tipo: 'forja', meta: 1, recompensa: { oro: 220, xp: 350, fragmentos: 5, amuletoForja: 1 }
  },
  {
    id: 'c10', region: 'cumbres', titulo: 'El Baluarte de Granito', npc: 'Lyra (Campamento)',
    ilustracion: 'region_cumbres.webp', hito: true,
    encargo: 'Sube la rampa al Bastión Caído y derrota al Baluarte de Granito.',
    cierre: 'Las placas pétreas se resquebrajan con estruendo. Bajo el estandarte caído hallas la ruta nocturna hacia la Cripta de los Reyes.',
    tipo: 'jefe', meta: 1, jefeTipo: 'tortuga_rino', recompensa: { oro: 280, xp: 520, fragmentos: 5, desbloqueaRegion: 'cripta' }
  },
  {
    id: 'c11', region: 'cripta', titulo: 'Noche sobre el Mar de Cristal', npc: 'Elara (Proyección)',
    ilustracion: 'region_cripta.webp', hito: true,
    encargo: 'Entra en la Cripta de los Reyes y contempla el Mar de Cristal.',
    cierre: 'La proyección de Elara titila junto a la hoguera: «Aquí duermen los reyes que sellaron a Kroth hace un milenio. El Abismo los ha alzado».',
    tipo: 'visitar', meta: 1, filtroRegion: 'cripta', recompensa: { oro: 200, xp: 360, piedras: 4 }
  },
  {
    id: 'c12', region: 'cripta', titulo: 'Centinelas Caídos', npc: 'Elara (Proyección)',
    ilustracion: 'region_cripta.webp',
    encargo: 'Derrota 6 no-muertos en la Cripta de los Reyes para romper la guardia del templo.',
    cierre: 'Los huesos descansan al fin. El brillo de los cristales mithril ilumina la escalinata del Titán.',
    tipo: 'matar', meta: 6, filtroRegion: 'cripta', recompensa: { oro: 260, xp: 480, piedras: 5, puntosAttr: 2 }
  },
  {
    id: 'c13', region: 'cripta', titulo: 'La Llave del Abismo', npc: 'Elara (Proyección)',
    ilustracion: 'region_cripta.webp', hito: true,
    encargo: 'Derrota al Titán de los Reyes ante el templo nocturno para reclamar la Llave del Abismo.',
    cierre: 'Con el Titán abatido, las estatuas guardianas se inclinan y el portal carmesí hacia la Grieta de Kroth se abre.',
    tipo: 'jefe', meta: 1, jefeTipo: 'titan', recompensa: { oro: 360, xp: 700, fragmentos: 6, amuletoForja: 1, desbloqueaRegion: 'abismo' }
  },
  {
    id: 'c14', region: 'abismo', titulo: 'La Tierra Quebrada', npc: 'Brann (Forja Final)',
    ilustracion: 'region_abismo.webp', hito: true,
    encargo: 'Cruza el portal hacia la Grieta de Kroth — El Abismo.',
    cierre: 'Ceniza ardiente y columnas de basalto rodean el altar final. Brann ha traído un yunque de campaña para tu último asalto.',
    tipo: 'visitar', meta: 1, filtroRegion: 'abismo', recompensa: { oro: 250, xp: 420, pocionesVida: 3, pocionesMana: 3 }
  },
  {
    id: 'c15', region: 'abismo', titulo: 'Purga del Abismo', npc: 'Brann (Forja Final)',
    ilustracion: 'region_abismo.webp',
    encargo: 'Abate 5 guardianes del Abismo (o cierra una Grieta Abisal) para debilitar el escudo de Kroth.',
    cierre: 'El rugido del dragón sacude la meseta volcánica. Ya no queda nada entre tú y el Devorador.',
    tipo: 'matar', meta: 5, filtroRegion: 'abismo', recompensa: { oro: 380, xp: 650, fragmentos: 8, piedras: 6, puntosHab: 1 }
  },
  {
    id: 'c16', region: 'abismo', titulo: 'Sellar la Grieta de Kroth', npc: 'Sabia Elara',
    ilustracion: 'region_abismo.webp', hito: true,
    encargo: 'Asciende a la arena del norte y derrota a Kroth, Devorador del Abismo.',
    cierre: '¡La ceniza se disipa y un alba dorada baña el reino! Tu nombre queda grabado para siempre como Leyenda de Valdris.',
    tipo: 'jefe', meta: 1, jefeTipo: 'dragon', recompensa: { oro: 1200, xp: 1500, fragmentos: 15, victoriaFinal: true }
  }
];

export function capituloActual(partida) {
  const h = partida.historia || { paso: 0, progreso: 0, completada: false };
  if (h.completada || h.paso >= CAPITULOS.length) return null;
  return CAPITULOS[h.paso];
}

export function desbloquearRegion(partida, regionId) {
  if (!regionId || !REGION_POR_ID[regionId]) return;
  if (!partida.regionesDesbloqueadas.includes(regionId)) {
    partida.regionesDesbloqueadas.push(regionId);
  }
}

function aplicarRecompensa(partida, rec) {
  if (!rec) return;
  if (rec.oro) partida.oro += rec.oro;
  if (rec.piedras) partida.materiales.piedrasForja += rec.piedras;
  if (rec.amuletoForja) partida.materiales.amuletoForja += rec.amuletoForja;
  if (rec.fragmentos) partida.materiales.fragmentosGrieta += rec.fragmentos;
  if (rec.pocionesVida) partida.consumibles.pocionVida += rec.pocionesVida;
  if (rec.pocionesMana) partida.consumibles.pocionMana += rec.pocionesMana;
  if (rec.puntosAttr) partida.puntosAttr += rec.puntosAttr;
  if (rec.puntosHab) partida.puntosHab += rec.puntosHab;
  if (rec.desbloqueaRegion) desbloquearRegion(partida, rec.desbloqueaRegion);
  if (rec.victoriaFinal) partida.historia.victoria = true;
}

export function cumplirRequisitoForja(partida, minNivel = 5) {
  const piezas = Object.values(partida.equipo || {}).filter(Boolean);
  const tieneNivel = piezas.some(p => (p.refinado || 0) >= minNivel);
  const tieneGema = piezas.some(p => (p.gemas || []).length > 0);
  return tieneNivel || tieneGema;
}

// Procesa un evento de juego: { tipo: 'hablar'|'visitar'|'matar'|'jefe'|'forja'|'grieta', region, jefeTipo, cantidad }
// Devuelve { completados: [{ cap, recompensa }], xpGanada }
export function registrarEventoHistoria(partida, evento) {
  const h = partida.historia;
  const completados = [];
  let xpGanada = 0;

  // Avanza contrato diario de la región si aplica
  if (evento.tipo === 'matar' || evento.tipo === 'jefe') {
    const reg = evento.region || partida.regionActual;
    const def = REGION_POR_ID[reg];
    if (def && def.contrato && !partida.contratosCompletados.includes(reg)) {
      const prog = (partida.contratosProgreso[reg] || 0) + (evento.cantidad || 1);
      partida.contratosProgreso[reg] = Math.min(def.contrato.objetivo, prog);
    }
  }

  let guard = 0;
  while (guard++ < 4) {
    const cap = capituloActual(partida);
    if (!cap) break;

    let suma = 0;
    if (cap.tipo === 'hablar' && evento.tipo === 'hablar') suma = 1;
    else if (cap.tipo === 'visitar' && evento.tipo === 'visitar' && evento.region === cap.filtroRegion) suma = 1;
    else if (cap.tipo === 'matar' && (evento.tipo === 'matar' || evento.tipo === 'grieta')) {
      if (!cap.filtroRegion || evento.region === cap.filtroRegion) suma = evento.cantidad || 1;
    } else if (cap.tipo === 'jefe' && evento.tipo === 'jefe' && evento.jefeTipo === cap.jefeTipo) {
      suma = 1;
    } else if (cap.tipo === 'forja' && (evento.tipo === 'forja' || cumplirRequisitoForja(partida, 5))) {
      if (cumplirRequisitoForja(partida, 5)) suma = 1;
    }

    if (suma <= 0) break;

    h.progreso = Math.min(cap.meta, (h.progreso || 0) + suma);
    const refinoOk = !cap.requiereRefino || Object.values(partida.equipo || {}).some(p => p && (p.refinado || 0) >= cap.requiereRefino);
    if (h.progreso >= cap.meta && refinoOk) {
      aplicarRecompensa(partida, cap.recompensa);
      xpGanada += (cap.recompensa && cap.recompensa.xp) || 0;
      completados.push({ cap, recompensa: cap.recompensa });
      h.paso++;
      h.progreso = 0;
      if (h.paso >= CAPITULOS.length) { h.completada = true; break; }
      // Si el siguiente capítulo pide visitar una región donde ya estás o forjar algo que ya cumples, reevalúa.
      const sig = capituloActual(partida);
      if (sig && sig.tipo === 'visitar' && sig.filtroRegion === partida.regionActual) {
        evento = { tipo: 'visitar', region: partida.regionActual };
        continue;
      }
      if (sig && sig.tipo === 'forja' && cumplirRequisitoForja(partida, 5)) {
        evento = { tipo: 'forja' };
        continue;
      }
    }
    break;
  }

  return { completados, xpGanada };
}

export function reclamarContrato(partida, regionId) {
  const def = REGION_POR_ID[regionId];
  if (!def || !def.contrato) return { ok: false, motivo: 'Sin contrato' };
  if (partida.contratosCompletados.includes(regionId)) return { ok: false, motivo: 'Ya reclamado' };
  const prog = partida.contratosProgreso[regionId] || 0;
  if (prog < def.contrato.objetivo) return { ok: false, motivo: `Progreso ${prog}/${def.contrato.objetivo}` };
  partida.contratosCompletados.push(regionId);
  partida.oro += def.contrato.recompensaOro;
  partida.materiales.piedrasForja += def.contrato.piedras || 1;
  return { ok: true, oro: def.contrato.recompensaOro, xp: def.contrato.recompensaXP, piedras: def.contrato.piedras || 1 };
}

export function reclamarCofreDiario(partida, fechaISO) {
  const hoy = String(fechaISO || new Date().toISOString()).slice(0, 10);
  if (partida.diario.ultimoDia === hoy) return { ok: false, motivo: 'Ya reclamaste el cofre hoy' };
  const ayer = new Date(Date.parse(hoy + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10);
  partida.diario.racha = partida.diario.ultimoDia === ayer ? partida.diario.racha + 1 : 1;
  partida.diario.ultimoDia = hoy;
  const r = Math.min(7, partida.diario.racha);
  const oro = 60 + r * 35;
  const piedras = 2 + Math.floor(r / 2);
  const fragmentos = r >= 3 ? 2 : 1;
  partida.oro += oro;
  partida.materiales.piedrasForja += piedras;
  partida.materiales.fragmentosGrieta += fragmentos;
  partida.consumibles.pocionVida += 2;
  partida.consumibles.pocionMana += 1;
  return { ok: true, racha: partida.diario.racha, oro, piedras, fragmentos };
}
