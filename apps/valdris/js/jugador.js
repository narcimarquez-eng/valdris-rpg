// Valdris: Crónicas del Abismo — Controlador del héroe, alas 3D, brillo de refinado,
// linterna cálida, escudo de defensa y cámara en tercera/primera persona.
import * as THREE from 'three';
import { ModeloAnimado } from './modelos.js';
import { ALAS, brilloPorRefinado } from './datos.js';

const GRAV = 22;

function crearAlas3D() {
  const g = new THREE.Group();
  g.name = 'valdris-alas';
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff9648'), transparent: true, opacity: 0.72,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
  });
  const ala = lado => {
    const p = new THREE.Group();
    const formas = [
      { w: 0.28, h: 1.05, x: 0.26, y: 0.34, rz: -0.35 },
      { w: 0.22, h: 0.92, x: 0.52, y: 0.22, rz: -0.78 },
      { w: 0.18, h: 0.72, x: 0.72, y: 0.02, rz: -1.18 },
      { w: 0.15, h: 0.52, x: 0.55, y: -0.20, rz: -1.65 }
    ];
    for (const f of formas) {
      const geo = new THREE.ConeGeometry(f.w, f.h, 4);
      geo.scale(1, 1, 0.12);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(f.x * lado, f.y, -0.05);
      m.rotation.z = f.rz * lado;
      p.add(m);
    }
    return p;
  };
  const izq = ala(-1), der = ala(1);
  g.add(izq, der);
  g.visible = false;
  return { grupo: g, izq, der, mat };
}

function crearAuraArma() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffbb55'), transparent: true, opacity: 0.48,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), mat);
  halo.scale.set(0.7, 2.2, 0.7);
  g.add(halo);
  g.visible = false;
  return { grupo: g, mat };
}

export class JugadorValdris {
  constructor({ E, esc, sdk, scene, datosModelo }) {
    this.E = E;
    this.esc = esc;
    this.sdk = sdk;
    this.scene = scene;
    this.anim = null;
    this.modelo = new THREE.Group();
    this.modelo.name = 'valdris-heroe';
    this.scene.add(this.modelo);

    // Linterna cálida única adjunta al héroe (no recompila shaders al viajar)
    this.linterna = new THREE.PointLight('#ffcf92', 1.2, 22, 1.6);
    this.linterna.position.set(0, 2.2, 0.4);
    this.modelo.add(this.linterna);

    // Escudo visual de Defensa
    this.escudoMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.7),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#66ccff'), transparent: true, opacity: 0.36,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
      })
    );
    this.escudoMesh.position.y = 1.05;
    this.escudoMesh.visible = false;
    this.modelo.add(this.escudoMesh);

    // Anillo dorado de Contraataque listo
    this.contraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.15, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ffe066'), transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
      })
    );
    this.contraRing.position.y = 0.14;
    this.contraRing.visible = false;
    this.modelo.add(this.contraRing);

    this.alas = crearAlas3D();
    this.auraArma = crearAuraArma();
    this.modelo.add(this.alas.grupo);
    this.modelo.add(this.auraArma.grupo);

    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.enSuelo = false;
    this.coyote = 0;
    this.dash = 0;
    this.dashDir = new THREE.Vector3();
    this.estamina = 110;
    this.estaminaMax = 110;
    this.tSinEstamina = 0;
    this.defendiendo = false;
    this.tDefensaIni = -10;
    this.contraHasta = 0;
    this.ataque = null; // { t, dur, paso, golpeado }
    this.habilidadAnim = 0;
    this.aturdido = 0;
    this.caido = false;
    this.tAnim = 0;
    this.alasGrado = 0;
    this.refinoArma = 0;
    this._tBrilloPart = 0;

    if (datosModelo) this.setModelo(datosModelo);
  }

  setMundo(esc, sdk) {
    this.esc = esc;
    this.sdk = sdk;
  }

  setModelo(datosModelo) {
    if (this.anim) {
      this.modelo.remove(this.anim.raiz);
      this.anim.destruir();
      this.anim = null;
    }
    if (datosModelo) {
      this.anim = new ModeloAnimado(datosModelo);
      this.modelo.add(this.anim.raiz);
      this.anim.reproducir('idle', { fundido: 0.05 });
    }
    this._acoplarAccesorios();
  }

  _acoplarAccesorios() {
    // Reacopla alas y aura del arma al hueso correcto si existe, o al cuerpo raíz
    if (this.alas.grupo.parent) this.alas.grupo.parent.remove(this.alas.grupo);
    if (this.auraArma.grupo.parent) this.auraArma.grupo.parent.remove(this.auraArma.grupo);

    const pecho = this.anim && this.anim.huesos && this.anim.huesos.Chest;
    if (pecho) {
      this.alas.grupo.position.set(0, 0.08, -0.22);
      this.alas.grupo.scale.setScalar(0.95);
      pecho.add(this.alas.grupo);
    } else {
      this.alas.grupo.position.set(0, 1.38, -0.24);
      this.alas.grupo.scale.setScalar(1.0);
      this.modelo.add(this.alas.grupo);
    }

    const mano = this.anim && this.anim.huesos && (this.anim.huesos.RightHand || this.anim.huesos.RightForeArm);
    if (mano) {
      this.auraArma.grupo.position.set(0, 0.1, 0.25);
      mano.add(this.auraArma.grupo);
    } else {
      this.auraArma.grupo.position.set(0.42, 1.15, 0.45);
      this.modelo.add(this.auraArma.grupo);
    }
    this.setAlas(this.alasGrado);
    this.setRefinoArma(this.refinoArma);
  }

  setAlas(grado) {
    this.alasGrado = Math.max(0, Math.min(3, grado || 0));
    const def = ALAS[this.alasGrado];
    this.alas.grupo.visible = this.alasGrado > 0;
    if (this.alasGrado > 0 && def) {
      this.alas.mat.color.set(def.color);
      this.alas.grupo.scale.setScalar(def.escala * (this.anim && this.anim.huesos && this.anim.huesos.Chest ? 0.9 : 1.0));
    }
  }

  setRefinoArma(nivel) {
    this.refinoArma = nivel || 0;
    const b = brilloPorRefinado(this.refinoArma);
    this.auraArma.grupo.visible = b.grado > 0;
    if (b.grado > 0) {
      this.auraArma.mat.color.set(b.color);
      this.auraArma.mat.opacity = 0.25 + b.grado * 0.14;
      this.auraArma.grupo.scale.setScalar(0.85 + b.grado * 0.28);
    }
  }

  setLinterna(intensidad) {
    this.linterna.intensity = Math.max(0, intensidad || 0);
  }

  colocar(x, z, yaw) {
    const h = this.E.alturaEn(this.esc, x, z);
    const y = this.sdk && this.sdk.alturaSueloBajo ? this.sdk.alturaSueloBajo(x, h + 12, z, 0.45, 40).altura : h;
    this.pos.set(x, Number.isFinite(y) ? y : h, z);
    this.vel.set(0, 0, 0);
    this.caido = false;
    if (yaw != null) this.yaw = yaw;
    this.modelo.position.copy(this.pos);
    this.modelo.rotation.y = this.yaw;
  }

  adelante(v) {
    return (v || new THREE.Vector3()).set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }

  iniciarEsquiva(dir) {
    if (this.estamina < 18 || this.dash > 0 || this.caido) return false;
    this.estamina = Math.max(0, this.estamina - 18);
    this.tSinEstamina = 0;
    this.dashDir.copy(dir).setY(0);
    if (this.dashDir.lengthSq() < 0.01) this.adelante(this.dashDir).multiplyScalar(-1);
    this.dashDir.normalize();
    this.dash = 0.24;
    this.ataque = null;
    if (this.anim) this.anim.reproducir('dodge', { unaVez: true, reiniciar: true, fundido: 0.08, velocidad: 1.9 });
    return true;
  }

  actualizar(dt, input, stats, ahoraSeg, vfx) {
    this.tAnim += dt;
    this.estaminaMax = stats.estaminaMax || 110;
    this.tSinEstamina += dt;
    let mx = input.mx || 0, mz = input.mz || 0, mag = input.mag || 0;
    if (this.caido) mag = 0;
    if (this.aturdido > 0) { this.aturdido -= dt; mag = 0; }
    const correr = !!(input.correr && !this.defendiendo && mag > 0.1 && this.estamina > 2 && !this.ataque);
    if (correr) {
      this.estamina = Math.max(0, this.estamina - 11 * dt);
      this.tSinEstamina = 0;
    } else if (this.tSinEstamina > 0.5) {
      this.estamina = Math.min(this.estaminaMax, this.estamina + 34 * dt);
    }

    let velMax = (stats.velocidad || 6.4) * (correr ? 1.62 : 1.0) * mag;
    if (this.defendiendo) velMax *= 0.42;
    if (this.ataque) velMax *= 0.28;

    if (this.dash > 0) {
      this.dash -= dt;
      this.vel.x = this.dashDir.x * 23;
      this.vel.z = this.dashDir.z * 23;
    } else {
      const kv = 1 - Math.exp(-(this.enSuelo ? 16 : 5) * dt);
      this.vel.x += (mx * velMax - this.vel.x) * kv;
      this.vel.z += (mz * velMax - this.vel.z) * kv;
    }

    if (this.enSuelo) this.coyote = 0.14; else this.coyote = Math.max(0, this.coyote - dt);
    if (input.saltar && this.coyote > 0 && !this.caido && !this.ataque) {
      this.vel.y = 8.8; this.enSuelo = false; this.coyote = 0;
      if (this.anim) this.anim.reproducir('jump', { unaVez: true, reiniciar: true, fundido: 0.1, velocidad: 1.0 });
    }

    this.vel.y -= GRAV * dt;
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.pos.z += this.vel.z * dt;

    // Límites del mapa 512x512
    const lim = ((this.esc && this.esc.terreno && this.esc.terreno.tam) || 512) * 0.46;
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -lim, lim);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -lim, lim);

    if (this.sdk && this.sdk.resolverCapsula) {
      const col = this.sdk.resolverCapsula(this.pos, this.vel, { radio: 0.45, alto: 1.85, pasoAlto: 0.85 });
      this.enSuelo = col.enSuelo;
    } else {
      const h = this.E.alturaEn(this.esc, this.pos.x, this.pos.z);
      if (this.pos.y <= h) { this.pos.y = h; this.vel.y = Math.max(0, this.vel.y); this.enSuelo = true; }
      else this.enSuelo = false;
    }
    const hT = this.E.alturaEn(this.esc, this.pos.x, this.pos.z);
    if (this.pos.y < hT - 1.5) { this.pos.y = hT; this.vel.y = 0; this.enSuelo = true; }

    // Orientación suave
    let yawObj = input.yawForzado != null ? input.yawForzado : null;
    if (yawObj == null && this.dash > 0) yawObj = Math.atan2(this.dashDir.x, this.dashDir.z);
    else if (yawObj == null && mag > 0.06 && !this.ataque) yawObj = Math.atan2(mx, mz);
    if (yawObj != null) {
      let d = ((yawObj - this.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      this.yaw += d * (1 - Math.exp(-(this.ataque ? 22 : 13) * dt));
    }

    // Visuales: defensa, contraataque, alas y brillo del arma
    this.escudoMesh.visible = this.defendiendo && !this.caido;
    if (this.escudoMesh.visible) {
      this.escudoMesh.rotation.y += dt * 1.4;
      const parryVentana = (ahoraSeg - this.tDefensaIni) < 0.45;
      this.escudoMesh.material.color.set(parryVentana ? '#fff088' : '#66ccff');
      this.escudoMesh.material.opacity = parryVentana ? 0.56 : 0.28;
    }
    this.contraRing.visible = ahoraSeg < this.contraHasta && !this.caido;
    if (this.contraRing.visible) {
      const s = 1 + 0.14 * Math.sin(this.tAnim * 12);
      this.contraRing.scale.setScalar(s);
    }
    if (this.alas.grupo.visible) {
      const bat = Math.sin(this.tAnim * (correr ? 6.5 : 3.2)) * 0.22;
      this.alas.izq.rotation.y = 0.25 + bat;
      this.alas.der.rotation.y = -0.25 - bat;
    }
    if (this.auraArma.grupo.visible && vfx && this.refinoArma >= 11) {
      this._tBrilloPart += dt;
      if (this._tBrilloPart > 0.24) {
        this._tBrilloPart = 0;
        const b = brilloPorRefinado(this.refinoArma);
        const p = this.auraArma.grupo.getWorldPosition(new THREE.Vector3());
        vfx.emitir(p.x, p.y, p.z, { n: 2, color: b.color, vel: 0.7, vida: 0.55, gravedad: -1.4, subida: 0.9, dispersion: 0.25 });
      }
    }

    // Animaciones
    if (this.anim) {
      if (this.habilidadAnim > 0) this.habilidadAnim -= dt;
      if (this.caido) {
        this.anim.reproducir('death', { unaVez: true, fundido: 0.12 });
      } else if (this.dash <= 0 && !this.ataque && this.habilidadAnim <= 0 && this.enSuelo) {
        const vh = Math.hypot(this.vel.x, this.vel.z);
        if (vh > 5.2) this.anim.reproducir('run', { fundido: 0.14, velocidad: vh / 7.5 });
        else if (vh > 0.5) this.anim.reproducir('walk', { fundido: 0.16, velocidad: vh / 4.2 });
        else this.anim.reproducir('idle', { fundido: 0.2 });
      }
      this.anim.actualizar(dt);
    }

    this.modelo.position.copy(this.pos);
    this.modelo.rotation.y = this.yaw;
  }

  destruir() {
    if (this.anim) this.anim.destruir();
    this.scene.remove(this.modelo);
  }
}

export class CamaraRPG {
  constructor(camara, E, esc) {
    this.cam = camara;
    this.E = E;
    this.esc = esc;
    this.yaw = 0;          // radianes (0 = mirando hacia +Z)
    this.pitch = 0.28;
    this.dist = 9.5;
    this.primera = false;
    this._posActual = new THREE.Vector3();
    this._lookActual = new THREE.Vector3();
    this._sacudida = 0;
  }

  setMundo(esc) { this.esc = esc; }

  girar(dx, dy) {
    this.yaw -= dx * 0.005;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, -0.18, 1.05);
  }

  zoom(delta) {
    this.dist = THREE.MathUtils.clamp(this.dist + delta * 0.01, 4.0, 22.0);
  }

  sacudir(fuerza = 0.45) {
    this._sacudida = Math.max(this._sacudida, fuerza);
  }

  actualizar(dt, objetivoPos, fijadoPos) {
    if (fijadoPos) {
      const dx = fijadoPos.x - objetivoPos.x;
      const dz = fijadoPos.z - objetivoPos.z;
      const targetYaw = Math.atan2(dx, dz) + Math.PI;
      let d = ((targetYaw - this.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      this.yaw += d * (1 - Math.exp(-5 * dt));
    }

    const headY = objetivoPos.y + 1.65;
    let deseada;
    let look;
    if (this.primera) {
      deseada = new THREE.Vector3(objetivoPos.x, headY + 0.05, objetivoPos.z);
      look = new THREE.Vector3(
        objetivoPos.x - Math.sin(this.yaw) * 10 * Math.cos(this.pitch),
        headY - Math.sin(this.pitch) * 10,
        objetivoPos.z - Math.cos(this.yaw) * 10 * Math.cos(this.pitch)
      );
    } else {
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      deseada = new THREE.Vector3(
        objetivoPos.x + Math.sin(this.yaw) * cp * this.dist,
        headY + sp * this.dist + 0.7,
        objetivoPos.z + Math.cos(this.yaw) * cp * this.dist
      );
      const h = this.E.alturaEn(this.esc, deseada.x, deseada.z);
      if (deseada.y < h + 1.2) deseada.y = h + 1.2;
      look = new THREE.Vector3(objetivoPos.x, headY + 0.25, objetivoPos.z);
    }

    const k = 1 - Math.exp(-12 * dt);
    if (this._posActual.lengthSq() < 0.001) {
      this._posActual.copy(deseada);
      this._lookActual.copy(look);
    } else {
      this._posActual.lerp(deseada, k);
      this._lookActual.lerp(look, k);
    }

    let sx = 0, sy = 0;
    if (this._sacudida > 0.01) {
      sx = (Math.random() - 0.5) * this._sacudida;
      sy = (Math.random() - 0.5) * this._sacudida;
      this._sacudida *= Math.exp(-8 * dt);
    }
    this.cam.position.set(this._posActual.x + sx, this._posActual.y + sy, this._posActual.z);
    this.cam.lookAt(this._lookActual);
  }
}
