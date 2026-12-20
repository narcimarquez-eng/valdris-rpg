// Valdris: Crónicas del Abismo — HUD, pantalla de título, minimapa, modales (Personaje, Forja+20, Gemas, Alas,
// Tienda, Crónica/Contratos, Mapa del Reino) y proyección de números de daño.
import {
  TRIBUS, CLASES, HABILIDADES, INTRO_COMBATE, ATRIBUTOS, GEMAS, GRADOS_ROMANOS, ALAS,
  REGIONES, REGION_POR_ID, TIENDA, RAREZAS, TECLAS_HABILIDADES,
  infoRefinado, brilloPorRefinado
} from './datos.js';
import {
  xpParaNivel, leerRanuras, valorVenta, calcularStats
} from './estado.js';
import { CAPITULOS, capituloActual } from './historia.js';
import { OPCIONES, NIVELES } from './calidad.js';
import { urlIlustracion, DemoHabilidadCanvas } from './cinematica.js';

const CARDINALES = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]];

function el(tag, clase, html) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (html != null) e.innerHTML = html;
  return e;
}

export class HUDValdris {
  constructor(cb) {
    this.al = cb || {};
    const r = this.raiz = el('div');
    r.id = 'vl-hud';
    r.innerHTML = `
      <div class="vl-dmg-layer"></div>
      <div class="vl-mision vl-oculto"><h4></h4><p></p><div class="vl-prog"></div></div>
      <div class="vl-brujula vl-oculto"><div class="vl-cinta"></div></div>
      <div class="vl-der vl-oculto">
        <div class="vl-mini-btns">
          <button class="vl-ico-btn" data-b="demos" title="Habilidades, demos y guía de combate (H)">🎬</button>
          <button class="vl-ico-btn" data-b="personaje" title="Personaje y Habilidades (P)">🧬 Héroe</button>
          <button class="vl-ico-btn" data-b="forja" title="Forja, Gemas, Alas y Tienda (G)">⚒ Forja</button>
          <button class="vl-ico-btn" data-b="cronica" title="Crónica y Contratos (C)">📜 Crónica</button>
          <button class="vl-ico-btn" data-b="mapa" title="Mapa del Reino (M)">🗺 Mapa</button>
          <button class="vl-ico-btn" data-b="auto" title="Caza automática (K)">🤖</button>
          <button class="vl-ico-btn" data-b="mute" title="Silenciar">🔊</button>
          <button class="vl-ico-btn" data-b="pausa" title="Menú (Esc)">☰</button>
        </div>
        <div class="vl-minimapa-wrap" title="Abrir Mapa del Reino (M)">
          <canvas width="180" height="180"></canvas>
          <div class="vl-minimapa-lbl">Valdris</div>
        </div>
      </div>
      <div class="vl-jefe vl-oculto"><div class="vl-j-nom"></div><div class="vl-barra"><i></i></div></div>
      <div class="vl-alerta vl-oculto"></div>
      <div class="vl-contra vl-oculto">⚡ CONTRAATAQUE ×2.5</div>
      <div class="vl-combo vl-oculto"><b>×1.00</b><small>Combo</small></div>
      <div class="vl-region"><h2></h2><p></p></div>
      <div class="vl-aviso"></div>
      <div class="vl-prompt vl-oculto"></div>
      <div class="vl-log vl-oculto"></div>
      <div class="vl-barra-inf vl-oculto">
        <div class="vl-resumen">
          <span class="vl-r-nv">Nv 1</span>
          <span class="vl-r-oro">💰 0</span>
          <span class="vl-r-pie">⛏️ 0</span>
          <span class="vl-r-frag">🔮 0</span>
          <span class="vl-r-arma">⚔ +0</span>
        </div>
        <div class="vl-barras">
          <div class="vl-stat-bar vl-hp"><i></i><span></span></div>
          <div class="vl-stat-bar vl-mp"><i></i><span></span></div>
          <div class="vl-stat-bar vl-st"><i></i><span></span></div>
        </div>
        <div class="vl-xp"><i></i></div>
        <div class="vl-acciones"></div>
      </div>
      <div class="vl-titulo">
        <div class="vl-sub">Mundos 2.0 · Salón 3D · Crónicas del Abismo</div>
        <h1>Valdris RPG</h1>
        <div class="vl-sub">Forja tu leyenda · Sella la Grieta de Kroth</div>
        <div class="vl-menu"></div>
        <div class="vl-cargando"></div>
      </div>
      <div class="vl-modal vl-oculto"><div class="vl-caja"></div></div>
    `;
    document.body.appendChild(r);

    const q = s => r.querySelector(s);
    this.$ = {
      dmg: q('.vl-dmg-layer'),
      mision: q('.vl-mision'),
      brujula: q('.vl-brujula'), cinta: q('.vl-cinta'),
      der: q('.vl-der'), miniWrap: q('.vl-minimapa-wrap'), miniCanvas: q('.vl-minimapa-wrap canvas'), miniLbl: q('.vl-minimapa-lbl'),
      jefe: q('.vl-jefe'), alerta: q('.vl-alerta'), contra: q('.vl-contra'), combo: q('.vl-combo'),
      region: q('.vl-region'), aviso: q('.vl-aviso'), prompt: q('.vl-prompt'), log: q('.vl-log'),
      barraInf: q('.vl-barra-inf'), acciones: q('.vl-acciones'),
      hp: q('.vl-hp'), mp: q('.vl-mp'), st: q('.vl-st'), xp: q('.vl-xp i'),
      rNv: q('.vl-r-nv'), rOro: q('.vl-r-oro'), rPie: q('.vl-r-pie'), rFrag: q('.vl-r-frag'), rArma: q('.vl-r-arma'),
      titulo: q('.vl-titulo'), menu: q('.vl-menu'), cargando: q('.vl-cargando'),
      modal: q('.vl-modal'), caja: q('.vl-caja'),
      bAuto: q('[data-b="auto"]'), bMute: q('[data-b="mute"]')
    };

    for (const b of r.querySelectorAll('.vl-ico-btn')) {
      b.addEventListener('click', e => {
        e.stopPropagation();
        const k = b.dataset.b;
        if (k === 'demos') this.al.verDemos && this.al.verDemos();
        else if (k === 'personaje') this.al.abrirModal && this.al.abrirModal('personaje');
        else if (k === 'forja') this.al.abrirModal && this.al.abrirModal('forja');
        else if (k === 'cronica') this.al.abrirModal && this.al.abrirModal('cronica');
        else if (k === 'mapa') this.al.abrirModal && this.al.abrirModal('mapa');
        else if (k === 'auto') this.al.alternarAuto && this.al.alternarAuto();
        else if (k === 'mute') this.al.alternarMute && this.al.alternarMute();
        else if (k === 'pausa') this.al.abrirModal && this.al.abrirModal('pausa');
      });
    }
    this.$.miniWrap.addEventListener('click', e => { e.stopPropagation(); this.al.abrirModal && this.al.abrirModal('mapa'); });
    this.$.prompt.addEventListener('click', e => { e.stopPropagation(); this.al.interactuar && this.al.interactuar(); });

    this._cards = CARDINALES.map(([t, g]) => { const c = el('div', 'vl-card', t); this.$.cinta.appendChild(c); return { c, g }; });
    this._marcas = new Map();
    this._tAviso = 0;
    this._tRegion = 0;
    this._logs = [];
    this._demosActivas = [];
    this.modalAbierto = null;
  }

  cargando(txt) {
    this.$.cargando.textContent = txt || '';
  }

  mostrarTitulo(botones) {
    this.$.menu.innerHTML = '';
    for (const b of botones) {
      const btn = el(b.href ? 'a' : 'button', 'vl-btn' + (b.sec ? ' sec' : ''), b.texto);
      if (b.href) btn.href = b.href;
      else btn.addEventListener('click', e => { e.stopPropagation(); b.accion && b.accion(); });
      this.$.menu.appendChild(btn);
    }
    this.$.titulo.classList.remove('vl-oculto', 'fuera');
    this.setJuegoVisible(false);
  }

  ocultarTitulo() {
    this.$.titulo.classList.add('fuera');
    setTimeout(() => this.$.titulo.classList.add('vl-oculto'), 600);
    this.setJuegoVisible(true);
  }

  setJuegoVisible(v) {
    for (const k of ['mision', 'brujula', 'der', 'barraInf', 'log']) {
      this.$[k].classList.toggle('vl-oculto', !v);
    }
    if (!v) {
      this.$.jefe.classList.add('vl-oculto');
      this.$.alerta.classList.add('vl-oculto');
      this.$.contra.classList.add('vl-oculto');
      this.$.combo.classList.add('vl-oculto');
      this.$.prompt.classList.add('vl-oculto');
    }
  }

  anunciarRegion(region) {
    this.$.region.querySelector('h2').textContent = region.nombre;
    this.$.region.querySelector('p').textContent = region.subtitulo;
    this.$.region.classList.add('on');
    clearTimeout(this._tRegion);
    this._tRegion = setTimeout(() => this.$.region.classList.remove('on'), 3200);
  }

  avisar(txt) {
    this.$.aviso.textContent = txt;
    this.$.aviso.classList.add('on');
    clearTimeout(this._tAviso);
    this._tAviso = setTimeout(() => this.$.aviso.classList.remove('on'), 2600);
  }

  log(txt) {
    this._logs.unshift(txt);
    if (this._logs.length > 5) this._logs.length = 5;
    this.$.log.innerHTML = this._logs.map(l => `<div>${l}</div>`).join('');
  }

  numeroDano(x, y, texto, clase = '') {
    const d = el('div', 'vl-dmg ' + clase, texto);
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    this.$.dmg.appendChild(d);
    setTimeout(() => d.remove(), 860);
  }

  actualizar(p, stats, extra) {
    const pct = (a, b) => Math.max(0, Math.min(100, (a / Math.max(1, b)) * 100)).toFixed(1) + '%';
    this.$.hp.querySelector('i').style.width = pct(p.vida, stats.vidaMax);
    this.$.hp.querySelector('span').textContent = `HP ${Math.round(p.vida)}/${stats.vidaMax}`;
    this.$.mp.querySelector('i').style.width = pct(p.mana, stats.manaMax);
    this.$.mp.querySelector('span').textContent = `MP ${Math.round(p.mana)}/${stats.manaMax}`;
    this.$.st.querySelector('i').style.width = pct(extra.estamina, stats.estaminaMax);
    this.$.st.querySelector('span').textContent = `EST ${Math.round(extra.estamina)}`;
    this.$.xp.style.width = pct(p.xp, xpParaNivel(p.nivel));

    this.$.rNv.textContent = `Nv ${p.nivel} · ${p.nombre}`;
    this.$.rOro.textContent = `💰 ${p.oro}`;
    this.$.rPie.textContent = `⛏️ ${p.materiales.piedrasForja}`;
    this.$.rFrag.textContent = `🔮 ${p.materiales.fragmentosGrieta}`;
    this.$.rArma.textContent = `⚔ +${(p.equipo.arma && p.equipo.arma.refinado) || 0}`;
    this.$.bAuto.classList.toggle('activo', !!extra.autoCaza);
    this.$.bAuto.textContent = extra.autoCaza ? '🤖 ON' : '🤖';
    this.$.bMute.textContent = extra.silencio ? '🔇' : '🔊';

    // Misión activa
    const cap = capituloActual(p);
    if (cap) {
      this.$.mision.querySelector('h4').textContent = `Cap. ${p.historia.paso + 1}/16 · ${cap.titulo}`;
      this.$.mision.querySelector('p').textContent = cap.encargo;
      this.$.mision.querySelector('.vl-prog').textContent = extra.grietaActiva
        ? `⚡ GRIETA ACTIVA · Oleada ${extra.grietaOleada}`
        : `Progreso: ${p.historia.progreso}/${cap.meta}`;
    } else {
      this.$.mision.querySelector('h4').textContent = '★ Leyenda de Valdris';
      this.$.mision.querySelector('p').textContent = 'Has sellado la Grieta de Kroth. Sigue cazando y refinando hasta +20.';
      this.$.mision.querySelector('.vl-prog').textContent = `Grietas cerradas: ${p.grietasCerradas}`;
    }

    // Jefe / Alerta / Contraataque / Combo
    if (extra.jefe && !extra.jefe.muerto) {
      this.$.jefe.classList.remove('vl-oculto');
      this.$.jefe.querySelector('.vl-j-nom').textContent = `${extra.jefe.nombre} · Nv ${extra.jefe.nivel}${extra.jefe.invulnerable ? ' [ESCUDO — Rompe los cristales]' : ''}`;
      this.$.jefe.querySelector('i').style.width = pct(extra.jefe.vida, extra.jefe.vidaMax);
    } else {
      this.$.jefe.classList.add('vl-oculto');
    }

    if (extra.alerta) {
      this.$.alerta.textContent = extra.alerta.texto;
      this.$.alerta.classList.remove('vl-oculto');
    } else this.$.alerta.classList.add('vl-oculto');

    this.$.contra.classList.toggle('vl-oculto', !extra.contraListo);
    if (extra.comboRacha >= 2) {
      this.$.combo.classList.remove('vl-oculto');
      this.$.combo.querySelector('b').textContent = `×${extra.comboMult.toFixed(2)}`;
      this.$.combo.querySelector('small').textContent = `Combo (${extra.comboRacha})`;
    } else this.$.combo.classList.add('vl-oculto');

    if (extra.prompt) {
      this.$.prompt.textContent = extra.prompt;
      this.$.prompt.classList.remove('vl-oculto');
    } else this.$.prompt.classList.add('vl-oculto');

    // Barra de acciones
    const cds = extra.cds || {};
    const htmlSlots = [];
    htmlSlots.push(`<button class="vl-slot" data-slot="atk" title="Ataque / Combo (Clic izq. / Espacio)"><small>LMB</small>⚔</button>`);
    htmlSlots.push(`<button class="vl-slot ${extra.defendiendo ? 'activo' : ''}" data-slot="def" title="Defender / Parry (Clic der.)"><small>RMB</small>🛡</button>`);
    for (const k of TECLAS_HABILIDADES) {
      const hId = p.barra[k];
      const h = HABILIDADES[hId];
      if (!h) continue;
      const bloq = p.nivel < h.nivelReq;
      const cd = cds[hId] || 0;
      htmlSlots.push(`<button class="vl-slot" data-slot="hab:${k}" title="${h.nombre} (Nv ${h.nivelReq}) — ${h.desc}" ${bloq ? 'disabled' : ''}>
        <small>${k.toUpperCase()}</small>${h.icono}
        ${cd > 0.05 ? `<span class="vl-cd">${cd.toFixed(1)}</span>` : bloq ? `<span class="vl-cd">N${h.nivelReq}</span>` : ''}
      </button>`);
    }
    htmlSlots.push(`<button class="vl-slot" data-slot="hp" title="Poción de Vida (1)"><small>1</small>🧪<span class="vl-cnt">${p.consumibles.pocionVida}</span></button>`);
    htmlSlots.push(`<button class="vl-slot" data-slot="mp" title="Poción de Maná (2)"><small>2</small>💧<span class="vl-cnt">${p.consumibles.pocionMana}</span></button>`);
    htmlSlots.push(`<button class="vl-slot ${extra.autoCaza ? 'activo' : ''}" data-slot="auto" title="Caza automática (K)"><small>K</small>🤖</button>`);
    const sig = htmlSlots.join('');
    if (this._lastSlots !== sig) {
      this._lastSlots = sig;
      this.$.acciones.innerHTML = sig;
      for (const b of this.$.acciones.querySelectorAll('button')) {
        b.addEventListener('click', e => {
          e.stopPropagation();
          this.al.accionBarra && this.al.accionBarra(b.dataset.slot);
        });
      }
    }
  }

  brujula(rumboDeg, marcadores) {
    const ancho = this.$.brujula.clientWidth || 440;
    const campo = 150;
    const proj = g => {
      const d = ((g - rumboDeg + 540) % 360) - 180;
      return { vis: Math.abs(d) < campo / 2, px: ancho / 2 + (d / campo) * ancho };
    };
    for (const o of this._cards) {
      const pr = proj(o.g);
      o.c.style.display = pr.vis ? '' : 'none';
      if (pr.vis) o.c.style.left = pr.px + 'px';
    }
    const vistos = new Set();
    for (const m of marcadores) {
      vistos.add(m.id);
      let d = this._marcas.get(m.id);
      if (!d) { d = el('div', 'vl-marca'); this.$.cinta.appendChild(d); this._marcas.set(m.id, d); }
      const pr = proj(m.rumbo);
      d.style.display = pr.vis ? '' : 'none';
      if (pr.vis) {
        d.style.left = pr.px + 'px';
        d.innerHTML = `${m.icono}<small>${Math.round(m.dist)}m</small>`;
      }
    }
    for (const [id, d] of this._marcas) if (!vistos.has(id)) { d.remove(); this._marcas.delete(id); }
  }

  dibujarMinimapa(region, esc, jPos, jYaw, enemigos, mundo) {
    const c = this.$.miniCanvas;
    const g = c.getContext('2d');
    const w = c.width, h = c.height;
    const tam = (esc && esc.terreno && esc.terreno.tam) || 512;
    const toPx = (x, z) => [((x + tam / 2) / tam) * w, ((z + tam / 2) / tam) * h];

    g.fillStyle = '#121821';
    g.fillRect(0, 0, w, h);

    // Caminos
    if (esc && esc.caminos) {
      g.strokeStyle = 'rgba(212, 168, 79, 0.45)';
      g.lineWidth = 3;
      for (const cam of esc.caminos) {
        if (!cam.puntos || cam.puntos.length < 2) continue;
        g.beginPath();
        cam.puntos.forEach((pt, i) => {
          const [px, py] = toPx(pt.x, pt.z);
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        });
        g.stroke();
      }
    }

    // Portales
    for (const p of mundo.portales || []) {
      const [px, py] = toPx(p.x, p.z);
      g.fillStyle = p.dir === 'sig' ? '#5fd8ff' : '#ffbe55';
      g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill();
    }
    // Altar Grieta
    if (mundo.altarGrieta) {
      const [px, py] = toPx(mundo.altarGrieta.x, mundo.altarGrieta.z);
      g.fillStyle = '#c56bff';
      g.beginPath(); g.arc(px, py, 4.5, 0, Math.PI * 2); g.fill();
    }
    // NPCs
    for (const n of mundo.npcs || []) {
      const [px, py] = toPx(n.x, n.z);
      g.fillStyle = '#7fe0a0';
      g.fillRect(px - 2.5, py - 2.5, 5, 5);
    }
    // Enemigos
    for (const e of enemigos || []) {
      if (e.muerto) continue;
      const [px, py] = toPx(e.pos.x, e.pos.z);
      g.fillStyle = e.esJefe ? '#ff3333' : e.esElite ? '#ffbe44' : '#e06666';
      g.beginPath(); g.arc(px, py, e.esJefe ? 4.5 : 2.5, 0, Math.PI * 2); g.fill();
    }
    // Jugador
    const [jx, jy] = toPx(jPos.x, jPos.z);
    g.save();
    g.translate(jx, jy);
    g.rotate(-jYaw + Math.PI);
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(0, -6); g.lineTo(4.5, 5); g.lineTo(-4.5, 5); g.closePath(); g.fill();
    g.restore();

    this.$.miniLbl.textContent = `${region.nombre} (${Math.round(jPos.x)}, ${Math.round(jPos.z)})`;
  }

  // ---- Modales ----
  _limpiarDemos() {
    for (const d of this._demosActivas) {
      try { d.destruir(); } catch {}
    }
    this._demosActivas = [];
  }

  cerrarModal() {
    this._limpiarDemos();
    this.modalAbierto = null;
    this.$.modal.classList.add('vl-oculto');
    this.$.caja.innerHTML = '';
    this.al.alCerrarModal && this.al.alCerrarModal();
  }

  _abrirCaja(titulo, cuerpoEl) {
    this._limpiarDemos();
    this.$.caja.innerHTML = '';
    const head = el('div', 'vl-caja-head', `<h3>${titulo}</h3>`);
    const btnX = el('button', 'vl-btn sec chico', '✕ Cerrar');
    btnX.addEventListener('click', () => this.cerrarModal());
    head.appendChild(btnX);
    this.$.caja.append(head, cuerpoEl);
    this.$.modal.classList.remove('vl-oculto');
  }

  abrirNuevoHeroe(alConfirmar, alCambiarClase) {
    this.modalAbierto = 'nuevo';
    let selTribu = 'tarkanos', selClase = 'templario';
    const wrap = el('div');
    const render = () => {
      wrap.innerHTML = `
        <div style="margin-bottom:10px">
          <label style="font-size:12px;color:var(--suave)">Nombre del héroe</label>
          <input class="vl-input" id="vl-inp-nom" maxlength="24" value="Kael de Valdris">
        </div>
        <h4 style="margin:10px 0 6px;color:var(--oro2)">Tribu</h4>
        <div class="vl-grid2">
          ${Object.values(TRIBUS).map(t => `
            <div class="vl-card-ui vl-interact ${selTribu === t.id ? 'sel' : ''}" data-tribu="${t.id}" style="cursor:pointer">
              <h5>${t.nombre}</h5><p><em>${t.lema}</em></p><p>${t.desc}</p>
            </div>`).join('')}
        </div>
        <h4 style="margin:12px 0 6px;color:var(--oro2)">Clase (Modelos 3D)</h4>
        <div class="vl-grid2">
          ${Object.values(CLASES).map(c => `
            <div class="vl-card-ui vl-interact ${selClase === c.id ? 'sel' : ''}" data-clase="${c.id}" style="cursor:pointer">
              <h5>${c.icono} ${c.nombre}</h5><p>${c.desc}</p>
              <p>HP ${c.base.vida} · MP ${c.base.mana} · ATQ ${c.base.ataque}</p>
            </div>`).join('')}
        </div>
        <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px">
          <button class="vl-btn" id="vl-btn-crear">▶ Comenzar la travesía</button>
        </div>`;
      for (const d of wrap.querySelectorAll('[data-tribu]')) d.addEventListener('click', () => { selTribu = d.dataset.tribu; render(); });
      for (const d of wrap.querySelectorAll('[data-clase]')) d.addEventListener('click', () => {
        selClase = d.dataset.clase;
        alCambiarClase && alCambiarClase(selClase);
        render();
      });
      wrap.querySelector('#vl-btn-crear').addEventListener('click', () => {
        const nombre = wrap.querySelector('#vl-inp-nom').value.trim() || 'Héroe de Valdris';
        alConfirmar({ nombre, tribu: selTribu, clase: selClase });
      });
    };
    render();
    this._abrirCaja('Crear Héroe de Valdris', wrap);
  }

  abrirPartidas(alCargar, alBorrar, alImportar) {
    this.modalAbierto = 'partidas';
    const wrap = el('div');
    const ranuras = leerRanuras();
    wrap.innerHTML = `<div class="vl-grid2">${ranuras.map((r, i) => r ? `
      <div class="vl-card-ui">
        <h5>Ranura ${i + 1}: ${r.nombre}</h5>
        <p>${CLASES[r.clase]?.nombre || r.clase} · ${TRIBUS[r.tribu]?.nombre || r.tribu} · Nv ${r.nivel}</p>
        <p>${REGION_POR_ID[r.regionActual]?.nombre || r.regionActual} · Cap. ${(r.historia?.paso || 0) + 1}/16</p>
        <div class="vl-row">
          <button class="vl-btn chico" data-load="${i}">▶ Cargar</button>
          <button class="vl-btn peligro chico" data-del="${i}">🗑 Borrar</button>
        </div>
      </div>` : `
      <div class="vl-card-ui"><h5>Ranura ${i + 1} (Vacía)</h5><p>Sin partida guardada.</p></div>`).join('')}
    </div>
    <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
      <button class="vl-btn sec chico" id="vl-imp-btn">📥 Importar .valdris.json</button>
      <input type="file" id="vl-imp-file" accept=".json" style="display:none">
    </div>`;
    for (const b of wrap.querySelectorAll('[data-load]')) b.addEventListener('click', () => alCargar(Number(b.dataset.load)));
    for (const b of wrap.querySelectorAll('[data-del]')) b.addEventListener('click', () => { alBorrar(Number(b.dataset.del)); this.abrirPartidas(alCargar, alBorrar, alImportar); });
    const impBtn = wrap.querySelector('#vl-imp-btn'), impFile = wrap.querySelector('#vl-imp-file');
    impBtn.addEventListener('click', () => impFile.click());
    impFile.addEventListener('change', async () => {
      const f = impFile.files[0]; if (!f) return;
      alImportar(await f.text());
    });
    this._abrirCaja('Partidas guardadas', wrap);
  }

  abrirPersonaje(p, ops, tabInicial = 'atributos', habInicial = null) {
    this.modalAbierto = 'personaje';
    let tab = tabInicial || 'atributos';
    let selHab = habInicial && HABILIDADES[habInicial] ? habInicial : (p.barra.q || 'tajo_cruzado');
    const wrap = el('div');

    const render = () => {
      this._limpiarDemos();
      const st = calcularStats(p);
      const cDef = CLASES[p.clase];
      wrap.innerHTML = `
        <div class="vl-tabs">
          <button class="vl-tab ${tab === 'atributos' ? 'on' : ''}" data-pt="atributos">🧬 Atributos y Equipo</button>
          <button class="vl-tab ${tab === 'habilidades' ? 'on' : ''}" data-pt="habilidades">✨ Habilidades y Demos</button>
          <button class="vl-tab ${tab === 'combate' ? 'on' : ''}" data-pt="combate">⚔️ Guía de Combate</button>
        </div>
        <div id="vl-pj-body"></div>`;
      for (const b of wrap.querySelectorAll('[data-pt]')) {
        b.addEventListener('click', () => { tab = b.dataset.pt; render(); });
      }
      const body = wrap.querySelector('#vl-pj-body');

      if (tab === 'atributos') {
        body.innerHTML = `
          <div class="vl-grid2">
            <div class="vl-card-ui">
              <h5>${cDef.icono} ${p.nombre} — Nv ${p.nivel}</h5>
              <p>${TRIBUS[p.tribu].nombre} · ${cDef.nombre} · ${ALAS[p.alasGrado].nombre}</p>
              <p>HP: ${Math.round(p.vida)}/${st.vidaMax} · MP: ${Math.round(p.mana)}/${st.manaMax}</p>
              <p>ATQ: ${st.ataque} · DEF: ${st.defensa} · CRIT: ${Math.round(st.critico * 100)} % · BLQ: ${Math.round(st.bloqueo * 100)} %</p>
              <p>Vel: ${st.velocidad.toFixed(1)} m/s · Brillo arma: <b>${st.brilloArma.nombre}</b></p>
            </div>
            <div class="vl-card-ui">
              <h5>Atributos (Puntos: ${p.puntosAttr})</h5>
              ${Object.values(ATRIBUTOS).map(a => `
                <div class="vl-row">
                  <span>${a.icono} ${a.nombre}: <b>${p.atributos[a.id] || 0}/${a.max}</b></span>
                  <button class="vl-btn chico" data-attr="${a.id}" ${p.puntosAttr <= 0 ? 'disabled' : ''}>+1</button>
                </div>`).join('')}
            </div>
          </div>
          <h4 style="margin:14px 0 6px;color:var(--oro2)">Equipo e Inventario (${p.inventario.length})</h4>
          <div class="vl-grid2">
            ${['arma', 'armadura', 'amuleto'].map(r => {
              const it = p.equipo[r];
              if (!it) return '';
              return `<div class="vl-card-ui sel">
                <h5>[${r.toUpperCase()}] ${it.nombre} +${it.refinado || 0}</h5>
                <p style="color:${RAREZAS[it.rareza].color}">${RAREZAS[it.rareza].nombre} · ATQ ${it.ataque} · DEF ${it.defensa} · HP ${it.vida} · Gemas ${(it.gemas || []).length}/${it.huecos}</p>
              </div>`;
            }).join('')}
          </div>
          <div class="vl-grid2" style="margin-top:8px">
            ${p.inventario.map(it => `
              <div class="vl-card-ui">
                <h5 style="color:${RAREZAS[it.rareza].color}">${it.nombre} (Nv ${it.nivel})</h5>
                <p>${it.ranura.toUpperCase()} · ATQ ${it.ataque} · DEF ${it.defensa} · HP ${it.vida} · MP ${it.mana}</p>
                <div class="vl-row">
                  <button class="vl-btn chico" data-eq="${it.id}">Equipar</button>
                  <button class="vl-btn sec chico" data-sell="${it.id}">Vender (${valorVenta(it)} 💰)</button>
                </div>
              </div>`).join('') || '<p style="color:var(--suave);font-size:12px">Tu mochila está vacía. Derrota enemigos y jefes para conseguir botín.</p>'}
          </div>`;
        for (const b of body.querySelectorAll('[data-attr]')) b.addEventListener('click', () => { ops.gastarAttr(b.dataset.attr); render(); });
        for (const b of body.querySelectorAll('[data-eq]')) b.addEventListener('click', () => { ops.equipar(b.dataset.eq); render(); });
        for (const b of body.querySelectorAll('[data-sell]')) b.addEventListener('click', () => { ops.vender(b.dataset.sell); render(); });
      } else if (tab === 'habilidades') {
        const h = HABILIDADES[selHab] || HABILIDADES.tajo_cruzado;
        const desbl = p.nivel >= h.nivelReq;
        const nv = p.habNiveles[h.id] || 1;
        body.innerHTML = `
          <div class="vl-row" style="margin-bottom:8px">
            <span style="font-size:12px;color:var(--oro2)">Puntos de habilidad disponibles: <b>${p.puntosHab}</b></span>
            <span style="font-size:12px;color:var(--suave)">Selecciona una habilidad para ver su demo en vivo</span>
          </div>
          <div class="vl-demo-selector" style="margin-bottom:10px">
            ${Object.values(HABILIDADES).map(x => {
              const ok = p.nivel >= x.nivelReq;
              return `<button class="vl-btn ${selHab === x.id ? '' : 'sec'} chico" data-selhab="${x.id}">${x.icono} ${x.nombre}${ok ? '' : ` (N${x.nivelReq})`}</button>`;
            }).join('')}
          </div>
          <div class="vl-demo-panel" style="margin-bottom:12px">
            <div class="vl-row">
              <h4 style="margin:0;color:var(--oro2);font-size:16px">${h.icono} ${h.nombre}</h4>
              <span class="vl-badge">${desbl ? `Nivel ${nv}/5 · Desbloqueada` : `Requiere Nivel ${h.nivelReq}`}</span>
            </div>
            <div class="vl-demo-grid">
              <div id="vl-hab-canvas-slot"></div>
              <div style="display:flex;flex-direction:column;gap:7px">
                <img class="vl-demo-art" src="${urlIlustracion(h.ilustracion)}" alt="${h.nombre}">
                <div style="font-size:12px;color:var(--texto)">${h.desc}</div>
                <div style="font-size:11px;color:var(--suave)">
                  💧 ${h.mana} MP · ⏱ ${h.cd} s · ⚔ ×${h.mult} · 📏 ${h.rango} m${h.aturde ? ` · 💫 ${h.aturde} s` : ''}
                </div>
              </div>
            </div>
            <div class="vl-tactica"><b>Consejo táctico:</b> ${h.tactica}</div>
            <div class="vl-row">
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button class="vl-btn chico" data-uphab="${h.id}" ${(!desbl || p.puntosHab <= 0 || nv >= 5) ? 'disabled' : ''}>⬆ Mejorar (${nv}/5)</button>
                <button class="vl-btn sec chico" id="vl-btn-probar">⚡ Probar ahora</button>
              </div>
              <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
                <span style="font-size:11px;color:var(--suave)">Asignar:</span>
                ${TECLAS_HABILIDADES.map(t => `<button class="vl-btn ${p.barra[t] === h.id ? '' : 'sec'} chico" data-bind="${t}:${h.id}" ${!desbl ? 'disabled' : ''}>${t.toUpperCase()}</button>`).join('')}
              </div>
            </div>
          </div>
          <div class="vl-grid2">
            ${Object.values(HABILIDADES).map(x => {
              const ok = p.nivel >= x.nivelReq;
              const xNv = p.habNiveles[x.id] || 1;
              return `<div class="vl-card-ui vl-interact ${selHab === x.id ? 'sel' : ''}" data-selcard="${x.id}" style="cursor:pointer">
                <div class="vl-row"><h5>${x.icono} ${x.nombre}</h5><span class="vl-badge">${ok ? `Nv ${xNv}` : `Req N${x.nivelReq}`}</span></div>
                <p>${x.desc}</p>
              </div>`;
            }).join('')}
          </div>`;

        const slot = body.querySelector('#vl-hab-canvas-slot');
        this._demosActivas.push(new DemoHabilidadCanvas(slot, h.demoTipo, h.ilustracion, h.color));

        for (const b of body.querySelectorAll('[data-selhab]')) b.addEventListener('click', () => { selHab = b.dataset.selhab; render(); });
        for (const c of body.querySelectorAll('[data-selcard]')) c.addEventListener('click', () => { selHab = c.dataset.selcard; render(); });
        for (const b of body.querySelectorAll('[data-uphab]')) b.addEventListener('click', () => { ops.mejorarHab(b.dataset.uphab); render(); });
        for (const b of body.querySelectorAll('[data-bind]')) b.addEventListener('click', () => { const [t, id] = b.dataset.bind.split(':'); ops.asignarHab(t, id); render(); });
        const bProbar = body.querySelector('#vl-btn-probar');
        if (bProbar && ops.probarHab) bProbar.addEventListener('click', () => ops.probarHab(h.id));
      } else {
        body.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:12px">
            ${INTRO_COMBATE.map(m => `
              <div class="vl-demo-panel">
                <div class="vl-row">
                  <h4 style="margin:0;color:var(--oro2);font-size:16px">${m.icono} ${m.nombre}</h4>
                  <span class="vl-badge">Mecánica clave</span>
                </div>
                <div class="vl-demo-grid">
                  <div id="vl-cmb-${m.id}"></div>
                  <div style="display:flex;flex-direction:column;gap:7px">
                    <img class="vl-demo-art" src="${urlIlustracion(m.ilustracion)}" alt="${m.nombre}">
                    <div style="font-size:12px;color:var(--texto)">${m.resumen}</div>
                  </div>
                </div>
                <div class="vl-tactica"><b>Domínalo así:</b> ${m.tactica}</div>
              </div>`).join('')}
            <div class="vl-row" style="justify-content:flex-end;gap:8px">
              <button class="vl-btn sec chico" id="vl-cmb-prologo">🎬 Ver Prólogo</button>
              <button class="vl-btn chico" id="vl-cmb-habs">✨ Ver Demos de Habilidades</button>
            </div>
          </div>`;
        for (const m of INTRO_COMBATE) {
          const slot = body.querySelector(`#vl-cmb-${m.id}`);
          this._demosActivas.push(new DemoHabilidadCanvas(slot, m.demoTipo, m.ilustracion, m.id === 'parry_contra' ? '#5fd8ff' : '#ffd27a'));
        }
        body.querySelector('#vl-cmb-habs').addEventListener('click', () => { tab = 'habilidades'; render(); });
        const bPr = body.querySelector('#vl-cmb-prologo');
        if (bPr && ops.verPrologo) bPr.addEventListener('click', () => { this.cerrarModal(); ops.verPrologo(); });
      }
    };

    this._abrirCaja('Héroe, Habilidades y Guía de Combate', wrap);
    render();
  }

  abrirIntroHabilidad(listaIds, ops, p) {
    const ids = (listaIds || []).filter(id => HABILIDADES[id]);
    if (!ids.length) return;
    this.modalAbierto = 'intro_hab';
    let sel = ids[0];
    const wrap = el('div', 'vl-intro-hab');
    const render = () => {
      this._limpiarDemos();
      const h = HABILIDADES[sel];
      wrap.innerHTML = `
        <p style="margin:0;color:var(--cian);font-size:13px;font-weight:700">✨ ¡Has desbloqueado ${ids.length > 1 ? 'nuevas habilidades' : 'una nueva habilidad'}!</p>
        ${ids.length > 1 ? `<div class="vl-demo-selector">${ids.map(id => `<button class="vl-btn ${id === sel ? '' : 'sec'} chico" data-ih="${id}">${HABILIDADES[id].icono} ${HABILIDADES[id].nombre}</button>`).join('')}</div>` : ''}
        <div class="vl-demo-panel">
          <div class="vl-row">
            <h4 style="margin:0;color:var(--oro2);font-size:18px">${h.icono} ${h.nombre}</h4>
            <span class="vl-badge">Nv ${h.nivelReq} · ${h.mana} MP · CD ${h.cd} s</span>
          </div>
          <div class="vl-demo-grid">
            <div id="vl-ih-slot"></div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <img class="vl-demo-art" src="${urlIlustracion(h.ilustracion)}" alt="${h.nombre}">
              <div style="font-size:13px;color:var(--texto)">${h.desc}</div>
            </div>
          </div>
          <div class="vl-tactica"><b>Consejo táctico:</b> ${h.tactica}</div>
          <div class="vl-row">
            <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
              <span style="font-size:11px;color:var(--suave)">Asignar a tecla:</span>
              ${TECLAS_HABILIDADES.map(t => `<button class="vl-btn ${p && p.barra[t] === h.id ? '' : 'sec'} chico" data-ib="${t}:${h.id}">${t.toUpperCase()}</button>`).join('')}
            </div>
            <div style="display:flex;gap:6px">
              <button class="vl-btn sec chico" id="vl-ih-probar">⚡ Probar ahora</button>
              <button class="vl-btn chico" id="vl-ih-ok">¡Entendido!</button>
            </div>
          </div>
        </div>`;
      const slot = wrap.querySelector('#vl-ih-slot');
      this._demosActivas.push(new DemoHabilidadCanvas(slot, h.demoTipo, h.ilustracion, h.color));
      for (const b of wrap.querySelectorAll('[data-ih]')) b.addEventListener('click', () => { sel = b.dataset.ih; render(); });
      for (const b of wrap.querySelectorAll('[data-ib]')) b.addEventListener('click', () => { const [t, id] = b.dataset.ib.split(':'); ops.asignarHab && ops.asignarHab(t, id); render(); });
      wrap.querySelector('#vl-ih-probar').addEventListener('click', () => ops.probarHab && ops.probarHab(h.id));
      wrap.querySelector('#vl-ih-ok').addEventListener('click', () => this.cerrarModal());
    };
    this._abrirCaja('¡Nueva Habilidad Desbloqueada!', wrap);
    render();
  }

  abrirForja(p, ops, tabInicial = 'refinar') {
    this.modalAbierto = 'forja';
    let tab = tabInicial;
    let usarAmuleto = false;
    let ranuraGema = 'arma';
    const wrap = el('div');
    const render = () => {
      wrap.innerHTML = `
        <div class="vl-row" style="margin-bottom:8px;font-size:13px;color:var(--oro2)">
          <span>💰 Oro: <b>${p.oro}</b></span>
          <span>⛏️ Piedras: <b>${p.materiales.piedrasForja}</b></span>
          <span>🧿 Amuletos: <b>${p.materiales.amuletoForja}</b></span>
          <span>🔮 Frag. Grieta: <b>${p.materiales.fragmentosGrieta}</b></span>
        </div>
        <div class="vl-tabs">
          <button class="vl-tab ${tab === 'refinar' ? 'on' : ''}" data-t="refinar">⚒ Refinar (+0→+20)</button>
          <button class="vl-tab ${tab === 'gemas' ? 'on' : ''}" data-t="gemas">💎 Gemas</button>
          <button class="vl-tab ${tab === 'alas' ? 'on' : ''}" data-t="alas">🪽 Alas de Grieta</button>
          <button class="vl-tab ${tab === 'tienda' ? 'on' : ''}" data-t="tienda">🛒 Tienda y Venta</button>
        </div>
        <div id="vl-forja-body"></div>`;
      const body = wrap.querySelector('#vl-forja-body');
      for (const t of wrap.querySelectorAll('.vl-tab')) t.addEventListener('click', () => { tab = t.dataset.t; render(); });

      if (tab === 'refinar') {
        body.innerHTML = `
          <label style="font-size:12px;color:var(--suave);display:flex;align-items:center;gap:6px;margin-bottom:10px">
            <input type="checkbox" id="vl-chk-am" ${usarAmuleto ? 'checked' : ''}> Usar Amuleto Protector al fallar en +11 a +20 (${p.materiales.amuletoForja} disp.)
          </label>
          <div class="vl-grid2">
            ${['arma', 'armadura', 'amuleto'].map(r => {
              const it = p.equipo[r];
              const info = infoRefinado(it.refinado || 0);
              const brillo = brilloPorRefinado(it.refinado || 0);
              return `<div class="vl-card-ui">
                <h5>${it.nombre} <span style="color:var(--cian)">+${it.refinado || 0}</span></h5>
                <p>Brillo visual: <b>${brillo.nombre}</b> (+7 ámbar, +11 cian, +15 fuego)</p>
                ${info ? `
                  <p>Siguiente: <b>+${info.objetivo}</b> · Probabilidad: <b>${Math.round(info.prob * 100)} %</b>${info.riesgoBaja ? ' · <span style="color:#ff7777">Riesgo -1</span>' : ''}</p>
                  <p>Coste: ${info.oro} 💰 · ${info.piedras} ⛏️</p>
                  <button class="vl-btn chico" data-ref="${r}">⚒ Refinar a +${info.objetivo}</button>`
                : '<p style="color:var(--oro2)">¡Máximo nivel +20 alcanzado!</p>'}
              </div>`;
            }).join('')}
          </div>`;
        body.querySelector('#vl-chk-am').addEventListener('change', e => { usarAmuleto = e.target.checked; });
        for (const b of body.querySelectorAll('[data-ref]')) b.addEventListener('click', () => { ops.refinar(b.dataset.ref, usarAmuleto); render(); });
      } else if (tab === 'gemas') {
        const pieza = p.equipo[ranuraGema];
        const grupos = {};
        for (const g of p.gemas) {
          const k = `${g.tipo}:${g.grado}`;
          grupos[k] = (grupos[k] || 0) + 1;
        }
        body.innerHTML = `
          <div class="vl-tabs">
            ${['arma', 'armadura', 'amuleto'].map(r => `<button class="vl-tab ${ranuraGema === r ? 'on' : ''}" data-gr="${r}">${p.equipo[r].nombre} (${(p.equipo[r].gemas || []).length}/${p.equipo[r].huecos})</button>`).join('')}
          </div>
          <div class="vl-card-ui" style="margin-bottom:10px">
            <h5>Gemas engastadas en ${pieza.nombre}</h5>
            <div class="vl-row">
              ${(pieza.gemas || []).map((g, i) => `<button class="vl-btn sec chico" data-unsl="${i}">${GEMAS[g.tipo].icono} ${GEMAS[g.tipo].nombre} ${GRADOS_ROMANOS[g.grado - 1]} ✕</button>`).join('') || '<span style="color:var(--suave);font-size:12px">Ninguna engastada aún.</span>'}
            </div>
          </div>
          <h4 style="margin:8px 0;color:var(--oro2)">Fusión (3 iguales → +1 grado)</h4>
          <div class="vl-row" style="margin-bottom:10px">
            ${Object.entries(grupos).map(([k, cnt]) => {
              const [tipo, gr] = k.split(':'); const gN = Number(gr);
              return `<button class="vl-btn ${cnt >= 3 && gN < 4 ? '' : 'sec'} chico" data-fus="${tipo}:${gN}" ${cnt < 3 || gN >= 4 ? 'disabled' : ''}>${GEMAS[tipo].icono} ${GEMAS[tipo].nombre} ${GRADOS_ROMANOS[gN - 1]} ×${cnt} → ${gN < 4 ? GRADOS_ROMANOS[gN] : 'MAX'}</button>`;
            }).join('') || '<span style="color:var(--suave);font-size:12px">Sin gemas en tu bolsa.</span>'}
          </div>
          <h4 style="margin:8px 0;color:var(--oro2)">Tus gemas (clic para engastar)</h4>
          <div class="vl-row">
            ${p.gemas.map(g => `<button class="vl-btn sec chico" data-sl="${g.id}">${GEMAS[g.tipo].icono} ${GEMAS[g.tipo].nombre} ${GRADOS_ROMANOS[g.grado - 1]}</button>`).join('') || '<span style="color:var(--suave);font-size:12px">Vacío.</span>'}
          </div>`;
        for (const b of body.querySelectorAll('[data-gr]')) b.addEventListener('click', () => { ranuraGema = b.dataset.gr; render(); });
        for (const b of body.querySelectorAll('[data-sl]')) b.addEventListener('click', () => { ops.engastar(ranuraGema, b.dataset.sl); render(); });
        for (const b of body.querySelectorAll('[data-unsl]')) b.addEventListener('click', () => { ops.quitarGema(ranuraGema, Number(b.dataset.unsl)); render(); });
        for (const b of body.querySelectorAll('[data-fus]')) b.addEventListener('click', () => { const [t, g] = b.dataset.fus.split(':'); ops.fusionar(t, Number(g)); render(); });
      } else if (tab === 'alas') {
        const sig = ALAS[p.alasGrado + 1];
        body.innerHTML = `<div class="vl-grid2">
          ${ALAS.slice(1).map(a => `
            <div class="vl-card-ui ${p.alasGrado >= a.grado ? 'sel' : ''}">
              <h5 style="color:${a.color}">🪽 ${a.nombre}</h5>
              <p>${a.desc}</p>
              <p>Coste: <b>${a.costo} Fragmentos de Grieta</b></p>
              <span class="vl-badge">${p.alasGrado >= a.grado ? '✓ FORJADAS' : (sig && sig.grado === a.grado ? 'Siguiente grado' : 'Requiere grado previo')}</span>
            </div>`).join('')}
        </div>
        <div style="margin-top:12px">
          ${sig ? `<button class="vl-btn" id="vl-btn-alas" ${p.materiales.fragmentosGrieta < sig.costo ? 'disabled' : ''}>🪽 Forjar ${sig.nombre} (${p.materiales.fragmentosGrieta}/${sig.costo})</button>` : '<b style="color:var(--oro2)">★ ¡Posees las Alas del Alba de Valdris!</b>'}
        </div>`;
        const bA = body.querySelector('#vl-btn-alas');
        if (bA) bA.addEventListener('click', () => { ops.forjarAlas(); render(); });
      } else if (tab === 'tienda') {
        body.innerHTML = `
          <div class="vl-grid2">
            ${TIENDA.map(t => `<div class="vl-card-ui">
              <h5>${t.icono} ${t.nombre}</h5><p>${t.desc}</p>
              <button class="vl-btn chico" data-buy="${t.id}" ${p.oro < t.precio ? 'disabled' : ''}>Comprar · ${t.precio} 💰</button>
            </div>`).join('')}
          </div>
          <div style="margin-top:12px">
            <button class="vl-btn sec chico" id="vl-sell-all">💰 Vender equipo común y raro sobrante (${p.inventario.length} en mochila)</button>
          </div>`;
        for (const b of body.querySelectorAll('[data-buy]')) b.addEventListener('click', () => { ops.comprar(b.dataset.buy); render(); });
        body.querySelector('#vl-sell-all').addEventListener('click', () => { ops.venderSobrantes(); render(); });
      }
    };
    render();
    this._abrirCaja('Forja, Gemas, Alas y Tienda de Valdris', wrap);
  }

  abrirCronica(p, ops) {
    this.modalAbierto = 'cronica';
    const wrap = el('div');
    const hoy = new Date().toISOString().slice(0, 10);
    const yaHoy = p.diario.ultimoDia === hoy;
    wrap.innerHTML = `
      <div class="vl-row" style="margin-bottom:10px">
        <span style="font-size:12px;color:var(--suave)">Repasa las escenas ilustradas de tu aventura en Valdris.</span>
        <button class="vl-btn sec chico" id="vl-cr-prologo">🎬 Ver Prólogo</button>
      </div>
      <div class="vl-card-ui sel" style="margin-bottom:12px">
        <div class="vl-row">
          <div><h5>🎁 Cofre Diario (Racha: ${p.diario.racha} días)</h5><p>Oro, Piedras de Forja, Pociones y Fragmentos de Grieta.</p></div>
          <button class="vl-btn chico" id="vl-diario" ${yaHoy ? 'disabled' : ''}>${yaHoy ? 'Ya reclamado hoy' : 'Reclamar Cofre'}</button>
        </div>
      </div>
      <h4 style="margin:6px 0;color:var(--oro2)">Contratos Regionales</h4>
      <div class="vl-grid2" style="margin-bottom:14px">
        ${REGIONES.map(r => {
          const prog = p.contratosProgreso[r.id] || 0;
          const comp = p.contratosCompletados.includes(r.id);
          return `<div class="vl-card-ui">
            <h5>${r.nombre}: ${r.contrato.titulo}</h5>
            <p>${r.contrato.desc} (${prog}/${r.contrato.objetivo})</p>
            <button class="vl-btn chico" data-ctr="${r.id}" ${(comp || prog < r.contrato.objetivo) ? 'disabled' : ''}>${comp ? '✓ Cobrado' : `Reclamar (${r.contrato.recompensaOro} 💰)`}</button>
          </div>`;
        }).join('')}
      </div>
      <h4 style="margin:6px 0;color:var(--oro2)">Campaña de 16 Capítulos</h4>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${CAPITULOS.map((c, i) => {
          const hecho = i < p.historia.paso || p.historia.completada;
          const act = i === p.historia.paso && !p.historia.completada;
          const img = c.ilustracion || (REGION_POR_ID[c.region] && REGION_POR_ID[c.region].ilustracion) || 'prologo_grieta.webp';
          return `<div class="vl-cap-card ${act ? 'sel' : ''}">
            <div class="vl-cap-thumb">
              <img src="${urlIlustracion(img)}" alt="${c.titulo}" loading="lazy">
              ${c.hito ? '<span class="vl-cap-hito">★ HITO</span>' : ''}
            </div>
            <div class="vl-cap-body">
              <div class="vl-row">
                <h5>Cap. ${i + 1}: ${c.titulo}</h5>
                <span class="vl-badge">${hecho ? '✓ Completado' : act ? `Activo (${p.historia.progreso}/${c.meta})` : REGION_POR_ID[c.region].nombre}</span>
              </div>
              <p>${hecho ? c.cierre : c.encargo}</p>
              ${(hecho || act) && ops.verEscena ? `<div style="margin-top:2px"><button class="vl-btn sec chico" data-esc="${i}">🎬 Ver escena</button></div>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>`;
    const bPr = wrap.querySelector('#vl-cr-prologo');
    if (bPr && ops.verPrologo) bPr.addEventListener('click', () => { this.cerrarModal(); ops.verPrologo(); });
    wrap.querySelector('#vl-diario').addEventListener('click', () => { ops.reclamarDiario(); this.abrirCronica(p, ops); });
    for (const b of wrap.querySelectorAll('[data-ctr]')) b.addEventListener('click', () => { ops.reclamarContrato(b.dataset.ctr); this.abrirCronica(p, ops); });
    for (const b of wrap.querySelectorAll('[data-esc]')) b.addEventListener('click', () => ops.verEscena(Number(b.dataset.esc)));
    this._abrirCaja('Crónica, Contratos y Cofre Diario', wrap);
  }

  abrirMapa(p, ops) {
    this.modalAbierto = 'mapa';
    const wrap = el('div');
    let regSel = REGION_POR_ID[p.regionActual] || REGIONES[0];
    const renderPreview = r => {
      const box = wrap.querySelector('#vl-mapa-prev');
      if (!box || !r) return;
      const desbl = p.regionesDesbloqueadas.includes(r.id);
      const actual = p.regionActual === r.id;
      box.innerHTML = `
        <img src="${urlIlustracion(r.ilustracion)}" alt="${r.nombre}">
        <div>
          <div class="vl-row">
            <h5>${r.orden}. ${r.nombre}</h5>
            <span class="vl-badge">Nv ${r.nivelMin}–${r.nivelMax}${actual ? ' · Aquí' : desbl ? '' : ' · Bloqueada'}</span>
          </div>
          <p>${r.introTexto || r.subtitulo}</p>
          ${desbl && !actual ? `<button class="vl-btn chico" id="vl-mapa-ir" style="margin-top:7px">🌀 Viajar a ${r.nombre}</button>` : ''}
        </div>`;
      const btnIr = box.querySelector('#vl-mapa-ir');
      if (btnIr) btnIr.addEventListener('click', () => { this.cerrarModal(); ops.viajar(r.id); });
    };
    wrap.innerHTML = `<div class="vl-mapa-reino">
      ${REGIONES.map(r => {
        const bloq = !p.regionesDesbloqueadas.includes(r.id);
        const actual = p.regionActual === r.id;
        return `<button class="vl-mapa-nodo ${actual ? 'actual' : ''}" data-reg="${r.id}" style="left:${r.posMapa.x}%;top:${r.posMapa.y}%;border-color:${r.colorMapa}" ${bloq ? 'disabled' : ''}>
          ${r.orden}. ${r.nombre}<br><small style="color:var(--suave)">Nv ${r.nivelMin}–${r.nivelMax} ${bloq ? '🔒' : actual ? '· Aquí' : '· Viajar'}</small>
        </button>`;
      }).join('')}
    </div>
    <div class="vl-mapa-preview" id="vl-mapa-prev"></div>
    <p style="font-size:12px;color:var(--suave);margin-top:8px">Derrota al jefe regional para desbloquear la siguiente región del reino (o edita cualquier mapa en Mundos 2.0).</p>`;
    for (const b of wrap.querySelectorAll('[data-reg]')) {
      const rObj = REGION_POR_ID[b.dataset.reg];
      b.addEventListener('mouseenter', () => { regSel = rObj; renderPreview(regSel); });
      b.addEventListener('focus', () => { regSel = rObj; renderPreview(regSel); });
      b.addEventListener('click', () => { this.cerrarModal(); ops.viajar(b.dataset.reg); });
    }
    this._abrirCaja('Mapa del Reino de Valdris (Viaje Rápido)', wrap);
    renderPreview(regSel);
  }

  abrirPausa(calPref, ops) {
    this.modalAbierto = 'pausa';
    const wrap = el('div');
    wrap.innerHTML = `
      <div class="vl-grid2">
        <button class="vl-btn" id="vp-seg">▶ Seguir jugando</button>
        <button class="vl-btn sec" id="vp-save">💾 Guardar partida</button>
        <button class="vl-btn sec" id="vp-exp">📤 Exportar .valdris.json</button>
        <a class="vl-btn sec" href="editor.html?blueprint=apps/valdris/mundos/${ops.blueprintActual}">✏️ Editar mapa en Mundos 2.0</a>
      </div>
      <h4 style="margin:14px 0 6px;color:var(--oro2)">Calidad gráfica</h4>
      <div class="vl-row">
        ${OPCIONES.map(o => `<button class="vl-btn ${calPref === o ? '' : 'sec'} chico" data-cal="${o}">${o === 'auto' ? 'Automática' : NIVELES[o].nombre}</button>`).join('')}
      </div>
      <h4 style="margin:14px 0 6px;color:var(--oro2)">Controles</h4>
      <p style="font-size:12px;color:var(--suave);line-height:1.6">
        <b>WASD</b> moverse · <b>Shift</b> correr · <b>Espacio</b> saltar / atacar · <b>Alt</b> esquivar ·
        <b>Clic izq. / J</b> combo · <b>Clic der.</b> defender / parry · <b>Q E Z V</b> habilidades ·
        <b>1 / 2</b> pociones · <b>E</b> interactuar (NPC, portal, cofre, hoguera, grieta) · <b>K</b> caza automática ·
        <b>P</b> héroe · <b>H</b> demos de habilidades · <b>G</b> forja · <b>C</b> crónica · <b>M</b> mapa · <b>F</b> 1.ª/3.ª persona.
      </p>
      <div style="margin-top:14px;display:flex;justify-content:flex-end">
        <button class="vl-btn peligro chico" id="vp-salir">Volver al título</button>
      </div>`;
    wrap.querySelector('#vp-seg').addEventListener('click', () => this.cerrarModal());
    wrap.querySelector('#vp-save').addEventListener('click', () => ops.guardar());
    wrap.querySelector('#vp-exp').addEventListener('click', () => ops.exportar());
    wrap.querySelector('#vp-salir').addEventListener('click', () => ops.salir());
    for (const b of wrap.querySelectorAll('[data-cal]')) b.addEventListener('click', () => ops.cambiarCalidad(b.dataset.cal));
    this._abrirCaja('Pausa y Opciones', wrap);
  }

  destruir() {
    this._limpiarDemos();
    this.raiz.remove();
  }
}
