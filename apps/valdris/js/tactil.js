// Controles táctiles para móvil/tableta en Valdris RPG.
export function esTactil() {
  if (typeof window === 'undefined') return false;
  if (/[?&]tactil=1/.test(location.search)) return true;
  const mm = q => window.matchMedia && window.matchMedia(q).matches;
  return mm('(pointer: coarse)') || (navigator.maxTouchPoints > 0 && !mm('(pointer: fine)'));
}

export function pantallaCompletaDisponible() {
  const d = document.documentElement;
  return !!(d.requestFullscreen || d.webkitRequestFullscreen);
}

export async function pantallaCompleta() {
  try {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const d = document.documentElement;
      const r = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen();
      if (r && r.then) await r;
    } else {
      const r = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen();
      if (r && r.then) await r;
    }
  } catch {}
}

export class ControlesTactiles {
  constructor({ alAccion, alGirar, alDefender }) {
    this.alAccion = alAccion;
    this.alGirar = alGirar;
    this.alDefender = alDefender;
    this.activo = false;
    this.x = 0;
    this.y = 0;
    this.mag = 0;
    this.correr = false;
    this._joy = null;
    this._mira = null;

    const r = this.raiz = document.createElement('div');
    r.id = 'vl-tactil';
    r.innerHTML = `<div class="vl-t-joy"><div class="vl-t-palanca"></div></div>
      <div class="vl-t-btns">
        <button data-a="golpe" class="vl-t-golpe">⚔</button>
        <button data-a="defender" class="vl-t-def">🛡</button>
        <button data-a="esquiva" class="vl-t-esq">💨</button>
        <button data-a="saltar" class="vl-t-sal">⤒</button>
        <button data-a="usar" class="vl-t-usa">✋</button>
      </div>`;
    document.body.appendChild(r);
    this.$joy = r.querySelector('.vl-t-joy');
    this.$pal = r.querySelector('.vl-t-palanca');

    for (const b of r.querySelectorAll('button')) {
      const acc = b.dataset.a;
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        if (acc === 'defender') this.alDefender && this.alDefender(true);
        else this.alAccion && this.alAccion(acc);
      });
      if (acc === 'defender') {
        const off = () => this.alDefender && this.alDefender(false);
        b.addEventListener('pointerup', off);
        b.addEventListener('pointercancel', off);
      }
    }

    this._onDown = e => {
      if (e.pointerType === 'touch' && !this.activo) this.activar(true);
      if (!this.activo || e.target.closest('button, .vl-modal, .vl-titulo, .vl-panel')) return;
      if (e.clientX < window.innerWidth * 0.48 && !this._joy) {
        this._joy = { id: e.pointerId, cx: e.clientX, cy: e.clientY };
        this.$joy.style.left = e.clientX + 'px';
        this.$joy.style.top = e.clientY + 'px';
        this.$joy.classList.add('on');
      } else if (!this._mira) {
        this._mira = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }
    };
    this._onMove = e => {
      if (this._joy && e.pointerId === this._joy.id) {
        const dx = e.clientX - this._joy.cx, dy = e.clientY - this._joy.cy;
        const maxR = 52;
        const d = Math.hypot(dx, dy);
        const k = d > maxR ? maxR / d : 1;
        this.$pal.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        this.mag = Math.min(1, d / maxR);
        this.x = d > 6 ? (dx / d) * this.mag : 0;
        this.y = d > 6 ? (-dy / d) * this.mag : 0;
        this.correr = this.mag > 0.85;
      } else if (this._mira && e.pointerId === this._mira.id) {
        this.alGirar && this.alGirar(e.clientX - this._mira.x, e.clientY - this._mira.y);
        this._mira.x = e.clientX;
        this._mira.y = e.clientY;
      }
    };
    this._onUp = e => {
      if (this._joy && e.pointerId === this._joy.id) {
        this._joy = null; this.x = 0; this.y = 0; this.mag = 0; this.correr = false;
        this.$joy.classList.remove('on');
        this.$pal.style.transform = '';
      }
      if (this._mira && e.pointerId === this._mira.id) this._mira = null;
    };
    window.addEventListener('pointerdown', this._onDown, { passive: true });
    window.addEventListener('pointermove', this._onMove, { passive: true });
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
    if (esTactil()) this.activar(true);
  }

  activar(v) {
    this.activo = !!v;
    this.raiz.classList.toggle('activo', this.activo);
  }

  destruir() {
    window.removeEventListener('pointerdown', this._onDown);
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('pointercancel', this._onUp);
    this.raiz.remove();
  }
}
