// Valdris: Crónicas del Abismo — Elementos RPG sobre el escenario de Mundos 2.0:
// NPCs y puestos, portales de región, hogueras, cofres del tesoro, Grietas de Kroth y cristales del jefe final.
import * as THREE from 'three';
import { ModeloAnimado } from './modelos.js';

function crearCartel(texto, color = '#ffe08a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(10,12,18,0.72)';
  g.beginPath(); g.roundRect(8, 10, 240, 44, 12); g.fill();
  g.strokeStyle = color; g.lineWidth = 2; g.stroke();
  g.fillStyle = color;
  g.font = 'bold 22px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(texto, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(3.8, 0.95, 1);
  sp.renderOrder = 26;
  return sp;
}

export class MundoValdris {
  constructor({ E, esc, scene, vfx }) {
    this.E = E;
    this.esc = esc;
    this.scene = scene;
    this.vfx = vfx;
    this.grupo = new THREE.Group();
    this.grupo.name = 'valdris-mundo';
    this.scene.add(this.grupo);

    this.npcs = [];
    this.portales = [];
    this.hoguera = null;
    this.cofres = [];
    this.altarGrieta = null;
    this.cristalesEnlace = [];
    this._t = 0;
  }

  setMundo(esc) {
    this.esc = esc;
  }

  alturaEn(x, z) {
    return this.E.alturaEn(this.esc, x, z);
  }

  poi(id) {
    const el = (this.esc.elementos || []).find(e => e.props && e.props._bpId === id);
    if (!el) return null;
    return { x: el.x, z: el.z, y: this.alturaEn(el.x, el.z), el };
  }

  limpiar() {
    for (const n of this.npcs) if (n.anim) n.anim.destruir();
    this.grupo.traverse(o => {
      if (o.userData && o.userData.propio) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      }
    });
    while (this.grupo.children.length) this.grupo.remove(this.grupo.children[0]);
    this.npcs = [];
    this.portales = [];
    this.hoguera = null;
    this.cofres = [];
    this.altarGrieta = null;
    this.cristalesEnlace = [];
  }

  poblar(region, modelos, cofresAbiertos = []) {
    this.limpiar();
    this.region = region;

    // NPCs y Puestos
    for (const def of region.npcs || []) {
      const y = this.alturaEn(def.x, def.z);
      const dm = modelos[def.modelo];
      const g = new THREE.Group();
      let anim = null;
      if (dm) {
        anim = new ModeloAnimado(dm);
        g.add(anim.raiz);
      } else {
        const cap = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.38, 1.0, 4, 8),
          new THREE.MeshStandardMaterial({ color: '#c49a45' })
        );
        cap.position.y = 0.9; cap.userData.propio = true; g.add(cap);
      }
      const ico = def.rol === 'herrero' ? '⚒' : def.rol === 'mercader' ? '🛒' : '✦';
      const cartel = crearCartel(`${ico} ${def.nombre}`, def.rol === 'herrero' ? '#ffbe55' : def.rol === 'mercader' ? '#7fe0a0' : '#7ad8ff');
      cartel.position.y = 2.55;
      cartel.userData.propio = true;
      g.add(cartel);
      g.position.set(def.x, y, def.z);
      g.rotation.y = def.yaw || 0;
      this.grupo.add(g);
      this.npcs.push({ ...def, x: def.x, y, z: def.z, g, anim });

      if (def.puesto && modelos[def.puesto]) {
        const pm = new ModeloAnimado(modelos[def.puesto]);
        const px = def.x + (def.x < 0 ? -3.0 : 3.0), pz = def.z - 1.2;
        pm.raiz.position.set(px, this.alturaEn(px, pz), pz);
        pm.raiz.rotation.y = def.yaw || 0;
        this.grupo.add(pm.raiz);
      }
    }

    // Portales entre regiones
    for (const [dir, pDef] of [['ant', region.portalAnt], ['sig', region.portalSig]]) {
      if (!pDef) continue;
      const p = this.poi(pDef.poi) || { x: 0, z: dir === 'sig' ? -175 : 182, y: this.alturaEn(0, dir === 'sig' ? -175 : 182) };
      const col = dir === 'sig' ? '#5fd8ff' : '#ffbf66';
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.3, 0.14, 10, 32),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(col), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, toneMapped: false })
      );
      ring.position.set(p.x, p.y + 2.6, p.z);
      ring.userData.propio = true;
      const cartel = crearCartel(`🌀 → ${pDef.nombre}`, col);
      cartel.position.set(p.x, p.y + 5.6, p.z);
      cartel.userData.propio = true;
      this.grupo.add(ring, cartel);
      this.portales.push({ dir, destino: pDef.id, nombre: pDef.nombre, x: p.x, y: p.y, z: p.z, ring });
    }

    // Hoguera
    if (region.hoguera) {
      const h = this.poi(region.hoguera);
      if (h) {
        const cartel = crearCartel('🔥 Hoguera (E)', '#ffae55');
        cartel.position.set(h.x, h.y + 2.5, h.z);
        cartel.userData.propio = true;
        this.grupo.add(cartel);
        this.hoguera = h;
      }
    }

    // Cofres
    for (const cid of region.cofres || []) {
      const c = this.poi(cid);
      if (!c) continue;
      const abierto = cofresAbiertos.includes(`${region.id}:${cid}`);
      const aura = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1.3, 20).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe066'), transparent: true, opacity: abierto ? 0 : 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
      );
      aura.position.set(c.x, c.y + 0.18, c.z);
      aura.userData.propio = true;
      this.grupo.add(aura);
      this.cofres.push({ id: `${region.id}:${cid}`, x: c.x, y: c.y, z: c.z, abierto, aura });
    }

    // Altar de Grieta de Kroth
    if (region.altarGrieta) {
      const a = this.poi(region.altarGrieta);
      if (a) {
        const vortice = new THREE.Mesh(
          new THREE.TorusGeometry(2.6, 0.25, 10, 32),
          new THREE.MeshBasicMaterial({ color: new THREE.Color('#b44cff'), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
        );
        vortice.rotation.x = Math.PI / 2;
        vortice.position.set(a.x, a.y + 0.45, a.z);
        vortice.userData.propio = true;
        const haz = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 2.2, 22, 16, 1, true).translate(0, 11, 0),
          new THREE.MeshBasicMaterial({ color: new THREE.Color('#9a3eff'), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
        );
        haz.position.set(a.x, a.y, a.z);
        haz.userData.propio = true;
        const cartel = crearCartel('⚡ Grieta de Kroth (E)', '#d290ff');
        cartel.position.set(a.x, a.y + 5.2, a.z);
        cartel.userData.propio = true;
        this.grupo.add(vortice, haz, cartel);
        this.altarGrieta = { x: a.x, y: a.y, z: a.z, vortice, haz, cartel };
      }
    }
  }

  crearCristalesEnlace(centroX, centroZ) {
    this.quitarCristalesEnlace();
    const angulos = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
    for (let i = 0; i < 3; i++) {
      const x = centroX + Math.cos(angulos[i]) * 18;
      const z = centroZ + Math.sin(angulos[i]) * 18;
      const y = this.alturaEn(x, z);
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.4, 0),
        new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6644'), toneMapped: false })
      );
      m.position.set(x, y + 2.4, z);
      m.userData.propio = true;
      this.grupo.add(m);
      this.cristalesEnlace.push({ mesh: m, x, y: y + 2.4, z, vida: 60, roto: false });
    }
  }

  quitarCristalesEnlace() {
    for (const c of this.cristalesEnlace) {
      this.grupo.remove(c.mesh);
      c.mesh.geometry.dispose();
      c.mesh.material.dispose();
    }
    this.cristalesEnlace = [];
  }

  actualizar(dt, grietaActiva) {
    this._t += dt;
    for (const p of this.portales) {
      p.ring.rotation.z += dt * 0.9;
    }
    for (const c of this.cofres) {
      if (!c.abierto) c.aura.scale.setScalar(1 + 0.14 * Math.sin(this._t * 4));
    }
    if (this.altarGrieta) {
      this.altarGrieta.vortice.rotation.z += dt * (grietaActiva ? 3.2 : 0.7);
      this.altarGrieta.haz.material.opacity = grietaActiva ? 0.42 + 0.14 * Math.sin(this._t * 6) : 0.12;
      this.altarGrieta.haz.material.color.set(grietaActiva ? '#ff3e9e' : '#9a3eff');
    }
    for (const c of this.cristalesEnlace) {
      if (c.roto) continue;
      c.mesh.rotation.y += dt * 2.0;
      c.mesh.position.y = c.y + Math.sin(this._t * 3 + c.x) * 0.35;
    }
  }

  interaccionCercana(pos) {
    for (const n of this.npcs) {
      if (Math.hypot(pos.x - n.x, pos.z - n.z) < 4.2) return { tipo: 'npc', obj: n, texto: `E · Hablar con ${n.nombre}` };
    }
    for (const p of this.portales) {
      if (Math.hypot(pos.x - p.x, pos.z - p.z) < 4.6) return { tipo: 'portal', obj: p, texto: `E · Viajar a ${p.nombre}` };
    }
    if (this.hoguera && Math.hypot(pos.x - this.hoguera.x, pos.z - this.hoguera.z) < 4.2) {
      return { tipo: 'hoguera', obj: this.hoguera, texto: 'E · Descansar y guardar' };
    }
    for (const c of this.cofres) {
      if (!c.abierto && Math.hypot(pos.x - c.x, pos.z - c.z) < 3.6) return { tipo: 'cofre', obj: c, texto: 'E · Abrir cofre del tesoro' };
    }
    if (this.altarGrieta && Math.hypot(pos.x - this.altarGrieta.x, pos.z - this.altarGrieta.z) < 5.5) {
      return { tipo: 'grieta', obj: this.altarGrieta, texto: 'E · Abrir Grieta de Kroth' };
    }
    return null;
  }

  destruir() {
    this.limpiar();
    this.scene.remove(this.grupo);
  }
}
