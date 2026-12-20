// Valdris: Crónicas del Abismo — Gestor de enemigos y jefes animados (salon-3d-mejoras).
// Incluye: élites, proyectiles a distancia, golpes devastadores anunciados (Parry + Contraataque),
// oleadas de Grietas de Kroth y la Fase 2 del jefe final Kroth (escudo + 3 cristales).
import * as THREE from 'three';
import { BESTIARIO } from './datos.js';
import { ModeloAnimado } from './modelos.js';

export class GestorEnemigos {
  constructor({ E, esc, scene, vfx, audio, modelos, callbacks }) {
    this.E = E;
    this.esc = esc;
    this.scene = scene;
    this.vfx = vfx;
    this.audio = audio;
    this.modelos = modelos || {};
    this.al = callbacks || {};
    this.grupo = new THREE.Group();
    this.grupo.name = 'valdris-enemigos';
    this.scene.add(this.grupo);
    this.lista = [];
    this.proyectiles = [];
    this.jefe = null;
    this.alertaActiva = null; // { enemigo, texto, frac }
  }

  setMundo(esc) {
    this.esc = esc;
  }

  setModelos(m) {
    this.modelos = m || {};
  }

  alturaEn(x, z) {
    return this.E.alturaEn(this.esc, x, z);
  }

  crear(tipo, x, z, opts = {}) {
    const def = BESTIARIO[tipo];
    if (!def) return null;
    const datosMod = this.modelos[def.modelo];
    const escalaExtra = opts.elite ? 1.24 : 1.0;
    const vidaMax = Math.round(def.vida * (opts.elite ? 1.9 : 1.0) * (opts.esGrieta ? 0.92 : 1.0));
    const dano = Math.round(def.dano * (opts.elite ? 1.35 : 1.0));

    const raiz = new THREE.Group();
    let anim = null;
    let alto = def.esJefe ? 4.2 : 2.1;
    if (datosMod) {
      anim = new ModeloAnimado(datosMod);
      anim.raiz.scale.setScalar(escalaExtra);
      raiz.add(anim.raiz);
      alto = datosMod.def.altura * escalaExtra;
      anim.reproducir('idle', { fundido: 0.08 });
    } else {
      // Fallback simple por si falló un modelo
      const m = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.45 * escalaExtra, 1.0 * escalaExtra, 4, 8),
        new THREE.MeshStandardMaterial({ color: def.esJefe ? '#aa3322' : '#665544', roughness: 0.8 })
      );
      m.position.y = 0.95 * escalaExtra;
      raiz.add(m);
    }

    // Aura visual para élites o jefes
    if (opts.elite || def.esJefe) {
      const aura = new THREE.Mesh(
        new THREE.RingGeometry(0.75 * escalaExtra, 1.05 * escalaExtra, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(def.esFinal ? '#ff4422' : opts.esGrieta ? '#b44cff' : '#ffbf44'),
          transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
        })
      );
      aura.position.y = 0.14;
      aura.userData.propio = true;
      raiz.add(aura);
    }

    // Barra de vida sobre la cabeza (los jefes usan la barra grande del HUD)
    let barra = null;
    if (!def.esJefe) {
      const bg = new THREE.Group();
      const ancho = opts.elite ? 1.85 : 1.35;
      const fondo = new THREE.Mesh(
        new THREE.PlaneGeometry(ancho, 0.13),
        new THREE.MeshBasicMaterial({ color: '#140c08', transparent: true, opacity: 0.78, depthTest: false, toneMapped: false })
      );
      const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(ancho, 0.08).translate(ancho / 2, 0, 0),
        new THREE.MeshBasicMaterial({ color: opts.elite ? '#ffbf44' : opts.esGrieta ? '#c066ff' : '#e05555', depthTest: false, toneMapped: false })
      );
      fill.position.set(-ancho / 2, 0, 0.002);
      fondo.renderOrder = 29; fill.renderOrder = 30;
      bg.add(fondo, fill);
      bg.position.y = alto + 0.5;
      bg.visible = false;
      this.grupo.add(bg);
      barra = { g: bg, fill, ancho, alto };
    }

    // Escudo de fase 2 para Kroth
    let escudo = null;
    if (def.esFinal) {
      escudo = new THREE.Mesh(
        new THREE.SphereGeometry(5.6, 24, 16),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color('#ff5533'), transparent: true, opacity: 0.25,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false
        })
      );
      escudo.position.y = 3.0;
      escudo.visible = false;
      escudo.userData.propio = true;
      raiz.add(escudo);
    }

    const e = {
      id: `${tipo}_${Math.random().toString(36).slice(2, 7)}`,
      tipo,
      nombre: (opts.elite ? 'Élite · ' : '') + def.nombre,
      def,
      esElite: !!opts.elite,
      esJefe: !!def.esJefe,
      esFinal: !!def.esFinal,
      esGrieta: !!opts.esGrieta,
      respawnable: !opts.esGrieta,
      vida: vidaMax,
      vidaMax,
      dano,
      nivel: def.nivel,
      pos: new THREE.Vector3(x, this.alturaEn(x, z), z),
      casa: new THREE.Vector3(x, 0, z),
      yaw: Math.random() * Math.PI * 2,
      estado: 'patrulla', // patrulla | persigue | prepara | pesado | ataca | aturdido | muerto
      tEstado: 0,
      cdAtaque: 0.8 + Math.random() * 0.6,
      cdPesado: def.tieneGolpeDevastador ? 4.5 + Math.random() * 2 : 999,
      muerto: false,
      tMuerto: 0,
      respawnEn: 0,
      invulnerable: false,
      fase: 1,
      tel: null,
      alto,
      raiz,
      anim,
      barra,
      escudo
    };
    raiz.position.copy(e.pos);
    raiz.rotation.y = e.yaw;
    this.grupo.add(raiz);
    this.lista.push(e);
    if (e.esJefe) this.jefe = e;
    return e;
  }

  quitarTodos() {
    for (const e of this.lista) {
      if (e.tel) { this.vfx.quitarTelegrafo(e.tel); e.tel = null; }
      if (e.anim) e.anim.destruir();
      if (e.barra) {
        this.grupo.remove(e.barra.g);
        e.barra.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      }
      e.raiz.traverse(o => { if (o.userData && o.userData.propio) { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); } });
      this.grupo.remove(e.raiz);
    }
    this.lista.length = 0;
    for (const p of this.proyectiles) this._quitarProy(p);
    this.proyectiles.length = 0;
    this.jefe = null;
    this.alertaActiva = null;
  }

  destruir() {
    this.quitarTodos();
    this.scene.remove(this.grupo);
  }

  vivos() {
    return this.lista.filter(e => !e.muerto);
  }

  masCercano(pos, maxDist = 40, filtro = null) {
    let best = null, bd = maxDist;
    for (const e of this.lista) {
      if (e.muerto || (filtro && !filtro(e))) continue;
      const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  golpear(e, dano, fuente, desdePos, aturdeSeg = 0) {
    if (!e || e.muerto) return false;
    if (e.invulnerable) {
      this.vfx.chispas(new THREE.Vector3(e.pos.x, e.pos.y + e.alto * 0.55, e.pos.z), '#88ddff', 10);
      if (this.al.dano) this.al.dano(e, 0, { inmune: true });
      return false;
    }
    e.vida = Math.max(0, e.vida - dano);
    this.vfx.chispas(new THREE.Vector3(e.pos.x, e.pos.y + e.alto * 0.55, e.pos.z), fuente === 'contra' ? '#ffe066' : fuente === 'lanza' ? '#66e0ff' : '#ffd27a', fuente === 'contra' ? 26 : 14);
    if (e.estado === 'patrulla') { e.estado = 'persigue'; e.tEstado = 0; }
    if (aturdeSeg > 0 && e.estado !== 'pesado' && !e.esFinal) {
      if (e.tel) { this.vfx.quitarTelegrafo(e.tel); e.tel = null; }
      e.estado = 'aturdido'; e.tEstado = Math.max(e.tEstado, -aturdeSeg);
    }
    if (desdePos && !e.esJefe) {
      const dx = e.pos.x - desdePos.x, dz = e.pos.z - desdePos.z, d = Math.hypot(dx, dz) || 1;
      e.pos.x += (dx / d) * 0.45;
      e.pos.z += (dz / d) * 0.45;
    }
    if (e.anim && e.vida > 0 && e.estado !== 'pesado') {
      e.anim.reproducir('hit', { unaVez: true, reiniciar: true, fundido: 0.06, velocidad: 1.3 });
    }
    if (this.al.dano) this.al.dano(e, dano, { fuente });

    if (e.vida <= 0) {
      e.muerto = true;
      e.tMuerto = 0;
      e.respawnEn = e.esJefe ? 9999 : 26;
      if (e.tel) { this.vfx.quitarTelegrafo(e.tel); e.tel = null; }
      if (e.anim) e.anim.reproducir('death', { unaVez: true, reiniciar: true, fundido: 0.1 });
      this.vfx.emitir(e.pos.x, e.pos.y + e.alto * 0.5, e.pos.z, {
        n: e.esJefe ? 120 : 38, color: e.esElite ? '#ffcf55' : e.esGrieta ? '#c066ff' : '#ffaa55',
        vel: e.esJefe ? 11 : 6, vida: 1.1, gravedad: 5
      });
      if (this.al.muerte) this.al.muerte(e);
    } else if (e.esFinal && e.fase === 1 && e.vida <= e.vidaMax * 0.5) {
      e.fase = 2;
      e.invulnerable = true;
      if (e.escudo) e.escudo.visible = true;
      if (this.al.faseFinal) this.al.faseFinal(e);
    }
    return true;
  }

  lanzarProyectil(e, posObj, dano, esFuego = false) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(e.def.colorProy || '#ff9944'), toneMapped: false });
    const geo = esFuego ? new THREE.SphereGeometry(0.45, 10, 8) : new THREE.OctahedronGeometry(0.26, 0);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(e.pos.x, e.pos.y + e.alto * 0.62, e.pos.z);
    const dir = new THREE.Vector3(posObj.x - m.position.x, posObj.y + 1.1 - m.position.y, posObj.z - m.position.z).normalize();
    this.grupo.add(m);
    this.proyectiles.push({ m, vel: dir.multiplyScalar(esFuego ? 14 : 16), vida: 4.0, dano, origen: e, reflejado: false });
  }

  lanzarProyectilHeroe(pos, dir, dano, color = '#5fd8ff') {
    const m = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 1.35, 6).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color), toneMapped: false })
    );
    m.position.set(pos.x, pos.y + 1.25, pos.z);
    m.lookAt(pos.x + dir.x * 10, pos.y + 1.25 + dir.y * 10, pos.z + dir.z * 10);
    this.grupo.add(m);
    this.proyectiles.push({ m, vel: dir.clone().normalize().multiplyScalar(28), vida: 1.5, dano, heroe: true });
  }

  reflejarCerca(pos, radio = 4.0) {
    let n = 0;
    for (const p of this.proyectiles) {
      if (p.heroe || p.reflejado) continue;
      if (p.m.position.distanceTo(new THREE.Vector3(pos.x, pos.y + 1.1, pos.z)) <= radio) {
        p.reflejado = true;
        p.heroe = true;
        p.dano = Math.round(p.dano * 1.8);
        p.vel.multiplyScalar(-1.5);
        p.m.material.color.set('#ffe57a');
        n++;
      }
    }
    return n;
  }

  _quitarProy(p) {
    this.grupo.remove(p.m);
    p.m.geometry.dispose();
    p.m.material.dispose();
  }

  actualizar(dt, jugadorPos, camara, callbacksGolpe) {
    this.alertaActiva = null;
    for (const e of this.lista) {
      if (e.anim) e.anim.actualizar(dt);

      if (e.muerto) {
        e.tMuerto += dt;
        if (e.barra) e.barra.g.visible = false;
        if (e.tMuerto > 2.2) e.raiz.position.y = e.pos.y - Math.min(2.2, (e.tMuerto - 2.2) * 1.4);
        if (e.tMuerto > 3.6) e.raiz.visible = false;
        if (e.respawnable && e.tMuerto >= e.respawnEn) {
          e.muerto = false; e.vida = e.vidaMax; e.estado = 'patrulla'; e.tEstado = 0;
          e.pos.x = e.casa.x; e.pos.z = e.casa.z; e.pos.y = this.alturaEn(e.casa.x, e.casa.z);
          e.raiz.position.copy(e.pos); e.raiz.visible = true;
          if (e.anim) e.anim.reproducir('idle', { reiniciar: true, fundido: 0.1 });
        }
        continue;
      }

      if (e.escudo && e.escudo.visible) e.escudo.rotation.y += dt * 1.2;

      e.tEstado += dt;
      e.cdAtaque = Math.max(0, e.cdAtaque - dt);
      e.cdPesado = Math.max(0, e.cdPesado - dt);

      const dx = jugadorPos.x - e.pos.x;
      const dz = jugadorPos.z - e.pos.z;
      const dist = Math.hypot(dx, dz);

      if (e.estado === 'aturdido') {
        if (e.tEstado >= 0) { e.estado = 'persigue'; e.tEstado = 0; }
      } else if (e.estado === 'pesado') {
        // Golpe Devastador Anunciado (1.15 s de carga)
        const dur = 1.15;
        const frac = Math.min(1, e.tEstado / dur);
        if (!e.tel) e.tel = this.vfx.crearTelegrafo(e.pos.x, e.pos.z, e.def.alcance + 1.8);
        this.vfx.actualizarTelegrafo(e.tel, e.pos.x, e.pos.z, frac);
        if (dist < 28) this.alertaActiva = { enemigo: e, texto: `⚠️ ¡DEFIENDE! ${e.nombre}`, frac };
        if (e.tEstado >= dur) {
          this.vfx.quitarTelegrafo(e.tel); e.tel = null;
          this.vfx.onda(e.pos.x, e.pos.z, e.def.alcance + 1.8, '#ff4c2e', 0.45);
          if (e.anim) e.anim.reproducir('heavy', { unaVez: true, reiniciar: true, fundido: 0.08 });
          if (dist <= e.def.alcance + 2.0 && callbacksGolpe.alRecibirGolpe) {
            const res = callbacksGolpe.alRecibirGolpe(Math.round(e.dano * 1.65), e, true);
            if (res && res.parryPerfecto) {
              // Aturde al enemigo 2.2 s tras parada perfecta
              e.estado = 'aturdido';
              e.tEstado = -2.2;
            } else {
              e.estado = 'persigue'; e.tEstado = 0;
            }
          } else {
            e.estado = 'persigue'; e.tEstado = 0;
          }
          e.cdPesado = e.esJefe ? 6.0 : 8.5;
          e.cdAtaque = 1.2;
        }
      } else if (e.estado === 'patrulla') {
        if (dist < e.def.vista) {
          e.estado = 'persigue'; e.tEstado = 0;
        } else if (e.anim) {
          e.anim.reproducir('idle', { fundido: 0.25 });
        }
      } else if (e.estado === 'persigue') {
        if (dist > e.def.vista + 18 && !e.esJefe && !e.esGrieta) {
          e.estado = 'patrulla'; e.tEstado = 0;
        } else {
          e.yaw = Math.atan2(dx, dz);
          if (e.def.tieneGolpeDevastador && e.cdPesado <= 0 && dist < e.def.alcance + 2.5 && (!e.def.esDistancia || dist < 9)) {
            e.estado = 'pesado'; e.tEstado = 0;
            if (this.audio) this.audio.alertaGolpe();
            if (e.anim) e.anim.reproducir('idle', { fundido: 0.1 });
          } else if (dist <= e.def.alcance) {
            if (e.cdAtaque <= 0) {
              e.cdAtaque = e.def.esDistancia ? 2.2 : 1.55;
              if (e.anim) e.anim.reproducir(e.def.esDistancia ? 'cast' : 'attack', { unaVez: true, reiniciar: true, fundido: 0.08 });
              if (e.def.esDistancia) {
                this.lanzarProyectil(e, jugadorPos, e.dano, e.esFinal);
              } else if (callbacksGolpe.alRecibirGolpe) {
                callbacksGolpe.alRecibirGolpe(e.dano, e, false);
              }
            }
          } else {
            const sp = e.def.vel * (e.esJefe ? 0.95 : 1.0);
            e.pos.x += (dx / (dist || 1)) * sp * dt;
            e.pos.z += (dz / (dist || 1)) * sp * dt;
            if (e.anim) e.anim.reproducir('run', { fundido: 0.15, velocidad: 1.05 });
          }
        }
      }

      e.pos.y = this.alturaEn(e.pos.x, e.pos.z);
      e.raiz.position.copy(e.pos);
      e.raiz.rotation.y = e.yaw;

      if (e.barra) {
        const vis = dist < 34 && e.vida < e.vidaMax;
        e.barra.g.visible = vis || (e.esElite && dist < 24);
        if (e.barra.g.visible) {
          e.barra.g.position.set(e.pos.x, e.pos.y + e.barra.alto + 0.55, e.pos.z);
          e.barra.g.lookAt(camara.position);
          e.barra.fill.scale.x = Math.max(0.001, e.vida / e.vidaMax);
        }
      }
    }

    // Actualizar proyectiles
    for (let i = this.proyectiles.length - 1; i >= 0; i--) {
      const p = this.proyectiles[i];
      p.vida -= dt;
      p.m.position.addScaledVector(p.vel, dt);
      let borrar = p.vida <= 0;
      if (!borrar && p.heroe) {
        for (const e of this.lista) {
          if (e.muerto) continue;
          const centro = new THREE.Vector3(e.pos.x, e.pos.y + e.alto * 0.55, e.pos.z);
          if (p.m.position.distanceTo(centro) < (e.esJefe ? 2.8 : 1.35)) {
            this.golpear(e, p.dano, 'lanza', p.m.position, 0.35);
            borrar = true;
            break;
          }
        }
      } else if (!borrar) {
        const objetivo = new THREE.Vector3(jugadorPos.x, jugadorPos.y + 1.15, jugadorPos.z);
        if (p.m.position.distanceTo(objetivo) < 1.1) {
          if (callbacksGolpe.alRecibirGolpe) callbacksGolpe.alRecibirGolpe(p.dano, p.origen, false);
          borrar = true;
        }
      }
      if (borrar) {
        this._quitarProy(p);
        this.proyectiles.splice(i, 1);
      }
    }
  }
}
