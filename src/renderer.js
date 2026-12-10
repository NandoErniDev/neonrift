import { TAU, clamp, rand, hexA, polyPath, drawGlow } from "./util.js";
import { WEAPON_BY_ID } from "./content.js";
import { ARENA } from "./world.js";

// Rendering methods are mixed into World at load time (see game.js).
export class Renderer {
  render() {
    const ctx = this.ctx;
    const { w, h, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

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

    if (this.player && this.mode === 'playing' && this.player.hp / this.player.maxHp < 0.3) {
      const a = 0.16 + Math.sin(this.time * 6) * 0.06;
      ctx.fillStyle = `rgba(244,63,94,${Math.max(0.05, a)})`;
      ctx.fillRect(0, 0, w, 8);
      ctx.fillRect(0, h - 8, w, 8);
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

    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(99,132,255,0.10)';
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

    ctx.strokeStyle = 'rgba(120,170,255,0.16)';
    ctx.beginPath();
    for (let x = Math.floor(x0 / (step * 4)) * step * 4; x <= x1; x += step * 4) {
      ctx.moveTo(x, this.cam.y - 20);
      ctx.lineTo(x, this.cam.y + this.h + 20);
    }
    for (let y = Math.floor(y0 / (step * 4)) * step * 4; y <= y1; y += step * 4) {
      ctx.moveTo(this.cam.x - 20, y);
      ctx.lineTo(this.cam.x + this.w + 20, y);
    }
    ctx.stroke();

    const tw = this.time * 1.2;
    ctx.fillStyle = 'rgba(200,230,255,0.5)';
    for (const s of this.stars) {
      if (s.x < this.cam.x - 20 || s.x > this.cam.x + this.w + 20) continue;
      if (s.y < this.cam.y - 20 || s.y > this.cam.y + this.h + 20) continue;
      ctx.globalAlpha = s.a * (0.5 + 0.5 * Math.sin(tw + s.ph));
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(34,211,238,0.55)';
    ctx.lineWidth = 6;
    ctx.shadowBlur = 26;
    ctx.shadowColor = 'rgba(34,211,238,0.9)';
    ctx.strokeRect(0, 0, ARENA, ARENA);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(34,211,238,0.14)';
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, ARENA, ARENA);
  }

  drawMenuScene(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      drawGlow(ctx, m.color, m.x, m.y, m.r * 2.4, 0.17);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.strokeStyle = hexA(m.color, 0.22);
      ctx.lineWidth = 1.5;
      polyPath(ctx, 0, 0, m.r, 6, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  drawWorld(ctx) {
    const ctx2 = ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      if (!this.inView(m.x, m.y, m.r * 2)) continue;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.strokeStyle = hexA(m.color, 0.07);
      ctx.lineWidth = 1.5;
      polyPath(ctx, 0, 0, m.r, 6, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    this.drawPickups(ctx2);
    this.drawFields(ctx2);
    this.drawMines(ctx2);
    this.drawBeams(ctx2);
    this.drawEnemies(ctx2);
    this.drawBullets(ctx2);
    this.drawPlayer(ctx2);
    this.drawRings(ctx2);
    this.drawParticles(ctx2);
    this.drawTexts(ctx2);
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
      if (g.kind === 'gold') {
        drawGlow(ctx, '#facc15', g.x, g.y + bob, 22, 0.55);
      } else {
        drawGlow(ctx, '#22d3ee', g.x, g.y + bob, 16 + Math.min(16, g.value * 1.5), 0.5);
      }
    }
    ctx.restore();
    for (const g of this.pickups) {
      if (!this.inView(g.x, g.y, 30)) continue;
      const bob = Math.sin(this.t * 4 + g.x * 0.05) * 2;
      if (g.kind === 'gold') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(g.x, g.y + bob, 4.5, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        const s = 4 + Math.min(6, g.value * 0.8);
        ctx.fillStyle = '#a5f3fc';
        polyPath(ctx, g.x, g.y + bob, s, 4, this.t * 1.5);
        ctx.fill();
      }
    }
  }

  drawFields(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of this.fields) {
      drawGlow(ctx, '#c084fc', f.x, f.y, f.r * 1.25, 0.35 * Math.min(1, f.life * 2));
      ctx.strokeStyle = hexA('#c084fc', 0.5);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (0.6 + 0.35 * Math.sin(this.t * 8)), 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = hexA('#e9d5ff', 0.35);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 0.45, this.t * 3, this.t * 3 + Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawMines(ctx) {
    for (const m of this.mines) {
      if (!this.inView(m.x, m.y, 40)) continue;
      const armed = m.arm <= 0;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawGlow(ctx, '#67e8f9', m.x, m.y, armed ? 38 : 22, armed ? 0.6 : 0.25);
      ctx.restore();
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(this.t * 1.5);
      ctx.strokeStyle = armed ? '#a5f3fc' : 'rgba(165,243,252,0.4)';
      ctx.lineWidth = 2;
      polyPath(ctx, 0, 0, 9, 3, 0);
      ctx.stroke();
      polyPath(ctx, 0, 0, 9, 3, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawBeams(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.beams) {
      const a = b.life / b.max;
      ctx.strokeStyle = hexA(b.color, 0.18 * a);
      ctx.lineWidth = b.width * 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = hexA(b.color, 0.9 * a);
      ctx.lineWidth = Math.max(1, b.width * 0.35);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawEnemies(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const e of this.enemies) {
      if (e.dead || !this.inView(e.x, e.y, e.r + 60)) continue;
      const c = e.elite ? '#fde047' : e.color;
      drawGlow(ctx, c, e.x, e.y, e.r * (e.boss ? 3.4 : 2.5), e.boss ? 0.55 : 0.42);
    }
    ctx.restore();

    for (const e of this.enemies) {
      if (e.dead || !this.inView(e.x, e.y, e.r + 60)) continue;
      if (e.boss) {
        this.drawBoss(ctx, e);
        continue;
      }
      const col = e.elite ? '#fde047' : e.color;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.rot);
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : hexA(col, 0.22);
      polyPath(ctx, 0, 0, e.r, e.sides, e.kind === 'runner' ? 0 : Math.PI / 6);
      ctx.fill();
      ctx.strokeStyle = e.flash > 0 ? '#ffffff' : col;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (e.slow > 0) {
        ctx.strokeStyle = 'rgba(165,243,252,0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 4, 0, TAU);
        ctx.stroke();
      }
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : hexA(col, 0.9);
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.32, 0, TAU);
      ctx.fill();
      ctx.restore();

      if (e.elite) {
        ctx.strokeStyle = 'rgba(253,224,71,0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r + 7, this.t * 2, this.t * 2 + Math.PI * 1.3);
        ctx.stroke();
      }
    }
  }

  drawBoss(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    ctx.fillStyle = b.flash > 0 ? '#ffffff' : '#3b0a1e';
    polyPath(ctx, 0, 0, b.r, 6, 0);
    ctx.fill();
    ctx.strokeStyle = b.flash > 0 ? '#ffffff' : '#fb7185';
    ctx.lineWidth = 4;
    ctx.stroke();
    polyPath(ctx, 0, 0, b.r * 0.55, 6, Math.PI / 6);
    ctx.fillStyle = b.flash > 0 ? '#ffffff' : hexA('#f43f5e', 0.85);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hexA('#fda4af', 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 18, this.t * 1.4, this.t * 1.4 + Math.PI * 1.2);
    ctx.stroke();
    ctx.restore();

    if (b.hp < b.maxHp) {
      const w = b.r * 2.6;
      ctx.fillStyle = 'rgba(3,7,18,0.7)';
      ctx.fillRect(b.x - w / 2, b.y - b.r - 26, w, 6);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(b.x - w / 2, b.y - b.r - 26, w * clamp(b.hp / b.maxHp, 0, 1), 6);
    }
  }

  drawBullets(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.bullets) {
      if (!this.inView(b.x, b.y, 40)) continue;
      drawGlow(ctx, b.color, b.x, b.y, b.r * 5, 0.7);
    }
    for (const b of this.eBullets) {
      if (!this.inView(b.x, b.y, 40)) continue;
      drawGlow(ctx, '#fb7185', b.x, b.y, b.r * 5.5, 0.65);
    }
    ctx.restore();

    ctx.fillStyle = '#ecfeff';
    for (const b of this.bullets) {
      if (!this.inView(b.x, b.y, 40)) continue;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.72, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe4e6';
    for (const b of this.eBullets) {
      if (!this.inView(b.x, b.y, 40)) continue;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.8, 0, TAU);
      ctx.fill();
    }
  }

  drawPlayer(ctx) {
    const p = this.player;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawGlow(ctx, '#22d3ee', p.x, p.y, p.r * 4.4, 0.5);
    if (p.dashTime > 0) drawGlow(ctx, '#a5f3fc', p.x, p.y, 74, 0.85);
    ctx.restore();

    for (const w of p.weapons) {
      if (w.id !== 'orbit' || !w.bladePos) continue;
      const col = WEAPON_BY_ID.orbit.color;
      for (const bp of w.bladePos) {
        if (!bp) continue;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawGlow(ctx, col, bp.x, bp.y, 36, 0.85);
        ctx.restore();
        ctx.save();
        ctx.translate(bp.x, bp.y);
        ctx.rotate(this.t * 6);
        ctx.fillStyle = '#ede9fe';
        polyPath(ctx, 0, 0, 8.5, 3, 0);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.aim);
    ctx.fillStyle = 'rgba(8,15,30,0.9)';
    polyPath(ctx, 0, 0, p.r + 4, 3, 0);
    ctx.fill();
    ctx.fillStyle = p.iframes > 0 && Math.floor(this.t * 20) % 2 ? '#a5f3fc' : '#ecfeff';
    polyPath(ctx, 0, 0, p.r, 3, 0);
    ctx.fill();
    ctx.fillStyle = '#0891b2';
    polyPath(ctx, -2, 0, p.r * 0.5, 3, 0);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(103,232,249,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 9, 0, TAU);
    ctx.stroke();

    if (p.iframes > 0) {
      ctx.strokeStyle = `rgba(165,243,252,${0.35 + Math.sin(this.t * 26) * 0.25})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 14, 0, TAU);
      ctx.stroke();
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
      ctx.strokeStyle = hexA(r.color, (1 - t) * 0.8);
      ctx.lineWidth = r.width * (1 - t * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, TAU);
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
      ctx.globalAlpha = a;
      ctx.fillStyle = q.color;
      const s = q.size * (0.4 + a * 0.6);
      ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s);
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
      ctx.globalAlpha = a;
      ctx.font = `700 ${t.size}px "Chakra Petch", ui-monospace, monospace`;
      ctx.strokeStyle = 'rgba(2,6,23,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
