// Audio procedural Web Audio API para Valdris RPG (sin archivos externos).
export class AudioValdris {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.silencio = false;
    this._ruido = null;
  }

  iniciar() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.silencio ? 0 : 0.72;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 1.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this._ruido = buf;
  }

  setSilencio(v) {
    this.silencio = !!v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.silencio ? 0 : 0.72, this.ctx.currentTime, 0.04);
  }

  _tono(freq, freqFin, dur, tipo = 'sine', vol = 0.14, delay = 0) {
    if (!this.ctx || this.silencio) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(freq, t);
    if (freqFin) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqFin), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  _ruidoFiltrado(freq, dur, vol = 0.12, q = 1.5) {
    if (!this.ctx || !this._ruido || this.silencio) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this._ruido;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t); s.stop(t + dur + 0.02);
  }

  tajo(fuerte = false) {
    this._ruidoFiltrado(fuerte ? 520 : 880, fuerte ? 0.22 : 0.14, fuerte ? 0.18 : 0.11, 2.0);
    this._tono(fuerte ? 180 : 260, 75, 0.14, 'triangle', fuerte ? 0.13 : 0.08);
  }

  impacto(critico = false) {
    this._ruidoFiltrado(critico ? 1400 : 900, 0.12, critico ? 0.18 : 0.11, 1.4);
    this._tono(critico ? 520 : 210, 65, critico ? 0.2 : 0.11, 'sawtooth', critico ? 0.14 : 0.09);
  }

  parada() {
    // Campana metálica de Parada Perfecta
    this._tono(880, 1320, 0.28, 'triangle', 0.22);
    this._tono(1760, 1740, 0.42, 'sine', 0.16, 0.02);
    this._ruidoFiltrado(2400, 0.16, 0.15, 4);
  }

  contraataque() {
    this._tono(330, 660, 0.22, 'sawtooth', 0.16);
    this._tono(660, 1320, 0.35, 'triangle', 0.18, 0.04);
  }

  alertaGolpe() {
    this._tono(440, 290, 0.22, 'square', 0.09);
    this._tono(587, 392, 0.22, 'square', 0.08, 0.14);
  }

  hechizo() {
    this._tono(320, 880, 0.32, 'sine', 0.13);
    this._ruidoFiltrado(1800, 0.26, 0.08, 3);
  }

  pocion() {
    this._tono(420, 760, 0.25, 'sine', 0.12);
    this._tono(640, 960, 0.3, 'sine', 0.1, 0.09);
  }

  forja(exito = true) {
    this._tono(1200, 980, 0.35, 'triangle', 0.19);
    this._ruidoFiltrado(2200, 0.12, 0.14, 3);
    if (exito) {
      this._tono(523, 659, 0.28, 'sine', 0.14, 0.12);
      this._tono(659, 1046, 0.45, 'sine', 0.16, 0.22);
    } else {
      this._tono(240, 110, 0.42, 'sawtooth', 0.13, 0.14);
    }
  }

  nivel() {
    [523, 659, 784, 1046].forEach((f, i) => this._tono(f, f * 1.01, 0.45, 'triangle', 0.14, i * 0.1));
  }

  grieta() {
    this._tono(110, 58, 0.9, 'sawtooth', 0.18);
    this._tono(165, 82, 0.9, 'triangle', 0.14, 0.08);
    this._ruidoFiltrado(320, 0.7, 0.12, 1.2);
  }

  dano() {
    this._tono(140, 55, 0.18, 'sawtooth', 0.15);
    this._ruidoFiltrado(400, 0.12, 0.12, 1);
  }

  acordeCinematica(ambiente = 'brasas') {
    if (!this.ctx || this.silencio) return;
    const acordes = {
      abismo: [110, 130.8, 164.8, 207.7],
      arcano: [196, 246.9, 293.7, 392],
      nieve: [220, 261.6, 329.6, 440],
      brasas: [146.8, 174.6, 220, 293.7]
    };
    const notas = acordes[ambiente] || acordes.brasas;
    const t = this.ctx.currentTime;
    const filtro = this.ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(ambiente === 'abismo' ? 460 : ambiente === 'nieve' ? 980 : 720, t);
    filtro.Q.value = 1.1;
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.0001, t);
    bus.gain.linearRampToValueAtTime(0.28, t + 0.55);
    bus.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
    filtro.connect(bus);
    bus.connect(this.master);
    notas.forEach((f, i) => {
      const o = this.ctx.createOscillator();
      o.type = i === 0 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, t + i * 0.08);
      o.frequency.exponentialRampToValueAtTime(f * (ambiente === 'abismo' ? 0.985 : 1.005), t + 3.4);
      const g = this.ctx.createGain();
      g.gain.value = i === 0 ? 0.24 : 0.16;
      o.connect(g);
      g.connect(filtro);
      o.start(t + i * 0.08);
      o.stop(t + 3.7);
    });
  }

  destruir() {
    if (this.ctx) { this.ctx.close().catch(() => {}); this.ctx = null; }
  }
}
