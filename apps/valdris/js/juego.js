// Valdris: Crónicas del Abismo — Orquestador principal del RPG sobre Mundos 2.0.
import * as THREE from 'three';
import {
  CLASES, HABILIDADES, REGIONES, REGION_POR_ID, TECLAS_HABILIDADES,
  brilloPorRefinado, ALAS
} from './datos.js';
import {
  crearPartida, calcularStats, calcularXPEnemigo, ganarXP,
  gastarPuntoAtributo, mejorarHabilidad, asignarHabilidadBarra,
  crearEstadoCombo, registrarCombo, calcularDanoHeroe, calcularDanoRecibido,
  intentarRefinar, engastarGema, quitarGema, fusionarGemas, forjarAlas,
  generarBotin, equiparObjeto, venderObjeto, venderSobrantes, comprarTienda,
  usarPocionVida, usarPocionMana, descansar, aplicarMuerte,
  leerRanuras, guardarRanura, borrarRanura, serializarPartida, deserializarPartida
} from './estado.js';
import { registrarEventoHistoria, reclamarContrato, reclamarCofreDiario, ESCENAS_PROLOGO, ESCENA_VICTORIA, CAPITULOS } from './historia.js';
import { ReproductorCinematica } from './cinematica.js';
import { cargarModelo, cargarModelosRegion, obtenerModeloCache } from './modelos.js';
import { JugadorValdris, CamaraRPG } from './jugador.js';
import { GestorEnemigos } from './enemigos.js';
import { MundoValdris } from './mundo.js';
import { VFXValdris } from './vfx.js';
import { AudioValdris } from './audio.js';
import { HUDValdris } from './hud.js';
import { ControlesTactiles } from './tactil.js';
import { leerPreferencia, guardarPreferencia, resolverCalidad, requiereRecarga, aplicarCalidad } from './calidad.js';
import { esTactil } from './tactil.js';

const RUTA_MUNDOS = new URL('../mundos/', import.meta.url).href;

export class JuegoValdris {
  constructor(mundo, nivelCalidad) {
    this.mundo = mundo;
    this.nivelCalidad = nivelCalidad;
    this.calPref = leerPreferencia();
    this.E = mundo.E;
    this.scene = mundo.scene;
    this.camara = mundo.camara;
    this.renderer = mundo.renderer;

    this.estado = 'titulo'; // titulo | juego | pausa | cargando | cinematica
    this.ahora = 0;
    this.ranura = 0;
    this.partida = null;
    this.stats = null;
    this.region = REGION_POR_ID.llanura;
    this.combo = crearEstadoCombo();
    this.cds = {};
    this.autoCaza = false;
    this.hitStop = 0;
    this.tGuardado = 0;
    this.tTitulo = 0;
    this.tMini = 0;
    this.grieta = { activa: false, oleada: 0, proxEn: 120, enemigos: [] };
    this.fijado = null;
    this.teclas = new Set();
    this._arrastrandoCam = false;
    this._ultRaton = { x: 0, y: 0 };

    this.audio = new AudioValdris();
    this.cinematica = new ReproductorCinematica();
    this.vfx = new VFXValdris(this.scene, (x, z) => this.alturaEn(x, z));
    this.hud = new HUDValdris({
      abrirModal: (t, tab) => this._abrirModal(t, tab),
      verDemos: () => this._abrirModal('personaje', 'habilidades'),
      alCerrarModal: () => { if (this.estado === 'pausa') this.estado = 'juego'; },
      alternarAuto: () => this.alternarAuto(),
      alternarMute: () => this.alternarMute(),
      interactuar: () => this.intentarInteractuar(),
      accionBarra: s => this._accionBarra(s)
    });
    this.tactil = new ControlesTactiles({
      alAccion: a => this._accionTactil(a),
      alGirar: (dx, dy) => this.cam && this.cam.girar(dx, dy),
      alDefender: on => this._setDefensa(on)
    });
    this._enlazarEntrada();
  }

  alturaEn(x, z) {
    return this.mundo.esc ? this.E.alturaEn(this.mundo.esc, x, z) : 0;
  }

  async iniciar() {
    this.hud.cargando('Forjando Villa de Valdris…');
    await this.mundo.cargarBlueprint(RUTA_MUNDOS + REGION_POR_ID.llanura.blueprint);
    aplicarCalidad(this.mundo.escena, this.nivelCalidad);

    this.mundoVal = new MundoValdris({ E: this.E, esc: this.mundo.esc, scene: this.scene, vfx: this.vfx });
    this.enemigos = new GestorEnemigos({
      E: this.E, esc: this.mundo.esc, scene: this.scene, vfx: this.vfx, audio: this.audio,
      callbacks: {
        dano: (e, d, info) => this._onDanoEnemigo(e, d, info),
        muerte: e => this._onMuerteEnemigo(e),
        faseFinal: e => this._onFaseFinalKroth(e)
      }
    });
    this.jugador = new JugadorValdris({ E: this.E, esc: this.mundo.esc, sdk: this.mundo.sdk, scene: this.scene });
    this.cam = new CamaraRPG(this.camara, this.E, this.mundo.esc);

    const modInicial = await cargarModelosRegion('llanura', 'paladin_real', (p, k) => {
      this.hud.cargando(`Cargando modelos 3D… ${Math.round(p * 100)} %`);
    });
    this.enemigos.setModelos(modInicial);
    this.mundoVal.poblar(REGION_POR_ID.llanura, modInicial, []);
    this.jugador.setModelo(modInicial.paladin_real);
    this.jugador.colocar(0, 168, Math.PI);

    this._mostrarMenuTitulo();
    this.hud.cargando('');
    this.mundo.alFotograma(dt => this.actualizar(dt));
  }

  _mostrarMenuTitulo() {
    this.estado = 'titulo';
    const ranuras = leerRanuras();
    const hayPartida = ranuras.some(Boolean);
    const botones = [];
    if (hayPartida) {
      const idx = ranuras.findIndex(Boolean);
      botones.push({
        texto: `▶ Continuar (${ranuras[idx].nombre} · Nv ${ranuras[idx].nivel})`,
        accion: () => this.cargarPartida(idx)
      });
    }
    botones.push({
      texto: '✨ Nueva Aventura',
      sec: hayPartida,
      accion: () => this.hud.abrirNuevoHeroe(
        datos => this.iniciarNueva(datos),
        async clase => {
          const m = await cargarModelo(CLASES[clase].modelo);
          if (m && this.jugador) this.jugador.setModelo(m);
        }
      )
    });
    botones.push({
      texto: '🎬 Ver Prólogo',
      sec: true,
      accion: () => this.verPrologo()
    });
    botones.push({
      texto: '📂 Partidas',
      sec: true,
      accion: () => this.hud.abrirPartidas(
        i => this.cargarPartida(i),
        i => borrarRanura(i),
        txt => this._importarPartida(txt)
      )
    });
    botones.push({
      texto: '✏️ Editar mapas (Mundos 2.0)',
      sec: true,
      href: 'editor.html?blueprint=apps/valdris/mundos/01-llanura-ceniza.blueprint.json'
    });
    this.hud.mostrarTitulo(botones);
  }

  _ambienteRegion(regionId) {
    if (regionId === 'cumbres') return 'nieve';
    if (regionId === 'cripta') return 'arcano';
    if (regionId === 'abismo') return 'abismo';
    return 'brasas';
  }

  verPrologo(alTerminar) {
    this.audio.iniciar();
    const prev = (this.estado === 'cargando' || this.estado === 'pausa') ? 'juego' : this.estado;
    if (this.hud.modalAbierto) this.hud.cerrarModal();
    this.estado = 'cinematica';
    this.cinematica.reproducir(ESCENAS_PROLOGO, {
      audio: this.audio,
      alTerminar: () => {
        if (this.estado === 'cinematica') this.estado = prev;
        if (this.partida && !this.partida.prologoVisto) {
          this.partida.prologoVisto = true;
          guardarRanura(this.ranura, this.partida);
        }
        alTerminar && alTerminar();
      }
    });
  }

  verEscenaCapitulo(idx) {
    const cap = CAPITULOS[idx];
    if (!cap) return;
    this.audio.iniciar();
    const prev = this.estado === 'pausa' ? 'juego' : this.estado;
    const reg = REGION_POR_ID[cap.region];
    const hecho = this.partida && (idx < this.partida.historia.paso || this.partida.historia.completada);
    const escena = {
      id: cap.id,
      titulo: `Capítulo ${idx + 1}: ${cap.titulo}`,
      subtitulo: `${reg ? reg.nombre : ''} · ${cap.npc}`,
      ilustracion: cap.ilustracion || (reg && reg.ilustracion) || 'prologo_grieta.webp',
      ambiente: this._ambienteRegion(cap.region),
      texto: hecho ? cap.cierre : cap.encargo
    };
    this.hud.cerrarModal();
    this.estado = 'cinematica';
    this.cinematica.reproducir([escena], {
      audio: this.audio,
      alTerminar: () => { if (this.estado === 'cinematica') this.estado = prev; }
    });
  }

  verVictoria() {
    this.audio.iniciar();
    this.estado = 'cinematica';
    this.cinematica.reproducir(ESCENA_VICTORIA, {
      audio: this.audio,
      alTerminar: () => { if (this.estado === 'cinematica') this.estado = 'juego'; }
    });
  }

  verDemoHabilidad(id) {
    if (!this.partida || !HABILIDADES[id]) return;
    this._abrirModal('personaje', 'habilidades', id);
  }

  probarHabilidad(id) {
    const h = HABILIDADES[id];
    if (!h || !this.partida || !this.jugador) return;
    this.hud.cerrarModal();
    this.estado = 'juego';
    const tecla = TECLAS_HABILIDADES.find(t => this.partida.barra[t] === id);
    if (tecla && this.partida.nivel >= h.nivelReq && (this.cds[id] || 0) <= 0 && this.partida.mana >= h.mana) {
      this.usarHabilidad(tecla);
      this.hud.avisar(`⚡ ${h.nombre}`);
      return;
    }
    // Vista previa visual segura sin coste ni daño (útil para habilidades aún bloqueadas o en CD)
    this.audio.iniciar();
    this.jugador.habilidadAnim = 0.55;
    if (this.jugador.anim) this.jugador.anim.reproducir(h.anim, { unaVez: true, reiniciar: true, fundido: 0.08, velocidad: 1.25 });
    if (h.tipo === 'proyectil') {
      const f = this.jugador.adelante();
      this.vfx.pilar(this.jugador.pos.x + f.x * 5, this.jugador.pos.z + f.z * 5, 0.9, 6, h.color, 0.45);
      this.audio.hechizo();
    } else if (h.tipo === 'area') {
      this.vfx.onda(this.jugador.pos.x, this.jugador.pos.z, h.rango, h.color, 0.6);
      if (h.id === 'sentencia_abismo') this.vfx.pilar(this.jugador.pos.x, this.jugador.pos.z, 3.0, 26, h.color, 1.0);
      this.audio.hechizo();
    } else if (h.tipo === 'embestida') {
      this.vfx.onda(this.jugador.pos.x, this.jugador.pos.z, 4.2, h.color, 0.45);
      this.audio.tajo(true);
    } else {
      this.vfx.arcoTajo(this.jugador.pos.x, this.jugador.pos.y, this.jugador.pos.z, this.jugador.yaw, h.rango, h.color, 0.35);
      this.audio.tajo(true);
    }
    this.hud.avisar(`Vista previa de ${h.nombre}${this.partida.nivel < h.nivelReq ? ` (desbloquea en Nv ${h.nivelReq})` : ''}`);
  }

  async iniciarNueva(datos) {
    this.audio.iniciar();
    this.hud.cerrarModal();
    const ranuras = leerRanuras();
    const libre = ranuras.findIndex(r => !r);
    this.ranura = libre >= 0 ? libre : 0;
    this.partida = crearPartida(datos);
    guardarRanura(this.ranura, this.partida);
    await this._entrarAlJuego();
    if (!this.partida.prologoVisto) {
      this.verPrologo();
    }
  }

  async cargarPartida(idx) {
    this.audio.iniciar();
    const r = leerRanuras()[idx];
    if (!r) return;
    this.hud.cerrarModal();
    this.ranura = idx;
    this.partida = deserializarPartida(r);
    await this._entrarAlJuego();
  }

  async _importarPartida(texto) {
    try {
      const p = deserializarPartida(texto);
      this.ranura = 0;
      this.partida = p;
      guardarRanura(0, p);
      this.hud.cerrarModal();
      await this._entrarAlJuego();
      this.hud.avisar('Partida importada');
    } catch (err) {
      this.hud.avisar('Archivo inválido: ' + err.message);
    }
  }

  async _entrarAlJuego() {
    this.hud.ocultarTitulo();
    this.recalcularStats();
    const regId = this.partida.regionActual || 'llanura';
    await this.viajarARegion(regId, true);
    this.estado = 'juego';
  }

  recalcularStats() {
    if (!this.partida) return;
    this.stats = calcularStats(this.partida);
    this.partida.vida = Math.min(this.stats.vidaMax, this.partida.vida);
    this.partida.mana = Math.min(this.stats.manaMax, this.partida.mana);
    if (this.jugador) {
      this.jugador.setAlas(this.partida.alasGrado || 0);
      this.jugador.setRefinoArma((this.partida.equipo.arma && this.partida.equipo.arma.refinado) || 0);
    }
  }

  async viajarARegion(regionId, esCargaInicial = false) {
    const reg = REGION_POR_ID[regionId];
    if (!reg) return;
    const prevEstado = this.estado;
    this.estado = 'cargando';
    this.autoCaza = false;
    this.fijado = null;
    this.hud.setJuegoVisible(true);
    this.hud.avisar(`Viajando a ${reg.nombre}…`);

    const cDef = CLASES[this.partida.clase];
    const [modelos] = await Promise.all([
      cargarModelosRegion(regionId, cDef.modelo),
      (esCargaInicial && regionId === 'llanura' && this.region.id === 'llanura')
        ? Promise.resolve()
        : this.mundo.cargarBlueprint(RUTA_MUNDOS + reg.blueprint)
    ]);

    this.region = reg;
    this.partida.regionActual = reg.id;
    aplicarCalidad(this.mundo.escena, this.nivelCalidad);

    // Actualiza referencias al nuevo escenario/SDK en todos los subsistemas
    this.vfx.limpiar();
    this.vfx.setAlturaFn((x, z) => this.alturaEn(x, z));
    this.enemigos.setMundo(this.mundo.esc);
    this.enemigos.setModelos(modelos);
    this.enemigos.quitarTodos();
    this.mundoVal.setMundo(this.mundo.esc);
    this.mundoVal.poblar(reg, modelos, this.partida.cofresAbiertos);
    this.jugador.setMundo(this.mundo.esc, this.mundo.sdk);
    this.jugador.setModelo(modelos[cDef.modelo] || obtenerModeloCache(cDef.modelo));
    this.jugador.setLinterna(reg.luzLinterna);
    this.cam.setMundo(this.mundo.esc);
    this.recalcularStats();

    const sp = this.mundoVal.poi('inicio') || { x: 0, z: 162 };
    this.jugador.colocar(sp.x, sp.z - 5, Math.PI);
    this.cam._posActual.set(0, 0, 0);

    // Spawns y Jefe Regional
    for (const s of reg.spawns || []) {
      this.enemigos.crear(s.tipo, s.x, s.z, { elite: !!s.elite });
    }
    if (reg.jefe) {
      this.enemigos.crear(reg.jefe.tipo, reg.jefe.x, reg.jefe.z, {});
    }

    this.grieta = { activa: false, oleada: 0, proxEn: 120, enemigos: [] };
    this.hud.anunciarRegion(reg);
    this._procesarHistoria({ tipo: 'visitar', region: reg.id });

    if (!esCargaInicial && !this.partida.regionesVistas.includes(reg.id) && reg.ilustracion) {
      this.partida.regionesVistas.push(reg.id);
      guardarRanura(this.ranura, this.partida);
      this.estado = 'cinematica';
      this.cinematica.reproducir([{
        id: 'reg_' + reg.id,
        titulo: reg.nombre,
        subtitulo: reg.subtitulo,
        ilustracion: reg.ilustracion,
        ambiente: this._ambienteRegion(reg.id),
        texto: reg.introTexto || reg.subtitulo
      }], {
        audio: this.audio,
        alTerminar: () => {
          if (this.estado === 'cinematica') {
            this.estado = 'juego';
            this._presentarHabilidadesNuevas();
          }
        }
      });
      return;
    }

    guardarRanura(this.ranura, this.partida);
    this.estado = prevEstado === 'cargando' ? 'juego' : 'juego';
    if (!esCargaInicial) this._presentarHabilidadesNuevas();
  }

  _procesarHistoria(evento) {
    if (!this.partida) return;
    const res = registrarEventoHistoria(this.partida, evento);
    if (res.xpGanada > 0) this._sumarXP(res.xpGanada);
    for (const { cap } of res.completados) {
      this.hud.avisar(`★ Capítulo completado: ${cap.titulo}`);
      this.hud.log(`★ ${cap.titulo}: ${cap.cierre.slice(0, 90)}…`);
      this.audio.nivel();
      this.vfx.pilar(this.jugador.pos.x, this.jugador.pos.z, 2.2, 22, '#ffe08a', 1.4);
      if (cap.recompensa && cap.recompensa.desbloqueaRegion) {
        const nom = REGION_POR_ID[cap.recompensa.desbloqueaRegion]?.nombre;
        this.hud.avisar(`🔓 ¡Región desbloqueada: ${nom}!`);
      }
      if (cap.recompensa && cap.recompensa.victoriaFinal) {
        this.hud.avisar('🏆 ¡HAS SELLADO LA GRIETA DE KROTH! ¡LEYENDA DE VALDRIS!');
        this.verVictoria();
      }
    }
  }

  _presentarHabilidadesNuevas() {
    if (!this.partida || this.estado !== 'juego') return;
    const nuevas = Object.values(HABILIDADES)
      .filter(h => this.partida.nivel >= h.nivelReq && !this.partida.habsPresentadas.includes(h.id))
      .map(h => h.id);
    if (nuevas.length > 0) {
      this.partida.habsPresentadas.push(...nuevas);
      guardarRanura(this.ranura, this.partida);
      this.estado = 'pausa';
      this.hud.abrirIntroHabilidad(nuevas, {
        asignarHab: (t, h) => asignarHabilidadBarra(this.partida, t, h),
        probarHab: id => this.probarHabilidad(id)
      }, this.partida);
    }
  }

  _sumarXP(cantidad) {
    const r = ganarXP(this.partida, cantidad);
    if (r.subidos > 0) {
      this.recalcularStats();
      this.audio.nivel();
      this.vfx.pilar(this.jugador.pos.x, this.jugador.pos.z, 2.0, 20, '#ffe17a', 1.2);
      this.hud.avisar(`⬆ ¡Nivel ${r.nivel}! (+3 Atributos, +1 Habilidad)`);
      this.hud.log(`⬆ Subiste al nivel ${r.nivel}`);
      this._presentarHabilidadesNuevas();
    }
  }

  _onDanoEnemigo(e, dano, info) {
    const p = this._proyectar(e.pos.x, e.pos.y + e.alto + 0.3, e.pos.z);
    if (info && info.inmune) {
      if (p) this.hud.numeroDano(p.x, p.y, 'ESCUDO', 'contra');
      return;
    }
    if (p) {
      this.hud.numeroDano(p.x, p.y, `${dano}`, info.fuente === 'contra' ? 'contra' : info.critico ? 'crit' : '');
    }
  }

  _onMuerteEnemigo(e) {
    const xp = calcularXPEnemigo(e.def.xp, this.partida.nivel, e.nivel);
    const oro = Math.round(e.def.oro * (e.esElite ? 1.8 : 1));
    this.partida.oro += oro;
    this.partida.kills++;
    this._sumarXP(xp);

    // Botín
    const botin = generarBotin(e.nivel, e.esElite, e.esJefe);
    if (e.esJefe || e.esElite || Math.random() < 0.28) {
      this.partida.inventario.push(botin.pieza);
      this.hud.log(`🎁 ${botin.pieza.nombre}`);
    }
    if (botin.gema) {
      this.partida.gemas.push(botin.gema);
      this.hud.log(`💎 Gema encontrada`);
    }
    if (botin.piedras > 0) this.partida.materiales.piedrasForja += botin.piedras;
    if (e.esGrieta) this.partida.materiales.fragmentosGrieta += e.esJefe ? 4 : 1;

    this.hud.log(`☠ ${e.nombre} (+${xp} XP, +${oro} oro)`);
    this._procesarHistoria({ tipo: e.esJefe ? 'jefe' : 'matar', region: this.region.id, jefeTipo: e.tipo, cantidad: 1 });

    // Si era un jefe final muerto, quitar cristales y restaurar alba dorada en Mundos 2.0
    if (e.esFinal) {
      this.mundoVal.quitarCristalesEnlace();
      try {
        this.mundo.worldApi.patch({
          skyboxPreset: 'dynamic_golden',
          atmosphere: { weather: 'clear', timeOfDay: 7.5, exposure: 0.96, ambientLight: 0.35, fogDensity: 0.14 }
        });
      } catch {}
    }

    // Progreso de Grieta de Kroth
    if (this.grieta.activa) {
      this.grieta.enemigos = this.grieta.enemigos.filter(x => !x.muerto);
      if (this.grieta.enemigos.length === 0) {
        if (this.grieta.oleada === 1) {
          this._invocarOleadaGrieta(2);
        } else if (this.grieta.oleada === 2) {
          this._invocarOleadaGrieta(3);
        } else {
          this.grieta.activa = false;
          this.grieta.proxEn = 120;
          this.partida.grietasCerradas++;
          this.partida.materiales.fragmentosGrieta += 3;
          this.hud.avisar('⚡ ¡Grieta de Kroth cerrada! +3 Fragmentos de Grieta');
          this.hud.log('⚡ Grieta cerrada (+3 Frag. de Grieta)');
          this._procesarHistoria({ tipo: 'grieta', region: this.region.id, cantidad: 2 });
        }
      }
    }
    guardarRanura(this.ranura, this.partida);
  }

  _onFaseFinalKroth(e) {
    this.hud.avisar('🔥 ¡Kroth activa su Escudo Abisal! ¡Rompe los 3 Cristales!');
    this.audio.grieta();
    this.mundoVal.crearCristalesEnlace(e.pos.x, e.pos.z);
    try {
      this.mundo.worldApi.patch({
        skyboxPreset: 'dynamic_mist',
        atmosphere: { weather: 'storm', weatherIntensity: 0.85, realisticWeather: true, timeOfDay: 18.4, exposure: 0.92, ambientLight: 0.30, fogDensity: 0.3 }
      });
    } catch {}
  }

  abrirGrieta() {
    if (this.grieta.activa || !this.mundoVal.altarGrieta) return;
    this.grieta.activa = true;
    this.grieta.oleada = 0;
    this.audio.grieta();
    this.hud.avisar('⚡ ¡Se ha abierto una Grieta de Kroth!');
    this._invocarOleadaGrieta(1);
  }

  _invocarOleadaGrieta(num) {
    this.grieta.oleada = num;
    const a = this.mundoVal.altarGrieta;
    if (!a) return;
    this.vfx.pilar(a.x, a.z, 2.5, 24, '#c56bff', 1.4);
    this.grieta.enemigos = [];
    if (num < 3) {
      const pool = this.region.grietaPool || ['lobo'];
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2 + num;
        const tipo = pool[Math.floor(Math.random() * pool.length)];
        const en = this.enemigos.crear(tipo, a.x + Math.cos(ang) * 7, a.z + Math.sin(ang) * 7, { esGrieta: true });
        if (en) this.grieta.enemigos.push(en);
      }
      this.hud.log(`⚡ Grieta · Oleada ${num}/3`);
    } else {
      const j = this.enemigos.crear(this.region.grietaJefe || 'carnero', a.x, a.z + 5, { esGrieta: true, elite: true });
      if (j) this.grieta.enemigos.push(j);
      this.hud.avisar('⚡ ¡Guardián de la Grieta invocado!');
    }
  }

  // ---- Acciones del jugador ----
  _setDefensa(on) {
    if (!this.jugador || this.estado !== 'juego') return;
    if (on && !this.jugador.defendiendo) {
      this.jugador.tDefensaIni = this.ahora;
    }
    this.jugador.defendiendo = !!on;
  }

  atacarBasico() {
    if (this.estado !== 'juego' || !this.jugador || this.jugador.caido || this.jugador.ataque) return;
    const contra = this.ahora < this.jugador.contraHasta;
    const comboMult = registrarCombo(this.combo, 'basico', this.ahora);
    if (contra) this.jugador.contraHasta = 0;

    this.jugador.ataque = { t: 0, dur: 0.42, paso: 0, golpeado: false };
    this.jugador.habilidadAnim = 0.4;
    if (this.jugador.anim) this.jugador.anim.reproducir(contra ? 'heavy' : 'slash', { unaVez: true, reiniciar: true, fundido: 0.08, velocidad: 1.3 });
    this.audio.tajo(contra);

    // Reflejo de proyectiles cercanos
    if (this.enemigos.reflejarCerca(this.jugador.pos, 4.2) > 0) {
      this.hud.avisar('✦ ¡Proyectil devuelto!');
    }

    const dir = this.jugador.adelante();
    if (this.stats.aDistancia && !contra) {
      const res = calcularDanoHeroe(this.stats, 1.05, { comboMult });
      this.enemigos.lanzarProyectilHeroe(this.jugador.pos, dir, res.dano, '#66d9ff');
      this.audio.hechizo();
      return;
    }

    this.vfx.arcoTajo(this.jugador.pos.x, this.jugador.pos.y, this.jugador.pos.z, this.jugador.yaw, contra ? 4.8 : 3.6, contra ? '#5fd8ff' : '#ffd27a');
    if (contra) this.audio.contraataque();

    // Daño contra enemigos y cristales de enlace
    const alcance = contra ? 5.6 : 4.2;
    let impacto = false;
    for (const e of this.enemigos.vivos()) {
      const d = Math.hypot(e.pos.x - this.jugador.pos.x, e.pos.z - this.jugador.pos.z);
      if (d <= alcance + (e.esJefe ? 1.8 : 0)) {
        const res = calcularDanoHeroe(this.stats, 1.0, { comboMult, contraataque: contra });
        this.enemigos.golpear(e, res.dano, contra ? 'contra' : 'espada', this.jugador.pos, contra ? 1.4 : 0);
        impacto = true;
      }
    }
    this._golpearCristalesEnlace(alcance, 22);
    if (impacto) {
      this.audio.impacto(contra);
      this.hitStop = contra ? 0.08 : 0.03;
      this.cam.sacudir(contra ? 0.55 : 0.18);
    }
  }

  _golpearCristalesEnlace(alcance, dano) {
    for (const c of this.mundoVal.cristalesEnlace) {
      if (c.roto) continue;
      if (Math.hypot(c.x - this.jugador.pos.x, c.z - this.jugador.pos.z) <= alcance + 1.5) {
        c.vida -= dano;
        this.vfx.chispas(new THREE.Vector3(c.x, c.y, c.z), '#ff8866', 14);
        if (c.vida <= 0) {
          c.roto = true;
          c.mesh.visible = false;
          this.vfx.onda(c.x, c.z, 5.5, '#ffaa44', 0.5);
          const quedan = this.mundoVal.cristalesEnlace.filter(x => !x.roto).length;
          this.hud.avisar(quedan > 0 ? `Cristal destruido (quedan ${quedan})` : '¡ESCUDO ROTO! ¡Ataca a Kroth!');
          if (quedan === 0 && this.enemigos.jefe) {
            this.enemigos.jefe.invulnerable = false;
            if (this.enemigos.jefe.escudo) this.enemigos.jefe.escudo.visible = false;
          }
        }
      }
    }
  }

  usarHabilidad(tecla) {
    if (this.estado !== 'juego' || !this.partida || this.jugador.caido) return;
    const hId = this.partida.barra[tecla];
    const h = HABILIDADES[hId];
    if (!h || this.partida.nivel < h.nivelReq) return;
    if ((this.cds[hId] || 0) > 0) return;
    if (this.partida.mana < h.mana) { this.hud.avisar('Maná insuficiente'); return; }

    this.partida.mana -= h.mana;
    this.cds[hId] = h.cd;
    const comboMult = registrarCombo(this.combo, hId, this.ahora);
    const contra = this.ahora < this.jugador.contraHasta;
    if (contra) this.jugador.contraHasta = 0;

    this.jugador.habilidadAnim = 0.55;
    if (this.jugador.anim) this.jugador.anim.reproducir(h.anim, { unaVez: true, reiniciar: true, fundido: 0.08, velocidad: 1.25 });
    const nivelHab = this.partida.habNiveles[hId] || 1;
    const res = calcularDanoHeroe(this.stats, h.mult, { comboMult, contraataque: contra, esHabilidad: true, nivelHab });

    if (h.tipo === 'proyectil') {
      this.enemigos.lanzarProyectilHeroe(this.jugador.pos, this.jugador.adelante(), res.dano, h.color);
      this.audio.hechizo();
      return;
    }

    if (h.tipo === 'embestida') {
      const f = this.jugador.adelante();
      this.jugador.pos.addScaledVector(f, 4.2);
      this.vfx.onda(this.jugador.pos.x, this.jugador.pos.z, 4.2, h.color, 0.45);
    } else if (h.tipo === 'area') {
      this.vfx.onda(this.jugador.pos.x, this.jugador.pos.z, h.rango, h.color, 0.55);
      if (h.id === 'sentencia_abismo') this.vfx.pilar(this.jugador.pos.x, this.jugador.pos.z, 3.0, 26, h.color, 1.0);
    } else {
      this.vfx.arcoTajo(this.jugador.pos.x, this.jugador.pos.y, this.jugador.pos.z, this.jugador.yaw, h.rango, h.color, 0.3);
    }

    this.audio.tajo(true);
    this.audio.hechizo();
    this.cam.sacudir(h.tipo === 'area' ? 0.5 : 0.25);

    for (const e of this.enemigos.vivos()) {
      const d = Math.hypot(e.pos.x - this.jugador.pos.x, e.pos.z - this.jugador.pos.z);
      if (d <= h.rango + (e.esJefe ? 1.8 : 0)) {
        this.enemigos.golpear(e, res.dano, contra ? 'contra' : 'lanza', this.jugador.pos, h.aturde || 0);
      }
    }
    this._golpearCristalesEnlace(h.rango, Math.round(res.dano * 0.8));
  }

  _recibirGolpe(dano, enemigo, esPesado) {
    if (!this.jugador || this.jugador.caido || this.jugador.dash > 0) return { parryPerfecto: false };
    const parryVentana = this.jugador.defendiendo && (this.ahora - this.jugador.tDefensaIni) < 0.85;
    const parryPerfecto = !!(esPesado && parryVentana);
    const res = calcularDanoRecibido(this.stats, dano, { defendiendo: this.jugador.defendiendo, parryPerfecto });

    if (parryPerfecto) {
      this.jugador.contraHasta = this.ahora + 4.0;
      this.audio.parada();
      this.vfx.onda(this.jugador.pos.x, this.jugador.pos.z, 4.8, '#ffe066', 0.5);
      this.hud.avisar('⚡ ¡PARADA PERFECTA! ¡CONTRAATACA!');
      this.cam.sacudir(0.4);
      const pr = this._proyectar(this.jugador.pos.x, this.jugador.pos.y + 2.3, this.jugador.pos.z);
      if (pr) this.hud.numeroDano(pr.x, pr.y, '¡PARRY!', 'contra');
      return { parryPerfecto: true };
    }

    this.partida.vida = Math.max(0, this.partida.vida - res.dano);
    this.audio.dano();
    this.cam.sacudir(res.bloqueado ? 0.14 : 0.35);
    const pr = this._proyectar(this.jugador.pos.x, this.jugador.pos.y + 2.1, this.jugador.pos.z);
    if (pr) this.hud.numeroDano(pr.x, pr.y, res.bloqueado ? `-${res.dano} 🛡` : `-${res.dano}`, 'dano');

    if (this.partida.vida <= 0) {
      const perd = aplicarMuerte(this.partida);
      this.jugador.caido = true;
      this.hud.avisar(`Has caído (-${perd} XP). Reapareces en la hoguera…`);
      setTimeout(() => {
        if (!this.partida) return;
        const h = this.mundoVal.hoguera || this.mundoVal.poi('inicio') || { x: 0, z: 162 };
        this.jugador.colocar(h.x, h.z, Math.PI);
        this.recalcularStats();
        guardarRanura(this.ranura, this.partida);
      }, 2200);
    }
    return { parryPerfecto: false };
  }

  intentarInteractuar() {
    if (this.estado !== 'juego' || !this.mundoVal) return;
    const it = this.mundoVal.interaccionCercana(this.jugador.pos);
    if (!it) return;
    if (it.tipo === 'npc') {
      this._procesarHistoria({ tipo: 'hablar', npc: it.obj.id });
      if (it.obj.rol === 'herrero') this._abrirModal('forja', 'refinar');
      else if (it.obj.rol === 'mercader') this._abrirModal('forja', 'tienda');
      else this._abrirModal('cronica');
    } else if (it.tipo === 'portal') {
      if (!this.partida.regionesDesbloqueadas.includes(it.obj.destino)) {
        this.hud.avisar('Derrota al jefe regional para desbloquear este portal');
      } else {
        this.viajarARegion(it.obj.destino);
      }
    } else if (it.tipo === 'hoguera') {
      descansar(this.partida);
      guardarRanura(this.ranura, this.partida);
      this.audio.pocion();
      this.vfx.onda(it.obj.x, it.obj.z, 3.8, '#ffbb55', 0.6);
      this.hud.avisar('🔥 Vida y maná restaurados · Partida guardada');
    } else if (it.tipo === 'cofre') {
      it.obj.abierto = true;
      it.obj.aura.material.opacity = 0;
      this.partida.cofresAbiertos.push(it.obj.id);
      const b = generarBotin(this.region.nivelMax, true, false);
      this.partida.oro += 50 + this.region.orden * 30;
      this.partida.materiales.piedrasForja += 2;
      this.partida.inventario.push(b.pieza);
      if (b.gema) this.partida.gemas.push(b.gema);
      this.audio.nivel();
      this.hud.avisar(`🎁 Cofre abierto: ${b.pieza.nombre} + oro`);
      guardarRanura(this.ranura, this.partida);
    } else if (it.tipo === 'grieta') {
      this.abrirGrieta();
    }
  }

  alternarAuto() {
    this.autoCaza = !this.autoCaza;
    this.hud.avisar(this.autoCaza ? '🤖 Caza automática ACTIVADA' : 'Caza automática detenida');
  }

  alternarMute() {
    this.audio.setSilencio(!this.audio.silencio);
  }

  _accionBarra(slot) {
    if (slot === 'atk') this.atacarBasico();
    else if (slot === 'def') { this._setDefensa(!this.jugador.defendiendo); }
    else if (slot.startsWith('hab:')) this.usarHabilidad(slot.slice(4));
    else if (slot === 'hp') this._beberVida();
    else if (slot === 'mp') this._beberMana();
    else if (slot === 'auto') this.alternarAuto();
  }

  _accionTactil(acc) {
    if (acc === 'golpe') this.atacarBasico();
    else if (acc === 'esquiva') this.jugador.iniciarEsquiva(this.jugador.adelante());
    else if (acc === 'saltar') this.teclas.add('Space_once');
    else if (acc === 'usar') this.intentarInteractuar();
  }

  _beberVida() {
    const c = usarPocionVida(this.partida);
    if (c > 0) {
      this.audio.pocion();
      const pr = this._proyectar(this.jugador.pos.x, this.jugador.pos.y + 2, this.jugador.pos.z);
      if (pr) this.hud.numeroDano(pr.x, pr.y, `+${c}`, 'cura');
    }
  }

  _beberMana() {
    const c = usarPocionMana(this.partida);
    if (c > 0) {
      this.audio.pocion();
      const pr = this._proyectar(this.jugador.pos.x, this.jugador.pos.y + 2, this.jugador.pos.z);
      if (pr) this.hud.numeroDano(pr.x, pr.y, `+${c} MP`, 'contra');
    }
  }

  _abrirModal(tipo, tab = null, habId = null) {
    if (!this.partida && tipo !== 'pausa') return;
    if (this.estado === 'cinematica') return;
    if (this.hud.modalAbierto === tipo && !tab && !habId) { this.hud.cerrarModal(); return; }
    this.estado = 'pausa';
    if (tipo === 'personaje') {
      this.hud.abrirPersonaje(this.partida, {
        gastarAttr: a => { if (gastarPuntoAtributo(this.partida, a)) this.recalcularStats(); },
        mejorarHab: h => mejorarHabilidad(this.partida, h),
        asignarHab: (t, h) => asignarHabilidadBarra(this.partida, t, h),
        equipar: id => { equiparObjeto(this.partida, id); this.recalcularStats(); },
        vender: id => { const r = venderObjeto(this.partida, id); if (r.ok) this.hud.avisar(`+${r.oro} oro`); },
        probarHab: id => this.probarHabilidad(id),
        verPrologo: () => this.verPrologo()
      }, tab || 'atributos', habId);
    } else if (tipo === 'forja') {
      this.hud.abrirForja(this.partida, {
        refinar: (ranura, usarAm) => {
          const r = intentarRefinar(this.partida, ranura, { usarAmuleto: usarAm });
          if (!r.ok) { this.hud.avisar(r.motivo); return; }
          this.audio.forja(r.exito);
          if (r.exito) {
            this.hud.avisar(`⚒ ¡ÉXITO! ${r.pieza.nombre} ahora es +${r.nivel}`);
            this.recalcularStats();
            this._procesarHistoria({ tipo: 'forja' });
          } else {
            this.hud.avisar(r.bajo ? `Falló — bajó a +${r.nivel}` : r.protegido ? 'Falló — Amuleto protegió el nivel' : 'Falló — nivel conservado');
          }
          guardarRanura(this.ranura, this.partida);
        },
        engastar: (ranura, gId) => {
          const r = engastarGema(this.partida, ranura, gId);
          this.hud.avisar(r.ok ? '💎 Gema engastada' : r.motivo);
          if (r.ok) { this.recalcularStats(); this._procesarHistoria({ tipo: 'forja' }); }
        },
        quitarGema: (ranura, i) => {
          const r = quitarGema(this.partida, ranura, i);
          if (r.ok) this.recalcularStats();
        },
        fusionar: (t, g) => {
          const r = fusionarGemas(this.partida, t, g);
          this.hud.avisar(r.ok ? '✨ ¡Gemas fusionadas!' : r.motivo);
          if (r.ok) this.audio.forja(true);
        },
        forjarAlas: () => {
          const r = forjarAlas(this.partida);
          this.hud.avisar(r.ok ? `🪽 ¡Has forjado ${r.alas.nombre}!` : r.motivo);
          if (r.ok) { this.audio.nivel(); this.recalcularStats(); this.vfx.pilar(this.jugador.pos.x, this.jugador.pos.z, 2.2, 22, r.alas.color, 1.3); }
        },
        comprar: id => {
          const r = comprarTienda(this.partida, id);
          this.hud.avisar(r.ok ? `Comprado: ${r.item.nombre}` : r.motivo);
        },
        venderSobrantes: () => {
          const r = venderSobrantes(this.partida);
          this.hud.avisar(`Vendidos ${r.cantidad} objetos (+${r.oro} oro)`);
        }
      }, tab || 'refinar');
    } else if (tipo === 'cronica') {
      this.hud.abrirCronica(this.partida, {
        reclamarDiario: () => {
          const r = reclamarCofreDiario(this.partida);
          this.hud.avisar(r.ok ? `🎁 Cofre día ${r.racha}: +${r.oro} oro, +${r.fragmentos} frag.` : r.motivo);
          if (r.ok) this.audio.nivel();
        },
        reclamarContrato: rid => {
          const r = reclamarContrato(this.partida, rid);
          this.hud.avisar(r.ok ? `Contrato cobrado: +${r.oro} oro` : r.motivo);
          if (r.ok) this._sumarXP(r.xp);
        },
        verPrologo: () => this.verPrologo(),
        verEscena: idx => this.verEscenaCapitulo(idx)
      });
    } else if (tipo === 'mapa') {
      this.hud.abrirMapa(this.partida, { viajar: id => this.viajarARegion(id) });
    } else if (tipo === 'pausa') {
      this.hud.abrirPausa(this.calPref, {
        blueprintActual: this.region.blueprint,
        guardar: () => { guardarRanura(this.ranura, this.partida); this.hud.avisar('💾 Partida guardada'); },
        exportar: () => {
          const blob = new Blob([serializarPartida(this.partida)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = `${this.partida.nombre.replace(/\s+/g, '_')}.valdris.json`; a.click();
        },
        cambiarCalidad: pref => {
          const prev = this.nivelCalidad;
          this.calPref = pref;
          guardarPreferencia(pref);
          const nuevo = resolverCalidad(pref, esTactil());
          if (requiereRecarga(prev, nuevo)) {
            guardarRanura(this.ranura, this.partida);
            location.reload();
          } else {
            this.nivelCalidad = nuevo;
            aplicarCalidad(this.mundo.escena, nuevo);
            this.hud.avisar(`Calidad: ${nuevo}`);
          }
        },
        salir: () => {
          guardarRanura(this.ranura, this.partida);
          this.hud.cerrarModal();
          this._mostrarMenuTitulo();
        }
      });
    }
  }

  _enlazarEntrada() {
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      const k = e.code;
      this.teclas.add(k);
      if (this.estado === 'cinematica') return;
      if (this.estado === 'pausa' && k === 'Escape') { this.hud.cerrarModal(); return; }
      if (this.estado !== 'juego') return;

      if (k === 'KeyP') this._abrirModal('personaje');
      else if (k === 'KeyH') this._abrirModal('personaje', 'habilidades');
      else if (k === 'KeyG') this._abrirModal('forja');
      else if (k === 'KeyC') this._abrirModal('cronica');
      else if (k === 'KeyM') this._abrirModal('mapa');
      else if (k === 'Escape') this._abrirModal('pausa');
      else if (k === 'KeyK') this.alternarAuto();
      else if (k === 'KeyJ') this.atacarBasico();
      else if (k === 'KeyF') { this.cam.primera = !this.cam.primera; }
      else if (k === 'Digit1') this._beberVida();
      else if (k === 'Digit2') this._beberMana();
      else if (k === 'KeyE') {
        const inter = this.mundoVal && this.mundoVal.interaccionCercana(this.jugador.pos);
        if (inter) this.intentarInteractuar(); else this.usarHabilidad('e');
      } else if (k === 'KeyQ') this.usarHabilidad('q');
      else if (k === 'KeyZ') this.usarHabilidad('z');
      else if (k === 'KeyV') this.usarHabilidad('v');
      else if (k === 'AltLeft' || k === 'AltRight') { e.preventDefault(); this.jugador.iniciarEsquiva(this.jugador.adelante()); }
      else if (k === 'Space') { this.teclas.add('Space_once'); }
      else if (k === 'Tab') {
        e.preventDefault();
        this.fijado = this.fijado ? null : this.enemigos.masCercano(this.jugador.pos, 32);
      }
    });
    window.addEventListener('keyup', e => this.teclas.delete(e.code));

    this.renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
    this.renderer.domElement.addEventListener('mousedown', e => {
      if (this.estado !== 'juego') return;
      this.audio.iniciar();
      if (e.button === 0) {
        this._arrastrandoCam = true;
        this._inicioRaton = { x: e.clientX, y: e.clientY };
        this._ultRaton = { x: e.clientX, y: e.clientY };
      } else if (e.button === 2) {
        this._setDefensa(true);
      }
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 0) {
        if (this._arrastrandoCam && this._inicioRaton) {
          const dist = Math.hypot(e.clientX - this._inicioRaton.x, e.clientY - this._inicioRaton.y);
          if (dist < 6 && this.estado === 'juego') this.atacarBasico();
        }
        this._arrastrandoCam = false;
        this._inicioRaton = null;
      }
      if (e.button === 2) this._setDefensa(false);
    });
    window.addEventListener('mousemove', e => {
      if (this.estado !== 'juego' || !this._arrastrandoCam) return;
      this.cam.girar(e.clientX - this._ultRaton.x, e.clientY - this._ultRaton.y);
      this._ultRaton = { x: e.clientX, y: e.clientY };
    });
    this.renderer.domElement.addEventListener('wheel', e => {
      if (this.estado === 'juego') this.cam.zoom(e.deltaY);
    }, { passive: true });
  }

  _proyectar(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camara);
    if (v.z > 1) return null;
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
  }

  actualizar(dt) {
    this.ahora += dt;
    this.vfx.actualizar(dt);

    if (this.estado === 'titulo') {
      this.tTitulo += dt * 0.14;
      const cx = Math.sin(this.tTitulo) * 58;
      const cz = 128 + Math.cos(this.tTitulo) * 48;
      this.camara.position.set(cx, this.alturaEn(cx, cz) + 22, cz);
      this.camara.lookAt(0, this.alturaEn(0, 128) + 4, 128);
      if (this.jugador && this.jugador.anim) this.jugador.anim.actualizar(dt);
      if (this.mundoVal) this.mundoVal.actualizar(dt, false);
      return;
    }

    if (this.estado === 'cinematica' || this.estado !== 'juego' || !this.partida) return;

    if (this.hitStop > 0) { this.hitStop -= dt; return; }

    this.partida.tiempoSeg += dt;
    this.tGuardado += dt;
    if (this.tGuardado > 20) { this.tGuardado = 0; guardarRanura(this.ranura, this.partida); }

    // Cooldowns y regeneración
    for (const k of Object.keys(this.cds)) this.cds[k] = Math.max(0, this.cds[k] - dt);
    if (!this.jugador.caido) {
      this.partida.mana = Math.min(this.stats.manaMax, this.partida.mana + 2.8 * dt);
      this.partida.vida = Math.min(this.stats.vidaMax, this.partida.vida + 0.8 * dt);
    }

    if (this.jugador.ataque) {
      this.jugador.ataque.t += dt;
      if (this.jugador.ataque.t >= this.jugador.ataque.dur) this.jugador.ataque = null;
    }

    // Entrada manual o Caza Automática
    let ix = 0, iy = 0, correr = this.teclas.has('ShiftLeft') || this.teclas.has('ShiftRight');
    let saltar = this.teclas.has('Space_once');
    this.teclas.delete('Space_once');

    if (this.teclas.has('KeyW') || this.teclas.has('ArrowUp')) iy += 1;
    if (this.teclas.has('KeyS') || this.teclas.has('ArrowDown')) iy -= 1;
    if (this.teclas.has('KeyA') || this.teclas.has('ArrowLeft')) ix -= 1;
    if (this.teclas.has('KeyD') || this.teclas.has('ArrowRight')) ix += 1;
    if (this.tactil.activo && this.tactil.mag > 0.08) { ix = this.tactil.x; iy = this.tactil.y; correr = this.tactil.correr; }

    let mx = 0, mz = 0, mag = 0, yawForzado = null;
    if (ix !== 0 || iy !== 0) {
      if (this.autoCaza) this.autoCaza = false;
      const len = Math.hypot(ix, iy);
      const sx = ix / len, sy = iy / len;
      const fwdX = -Math.sin(this.cam.yaw), fwdZ = -Math.cos(this.cam.yaw);
      const rgtX = Math.cos(this.cam.yaw), rgtZ = -Math.sin(this.cam.yaw);
      mx = fwdX * sy + rgtX * sx;
      mz = fwdZ * sy + rgtZ * sx;
      mag = Math.min(1, len);
    } else if (this.autoCaza && !this.jugador.caido) {
      if (this.partida.vida / this.stats.vidaMax < 0.35) this._beberVida();
      if (this.partida.mana / this.stats.manaMax < 0.25) this._beberMana();
      const obj = this.enemigos.masCercano(this.jugador.pos, 180);
      if (obj) {
        const dx = obj.pos.x - this.jugador.pos.x, dz = obj.pos.z - this.jugador.pos.z;
        const d = Math.hypot(dx, dz) || 1;
        yawForzado = Math.atan2(dx, dz);
        if (this.enemigos.alertaActiva && this.enemigos.alertaActiva.frac > 0.55) {
          this._setDefensa(true);
        } else {
          this._setDefensa(false);
          const distAtk = this.stats.aDistancia ? 12 : (obj.esJefe ? 4.4 : 2.9);
          if (d > distAtk) { mx = dx / d; mz = dz / d; mag = 1; correr = d > 10; }
          else {
            const listaK = TECLAS_HABILIDADES.find(t => {
              const h = HABILIDADES[this.partida.barra[t]];
              return h && this.partida.nivel >= h.nivelReq && (this.cds[h.id] || 0) <= 0 && this.partida.mana >= h.mana;
            });
            if (listaK) this.usarHabilidad(listaK); else this.atacarBasico();
          }
        }
      }
    }

    this.jugador.actualizar(dt, { mx, mz, mag, correr, saltar, yawForzado }, this.stats, this.ahora, this.vfx);
    this.enemigos.actualizar(dt, this.jugador.pos, this.camara, {
      alRecibirGolpe: (d, e, pes) => this._recibirGolpe(d, e, pes)
    });
    this.mundoVal.actualizar(dt, this.grieta.activa);

    // Grieta periódica automática cada 120 s (además de poder abrirse en el altar con E)
    if (!this.grieta.activa) {
      this.grieta.proxEn -= dt;
      if (this.grieta.proxEn <= 0) this.abrirGrieta();
    }

    if (this.fijado && this.fijado.muerto) this.fijado = null;
    this.cam.actualizar(dt, this.jugador.pos, this.fijado ? this.fijado.pos : null);

    // Actualizar HUD
    const inter = this.mundoVal.interaccionCercana(this.jugador.pos);
    this.hud.actualizar(this.partida, this.stats, {
      estamina: this.jugador.estamina,
      autoCaza: this.autoCaza,
      silencio: this.audio.silencio,
      defendiendo: this.jugador.defendiendo,
      contraListo: this.ahora < this.jugador.contraHasta,
      comboRacha: this.ahora <= this.combo.venceEn ? this.combo.racha : 0,
      comboMult: this.combo.mult,
      cds: this.cds,
      jefe: this.enemigos.jefe,
      alerta: this.enemigos.alertaActiva,
      grietaActiva: this.grieta.activa,
      grietaOleada: this.grieta.oleada,
      prompt: inter ? inter.texto : null
    });

    // Brújula y minimapa cada ~0.08s
    this.tMini += dt;
    if (this.tMini > 0.08) {
      this.tMini = 0;
      const rumbo = ((180 - (this.cam.yaw * 180) / Math.PI) % 360 + 360) % 360;
      const marcas = [];
      const addM = (id, x, z, icono) => {
        const dx = x - this.jugador.pos.x, dz = z - this.jugador.pos.z;
        marcas.push({ id, icono, dist: Math.hypot(dx, dz), rumbo: ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360 });
      };
      for (const p of this.mundoVal.portales) addM('p_' + p.dir, p.x, p.z, '🌀');
      if (this.mundoVal.altarGrieta) addM('grieta', this.mundoVal.altarGrieta.x, this.mundoVal.altarGrieta.z, '⚡');
      if (this.enemigos.jefe && !this.enemigos.jefe.muerto) addM('jefe', this.enemigos.jefe.pos.x, this.enemigos.jefe.pos.z, '💀');
      this.hud.brujula(rumbo, marcas);
      this.hud.dibujarMinimapa(this.region, this.mundo.esc, this.jugador.pos, this.jugador.yaw, this.enemigos.lista, this.mundoVal);
    }
  }
}
