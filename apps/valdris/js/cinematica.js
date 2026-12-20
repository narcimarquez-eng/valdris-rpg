// Valdris: Crónicas del Abismo — Reproductor de cinemáticas ilustradas (Ken Burns + partículas + subtítulos)
// y demostraciones animadas en vivo (<canvas> 60 FPS tipo mini-vídeo) para habilidades y combate.

export function urlIlustracion(archivo) {
  return new URL('../assets/ilustraciones/' + archivo, import.meta.url).href;
}

const PALETAS_AMB = {
  brasas: ['#ffcf70', '#ff8c3a', '#ffeaad'],
  arcano: ['#6ae2ff', '#a8f0ff', '#ffe588'],
  nieve: ['#eef6ff', '#cfe8ff', '#9cc9f2'],
  abismo: ['#ff6844', '#c56bff', '#ffcf6a']
};

export class ReproductorCinematica {
  constructor() {
    this.activo = false;
    this.escenas = [];
    this.idx = 0;
    this.pausado = false;
    this.audio = null;
    this.alTerminar = null;
    this._tEscena = 0;
    this._raf = 0;
    this._prevT = 0;
    this._durEscena = 8.0;
    this._particulas = [];
    this._onKey = e => this._manejarTecla(e);

    const root = this.raiz = document.createElement('div');
    root.id = 'vl-cine';
    root.className = 'vl-oculto';
    root.innerHTML = `
      <div class="vl-cine-marco">
        <img class="vl-cine-img" alt="">
        <div class="vl-cine-grad"></div>
        <canvas class="vl-cine-fx"></canvas>
        <div class="vl-cine-barras"><i></i><b></b></div>
        <div class="vl-cine-top">
          <div class="vl-cine-pasos"></div>
          <button class="vl-btn sec chico" data-c="saltar">Saltar ✕</button>
        </div>
        <div class="vl-cine-texto">
          <div class="vl-cine-sub"></div>
          <h2 class="vl-cine-tit"></h2>
          <p class="vl-cine-p"></p>
          <div class="vl-cine-progreso"><i></i></div>
          <div class="vl-cine-controles">
            <button class="vl-btn sec chico" data-c="ant">← Anterior</button>
            <button class="vl-btn sec chico" data-c="pausa">⏸ Pausar</button>
            <button class="vl-btn chico" data-c="sig">Siguiente →</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(root);

    this.$img = root.querySelector('.vl-cine-img');
    this.$fx = root.querySelector('.vl-cine-fx');
    this.$pasos = root.querySelector('.vl-cine-pasos');
    this.$sub = root.querySelector('.vl-cine-sub');
    this.$tit = root.querySelector('.vl-cine-tit');
    this.$p = root.querySelector('.vl-cine-p');
    this.$prog = root.querySelector('.vl-cine-progreso i');
    this.$btnPausa = root.querySelector('[data-c="pausa"]');
    this.$btnAnt = root.querySelector('[data-c="ant"]');
    this.$btnSig = root.querySelector('[data-c="sig"]');

    root.querySelector('[data-c="saltar"]').addEventListener('click', e => { e.stopPropagation(); this.cerrar(); });
    this.$btnAnt.addEventListener('click', e => { e.stopPropagation(); this.irA(this.idx - 1); });
    this.$btnSig.addEventListener('click', e => { e.stopPropagation(); this.siguiente(); });
    this.$btnPausa.addEventListener('click', e => { e.stopPropagation(); this.alternarPausa(); });
  }

  reproducir(escenas, opciones = {}) {
    if (!Array.isArray(escenas) || !escenas.length) {
      opciones.alTerminar && opciones.alTerminar();
      return;
    }
    this.cerrar(true);
    this.escenas = escenas;
    this.audio = opciones.audio || null;
    this.alTerminar = opciones.alTerminar || null;
    this.idx = 0;
    this.pausado = false;
    this.activo = true;
    this.$btnPausa.textContent = '⏸ Pausar';
    this.raiz.classList.remove('vl-oculto');
    this._redimensionar();
    window.addEventListener('keydown', this._onKey);
    this._mostrarEscena(0);
    this._prevT = performance.now();
    const loop = t => {
      if (!this.activo) return;
      const dt = Math.min(0.08, (t - this._prevT) / 1000);
      this._prevT = t;
      this._tick(dt);
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  _redimensionar() {
    const r = this.$fx.parentElement.getBoundingClientRect();
    const w = Math.max(320, Math.round(r.width || 960));
    const h = Math.max(200, Math.round(r.height || 540));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.$fx.width = w * dpr;
    this.$fx.height = h * dpr;
    this._w = w;
    this._h = h;
    this._dpr = dpr;
  }

  _iniciarParticulas(ambiente) {
    const pal = PALETAS_AMB[ambiente] || PALETAS_AMB.brasas;
    this._particulas = Array.from({ length: 44 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 3.2,
      vx: ambiente === 'nieve' ? -0.02 + Math.random() * 0.04 : -0.015 + Math.random() * 0.03,
      vy: ambiente === 'nieve' ? 0.06 + Math.random() * 0.09 : -(0.03 + Math.random() * 0.08),
      a: 0.25 + Math.random() * 0.55,
      col: pal[Math.floor(Math.random() * pal.length)]
    }));
  }

  _mostrarEscena(i) {
    this.idx = Math.max(0, Math.min(this.escenas.length - 1, i));
    const es = this.escenas[this.idx];
    this._tEscena = 0;
    this._textoCompleto = es.texto || '';
    this.$sub.textContent = es.subtitulo || '';
    this.$tit.textContent = es.titulo || '';
    this.$p.textContent = '';
    this.$prog.style.width = '0%';
    this.$img.classList.remove('ken-a', 'ken-b');
    void this.$img.offsetWidth;
    this.$img.src = urlIlustracion(es.ilustracion);
    this.$img.alt = es.titulo || 'Escena de Valdris';
    this.$img.classList.add(this.idx % 2 === 0 ? 'ken-a' : 'ken-b');
    this.$btnAnt.disabled = this.idx === 0;
    this.$btnSig.textContent = this.idx === this.escenas.length - 1 ? 'Comenzar ▶' : 'Siguiente →';
    this.$pasos.innerHTML = this.escenas.map((_, k) => `<span class="${k === this.idx ? 'on' : k < this.idx ? 'hecho' : ''}"></span>`).join('');
    this._iniciarParticulas(es.ambiente || 'brasas');
    if (this.audio && this.audio.acordeCinematica) this.audio.acordeCinematica(es.ambiente || 'brasas');
  }

  _tick(dt) {
    // Partículas en canvas
    const g = this.$fx.getContext('2d');
    const w = this._w || 960, h = this._h || 540, dpr = this._dpr || 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    for (const pt of this._particulas) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.y < -0.04) pt.y = 1.04;
      if (pt.y > 1.04) pt.y = -0.04;
      if (pt.x < -0.04) pt.x = 1.04;
      if (pt.x > 1.04) pt.x = -0.04;
      g.globalAlpha = pt.a;
      g.fillStyle = pt.col;
      g.beginPath();
      g.arc(pt.x * w, pt.y * h, pt.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    if (this.pausado) return;
    this._tEscena += dt;
    const chars = Math.floor(this._tEscena * 48);
    const visible = this._textoCompleto.slice(0, chars);
    if (this.$p.textContent !== visible) this.$p.textContent = visible;

    const pct = Math.min(100, (this._tEscena / this._durEscena) * 100);
    this.$prog.style.width = pct.toFixed(1) + '%';
    if (this._tEscena >= this._durEscena) {
      if (this.idx < this.escenas.length - 1) this._mostrarEscena(this.idx + 1);
      else this.cerrar();
    }
  }

  irA(i) {
    if (i >= 0 && i < this.escenas.length) this._mostrarEscena(i);
  }

  siguiente() {
    if (this.idx < this.escenas.length - 1) this._mostrarEscena(this.idx + 1);
    else this.cerrar();
  }

  alternarPausa() {
    this.pausado = !this.pausado;
    this.$btnPausa.textContent = this.pausado ? '▶ Reanudar' : '⏸ Pausar';
    this.$img.style.animationPlayState = this.pausado ? 'paused' : 'running';
  }

  _manejarTecla(e) {
    if (!this.activo) return;
    if (e.code === 'Escape') { e.preventDefault(); this.cerrar(); }
    else if (e.code === 'ArrowRight' || e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); this.siguiente(); }
    else if (e.code === 'ArrowLeft') { e.preventDefault(); this.irA(this.idx - 1); }
  }

  cerrar(silencioso = false) {
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = 0; }
    window.removeEventListener('keydown', this._onKey);
    const estaba = this.activo;
    this.activo = false;
    this.raiz.classList.add('vl-oculto');
    const cb = this.alTerminar;
    this.alTerminar = null;
    if (!silencioso && estaba && cb) cb();
  }
}

// Demostración animada en vivo (mini-vídeo 60 FPS en <canvas>) para habilidades y mecánicas de combate
export class DemoHabilidadCanvas {
  constructor(contenedor, tipo, ilustracion, color = '#ffe08a') {
    this.contenedor = contenedor;
    this.tipo = tipo;
    this.color = color;
    this.dur = 3.2;
    this.t = 0;
    this.vivo = true;

    this.wrap = document.createElement('div');
    this.wrap.className = 'vl-demo-canvas-wrap';
    this.canvas = document.createElement('canvas');
    this.bar = document.createElement('div');
    this.bar.className = 'vl-demo-bar';
    this.barFill = document.createElement('i');
    this.bar.appendChild(this.barFill);
    this.badge = document.createElement('span');
    this.badge.className = 'vl-demo-live';
    this.badge.textContent = '● DEMO EN VIVO';
    this.wrap.append(this.canvas, this.badge, this.bar);
    contenedor.appendChild(this.wrap);

    this.bg = new Image();
    if (ilustracion) this.bg.src = urlIlustracion(ilustracion);

    const w = 480, h = 216;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.w = w; this.h = h; this.dpr = dpr;
    this.ctx = this.canvas.getContext('2d');

    this._prev = performance.now();
    const tick = now => {
      if (!this.vivo) return;
      const dt = Math.min(0.05, (now - this._prev) / 1000);
      this._prev = now;
      this.t = (this.t + dt) % this.dur;
      this._dibujar();
      this.barFill.style.width = ((this.t / this.dur) * 100).toFixed(1) + '%';
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _dibujarFondo(g, w, h) {
    g.fillStyle = '#0c1018';
    g.fillRect(0, 0, w, h);
    if (this.bg.complete && this.bg.naturalWidth > 0) {
      g.save();
      g.globalAlpha = 0.28;
      const sc = Math.max(w / this.bg.naturalWidth, h / this.bg.naturalHeight);
      const dw = this.bg.naturalWidth * sc, dh = this.bg.naturalHeight * sc;
      g.drawImage(this.bg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      g.restore();
    }
    const gr = g.createLinearGradient(0, h * 0.45, 0, h);
    gr.addColorStop(0, 'rgba(10,14,22,0.1)');
    gr.addColorStop(1, 'rgba(8,10,16,0.92)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);

    // Suelo estilizado
    g.strokeStyle = 'rgba(212,168,79,0.22)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(24, h * 0.78);
    g.lineTo(w - 24, h * 0.78);
    g.stroke();

    // Franja superior discreta para cabecera de demo
    g.fillStyle = 'rgba(7, 10, 16, 0.58)';
    g.fillRect(0, 0, w, 30);
  }

  _etiquetaArriba(g, txt, col = '#ffe08a') {
    g.save();
    g.font = '800 11.5px system-ui';
    g.textAlign = 'right';
    g.fillStyle = 'rgba(0,0,0,0.75)';
    g.fillText(txt, this.w - 11, 20);
    g.fillStyle = col;
    g.fillText(txt, this.w - 12, 19);
    g.restore();
  }

  _dibujarHeroe(g, x, y, auraColor = null, escudo = false) {
    if (auraColor) {
      g.save();
      g.strokeStyle = auraColor;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(x, y + 4, 24, 9, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
    // Capa y cuerpo
    g.fillStyle = '#365475';
    g.beginPath();
    g.moveTo(x - 8, y - 34); g.lineTo(x - 18, y - 2); g.lineTo(x - 4, y - 6); g.closePath(); g.fill();
    g.fillStyle = '#e5dcc7';
    g.fillRect(x - 9, y - 36, 18, 28);
    // Cabeza y yelmo
    g.fillStyle = '#d4a84f';
    g.beginPath(); g.arc(x, y - 44, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe08a';
    g.fillRect(x + 2, y - 46, 6, 3);
    // Espada
    g.strokeStyle = '#ffe08a';
    g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(x + 8, y - 26); g.lineTo(x + 26, y - 38); g.stroke();
    if (escudo) {
      g.strokeStyle = '#66e0ff';
      g.fillStyle = 'rgba(95,216,255,0.22)';
      g.lineWidth = 3;
      g.beginPath(); g.arc(x + 8, y - 24, 30, -Math.PI * 0.55, Math.PI * 0.55);
      g.stroke(); g.fill();
    }
  }

  _dibujarEnemigo(g, x, y, hp = 1, aturdido = false, color = '#d45151') {
    g.fillStyle = aturdido ? '#7d6b9a' : color;
    g.beginPath();
    g.roundRect(x - 12, y - 38, 24, 38, 6);
    g.fill();
    g.fillStyle = '#1f1014';
    g.fillRect(x - 8, y - 30, 5, 4);
    g.fillRect(x + 2, y - 30, 5, 4);
    // Barra HP
    g.fillStyle = 'rgba(0,0,0,0.7)';
    g.fillRect(x - 18, y - 50, 36, 5);
    g.fillStyle = '#ff6b6b';
    g.fillRect(x - 18, y - 50, 36 * Math.max(0.05, hp), 5);
    if (aturdido) {
      g.fillStyle = '#ffe066';
      g.font = 'bold 12px system-ui';
      g.textAlign = 'center';
      g.fillText('★ ATURDIDO', x, y - 56);
    }
  }

  _textoFlot(g, x, y, txt, col = '#fff', size = 14) {
    g.save();
    g.font = `900 ${size}px system-ui`;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(0,0,0,0.75)';
    g.fillText(txt, x + 1, y + 1);
    g.fillStyle = col;
    g.fillText(txt, x, y);
    g.restore();
  }

  _dibujar() {
    const g = this.ctx, w = this.w, h = this.h;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._dibujarFondo(g, w, h);

    const k = this.t / this.dur; // 0..1
    const baseY = h * 0.78;
    const t = this.tipo;

    if (t === 'combate_combo') {
      const fase = Math.min(4, Math.floor(k * 5));
      const labels = ['LMB', 'Q', 'E', 'Z', 'V'];
      const mults = ['×1.00', '×1.10', '×1.20', '×1.30', '×1.40'];
      const hx = 145 + Math.sin(k * Math.PI * 10) * 10;
      this._dibujarHeroe(g, hx, baseY, fase >= 3 ? '#ffe08a' : '#5fd8ff');
      this._dibujarEnemigo(g, 315, baseY, Math.max(0.15, 1 - k * 0.8));
      g.strokeStyle = fase % 2 === 0 ? '#ffd27a' : '#5fd8ff';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(hx + 45, baseY - 26, 48, -0.9, 0.9);
      g.stroke();
      this._textoFlot(g, 315, baseY - 62 - (this.t % 0.6) * 28, `${labels[fase]} · ${mults[fase]}`, '#ffe08a', 17);
      this._etiquetaArriba(g, 'ALTERNA HABILIDADES → HASTA +40 % DAÑO', '#5fd8ff');
    } else if (t === 'parry_contra') {
      const carga = k < 0.42;
      const parry = k >= 0.42 && k < 0.68;
      const contra = k >= 0.68;
      const ex = 310;
      if (carga) {
        const r = 18 + (k / 0.42) * 44;
        g.fillStyle = 'rgba(255,60,60,0.22)';
        g.strokeStyle = '#ff4d4d';
        g.lineWidth = 2.5;
        g.beginPath(); g.ellipse(ex, baseY, r, r * 0.32, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        this._etiquetaArriba(g, '⚠️ ¡DEFIENDE! (Mantén Clic derecho)', '#ff9484');
      }
      if (parry) {
        const pk = (k - 0.42) / 0.26;
        g.strokeStyle = `rgba(255,224,102,${1 - pk * 0.7})`;
        g.lineWidth = 5;
        g.beginPath(); g.arc(215, baseY - 24, 24 + pk * 62, 0, Math.PI * 2); g.stroke();
        this._textoFlot(g, 215, baseY - 76, '¡PARRY! 0 DAÑO', '#5fd8ff', 16);
      }
      if (contra) {
        const ck = (k - 0.68) / 0.32;
        g.strokeStyle = '#ffe066';
        g.lineWidth = 6;
        g.beginPath(); g.arc(215 + ck * 85, baseY - 26, 46, -1.0, 1.0); g.stroke();
        this._textoFlot(g, ex, baseY - 72 - ck * 20, 'CONTRAATAQUE ×2.5', '#ffe08a', 17);
      }
      this._dibujarHeroe(g, contra ? 235 : 185, baseY, parry || contra ? '#ffe066' : null, carga || parry);
      this._dibujarEnemigo(g, ex, baseY, contra ? 0.35 : 0.9, parry || contra);
    } else if (t === 'lanza_arcana') {
      this._dibujarHeroe(g, 92, baseY, '#5fd8ff');
      this._dibujarEnemigo(g, 372, baseY, k > 0.55 ? 0.45 : 1, k > 0.55 && k < 0.85, '#6078d8');
      const px = 120 + Math.min(1, k * 1.6) * 250;
      if (k < 0.68) {
        g.fillStyle = '#5fd8ff';
        g.beginPath(); g.moveTo(px + 26, baseY - 26); g.lineTo(px - 20, baseY - 33); g.lineTo(px - 20, baseY - 19); g.closePath(); g.fill();
      } else {
        const ok = (k - 0.68) / 0.32;
        g.strokeStyle = `rgba(95,216,255,${1 - ok})`; g.lineWidth = 4;
        g.beginPath(); g.arc(372, baseY - 26, 14 + ok * 50, 0, Math.PI * 2); g.stroke();
        this._textoFlot(g, 372, baseY - 68, 'INTERRUMPIDO', '#5fd8ff', 13);
      }
    } else if (t === 'estocada_relampago') {
      const hx = 105 + Math.min(1, k * 1.9) * 190;
      this._dibujarEnemigo(g, 330, baseY, k > 0.5 ? 0.4 : 1, k > 0.52);
      if (k > 0.15 && k < 0.65) {
        g.strokeStyle = '#8be8ff'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(105, baseY - 26); g.lineTo(hx - 10, baseY - 22); g.lineTo(hx + 20, baseY - 30); g.stroke();
      }
      this._dibujarHeroe(g, hx, baseY, '#8be8ff');
      if (k > 0.52) this._textoFlot(g, 330, baseY - 66, '⚡ EMBESTIDA', '#8be8ff', 14);
    } else if (t === 'tajo_giratorio' || t === 'torbellino_valdris') {
      const doble = t === 'torbellino_valdris';
      this._dibujarHeroe(g, 240, baseY, doble ? '#ff8a3d' : '#ffae4a');
      this._dibujarEnemigo(g, 145, baseY, k > 0.35 ? 0.45 : 1);
      this._dibujarEnemigo(g, 335, baseY, k > 0.35 ? 0.45 : 1);
      const r = doble ? 96 : 76;
      const a0 = k * Math.PI * (doble ? 10 : 6);
      g.strokeStyle = doble ? '#ff8a3d' : '#ffae4a';
      g.lineWidth = doble ? 6 : 4;
      g.beginPath(); g.ellipse(240, baseY - 18, r, 28, 0, a0, a0 + Math.PI * 1.35); g.stroke();
      if (doble && k > 0.2) {
        g.strokeStyle = '#ffe08a';
        g.lineWidth = 3;
        g.beginPath(); g.ellipse(240, baseY - 28, r * 0.78, 22, 0, -a0, -a0 + Math.PI * 1.2); g.stroke();
      }
      if (k > 0.4) this._etiquetaArriba(g, doble ? 'TORBELLINO ×2 GOLPES' : 'BARRIDO 360°', '#ffe08a');
    } else if (t === 'sentencia_abismo') {
      this._dibujarHeroe(g, 240, baseY, '#ffe57a');
      this._dibujarEnemigo(g, 140, baseY, k > 0.45 ? 0.2 : 1, k > 0.48);
      this._dibujarEnemigo(g, 340, baseY, k > 0.45 ? 0.2 : 1, k > 0.48);
      const pk = Math.sin(Math.min(1, k * 1.35) * Math.PI);
      if (pk > 0.05) {
        const gr = g.createLinearGradient(240, 0, 240, baseY);
        gr.addColorStop(0, `rgba(255,235,140,${pk * 0.9})`);
        gr.addColorStop(1, `rgba(255,190,70,${pk * 0.3})`);
        g.fillStyle = gr;
        g.fillRect(195, 0, 90, baseY);
        g.strokeStyle = `rgba(255,229,122,${pk})`;
        g.lineWidth = 4;
        g.beginPath(); g.ellipse(240, baseY, 45 + k * 120, 24 + k * 24, 0, 0, Math.PI * 2); g.stroke();
      }
      this._etiquetaArriba(g, 'PILAR SOLAR · ATURDE 1.8 s', '#ffe57a');
    } else if (t === 'impacto_sismico' || t === 'explosion_nova') {
      const esNova = t === 'explosion_nova';
      const col = esNova ? '#78d8ff' : '#ffb866';
      this._dibujarHeroe(g, 240, baseY, col);
      this._dibujarEnemigo(g, 128, baseY, k > 0.45 ? 0.35 : 1, k > 0.5);
      this._dibujarEnemigo(g, 352, baseY, k > 0.45 ? 0.35 : 1, k > 0.5);
      const ok = Math.max(0, (k - 0.18) / 0.82);
      if (ok > 0) {
        g.strokeStyle = col; g.globalAlpha = 1 - ok * 0.7; g.lineWidth = 5;
        g.beginPath(); g.ellipse(240, baseY - (esNova ? 16 : 0), 25 + ok * 130, 14 + ok * (esNova ? 55 : 22), 0, 0, Math.PI * 2); g.stroke();
        g.globalAlpha = 1;
      }
      this._etiquetaArriba(g, esNova ? 'ONDA EXPANSIVA 7.8 m' : 'ONDA SÍSMICA · ATURDE 1.3 s', col);
    } else {
      // tajo_cruzado (default)
      this._dibujarHeroe(g, 165, baseY, '#ffd27a');
      this._dibujarEnemigo(g, 310, baseY, k > 0.45 ? 0.48 : 1);
      if (k > 0.15 && k < 0.78) {
        g.strokeStyle = '#ffd27a'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(205, baseY - 62); g.lineTo(315, baseY - 6); g.stroke();
        g.strokeStyle = '#fff3b0'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(205, baseY - 6); g.lineTo(315, baseY - 62); g.stroke();
      }
      if (k > 0.45) this._textoFlot(g, 310, baseY - 66, 'DOBLE CORTE ×1.85', '#ffd27a', 14);
    }
  }

  destruir() {
    this.vivo = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this.wrap && this.wrap.parentElement) this.wrap.remove();
  }
}
