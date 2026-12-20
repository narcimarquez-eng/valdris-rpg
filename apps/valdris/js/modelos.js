// Valdris: Crónicas del Abismo — Cargador y caché de modelos .glb (salon-3d-mejoras + héroes comprimidos).
// Usa las animaciones EXACTAS verificadas en las cabeceras de cada GLB y carga perezosa por región.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { REGION_POR_ID, BESTIARIO } from './datos.js';

const BASE = new URL('../modelos/', import.meta.url).href;

// Definición exacta de cada modelo en apps/valdris/modelos/
export const MODELOS = {
  // Héroes jugables
  paladin_real: {
    url: BASE + 'paladin_real.glb', altura: 1.96, centrarCadera: true,
    clips: {
      idle: ['armadura_idle', 'Idle'], walk: ['armadura_walk', 'Walk'], run: ['armadura_run', 'Walk'],
      jump: ['armadura_jump'], dodge: ['armadura_dodge'],
      slash: ['armadura_normal_slash', 'armadura_sword_double_cross', 'Attack'],
      heavy: ['armadura_normal_heavy', 'armadura_overhead_cleave', 'Attack'],
      attack: ['armadura_normal_combo', 'Attack'],
      spin: ['armadura_spin_slash', 'WhirlwindSpin'],
      whirlwind: ['armadura_whirlwind', 'WhirlwindSpin'],
      thrust: ['armadura_thrust_lunge', 'armadura_sword_thunder_thrust', 'Attack'],
      slam: ['armadura_ultimate_slam', 'StunCombo'],
      nova: ['armadura_ultimate_nova', 'armadura_arcane_tempest'],
      cast: ['ElementalShot', 'armadura_arcane_tempest'],
      hit: ['armadura_hit', 'Hit'], death: ['Death'], victory: ['armadura_victory']
    }
  },
  get caballero() { return this.paladin_real; },
  soldado: {
    url: BASE + 'soldado.glb', altura: 1.88, centrarCadera: true,
    clips: { idle: ['Idle'], walk: ['Walk'], run: ['run', 'Walk'], jump: ['jump'], dodge: ['dodge'],
      slash: ['normal_slash', 'Attack'], heavy: ['normal_heavy', 'Attack'], attack: ['Attack', 'normal_slash'],
      cast: ['ElementalShot'], nova: ['arcane_tempest'], hit: ['Hit'], death: ['Death'], victory: ['victory'] }
  },
  elfo_mago: {
    url: BASE + 'elfo_mago.glb', altura: 1.88, centrarCadera: true,
    clips: { idle: ['Idle'], walk: ['Walk'], run: ['run', 'Walk'], jump: ['jump'], dodge: ['dodge'],
      slash: ['normal_slash', 'ElementalShot'], heavy: ['ElementalShot', 'normal_heavy'], attack: ['ElementalShot', 'Attack'],
      cast: ['ElementalShot'], nova: ['arcane_tempest'], hit: ['Hit'], death: ['Death'], victory: ['victory'] }
  },
  guerrero_leon: {
    url: BASE + 'guerrero_leon.glb', altura: 2.08, centrarCadera: true,
    clips: {
      idle: ['armadura_idle', 'Idle'], walk: ['armadura_walk', 'Walk'], run: ['armadura_run', 'Walk'],
      jump: ['armadura_jump'], dodge: ['armadura_dodge'],
      slash: ['armadura_normal_slash', 'armadura_sword_double_cross', 'Attack'],
      heavy: ['armadura_normal_heavy', 'armadura_overhead_cleave', 'Attack'],
      attack: ['armadura_normal_combo', 'Attack'],
      spin: ['armadura_spin_slash', 'WhirlwindSpin'],
      whirlwind: ['armadura_whirlwind', 'WhirlwindSpin'],
      thrust: ['armadura_thrust_lunge', 'armadura_sword_thunder_thrust', 'Attack'],
      slam: ['armadura_ultimate_slam', 'StunCombo'],
      nova: ['armadura_ultimate_nova', 'armadura_arcane_tempest'],
      cast: ['ElementalShot', 'armadura_arcane_tempest'],
      hit: ['armadura_hit', 'Hit'], death: ['Death'], victory: ['armadura_victory']
    }
  },
  // Enemigos cuadrúpedos (30 huesos) + dragón (40 huesos)
  lobo: { url: BASE + 'lobo.glb', altura: 1.25, cuadrupedo: true, golpe: 0.65, clips: quadClips() },
  lobo_rojizo: { url: BASE + 'lobo_rojizo.glb', altura: 1.32, cuadrupedo: true, golpe: 0.65, clips: quadClips() },
  carnero: { url: BASE + 'carnero.glb', altura: 2.35, cuadrupedo: true, golpe: 0.58, clips: quadClips() },
  tiburon_patas: { url: BASE + 'tiburon_patas.glb', altura: 1.6, cuadrupedo: true, golpe: 0.62, clips: quadClips() },
  oso: { url: BASE + 'oso.glb', altura: 2.9, cuadrupedo: true, golpe: 0.58, clips: quadClips() },
  lobo_acorazado: { url: BASE + 'lobo_acorazado.glb', altura: 1.55, cuadrupedo: true, golpe: 0.65, clips: quadClips() },
  ciervo_felino: { url: BASE + 'ciervo_felino.glb', altura: 1.95, cuadrupedo: true, golpe: 0.65, clips: quadClips() },
  tortuga_rino: { url: BASE + 'tortuga_rino.glb', altura: 3.1, cuadrupedo: true, golpe: 0.55, clips: quadClips() },
  dragon: {
    url: BASE + 'dragon.glb', altura: 6.2, cuadrupedo: true, golpe: 0.55,
    clips: {
      idle: ['Idle', 'Flap'], walk: ['Walk', 'Trot'], run: ['Run', 'Glide'],
      attack: ['Attack', 'Bite', 'Pounce'], heavy: ['Pounce', 'Attack'], cast: ['Flap', 'Attack'],
      hit: ['Hit'], death: ['Death']
    }
  },
  // Enemigos humanoides (19–21 huesos)
  orco_hacha: { url: BASE + 'orco_hacha.glb', altura: 2.35, golpe: 0.55, clips: humClips('Attack') },
  orco_arquero: { url: BASE + 'orco_arquero.glb', altura: 2.2, golpe: 0.49, clips: humClips('ElementalShot') },
  orco_chaman: { url: BASE + 'orco_chaman.glb', altura: 2.25, golpe: 0.49, clips: humClips('ElementalShot') },
  esqueleto_guerrero: { url: BASE + 'esqueleto_guerrero.glb', altura: 2.25, golpe: 0.55, clips: humClips('Attack') },
  arquero_esqueleto: { url: BASE + 'arquero_esqueleto.glb', altura: 2.15, golpe: 0.49, clips: humClips('ElementalShot') },
  titan: { url: BASE + 'titan.glb', altura: 4.9, golpe: 0.52, clips: humClips('StunCombo') },
  // NPCs y puestos estáticos (anims: 0)
  npc_herrero: { url: BASE + 'npc_herrero.glb', altura: 1.85, estatico: true, clips: {} },
  npc_oraculo: { url: BASE + 'npc_oraculo.glb', altura: 1.82, estatico: true, clips: {} },
  npc_mercader: { url: BASE + 'npc_mercader.glb', altura: 1.75, estatico: true, clips: {} },
  puesto_armas: { url: BASE + 'puesto_armas.glb', altura: 2.8, estatico: true, clips: {} },
  puesto_armaduras: { url: BASE + 'puesto_armaduras.glb', altura: 2.8, estatico: true, clips: {} },
  puesto_libros: { url: BASE + 'puesto_libros.glb', altura: 2.6, estatico: true, clips: {} }
};

function humClips(ataquePrincipal) {
  return {
    idle: ['Idle'], walk: ['Walk'], run: ['Walk'],
    attack: [ataquePrincipal, 'Attack'], heavy: ['StunCombo', 'WhirlwindSpin', 'Attack'],
    cast: ['ElementalShot', 'Attack'], hit: ['Hit'], death: ['Death']
  };
}

function quadClips() {
  return {
    idle: ['Idle'], walk: ['Walk', 'Trot'], run: ['Run', 'Trot', 'Walk'],
    attack: ['Attack', 'Bite', 'Pounce'], heavy: ['Pounce', 'Attack'],
    cast: ['Attack', 'Bite'], hit: ['Hit'], death: ['Death']
  };
}

const cache = new Map();
const enCurso = new Map();
let loader = null;

function obtenerLoader() {
  if (!loader) loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return loader;
}

export async function cargarModelo(clave) {
  if (!MODELOS[clave]) return null;
  if (cache.has(clave)) return cache.get(clave);
  if (enCurso.has(clave)) return enCurso.get(clave);

  const def = MODELOS[clave];
  const prom = obtenerLoader().loadAsync(def.url).then(g => {
    g.scene.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(g.scene);
    const alto = Math.max(0.01, caja.max.y - caja.min.y);
    g.scene.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (!def.estatico) o.frustumCulled = false;
        if (o.material && o.material.map) o.material.map.anisotropy = 4;
      }
    });
    const clips = {};
    for (const c of g.animations || []) clips[c.name] = c;
    const centro = { x: 0, z: 0 };
    if (def.centrarCadera) {
      const cadera = g.scene.getObjectByName('Hips');
      if (cadera) {
        const v = cadera.getWorldPosition(new THREE.Vector3());
        centro.x = v.x;
        centro.z = v.z;
      }
    }
    const res = { clave, scene: g.scene, clips, escala: def.altura / alto, def, ySuelo: -caja.min.y, centro };
    cache.set(clave, res);
    enCurso.delete(clave);
    return res;
  }).catch(err => {
    console.warn('[Valdris] No se pudo cargar modelo', clave, def.url, err);
    enCurso.delete(clave);
    return null;
  });
  enCurso.set(clave, prom);
  return prom;
}

export async function cargarModelosRegion(regionId, modeloHeroe, alProgreso) {
  const reg = REGION_POR_ID[regionId];
  const claves = new Set();
  if (modeloHeroe && MODELOS[modeloHeroe]) claves.add(modeloHeroe);
  if (reg) {
    for (const s of reg.spawns || []) {
      const b = BESTIARIO[s.tipo];
      if (b && MODELOS[b.modelo]) claves.add(b.modelo);
    }
    if (reg.jefe && BESTIARIO[reg.jefe.tipo]) claves.add(BESTIARIO[reg.jefe.tipo].modelo);
    for (const g of reg.grietaPool || []) if (BESTIARIO[g]) claves.add(BESTIARIO[g].modelo);
    if (reg.grietaJefe && BESTIARIO[reg.grietaJefe]) claves.add(BESTIARIO[reg.grietaJefe].modelo);
    for (const n of reg.npcs || []) {
      if (n.modelo && MODELOS[n.modelo]) claves.add(n.modelo);
      if (n.puesto && MODELOS[n.puesto]) claves.add(n.puesto);
    }
  }
  const lista = [...claves];
  let hechos = 0;
  await Promise.all(lista.map(async k => {
    await cargarModelo(k);
    hechos++;
    if (alProgreso) alProgreso(hechos / Math.max(1, lista.length), k);
  }));
  const out = {};
  for (const [k, v] of cache) out[k] = v;
  return out;
}

export function obtenerModeloCache(clave) {
  return cache.get(clave) || null;
}

export class ModeloAnimado {
  constructor(datos) {
    this.datos = datos;
    this.def = datos.def;
    this.clips = datos.clips || {};
    this.raiz = new THREE.Group();
    this.obj = datos.def.estatico ? datos.scene.clone(true) : SkeletonUtils.clone(datos.scene);
    this.obj.scale.setScalar(datos.escala);
    this.obj.position.set(
      -(datos.centro ? datos.centro.x : 0) * datos.escala,
      datos.ySuelo * datos.escala,
      -(datos.centro ? datos.centro.z : 0) * datos.escala
    );
    this.raiz.add(this.obj);
    this.huesos = {};
    this.obj.traverse(o => { if (o.isBone) this.huesos[o.name] = o; });
    this.esAnimado = !datos.def.estatico && Object.keys(this.clips).length > 0;
    this.mixer = this.esAnimado ? new THREE.AnimationMixer(this.obj) : null;
    this.acciones = {};
    this.actual = null;
    this.nombreClip = null;
    this.estadoActual = null;
  }

  resolverClip(aliasOEstado) {
    if (!this.esAnimado) return null;
    if (this.clips[aliasOEstado]) return aliasOEstado;
    const lista = (this.def.clips && this.def.clips[aliasOEstado]) || [];
    for (const c of lista) if (this.clips[c]) return c;
    if (this.clips.Idle) return 'Idle';
    return Object.keys(this.clips)[0] || null;
  }

  reproducir(aliasOEstado, o = {}) {
    if (!this.mixer) return null;
    const nombre = this.resolverClip(aliasOEstado);
    if (!nombre) return null;
    let a = this.acciones[nombre];
    if (!a) {
      a = this.mixer.clipAction(this.clips[nombre]);
      this.acciones[nombre] = a;
    }
    if (this.nombreClip === nombre && !o.reiniciar) {
      if (o.velocidad != null) a.timeScale = o.velocidad;
      this.estadoActual = aliasOEstado;
      return a;
    }
    a.reset();
    a.setLoop(o.unaVez ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = !!o.unaVez;
    a.timeScale = o.velocidad != null ? o.velocidad : 1;
    if (o.desde) a.time = Math.min(a.getClip().duration * 0.9, o.desde);
    a.play();
    const f = o.fundido != null ? o.fundido : 0.16;
    if (this.actual && this.actual !== a) this.actual.crossFadeTo(a, f, false);
    else a.fadeIn(f);
    this.actual = a;
    this.nombreClip = nombre;
    this.estadoActual = aliasOEstado;
    return a;
  }

  duracion(aliasOEstado) {
    const n = this.resolverClip(aliasOEstado);
    return (n && this.clips[n]) ? this.clips[n].duration : 0.8;
  }

  actualizar(dt) {
    if (this.mixer) this.mixer.update(dt);
  }

  destruir() {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer.uncacheRoot(this.obj);
    }
  }
}
