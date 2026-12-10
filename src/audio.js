class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.last = new Map();
    this.noiseBuf = null;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  warm() {
    const ctx = this.ensure();
    if (!ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  throttle(key, ms = 30) {
    const now = performance.now();
    const prev = this.last.get(key) || 0;
    if (now - prev < ms) return false;
    this.last.set(key, now);
    return true;
  }

  blip(freq, dur, type = 'square', gain = 0.08, slide = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, freq), t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(24, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur = 0.22, gain = 0.16, cutoff = 1600) {
    const ctx = this.ensure();
    if (!ctx) return;
    if (!this.noiseBuf) {
      const len = Math.floor(ctx.sampleRate * 1);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cutoff, t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.2), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  shoot() {
    if (!this.throttle('shoot', 45)) return;
    this.blip(560, 0.055, 'square', 0.035, -180);
  }

  hit() {
    if (!this.throttle('hit', 35)) return;
    this.blip(260, 0.04, 'triangle', 0.028, -60);
  }

  kill() {
    if (!this.throttle('kill', 55)) return;
    this.noise(0.1, 0.05, 1400);
  }

  pickup() {
    if (!this.throttle('pick', 55)) return;
    this.blip(880, 0.06, 'sine', 0.035, 320);
  }

  gold() {
    if (!this.throttle('gold', 60)) return;
    this.blip(1180, 0.07, 'triangle', 0.035, 260);
  }

  hurt() {
    this.blip(190, 0.22, 'sawtooth', 0.16, -90);
    this.noise(0.18, 0.09, 700);
  }

  dash() {
    this.blip(320, 0.14, 'sine', 0.06, 380);
  }

  boom() {
    this.noise(0.34, 0.2, 1100);
    this.blip(90, 0.3, 'sine', 0.09, -40);
  }

  upgrade() {
    this.blip(523, 0.09, 'triangle', 0.07);
    setTimeout(() => this.blip(784, 0.1, 'triangle', 0.06), 80);
    setTimeout(() => this.blip(1046, 0.14, 'triangle', 0.05), 165);
  }

  boss() {
    this.blip(70, 0.7, 'sawtooth', 0.13, 25);
    this.noise(0.7, 0.08, 420);
  }

  ui() {
    this.blip(440, 0.04, 'square', 0.03, 120);
  }

  over() {
    this.blip(300, 0.35, 'sawtooth', 0.1, -180);
    setTimeout(() => this.blip(200, 0.5, 'sawtooth', 0.09, -120), 220);
  }
}

export const sfx = new Sound();
