// VFX para Valdris RPG: pool de partículas aditivas, ondas de choque, pilares de luz,
// anillos telegrafiados en el suelo (golpe devastador anunciado) y estelas temporales.
import * as THREE from 'three';

const MAX_PART = 1800;

function texturaPunto() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.28, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.65, 'rgba(255,255,255,0.16)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class VFXValdris {
  constructor(scene, alturaEn) {
    this.scene = scene;
    this.alturaEn = alturaEn;
    this.grupo = new THREE.Group();
    this.grupo.name = 'valdris-vfx';
    scene.add(this.grupo);

    this._tex = texturaPunto();
    this._pos = new Float32Array(MAX_PART * 3);
    this._col = new Float32Array(MAX_PART * 3);
    this._vel = new Float32Array(MAX_PART * 3);
    this._vida = new Float32Array(MAX_PART);
    this._vidaMax = new Float32Array(MAX_PART);
    this._grav = new Float32Array(MAX_PART);
    this._cursor = 0;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this._pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this._col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.36, map: this._tex, vertexColors: true, transparent: true,
      opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
      toneMapped: false, sizeAttenuation: true
    });
    this._pts = new THREE.Points(geo, mat);
    this._pts.frustumCulled = false;
    this._pts.renderOrder = 25;
    this.grupo.add(this._pts);

    this._activos = []; // objetos temporales { mesh, t, dur, actualizar(k) }
  }

  setAlturaFn(fn) {
    this.alturaEn = fn;
  }

  emitir(x, y, z, o = {}) {
    const n = o.n || 16;
    const c = new THREE.Color(o.color || '#ffd27a');
    const vel = o.vel != null ? o.vel : 5;
    const vida = o.vida != null ? o.vida : 0.7;
    const grav = o.gravedad != null ? o.gravedad : 6;
    const disp = o.dispersion != null ? o.dispersion : 0.35;
    for (let i = 0; i < n; i++) {
      const idx = this._cursor;
      this._cursor = (this._cursor + 1) % MAX_PART;
      this._pos[idx * 3] = x + (Math.random() - 0.5) * disp;
      this._pos[idx * 3 + 1] = y + (Math.random() - 0.5) * disp;
      this._pos[idx * 3 + 2] = z + (Math.random() - 0.5) * disp;
      const a = Math.random() * Math.PI * 2;
      const el = (Math.random() - 0.2) * Math.PI;
      const sp = vel * (0.35 + Math.random() * 0.75);
      this._vel[idx * 3] = Math.cos(a) * Math.cos(el) * sp;
      this._vel[idx * 3 + 1] = Math.sin(el) * sp + (o.subida || 1.2);
      this._vel[idx * 3 + 2] = Math.sin(a) * Math.cos(el) * sp;
      this._col[idx * 3] = c.r * 1.4;
      this._col[idx * 3 + 1] = c.g * 1.4;
      this._col[idx * 3 + 2] = c.b * 1.4;
      this._vida[idx] = vida * (0.6 + Math.random() * 0.5);
      this._vidaMax[idx] = this._vida[idx];
      this._grav[idx] = grav;
    }
    this._pts.geometry.attributes.position.needsUpdate = true;
    this._pts.geometry.attributes.color.needsUpdate = true;
  }

  chispas(pos, color = '#ffd27a', n = 18) {
    this.emitir(pos.x, pos.y, pos.z, { n, color, vel: 6.5, vida: 0.45, gravedad: 12, dispersion: 0.25 });
  }

  onda(x, z, radioMax, color = '#5fd8ff', dur = 0.55) {
    const y = (this.alturaEn ? this.alturaEn(x, z) : 0) + 0.22;
    const geo = new THREE.RingGeometry(0.65, 1.0, 36);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color), transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.renderOrder = 22;
    this.grupo.add(m);
    this._activos.push({
      mesh: m, t: 0, dur,
      actualizar: k => {
        const s = 0.4 + radioMax * Math.pow(k, 0.7);
        m.scale.setScalar(s);
        mat.opacity = (1 - k) * 0.9;
      }
    });
  }

  pilar(x, z, radio = 1.6, alto = 18, color = '#ffe17a', dur = 1.1) {
    const y = this.alturaEn ? this.alturaEn(x, z) : 0;
    const geo = new THREE.CylinderGeometry(radio * 0.55, radio, alto, 20, 1, true);
    geo.translate(0, alto / 2, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color), transparent: true, opacity: 0.65,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.renderOrder = 21;
    this.grupo.add(m);
    this._activos.push({
      mesh: m, t: 0, dur,
      actualizar: k => {
        const e = Math.sin(k * Math.PI);
        m.scale.set(1 + k * 0.4, 1, 1 + k * 0.4);
        mat.opacity = e * 0.7;
      }
    });
  }

  arcoTajo(x, y, z, yaw, radio = 3.2, color = '#ffe090', dur = 0.24) {
    const geo = new THREE.RingGeometry(radio * 0.55, radio, 20, 1, -Math.PI * 0.45, Math.PI * 0.9);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color), transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y + 1.15, z);
    m.rotation.y = yaw - Math.PI / 2;
    m.renderOrder = 24;
    this.grupo.add(m);
    this._activos.push({
      mesh: m, t: 0, dur,
      actualizar: k => {
        m.rotation.y = yaw - Math.PI / 2 + (k - 0.5) * 0.85;
        mat.opacity = (1 - k) * 0.85;
      }
    });
  }

  crearTelegrafo(x, z, radio, color = '#ff3d3d') {
    const y = (this.alturaEn ? this.alturaEn(x, z) : 0) + 0.16;
    const g = new THREE.Group();
    const borde = new THREE.Mesh(
      new THREE.RingGeometry(radio * 0.9, radio, 36).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    );
    const relleno = new THREE.Mesh(
      new THREE.CircleGeometry(radio * 0.92, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8833'), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    );
    relleno.scale.setScalar(0.05);
    g.add(borde, relleno);
    g.position.set(x, y, z);
    g.renderOrder = 19;
    this.grupo.add(g);
    return { g, relleno, borde, radio };
  }

  actualizarTelegrafo(tel, x, z, progreso) {
    if (!tel) return;
    const y = (this.alturaEn ? this.alturaEn(x, z) : 0) + 0.16;
    tel.g.position.set(x, y, z);
    tel.relleno.scale.setScalar(Math.max(0.05, Math.min(1, progreso)));
    tel.borde.material.opacity = 0.6 + 0.4 * Math.sin(progreso * 18);
  }

  quitarTelegrafo(tel) {
    if (!tel) return;
    this.grupo.remove(tel.g);
    tel.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }

  limpiar() {
    for (const a of this._activos) {
      this.grupo.remove(a.mesh);
      if (a.mesh.geometry) a.mesh.geometry.dispose();
      if (a.mesh.material) a.mesh.material.dispose();
    }
    this._activos.length = 0;
    this._vida.fill(0);
    for (let i = 0; i < MAX_PART; i++) this._pos[i * 3 + 1] = -9999;
    this._pts.geometry.attributes.position.needsUpdate = true;
  }

  actualizar(dt) {
    let dirty = false;
    for (let i = 0; i < MAX_PART; i++) {
      if (this._vida[i] <= 0) continue;
      dirty = true;
      this._vida[i] -= dt;
      if (this._vida[i] <= 0) {
        this._pos[i * 3 + 1] = -9999;
        continue;
      }
      this._vel[i * 3 + 1] -= this._grav[i] * dt;
      this._pos[i * 3] += this._vel[i * 3] * dt;
      this._pos[i * 3 + 1] += this._vel[i * 3 + 1] * dt;
      this._pos[i * 3 + 2] += this._vel[i * 3 + 2] * dt;
      const f = this._vida[i] / this._vidaMax[i];
      if (f < 0.35) {
        this._col[i * 3] *= 0.94;
        this._col[i * 3 + 1] *= 0.94;
        this._col[i * 3 + 2] *= 0.94;
      }
    }
    if (dirty) {
      this._pts.geometry.attributes.position.needsUpdate = true;
      this._pts.geometry.attributes.color.needsUpdate = true;
    }
    for (let i = this._activos.length - 1; i >= 0; i--) {
      const a = this._activos[i];
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      a.actualizar(k);
      if (a.t >= a.dur) {
        this.grupo.remove(a.mesh);
        if (a.mesh.geometry) a.mesh.geometry.dispose();
        if (a.mesh.material) a.mesh.material.dispose();
        this._activos.splice(i, 1);
      }
    }
  }

  destruir() {
    this.limpiar();
    this.scene.remove(this.grupo);
    this._pts.geometry.dispose();
    this._pts.material.dispose();
    this._tex.dispose();
  }
}
