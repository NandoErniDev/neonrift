import { TAU, clamp, rand, hexA, polyPath, drawGlow } from './util.js';
import { WEAPON_BY_ID, ENEMIES } from './content.js';
import { ARENA } from './world.js';

// Enemy art is baked once into small canvases, then drawn with rotation and
// scale. That keeps hundreds of enemies smooth while looking far richer than
// a plain stroked polygon.
const spriteCache = new Map();

function bakeEnemySprite(kind, elite, flashVariant) {
  const def = ENEMIES[kind] || ENEMIES.grunt;
  const key = `e:${kind}:${elite ? 1 : 0}:${flashVariant ? 1 : 0}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const baseR = def.r * (elite ? 1.18 : 1);
  const size = Math.ceil(baseR * 5.2);
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const g = cv.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const col = flashVariant ? '#ffffff' : elite ? '#fde047' : def.color;

  if (!flashVariant) {
    g.globalCompositeOperation = 'lighter';
    drawGlow(g, col, cx, cy, size / 2, elite ? 0.95 : 0.85);
    drawGlow(g, col, cx, cy, baseR * 1.9, 0.6);
    g.globalCompositeOperation = 'source-over';
  }

  const grd = g.createLinearGradient(cx - baseR, cy - baseR, cx + baseR, cy + baseR);
  grd.addColorStop(0, flashVariant ? '#ffffff' : hexA(col, 0.95));
  grd.addColorStop(0.5, flashVariant ? '#ffffff' : hexA(col, 0.5));
  grd.addColorStop(1, flashVariant ? '#ffffff' : 'rgba(4,8,22,0.95)');
  g.fillStyle = grd;
  const baseRot = kind === 'runner' ? 0 : Math.PI / 6;
  polyPath(g, cx, cy, baseR, def.sides, baseRot);
  g.fill();

  if (!flashVariant) {
    g.lineWidth = Math.max(1.6, baseR * 0.17);
    g.strokeStyle = hexA(col, 1);
    polyPath(g, cx, cy, baseR, def.sides, baseRot);
    g.stroke();

    g.lineWidth = Math.max(0.8, baseR * 0.06);
    g.strokeStyle = hexA('#ffffff', 0.55);
    polyPath(g, cx, cy, baseR * 0.92, def.sides, baseRot);
    g.stroke();

    g.lineWidth = 1;
    g.strokeStyle = hexA(col, 0.4);
    polyPath(g, cx, cy, baseR * 0.66, def.sides, baseRot + 0.5);
    g.stroke();

    // core
    g.fillStyle = hexA('#ffffff', 0.95);
    g.beginPath();
    g.arc(cx, cy, baseR * 0.2, 0, TAU);
    g.fill();
    g.fillStyle = hexA(col, 0.9);
    g.beginPath();
    g.arc(cx, cy, baseR * 0.34, 0, TAU);
    g.fill();

    // little fins so shapes read as creatures, not polygons
    g.strokeStyle = hexA(col, 0.7);
    g.lineWidth = Math.max(1, baseR * 0.09);
    for (let i = 0; i < 3; i++) {
      const a = baseRot + (i / 3) * TAU;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * baseR * 0.95, cy + Math.sin(a) * baseR * 0.95);
      g.lineTo(cx + Math.cos(a + 0.22) * baseR * 1.35, cy + Math.sin(a + 0.22) * baseR * 1.35);
      g.stroke();
    }
  }

  const sprite = { cv, size, baseR, half: size / 2 };
  spriteCache.set(key, sprite);
  return sprite;
}

export class Renderer {
  render() {
    const ctx = this.ctx;
    const { w, h, dpr } = this;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    this.drawBackdrop(ctx);

    const sh = this.shake;
    const ox = sh ? rand(-sh, sh) : 0;
    const oy = sh ? rand(-sh, sh) : 0;

    ctx.save();
    ctx.translate(Math.round(-this.cam.x + ox), Math.round(-this.cam.y + oy));
    this.drawGrid(ctx);
    if (this.mode === 'menu' || !this.player) {
      this.drawMenuScene(ctx);
    } else {
      this.drawWorld(ctx);
    }
    ctx.restore();

    this.drawBossMarker(ctx);
    this.drawScreenFx(ctx);

    if (this.player && this.mode === 'playing' && this.player.hp / this.player.maxHp < 0.3) {
      const a = 0.14 + Math.sin(this.time * 6) * 0.05;
      const grd = ctx.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, `rgba(244,63,94,${Math.max(0.05, a)})`);
      grd.addColorStop(0.35, 'rgba(244,63,94,0)');
      grd.addColorStop(0.65, 'rgba(244,63,94,0)');
      grd.addColorStop(1, `rgba(244,63,94,${Math.max(0.05, a)})`);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawBackdrop(ctx) {
    const { w, h } = this;
    if (!this._bg || this._bgW !== w || this._bgH !== h) {
      const cv = document.createElement('canvas');
      cv.width = Math.max(2, Math.round(w));
      cv.height = Math.max(2, Math.round(h));
      const g = cv.getContext('2d');
      const base = g.createLinearGradient(0, 0, 0, h);
      base.addColorStop(0, '#040615');
      base.addColorStop(0.45, '#070b1c');
      base.addColorStop(1, '#050512');
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);

      const neb = [
        { x: 0.2, y: 0.15, r: 0.65, c: 'rgba(34,211,238,0.16)' },
        { x: 0.85, y: 0.25, r: 0.5, c: 'rgba(167,139,250,0.16)' },
        { x: 0.6, y: 0.9, r: 0.7, c: 'rgba(244,114,182,0.12)' },
      ];
      g.globalCompositeOperation = 'lighter';
      for (const n of neb) {
        const grd = g.createRadialGradient(n.x * w, n.y * h, 0, n.x * w, n.y * h, n.r * Math.max(w, h));
        grd.addColorStop(0, n.c);
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grd;
        g.fillRect(0, 0, w, h);
      }
      g.globalCompositeOperation = 'source-over';

      const vig = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.78);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.72)');
      g.fillStyle = vig;
      g.fillRect(0, 0, w, h);

      this._bg = cv;
      this._bgW = w;
      this._bgH = h;
    }
    ctx.drawImage(this._bg, 0, 0, w, h);
  }

  drawScreenFx(ctx) {
    const { w, h } = this;
    if (this.hurtFlash > 0) {
      const a = this.hurtFlash * 0.5;
      const grd = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.72);
      grd.addColorStop(0, 'rgba(244,63,94,0)');
      grd.addColorStop(1, `rgba(244,63,94,${a})`);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);
    }
    if (this.bossFlash > 0) {
      ctx.fillStyle = `rgba(244,63,94,${this.bossFlash * 0.16})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawBossMarker(ctx) {
    if (this.mode === 'menu') return;
    const boss = this.enemies.find((e) => e.boss && !e.dead);
    if (!boss) return;
    const sx = boss.x - this.cam.x;
    const sy = boss.y - this.cam.y;
    if (sx > 20 && sy > 20 && sx < this.w - 20 && sy < this.h - 20) return;
    const cx = this.w / 2;
    const cy = this.h / 2;
    const ang = Math.atan2(sy - cy, sx - cx);
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const t = Math.min((this.w / 2 - 46) / Math.max(0.001, Math.abs(dx)), (this.h / 2 - 46) / Math.max(0.001, Math.abs(dy)));
    const px = cx + dx * t;
    const py = cy + dy * t;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, '#f43f5e', 0, 0, 42, 0.55);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, 10);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawGrid(ctx) {
    const step = 96;
    const x0 = Math.floor(this.cam.x / step) * step;
    const x1 = this.cam.x + this.w;
    const y0 = Math.floor(this.cam.y / step) * step;
    const y1 = this.cam.y + this.h;

    // decorative rift shards on the floor (small and dim, they are only texture)
    for (const d of this.decor) {
      const p0 = d.pts[0];
      if (!this.inView(p0.x, p0.y, 160)) continue;
      let cx0 = 0;
      let cy0 = 0;
      for (const q of d.pts) {
        cx0 += q.x;
        cy0 += q.y;
      }
      cx0 /= d.pts.length;
      cy0 /= d.pts.length;
      const k = 0.42;
      ctx.beginPath();
      ctx.moveTo(cx0 + (d.pts[0].x - cx0) * k, cy0 + (d.pts[0].y - cy0) * k);
      for (let i = 1; i < d.pts.length; i++) {
        ctx.lineTo(cx0 + (d.pts[i].x - cx0) * k, cy0 + (d.pts[i].y - cy0) * k);
      }
      ctx.closePath();
      ctx.fillStyle = hexA(d.color, d.a * 0.3);
      ctx.fill();
      ctx.strokeStyle = hexA(d.color, d.a * 1.1);
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(99,132,255,0.09)';
    ctx.beginPath();
    for (let x = x0; x <= x1; x += step) {
      ctx.moveTo(x, this.cam.y - 20);
      ctx.lineTo(x, this.cam.y + this.h + 20);
    }
    for (let y = y0; y <= y1; y += step) {
      ctx.moveTo(this.cam.x - 20, y);
      ctx.lineTo(this.cam.x + this.w + 20, y);
    }
    ctx.stroke();

    const big = step * 4;
    ctx.strokeStyle = 'rgba(120,170,255,0.16)';
    ctx.beginPath();
    for (let x = Math.floor(x0 / big) * big; x <= x1; x += big) {
      ctx.moveTo(x, this.cam.y - 20);
      ctx.lineTo(x, this.cam.y + this.h + 20);
    }
    for (let y = Math.floor(y0 / big) * big; y <= y1; y += big) {
      ctx.moveTo(this.cam.x - 20, y);
      ctx.lineTo(this.cam.x + this.w + 20, y);
    }
    ctx.stroke();

    // node dots where the big grid crosses
    ctx.fillStyle = 'rgba(125,211,252,0.25)';
    for (let x = Math.floor(x0 / big) * big; x <= x1; x += big) {
      for (let y = Math.floor(y0 / big) * big; y <= y1; y += big) {
        ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
    }

    const tw = this.time * 1.2;
    for (const s of this.stars) {
      if (s.x < this.cam.x - 20 || s.x > this.cam.x + this.w + 20) continue;
      if (s.y < this.cam.y - 20 || s.y > this.cam.y + this.h + 20) continue;
      ctx.globalAlpha = s.a * (0.45 + 0.55 * Math.sin(tw + s.ph));
      ctx.fillStyle = '#cfe8ff';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(34,211,238,0.55)';
    ctx.lineWidth = 6;
    ctx.shadowBlur = 26;
    ctx.shadowColor = 'rgba(34,211,238,0.9)';
    ctx.strokeRect(0, 0, ARENA, ARENA);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(34,211,238,0.16)';
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, ARENA, ARENA);
    ctx.restore();
  }

  drawMenuScene(ctx) {
    const cx = ARENA / 2;
    const cy = ARENA / 2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      drawGlow(ctx, m.color, m.x, m.y, m.r * 2.4, 0.15);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.strokeStyle = hexA(m.color, 0.2);
      ctx.lineWidth = 1.5;
      polyPath(ctx, 0, 0, m.r, 6, 0);
      ctx.stroke();
      ctx.restore();
    }
    // the rift itself: stacked rotating rings and a bright core
    const pulse = 1 + Math.sin(this.time * 1.6) * 0.06;
    drawGlow(ctx, '#22d3ee', cx, cy, 520 * pulse, 0.3);
    drawGlow(ctx, '#a78bfa', cx, cy, 330, 0.22);
    for (let i = 0; i < 5; i++) {
      const rr = (150 + i * 62) * pulse;
      ctx.strokeStyle = hexA(i % 2 ? '#a78bfa' : '#22d3ee', 0.32 - i * 0.03);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, this.time * (0.3 + i * 0.12), this.time * (0.3 + i * 0.12) + Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawWorld(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      if (!this.inView(m.x, m.y, m.r * 2)) continue;
      drawGlow(ctx, m.color, m.x, m.y, m.r * 2.2, 0.08);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.strokeStyle = hexA(m.color, 0.09);
      ctx.lineWidth = 1.5;
      polyPath(ctx, 0, 0, m.r, 6, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    this.drawFields(ctx);
    this.drawMines(ctx);
    this.drawPickups(ctx);
    this.drawBeams(ctx);
    this.drawEnemies(ctx);
    this.drawBullets(ctx);
    this.drawPlayer(ctx);
    this.drawRings(ctx);
    this.drawParticles(ctx);
    this.drawTexts(ctx);
  }

  inView(x, y, pad = 80) {
    return x > this.cam.x - pad && x < this.cam.x + this.w + pad && y > this.cam.y - pad && y < this.cam.y + this.h + pad;
  }

  drawPickups(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const g of this.pickups) {
      if (!this.inView(g.x, g.y, 30)) continue;
      const bob = Math.sin(this.t * 4 + g.x * 0.05) * 2;
      if (g.kind === 'gold') drawGlow(ctx, '#facc15', g.x, g.y + bob, 24, 0.6);
      else drawGlow(ctx, '#22d3ee', g.x, g.y + bob, 14 + Math.min(18, g.value * 1.5), 0.5);
    }
    ctx.restore();

    for (const g of this.pickups) {
      if (!this.inView(g.x, g.y, 30)) continue;
      const bob = Math.sin(this.t * 4 + g.x * 0.05) * 2;
      ctx.save();
      ctx.translate(g.x, g.y + bob);
      if (g.kind === 'gold') {
        const sq = 0.55 + Math.abs(Math.cos(this.t * 2 + g.x * 0.1)) * 0.45;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.8 * sq, 4.8, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        const s = 4.5 + Math.min(7, g.value * 0.8);
        ctx.rotate(this.t * 1.6);
        ctx.fillStyle = '#a5f3fc';
        polyPath(ctx, 0, 0, s, 4, 0);
        ctx.fill();
        ctx.fillStyle = '#ecfeff';
        polyPath(ctx, 0, 0, s * 0.45, 4, Math.PI / 4);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawFields(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of this.fields) {
      const a = Math.min(1, f.life * 2);
      drawGlow(ctx, '#c084fc', f.x, f.y, f.r * 1.35, 0.34 * a);
      drawGlow(ctx, '#1e1b4b', f.x, f.y, f.r * 0.5, 0.6);
      ctx.strokeStyle = hexA('#c084fc', 0.5 * a);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (0.62 + 0.32 * Math.sin(this.t * 8)), 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const base = this.t * 2.6 + (i / 3) * TAU;
        ctx.strokeStyle = hexA('#e9d5ff', 0.32 * a);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * (0.3 + i * 0.22), base, base + Math.PI * 0.9);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawMines(ctx) {
    for (const m of this.mines) {
      if (!this.inView(m.x, m.y, 40)) continue;
      const armed = m.arm <= 0;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawGlow(ctx, '#67e8f9', m.x, m.y, armed ? 40 : 22, armed ? 0.6 : 0.25);
      ctx.translate(m.x, m.y);
      ctx.rotate(this.t * 1.5);
      ctx.strokeStyle = armed ? '#a5f3fc' : 'rgba(165,243,252,0.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.rotate(TAU / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(9, 0);
        ctx.stroke();
      }
      ctx.fillStyle = armed ? '#ecfeff' : 'rgba(165,243,252,0.5)';
      ctx.beginPath();
      ctx.arc(0, 0, 3.4, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  drawBeams(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.beams) {
      const a = b.life / b.max;
      ctx.lineCap = 'round';
      ctx.strokeStyle = hexA(b.color, 0.16 * a);
      ctx.lineWidth = b.width * 2.6;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = hexA(b.color, 0.55 * a);
      ctx.lineWidth = b.width * 0.9;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * a})`;
      ctx.lineWidth = Math.max(1, b.width * 0.18);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawEnemies(ctx) {
    // soft shadows first, so bodies sit on the floor
    ctx.save();
    ctx.fillStyle = 'rgba(2,6,23,0.45)';
    for (const e of this.enemies) {
      if (e.dead || !this.inView(e.x, e.y, e.r + 40)) continue;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.r * 0.85, e.r * (e.boss ? 1.25 : 0.95), e.r * 0.4, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    for (const e of this.enemies) {
      if (e.dead || !this.inView(e.x, e.y, e.r + 60)) continue;
      if (e.boss) {
        this.drawBoss(ctx, e);
        continue;
      }
      const spr = bakeEnemySprite(e.kind, e.elite, false);
      const sc = e.r / spr.baseR;
      const size = spr.size * sc;

      ctx.save();
      ctx.translate(e.x, e.y);

      // motion ghost for fast enemies
      if (e.kind === 'runner' || e.kind === 'mini') {
        ctx.globalAlpha = 0.22;
        ctx.drawImage(spr.cv, -size * 0.62, -size * 0.62, size * 0.62 * 2, size * 0.62 * 2);
        ctx.globalAlpha = 1;
      }

      ctx.rotate(e.rot);
      ctx.drawImage(spr.cv, -size / 2, -size / 2, size, size);
      ctx.restore();

      if (e.flash > 0) {
        const f = bakeEnemySprite(e.kind, e.elite, true);
        const fs = f.size * sc;
        ctx.save();
        ctx.globalAlpha = Math.min(1, e.flash * 9);
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(e.x, e.y);
        ctx.rotate(e.rot);
        ctx.drawImage(f.cv, -fs / 2, -fs / 2, fs, fs);
        ctx.restore();
      }

      if (e.slow > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(165,243,252,0.75)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 5, this.t * 1.2, this.t * 1.2 + TAU);
        ctx.stroke();
        ctx.restore();
      }

      if (e.elite) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(253,224,71,0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 8, this.t * 2, this.t * 2 + Math.PI * 1.3);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.setLineDash([]);
  }

  drawBoss(ctx, b) {
    const pulse = 1 + Math.sin(this.t * 3) * 0.04;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, '#f43f5e', b.x, b.y, b.r * 3.6 * pulse, 0.5);
    drawGlow(ctx, '#fb7185', b.x, b.y, b.r * 1.6, 0.45);
    ctx.restore();

    // outer rotating rings
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate(this.t * (i % 2 ? -0.7 : 0.9) + i);
      ctx.strokeStyle = hexA(i === 1 ? '#fda4af' : '#f43f5e', 0.45 - i * 0.1);
      ctx.lineWidth = 2;
      polyPath(ctx, 0, 0, b.r * (1.18 + i * 0.16), 6, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    const grd = ctx.createLinearGradient(-b.r, -b.r, b.r, b.r);
    grd.addColorStop(0, b.flash > 0 ? '#ffffff' : 'rgba(244,63,94,0.75)');
    grd.addColorStop(0.5, b.flash > 0 ? '#ffffff' : 'rgba(59,10,30,0.95)');
    grd.addColorStop(1, b.flash > 0 ? '#ffffff' : 'rgba(8,4,20,0.98)');
    ctx.fillStyle = grd;
    polyPath(ctx, 0, 0, b.r, 6, 0);
    ctx.fill();
    ctx.strokeStyle = b.flash > 0 ? '#ffffff' : '#fb7185';
    ctx.lineWidth = 4;
    ctx.stroke();

    // inner blades
    ctx.rotate(-b.rot * 1.6 + this.t * 0.6);
    ctx.strokeStyle = b.flash > 0 ? '#ffffff' : hexA('#fda4af', 0.85);
    ctx.lineWidth = 3;
    polyPath(ctx, 0, 0, b.r * 0.62, 3, 0);
    ctx.stroke();
    polyPath(ctx, 0, 0, b.r * 0.62, 3, Math.PI);
    ctx.stroke();
    ctx.restore();

    // eye
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.2 * pulse, 0, TAU);
    ctx.fill();
    drawGlow(ctx, '#fda4af', b.x, b.y, b.r * 0.75, 0.7);
    ctx.restore();

    if (b.hp < b.maxHp) {
      const w = b.r * 2.8;
      const x = b.x - w / 2;
      const y = b.y - b.r - 30;
      ctx.fillStyle = 'rgba(3,7,18,0.75)';
      ctx.fillRect(x - 1, y - 1, w + 2, 8);
      const grd2 = ctx.createLinearGradient(x, 0, x + w, 0);
      grd2.addColorStop(0, '#f43f5e');
      grd2.addColorStop(1, '#fda4af');
      ctx.fillStyle = grd2;
      ctx.fillRect(x, y, w * clamp(b.hp / b.maxHp, 0, 1), 6);
    }
  }

  drawBullets(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const b of this.bullets) {
      if (!this.inView(b.x, b.y, 40)) continue;
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const tx = b.x - (b.vx / sp) * 22;
      const ty = b.y - (b.vy / sp) * 22;
      const grd = ctx.createLinearGradient(tx, ty, b.x, b.y);
      grd.addColorStop(0, hexA(b.color, 0));
      grd.addColorStop(1, hexA(b.color, 0.85));
      ctx.strokeStyle = grd;
      ctx.lineWidth = b.r * 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      drawGlow(ctx, b.color, b.x, b.y, b.r * 6, 0.75);
    }
    for (const b of this.eBullets) {
      if (!this.inView(b.x, b.y, 40)) continue;
      drawGlow(ctx, '#fb7185', b.x, b.y, b.r * 6, 0.7);
    }
    ctx.restore();

    for (const b of this.bullets) {
      if (!this.inView(b.x, b.y, 40)) continue;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.75, 0, TAU);
      ctx.fill();
      ctx.fillStyle = hexA(b.color, 0.9);
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 1.15, 0, TAU);
      ctx.fill();
    }
    for (const b of this.eBullets) {
      if (!this.inView(b.x, b.y, 40)) continue;
      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.8, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  drawPlayer(ctx) {
    const p = this.player;

    // dash after-images
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.trail.length - 1; i >= 1; i--) {
      const q = this.trail[i];
      if (!q.dash && i > 5) continue;
      const a = (1 - i / this.trail.length) * (q.dash ? 0.5 : 0.16);
      drawGlow(ctx, q.dash ? '#a5f3fc' : '#22d3ee', q.x, q.y, p.r * (q.dash ? 3.4 : 2), a);
    }
    drawGlow(ctx, '#22d3ee', p.x, p.y, p.r * 4.6, 0.5);
    if (p.dashTime > 0) drawGlow(ctx, '#a5f3fc', p.x, p.y, 78, 0.85);
    ctx.restore();

    // rotating shield ring
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(this.t * 0.9);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(103,232,249,0.35)';
    ctx.lineWidth = 1.6;
    polyPath(ctx, 0, 0, p.r + 11, 6, 0);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      ctx.fillStyle = 'rgba(165,243,252,0.8)';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (p.r + 11), Math.sin(a) * (p.r + 11), 2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // blades
    for (const w of p.weapons) {
      if (w.id !== 'orbit' || !w.bladePos) continue;
      const col = WEAPON_BY_ID.orbit.color;
      for (const bp of w.bladePos) {
        if (!bp) continue;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawGlow(ctx, col, bp.x, bp.y, 40, 0.85);
        ctx.translate(bp.x, bp.y);
        ctx.rotate(this.t * 6);
        ctx.fillStyle = '#f5f3ff';
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(5, 0);
        ctx.lineTo(0, 11);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = hexA(col, 0.9);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
    }

    // ship
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.aim);
    const body = ctx.createLinearGradient(-p.r, -p.r, p.r, p.r);
    body.addColorStop(0, '#ecfeff');
    body.addColorStop(0.6, p.iframes > 0 && Math.floor(this.t * 20) % 2 ? '#a5f3fc' : '#67e8f9');
    body.addColorStop(1, '#0e7490');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(p.r * 1.6, 0);
    ctx.lineTo(-p.r * 0.9, p.r * 0.95);
    ctx.lineTo(-p.r * 0.45, 0);
    ctx.lineTo(-p.r * 0.9, -p.r * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ecfeff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#083344';
    polyPath(ctx, p.r * 0.1, 0, p.r * 0.42, 3, 0);
    ctx.fill();
    ctx.fillStyle = '#f0fdff';
    ctx.beginPath();
    ctx.arc(p.r * 0.55, 0, p.r * 0.18, 0, TAU);
    ctx.fill();
    ctx.restore();

    if (p.iframes > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(165,243,252,${0.35 + Math.sin(this.t * 26) * 0.25})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 15, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    if (p.revives > 0) {
      ctx.fillStyle = '#f9a8d4';
      for (let i = 0; i < p.revives; i++) {
        ctx.beginPath();
        ctx.arc(p.x - 8 + i * 14, p.y + p.r + 20, 3.5, 0, TAU);
        ctx.fill();
      }
    }
  }

  drawRings(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      const t = 1 - r.life / r.max;
      const rad = r.r * (0.35 + t * 0.75);
      ctx.strokeStyle = hexA(r.color, (1 - t) * 0.85);
      ctx.lineWidth = r.width * (1 - t * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = hexA(r.color, (1 - t) * 0.3);
      ctx.lineWidth = r.width * 2.4 * (1 - t);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad * 0.94, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawParticles(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const q of this.particles) {
      if (!this.inView(q.x, q.y, 20)) continue;
      const a = clamp(q.life / q.max, 0, 1);
      const s = q.size * (0.35 + a * 0.75);
      if (q.size > 3 && this.particles.length < 460) {
        drawGlow(ctx, q.color, q.x, q.y, s * 3.4, a * 0.6);
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = q.color;
      ctx.beginPath();
      ctx.arc(q.x, q.y, s * 0.55, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  drawTexts(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      if (!this.inView(t.x, t.y, 60)) continue;
      const a = clamp(t.life / t.max, 0, 1);
      const pop = 1 + (1 - a) * 0.25;
      ctx.globalAlpha = a;
      ctx.font = `700 ${Math.round(t.size * pop)}px "Chakra Petch", ui-monospace, monospace`;
      ctx.strokeStyle = 'rgba(2,6,23,0.85)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
