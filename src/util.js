export const TAU = Math.PI * 2;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (min = 0, max = 1) => min + Math.random() * (max - min);
export const randInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
export const chance = (p) => Math.random() < p;
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];

export const dist2 = (ax, ay, bx, by) => {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
};

export function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function hexA(hex, a) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
}

export function polyPath(ctx, x, y, r, sides, rot = 0, squash = 1) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const ang = rot + (i / sides) * TAU;
    const px = x + Math.cos(ang) * r;
    const py = y + Math.sin(ang) * r * squash;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

const glowCache = new Map();

export function drawGlow(ctx, color, x, y, radius, alpha = 1) {
  let sprite = glowCache.get(color);
  if (!sprite) {
    const size = 96;
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const g = cv.getContext('2d');
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, hexA(color, 0.95));
    grad.addColorStop(0.22, hexA(color, 0.5));
    grad.addColorStop(0.55, hexA(color, 0.13));
    grad.addColorStop(1, hexA(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    sprite = cv;
    glowCache.set(color, sprite);
  }
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 1;
}

export class Grid {
  constructor(cell = 96) {
    this.cell = cell;
    this.map = new Map();
  }
  clear() {
    this.map.clear();
  }
  key(cx, cy) {
    return cx * 100003 + cy;
  }
  add(o) {
    const cx = Math.floor(o.x / this.cell);
    const cy = Math.floor(o.y / this.cell);
    const k = this.key(cx, cy);
    let list = this.map.get(k);
    if (!list) {
      list = [];
      this.map.set(k, list);
    }
    list.push(o);
  }
  near(x, y, r) {
    const out = [];
    const c = this.cell;
    const x0 = Math.floor((x - r) / c);
    const x1 = Math.floor((x + r) / c);
    const y0 = Math.floor((y - r) / c);
    const y1 = Math.floor((y + r) / c);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const list = this.map.get(this.key(cx, cy));
        if (list) for (let i = 0; i < list.length; i++) out.push(list[i]);
      }
    }
    return out;
  }
}
