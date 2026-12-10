const HELD = new Set();

export const input = {
  keys: HELD,
  stick: { active: false, ox: 0, oy: 0, dx: 0, dy: 0, id: null },
  dashQueued: false,
  touch: false,

  init(canvas) {
    this.touch = window.matchMedia('(pointer: coarse)').matches;

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
      if (!e.repeat && (k === ' ' || k === 'shift')) this.dashQueued = true;
      HELD.add(k);
    });
    window.addEventListener('keyup', (e) => HELD.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => HELD.clear());

    const reset = () => {
      this.stick.active = false;
      this.stick.dx = 0;
      this.stick.dy = 0;
      this.stick.id = null;
      canvas.style.cursor = 'default';
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      e.preventDefault();
      if (this.stick.active) return;
      this.stick.active = true;
      this.stick.id = e.pointerId;
      this.stick.ox = e.clientX;
      this.stick.oy = e.clientY;
      this.stick.dx = 0;
      this.stick.dy = 0;
      try { canvas.setPointerCapture?.(e.pointerId); } catch (err) { /* synthetic pointer */ }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!this.stick.active || e.pointerId !== this.stick.id) return;
      e.preventDefault();
      let dx = e.clientX - this.stick.ox;
      let dy = e.clientY - this.stick.oy;
      const max = 62;
      const len = Math.hypot(dx, dy);
      if (len > max) {
        dx = (dx / len) * max;
        dy = (dy / len) * max;
      }
      this.stick.dx = dx / max;
      this.stick.dy = dy / max;
    });

    const up = (e) => {
      if (this.stick.active && e.pointerId === this.stick.id) reset();
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', up);
  },

  axis() {
    let x = 0;
    let y = 0;
    if (HELD.has('a') || HELD.has('arrowleft')) x -= 1;
    if (HELD.has('d') || HELD.has('arrowright')) x += 1;
    if (HELD.has('w') || HELD.has('arrowup')) y -= 1;
    if (HELD.has('s') || HELD.has('arrowdown')) y += 1;
    if (this.stick.active) {
      x += this.stick.dx;
      y += this.stick.dy;
    }
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    return { x, y, mag: Math.min(1, m) };
  },

  consumeDash() {
    const d = this.dashQueued;
    this.dashQueued = false;
    return d;
  },

  clearDash() {
    this.dashQueued = false;
  },
};
