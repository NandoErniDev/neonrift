import {
  TAU, clamp, lerp, rand, randInt, chance, pick, Grid, shuffle, dist2,
} from './util.js';
import {
  WEAPONS, WEAPON_BY_ID, PASSIVES, ENEMIES, SPAWN_TABLE, DIFFICULTIES, XP_NEED,
} from './content.js';
import { sfx } from './audio.js';
import { input } from './input.js';

export const ARENA = 2900;
const MAX_ENEMIES = 230;
const MAX_BULLETS = 420;

export class WorldBase {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hooks = hooks;
    this.mode = 'menu';
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.cam = { x: ARENA / 2, y: ARENA / 2 };
    this.time = 0;
    this.menuT = 0;
    this.t = 0;
    this.shake = 0;
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.pendingLevels = 0;
    this.choices = null;
    this.diff = 'normal';
    this.diffCfg = DIFFICULTIES.normal;
    this.metaLevels = {};
    this.player = null;
    this.bossIndex = 0;
    this.spawnTimer = 0.5;

    this.enemies = [];
    this.bullets = [];
    this.eBullets = [];
    this.pickups = [];
    this.mines = [];
    this.fields = [];
    this.particles = [];
    this.texts = [];
    this.rings = [];
    this.beams = [];
    this.delayed = [];
    this.trail = [];
    this.hurtFlash = 0;
    this.bossFlash = 0;
    this.grid = new Grid(96);

    this.decor = [];
    for (let i = 0; i < 70; i++) {
      const pts = [];
      const n = randInt(3, 6);
      const bx = rand(120, ARENA - 120);
      const by = rand(120, ARENA - 120);
      const rr = rand(30, 130);
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + rand(-0.3, 0.3);
        const d = rr * rand(0.6, 1.2);
        pts.push({ x: bx + Math.cos(a) * d, y: by + Math.sin(a) * d });
      }
      this.decor.push({
        pts,
        color: pick(['#22d3ee', '#a78bfa', '#38bdf8', '#f472b6']),
        a: rand(0.05, 0.14),
      });
    }

    this.stars = [];
    for (let i = 0; i < 220; i++) {
      this.stars.push({
        x: rand(0, ARENA),
        y: rand(0, ARENA),
        r: rand(0.6, 2.4),
        a: rand(0.15, 0.7),
        ph: rand(0, TAU),
      });
    }
    this.motes = [];
    for (let i = 0; i < 36; i++) {
      this.motes.push({
        x: rand(0, ARENA),
        y: rand(0, ARENA),
        vx: rand(-16, 16),
        vy: rand(-16, 16),
        r: rand(20, 70),
        rot: rand(0, TAU),
        spin: rand(-0.3, 0.3),
        color: pick(['#22d3ee', '#a78bfa', '#f472b6', '#38bdf8']),
      });
    }
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(320, rect.width || 320);
    this.h = Math.max(240, rect.height || 240);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  snapCamera() {
    const p = this.player;
    this.cam.x = clamp(p.x - this.w / 2, 0, Math.max(0, ARENA - this.w));
    this.cam.y = clamp(p.y - this.h / 2, 0, Math.max(0, ARENA - this.h));
  }

  start(diffKey, metaLevels) {
    this.diff = DIFFICULTIES[diffKey] ? diffKey : 'normal';
    this.diffCfg = DIFFICULTIES[this.diff];
    this.metaLevels = { ...(metaLevels || {}) };
    this.t = 0;
    this.shake = 0;
    this.pendingLevels = 0;
    this.choices = null;
    this.enemies = [];
    this.bullets = [];
    this.eBullets = [];
    this.pickups = [];
    this.mines = [];
    this.fields = [];
    this.particles = [];
    this.texts = [];
    this.rings = [];
    this.beams = [];
    this.delayed = [];
    this.trail = [];
    this.hurtFlash = 0;
    this.bossFlash = 0;
    this.nextBoss = 150;
    this.bossIndex = 0;
    this.spawnTimer = 0.6;
    this.player = this.makePlayer();
    this.recalcStats();
    this.player.hp = this.player.maxHp;
    this.snapCamera();
    input.clearDash();
    this.mode = 'playing';
  }

  makePlayer() {
    const m = this.metaLevels;
    return {
      x: ARENA / 2,
      y: ARENA / 2,
      vx: 0,
      vy: 0,
      r: 14,
      hp: 100,
      maxHp: 100,
      level: 1,
      xp: 0,
      xpNeed: XP_NEED(1),
      speed: 205,
      stats: {
        dmgMul: 1, cdMul: 1, speedMul: 1, crit: 0.04, critMul: 2,
        pickup: 72, regen: 0, areaMul: 1, armor: 0, greed: 1,
      },
      passives: {},
      weapons: [{ id: 'pulse', level: 1, cd: 0 }],
      iframes: 0,
      dashCd: 0,
      dashTime: 0,
      dashDir: { x: 1, y: 0 },
      aim: 0,
      kills: 0,
      gold: 0,
      rift: 0,
      revives: m.revive || 0,
    };
  }

  recalcStats() {
    const p = this.player;
    if (!p) return;
    const m = this.metaLevels || {};
    const ps = p.passives;
    const s = {
      dmgMul: (1 + (m.might || 0) * 0.04) * (1 + (ps.might || 0) * 0.08)
        * (1 + (m.rift || 0) * 0.06) * Math.pow(1.03, p.rift || 0),
      cdMul: Math.max(0.3, 1 - (ps.haste || 0) * 0.07),
      speedMul: (1 + (m.swift || 0) * 0.025) * (1 + (ps.swift || 0) * 0.06),
      crit: Math.min(0.9, 0.04 + (m.crit || 0) * 0.03 + (ps.crit || 0) * 0.05),
      critMul: 2 + (ps.critdmg || 0) * 0.15,
      pickup: 155 * (1 + (m.magnet || 0) * 0.1) * (1 + (ps.magnet || 0) * 0.18),
      regen: (ps.regen || 0) * 0.4 + (m.regen || 0) * 0.25,
      areaMul: (1 + (ps.area || 0) * 0.1) * (1 + (m.area || 0) * 0.05),
      armor: Math.min(0.6, (ps.armor || 0) * 0.06),
      greed: (1 + (m.fortune || 0) * 0.06) * (1 + (ps.greed || 0) * 0.1),
      xpMul: 1 + (ps.xp || 0) * 0.1,
      dashMul: Math.max(0.4, 1 - (ps.dash || 0) * 0.08),
      dodge: Math.min(0.3, (ps.dodge || 0) * 0.06),
    };
    p.stats = s;
    p.maxHp = 100 + (m.vigor || 0) * 10 + (ps.vigor || 0) * 12;
    p.hp = Math.min(p.hp, p.maxHp);
    p.speed = 205 * s.speedMul;
    p.dashCdMax = 1.5 * s.dashMul;
  }

  frame(dt) {
    this.time += dt;
    if (this.mode === 'playing' && this.player) {
      this.update(dt);
    } else if (this.mode === 'menu') {
      this.updateMenu(dt);
    }
    if (this.reduceMotion) this.shake = 0;
    else if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 42);
    this.render();
  }

  /* ---------------------------------------------------------------- update */

  update(dt) {
    this.t += dt;
    this.spawnLogic(dt);

    this.grid.clear();
    for (const e of this.enemies) if (!e.dead) this.grid.add(e);

    this.updatePlayer(dt);
    this.updateWeapons(dt);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateEnemyBullets(dt);
    this.updateMines(dt);
    this.updateFields(dt);
    this.updatePickups(dt);
    this.updateDelayed(dt);
    this.updateFx(dt);
    this.updateCamera(dt);

    this.enemies = this.enemies.filter((e) => !e.dead);
    if (this.hooks.hud) this.hooks.hud(this.hudData());
  }

  updatePlayer(dt) {
    const p = this.player;
    p.iframes = Math.max(0, p.iframes - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.hp < p.maxHp && p.stats.regen > 0) p.hp = Math.min(p.maxHp, p.hp + p.stats.regen * dt);

    const a = input.axis();
    if (input.consumeDash() && p.dashCd <= 0) {
      let dx = a.x;
      let dy = a.y;
      if (Math.hypot(dx, dy) < 0.2) {
        dx = Math.cos(p.aim);
        dy = Math.sin(p.aim);
      }
      const len = Math.hypot(dx, dy) || 1;
      p.dashDir = { x: dx / len, y: dy / len };
      p.dashTime = 0.17;
      p.dashCd = p.dashCdMax || 1.5;
      p.iframes = Math.max(p.iframes, 0.36);
      sfx.dash();
      for (let i = 0; i < 12; i++) {
        this.addParticle(p.x, p.y, '#67e8f9', rand(60, 240), rand(0, TAU), rand(0.25, 0.5), rand(1.5, 4));
      }
    }

    if (p.dashTime > 0) {
      p.dashTime -= dt;
      p.vx = p.dashDir.x * p.speed * 3.4;
      p.vy = p.dashDir.y * p.speed * 3.4;
      if (Math.random() < 0.8) this.addParticle(p.x, p.y, '#a5f3fc', rand(10, 50), rand(0, TAU), 0.3, rand(2, 5));
    } else {
      p.vx = a.x * p.speed;
      p.vy = a.y * p.speed;
    }

    p.x = clamp(p.x + p.vx * dt, 42, ARENA - 42);
    p.y = clamp(p.y + p.vy * dt, 42, ARENA - 42);

    this.trail.unshift({ x: p.x, y: p.y, dash: p.dashTime > 0 });
    if (this.trail.length > 14) this.trail.pop();

    const near = this.nearestEnemy(p.x, p.y, 1500);
    if (near) p.aim = Math.atan2(near.y - p.y, near.x - p.x);
    else if (Math.hypot(a.x, a.y) > 0.1) p.aim = Math.atan2(a.y, a.x);
  }

  updateWeapons(dt) {
    const p = this.player;
    for (const w of p.weapons) {
      if (w.id === 'orbit') continue;
      w.cd -= dt;
      if (w.cd > 0) continue;
      const def = WEAPON_BY_ID[w.id];
      if (!def) continue;
      const s = def.stats(w.level);
      const fired = this.fireWeapon(w, s);
      w.cd = fired ? Math.max(0.06, s.cd * p.stats.cdMul) : 0.12;
    }
    this.updateOrbits(dt);
  }

  updateOrbits() {
    const p = this.player;
    for (const w of p.weapons) {
      if (w.id !== 'orbit') continue;
      const def = WEAPON_BY_ID.orbit;
      const s = def.stats(w.level);
      const radius = s.radius * Math.sqrt(p.stats.areaMul);
      const spin = this.t * s.spin;
      w.bladePos = w.bladePos || [];
      w.bladePos.length = s.blades;
      for (let i = 0; i < s.blades; i++) {
        const ang = spin + (i / s.blades) * TAU;
        const bx = p.x + Math.cos(ang) * radius;
        const by = p.y + Math.sin(ang) * radius;
        w.bladePos[i] = { x: bx, y: by };
        for (const e of this.grid.near(bx, by, s.bladeR + 16)) {
          if (e.dead || e.bladeCd > 0) continue;
          const rr = e.r + s.bladeR * 0.8;
          if (dist2(bx, by, e.x, e.y) < rr * rr) {
            e.bladeCd = s.hitCd;
            this.dealDamage(e, s.dmg);
          }
        }
      }
    }
  }

  fireWeapon(w, s) {
    const p = this.player;
    const st = p.stats;
    const area = st.areaMul;

    switch (w.id) {
      case 'pulse': {
        const targets = this.nearestEnemies(s.targets, 940);
        if (!targets.length) return false;
        for (const t of targets) {
          const ang = Math.atan2(t.y - p.y, t.x - p.x) + rand(-0.035, 0.035);
          this.shoot(p.x, p.y, ang, s.speed, s.dmg, '#5eead4', 4, s.pierce);
        }
        sfx.shoot();
        return true;
      }
      case 'nova': {
        const r = s.radius * area;
        const ox = p.x;
        const oy = p.y;
        const blast = (mul, ring, width) => {
          this.addRing(ox, oy, r * mul, ring, 0.45, width);
          this.addRing(ox, oy, r * mul * 0.7, '#e0f2fe', 0.28, 2);
          this.shake = Math.max(this.shake, 5 * mul);
          for (const e of this.enemies) {
            if (e.dead) continue;
            const rr = r * mul + e.r;
            if (dist2(ox, oy, e.x, e.y) > rr * rr) continue;
            const ang = Math.atan2(e.y - oy, e.x - ox);
            e.kx += Math.cos(ang) * s.knock * mul;
            e.ky += Math.sin(ang) * s.knock * mul;
            if (s.slow > 0) e.slow = Math.max(e.slow, s.slow);
            this.dealDamage(e, s.dmg * mul);
          }
        };
        blast(1, '#38bdf8', 5);
        if (s.second) this.later(0.28, () => blast(0.75, '#a5f3fc', 3));
        sfx.shoot();
        return true;
      }
      case 'arc': {
        let cur = this.nearestEnemy(p.x, p.y, s.range);
        if (!cur) return false;
        const hit = new Set();
        let fx = p.x;
        let fy = p.y;
        for (let i = 0; i < s.chains; i++) {
          if (!cur || cur.dead) break;
          hit.add(cur);
          this.beams.push({ x1: fx, y1: fy, x2: cur.x, y2: cur.y, life: 0.16, max: 0.16, color: '#fbbf24', width: 3 });
          if (s.slow > 0) cur.slow = Math.max(cur.slow, s.slow);
          this.dealDamage(cur, s.dmg);
          this.addParticle(cur.x, cur.y, '#fde68a', rand(30, 120), rand(0, TAU), 0.3, 3);
          fx = cur.x;
          fy = cur.y;
          cur = this.nearestEnemyExcluding(fx, fy, s.jump, hit);
        }
        sfx.shoot();
        return true;
      }
      case 'rail': {
        const t = this.nearestEnemy(p.x, p.y, 1600);
        if (!t) return false;
        const width = s.width * Math.sqrt(area);
        const fireBeam = (target, mul) => {
          const ang = Math.atan2(target.y - p.y, target.x - p.x);
          const dx = Math.cos(ang);
          const dy = Math.sin(ang);
          for (const e of this.enemies) {
            if (e.dead) continue;
            const rx = e.x - p.x;
            const ry = e.y - p.y;
            const proj = rx * dx + ry * dy;
            if (proj < -50 || proj > s.range) continue;
            const perp = Math.abs(-rx * dy + ry * dx);
            if (perp < width * 0.5 + e.r) this.dealDamage(e, s.dmg * mul);
          }
          this.beams.push({
            x1: p.x, y1: p.y, x2: p.x + dx * s.range, y2: p.y + dy * s.range,
            life: 0.24, max: 0.24, color: '#fb7185', width,
          });
          if (s.blast) this.later(0.1, () => this.explode(p.x + dx * 520, p.y + dy * 520, s.blast * area, s.dmg * 0.4));
        };
        fireBeam(t, 1);
        if (s.beams > 1) {
          const second = this.nearestEnemyExcluding(p.x, p.y, 1600, new Set([t]));
          if (second) this.later(0.12, () => fireBeam(second, 0.75));
        }
        this.shake = Math.max(this.shake, 8);
        sfx.boom();
        return true;
      }
      case 'swarm': {
        const targets = this.nearestEnemies(s.count, 960);
        if (!targets.length) return false;
        for (let i = 0; i < s.count; i++) {
          const t = targets[i % targets.length];
          const ang = Math.atan2(t.y - p.y, t.x - p.x) + rand(-0.5, 0.5);
          if (this.bullets.length >= MAX_BULLETS) break;
          this.bullets.push({
            x: p.x, y: p.y,
            vx: Math.cos(ang) * 420, vy: Math.sin(ang) * 420,
            r: 5, dmg: s.dmg, life: 2.8, color: '#f472b6',
            pierce: 0, hits: new Set(), homing: s.homing, target: t,
            splash: s.splash * area,
          });
        }
        sfx.shoot();
        return true;
      }
      case 'mine': {
        for (let i = 0; i < s.count; i++) {
          const ang = rand(0, TAU);
          const d = rand(26, 76);
          this.mines.push({
            x: p.x + Math.cos(ang) * d,
            y: p.y + Math.sin(ang) * d,
            arm: s.arm, t: 0, dmg: s.dmg,
            radius: s.radius * area, slow: s.slow, duration: s.duration,
            dead: false,
          });
        }
        return true;
      }
      case 'void': {
        const targets = this.nearestEnemies(s.count, 820);
        if (!targets.length) return false;
        for (const t of targets) {
          this.fields.push({
            x: t.x, y: t.y, r: s.radius * area, pull: s.pull,
            dmg: s.dmg, tick: s.tick, t: s.tick, life: s.duration, dead: false,
          });
        }
        return true;
      }
      default:
        return false;
    }
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.flash = Math.max(0, e.flash - dt);
      e.slow = Math.max(0, e.slow - dt);
      e.bladeCd = Math.max(0, e.bladeCd - dt);
      e.rot += e.spin * dt * (e.slow > 0 ? 0.35 : 1);

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = dx / d;
      const ny = dy / d;
      const sp = e.speed * (e.slow > 0 ? 0.45 : 1);

      if (e.boss) {
        this.updateBoss(e, dt, nx, ny, d);
      } else if (e.kind === 'runner') {
        const sway = Math.sin(this.t * 6 + e.seed) * 0.6;
        e.x += (nx - ny * sway) * sp * dt;
        e.y += (ny + nx * sway) * sp * dt;
      } else if (e.kind === 'shooter') {
        if (d > 330) {
          e.x += nx * sp * dt;
          e.y += ny * sp * dt;
        } else if (d < 240) {
          e.x -= nx * sp * dt;
          e.y -= ny * sp * dt;
        } else {
          e.x += -ny * sp * dt * 0.7;
          e.y += nx * sp * dt * 0.7;
        }
        e.shootCd -= dt;
        if (e.shootCd <= 0 && d < 780) {
          e.shootCd = rand(1.9, 2.7);
          this.enemyShot(e.x, e.y, nx, ny, 210, e.dmg * 0.85, 5.5);
        }
      } else {
        e.x += nx * sp * dt;
        e.y += ny * sp * dt;
      }

      if (!e.boss) {
        let px = 0;
        let py = 0;
        for (const o of this.grid.near(e.x, e.y, e.r + 28)) {
          if (o === e || o.dead) continue;
          const ox = e.x - o.x;
          const oy = e.y - o.y;
          const dd = ox * ox + oy * oy;
          const rr = (e.r + o.r) * 0.88;
          if (dd < rr * rr && dd > 0.0001) {
            const dl = Math.sqrt(dd);
            px += (ox / dl) * (rr - dl);
            py += (oy / dl) * (rr - dl);
          }
        }
        e.x += px * 0.45;
        e.y += py * 0.45;
      }

      e.x += e.kx * dt;
      e.y += e.ky * dt;
      e.kx *= 0.86;
      e.ky *= 0.86;
      e.x = clamp(e.x, 20, ARENA - 20);
      e.y = clamp(e.y, 20, ARENA - 20);

      const rr = e.r + p.r;
      if (dist2(e.x, e.y, p.x, p.y) < rr * rr) {
        this.hurtPlayer(e.dmg);
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        e.kx += Math.cos(ang) * 140;
        e.ky += Math.sin(ang) * 140;
        if (this.mode !== 'playing') return;
      }
    }
  }

  updateBoss(b, dt, nx, ny, d) {
    b.attackCd -= dt;
    b.patT -= dt;

    if (b.pattern === 'none') {
      const sp = b.speed * (d > 360 ? 1 : d < 250 ? -0.6 : 0);
      b.x += nx * sp * dt;
      b.y += ny * sp * dt;
      if (b.attackCd <= 0) {
        b.pattern = pick(['radial', 'spiral', 'charge', 'radial']);
        b.patT = b.pattern === 'spiral' ? 2.2 : b.pattern === 'charge' ? 1.1 : 0.9;
        b.patStep = 0;
        b.fired = false;
        b.spiralA = Math.atan2(ny, nx);
        b.chargeDir = { x: nx, y: ny };
        b.attackCd = Math.max(1.2, 2.9 - b.idx * 0.12);
        if (b.pattern === 'charge') this.addRing(b.x, b.y, 130, '#fb7185', 0.5, 4);
      }
      return;
    }

    if (b.pattern === 'radial') {
      if (!b.fired) {
        b.fired = true;
        const n = 13 + b.idx * 2;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + rand(-0.05, 0.05);
          this.enemyShot(b.x, b.y, Math.cos(a), Math.sin(a), 150, b.dmg * 0.42, 5.5);
        }
        this.addRing(b.x, b.y, 90, '#f43f5e', 0.4, 3);
        sfx.boom();
        this.shake = Math.max(this.shake, 9);
      }
      if (b.patT <= 0) b.pattern = 'none';
    } else if (b.pattern === 'spiral') {
      b.patStep -= dt;
      if (b.patStep <= 0) {
        b.patStep = 0.085;
        b.spiralA += 0.55;
        this.enemyShot(b.x, b.y, Math.cos(b.spiralA), Math.sin(b.spiralA), 138, b.dmg * 0.38, 5);
      }
      if (b.patT <= 0) b.pattern = 'none';
    } else if (b.pattern === 'charge') {
      if (b.patT > 0.45) {
        b.x += nx * 20 * dt;
        b.y += ny * 20 * dt;
      } else {
        b.x += b.chargeDir.x * 730 * dt;
        b.y += b.chargeDir.y * 730 * dt;
        if (Math.random() < 0.5) this.addParticle(b.x, b.y, '#fb7185', rand(30, 120), rand(0, TAU), 0.4, rand(2, 6));
      }
      if (b.patT <= 0) b.pattern = 'none';
    }
  }

  updateBullets(dt) {
    for (const b of this.bullets) {
      b.life -= dt;
      if (b.life <= 0) {
        if (b.splash) this.explode(b.x, b.y, b.splash, b.dmg * 0.8);
        b.dead = true;
        continue;
      }
      if (b.homing) {
        const t = b.target && !b.target.dead ? b.target : this.nearestEnemy(b.x, b.y, 700);
        if (t) {
          const want = Math.atan2(t.y - b.y, t.x - b.x);
          const cur = Math.atan2(b.vy, b.vx);
          let diff = ((want - cur + Math.PI * 3) % TAU) - Math.PI;
          const turn = Math.min(Math.abs(diff), b.homing * dt) * Math.sign(diff || 1);
          const na = cur + turn;
          const sp = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(na) * sp;
          b.vy = Math.sin(na) * sp;
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.px = b.x - b.vx * dt;
      b.py = b.y - b.vy * dt;
      if (b.x < 0 || b.y < 0 || b.x > ARENA || b.y > ARENA) {
        b.dead = true;
        continue;
      }
      for (const e of this.grid.near(b.x, b.y, b.r + 34)) {
        if (e.dead || b.hits.has(e)) continue;
        const rr = e.r + b.r;
        if (dist2(b.x, b.y, e.x, e.y) > rr * rr) continue;
        if (b.splash) {
          this.explode(b.x, b.y, b.splash, b.dmg);
          b.dead = true;
        } else {
          this.dealDamage(e, b.dmg);
          if (b.pierce > 0) {
            b.pierce--;
            b.hits.add(e);
          } else {
            b.dead = true;
          }
        }
        this.burst(b.x, b.y, b.color, 4);
        if (b.dead) break;
      }
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
  }

  updateEnemyBullets(dt) {
    const p = this.player;
    for (const b of this.eBullets) {
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life <= 0 || b.x < 0 || b.y < 0 || b.x > ARENA || b.y > ARENA) {
        b.dead = true;
        continue;
      }
      if (dist2(b.x, b.y, p.x, p.y) < (b.r + p.r) * (b.r + p.r)) {
        b.dead = true;
        this.hurtPlayer(b.dmg);
      }
    }
    this.eBullets = this.eBullets.filter((b) => !b.dead && b.life > 0);
    if (this.eBullets.length > 700) this.eBullets.splice(0, this.eBullets.length - 700);
  }

  updateMines(dt) {
    for (const m of this.mines) {
      m.t += dt;
      m.arm -= dt;
      if (m.arm > 0) continue;
      let trigger = m.t > 9;
      if (!trigger) {
        for (const e of this.grid.near(m.x, m.y, m.radius * 0.65)) {
          if (!e.dead && dist2(m.x, m.y, e.x, e.y) < (m.radius * 0.55) ** 2) {
            trigger = true;
            break;
          }
        }
      }
      if (!trigger) continue;
      m.dead = true;
      this.addRing(m.x, m.y, m.radius, '#67e8f9', 0.42, 4);
      for (const e of this.grid.near(m.x, m.y, m.radius)) {
        if (e.dead) continue;
        if (dist2(m.x, m.y, e.x, e.y) <= (m.radius + e.r) ** 2) {
          this.dealDamage(e, m.dmg);
          e.slow = Math.max(e.slow, m.duration);
        }
      }
      this.burst(m.x, m.y, '#a5f3fc', 14);
      sfx.boom();
    }
    this.mines = this.mines.filter((m) => !m.dead);
  }

  updateFields(dt) {
    for (const f of this.fields) {
      f.life -= dt;
      f.t -= dt;
      for (const e of this.enemies) {
        if (e.dead || e.boss) continue;
        const d2 = dist2(e.x, e.y, f.x, f.y);
        if (d2 < f.r * f.r) {
          const d = Math.sqrt(d2) || 1;
          e.x += ((f.x - e.x) / d) * f.pull * dt;
          e.y += ((f.y - e.y) / d) * f.pull * dt;
        }
      }
      if (f.t <= 0) {
        f.t = f.tick;
        for (const e of this.grid.near(f.x, f.y, f.r)) {
          if (e.dead) continue;
          if (dist2(f.x, f.y, e.x, e.y) < f.r * f.r) this.dealDamage(e, f.dmg);
        }
      }
      if (f.life <= 0) f.dead = true;
    }
    this.fields = this.fields.filter((f) => !f.dead);
  }

  updatePickups(dt) {
    const p = this.player;
    for (const g of this.pickups) {
      g.t += dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.vx *= 0.92;
      g.vy *= 0.92;
      const d2 = dist2(g.x, g.y, p.x, p.y);
      const pullR = p.stats.pickup;
      const homing = g.t > 3;
      if (d2 < pullR * pullR || homing) {
        const d = Math.sqrt(d2) || 1;
        const sp = homing ? 330 + Math.min(400, g.t * 40) : 280 + (1 - d / pullR) * 700;
        g.x += ((p.x - g.x) / d) * sp * dt;
        g.y += ((p.y - g.y) / d) * sp * dt;
      }
      const rr = p.r + g.r + 8;
      if (d2 < rr * rr) this.collect(g);
    }
    this.pickups = this.pickups.filter((g) => !g.dead);
  }

  later(delay, fn) {
    this.delayed.push({ t: delay, fn });
  }

  updateDelayed(dt) {
    if (!this.delayed.length) return;
    for (const d of this.delayed) {
      d.t -= dt;
      if (d.t <= 0 && !d.done) {
        d.done = true;
        d.fn();
      }
    }
    this.delayed = this.delayed.filter((d) => !d.done);
  }

  updateFx(dt) {
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.4);
    this.bossFlash = Math.max(0, this.bossFlash - dt * 1.6);
    for (const q of this.particles) {
      q.life -= dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= 0.95;
      q.vy *= 0.95;
    }
    this.particles = this.particles.filter((q) => q.life > 0);
    if (this.particles.length > 900) this.particles.splice(0, this.particles.length - 900);
    for (const q of this.texts) {
      q.life -= dt;
      q.y += q.vy * dt;
      q.vy *= 0.93;
    }
    this.texts = this.texts.filter((q) => q.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const b of this.beams) b.life -= dt;
    this.beams = this.beams.filter((b) => b.life > 0);
  }

  updateCamera(dt) {
    const p = this.player;
    const tx = p.x + p.vx * 0.12 - this.w / 2;
    const ty = p.y + p.vy * 0.12 - this.h / 2;
    const k = 1 - Math.pow(0.0008, dt);
    this.cam.x = clamp(lerp(this.cam.x, tx, k), 0, Math.max(0, ARENA - this.w));
    this.cam.y = clamp(lerp(this.cam.y, ty, k), 0, Math.max(0, ARENA - this.h));
  }

  updateMenu(dt) {
    this.menuT += dt;
    const cx = ARENA / 2 + Math.sin(this.menuT * 0.1) * 300;
    const cy = ARENA / 2 + Math.cos(this.menuT * 0.075) * 240;
    this.cam.x = clamp(cx - this.w / 2, 0, Math.max(0, ARENA - this.w));
    this.cam.y = clamp(cy - this.h / 2, 0, Math.max(0, ARENA - this.h));
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.rot += m.spin * dt;
      if (m.x < -100) m.x = ARENA + 100;
      if (m.x > ARENA + 100) m.x = -100;
      if (m.y < -100) m.y = ARENA + 100;
      if (m.y > ARENA + 100) m.y = -100;
    }
  }

  /* --------------------------------------------------------------- spawning */

  spawnLogic(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const bossAlive = this.enemies.some((e) => e.boss && !e.dead);
      const interval = clamp(1.15 - this.t * 0.0035, 0.28, 1.15) * this.diffCfg.spawn * (bossAlive ? 1.6 : 1);
      this.spawnTimer = interval * rand(0.8, 1.2);
      if (this.enemies.length < MAX_ENEMIES) {
        const count = 1 + Math.floor(this.t / 180);
        for (let i = 0; i < count && this.enemies.length < MAX_ENEMIES; i++) this.spawnRandomEnemy();
      }
    }
    if (this.t >= this.nextBoss) {
      this.nextBoss += 150;
      this.spawnBoss();
    }
  }

  ringPos(pad = 0) {
    const p = this.player;
    const ang = rand(0, TAU);
    const early = this.t < 14 ? 0.46 : 0.56;
    const dist = Math.max(this.w, this.h) * early + 60 + pad;
    const cx = Math.cos(ang);
    const cy = Math.sin(ang);
    let x = clamp(p.x + cx * dist, 60, ARENA - 60);
    let y = clamp(p.y + cy * dist, 60, ARENA - 60);
    if (dist2(x, y, p.x, p.y) < 380 * 380) {
      x = clamp(p.x - cx * dist, 60, ARENA - 60);
      y = clamp(p.y - cy * dist, 60, ARENA - 60);
    }
    return { x, y };
  }

  spawnRandomEnemy() {
    const pool = SPAWN_TABLE.filter((s) => this.t >= s.from);
    let total = 0;
    for (const s of pool) total += s.weight;
    let r = Math.random() * total;
    let kind = pool[0].kind;
    for (const s of pool) {
      r -= s.weight;
      if (r <= 0) {
        kind = s.kind;
        break;
      }
    }
    const pos = this.ringPos();
    const elite = this.t > 45 && chance(0.07);
    this.spawnEnemy(kind, pos.x, pos.y, elite);
  }

  spawnEnemy(kind, x, y, elite) {
    const def = ENEMIES[kind];
    if (!def) return null;
    const minutes = this.t / 60;
    const hpMul = (1 + minutes * 0.4) * this.diffCfg.hp * (elite ? 3.2 : 1);
    const dmgMul = (1 + minutes * 0.11) * this.diffCfg.dmg * (elite ? 1.25 : 1);
    const hp = def.hp * hpMul;
    const e = {
      kind,
      boss: false,
      elite,
      x,
      y,
      r: def.r * (elite ? 1.18 : 1),
      hp,
      maxHp: hp,
      dmg: def.dmg * dmgMul,
      speed: def.speed * rand(0.92, 1.08) * (elite ? 0.92 : 1),
      color: def.color,
      sides: def.sides,
      rot: rand(0, TAU),
      spin: rand(-1.2, 1.2),
      flash: 0,
      slow: 0,
      kx: 0,
      ky: 0,
      xp: def.xp * (elite ? 3 : 1),
      goldChance: def.goldChance,
      goldRange: def.gold,
      shootCd: rand(1.2, 2.6),
      seed: rand(0, 100),
      bladeCd: 0,
      dead: false,
    };
    this.enemies.push(e);
    return e;
  }

  spawnBoss() {
    const idx = this.bossIndex++;
    const hp = 540 * Math.pow(1.52, idx) * this.diffCfg.hp;
    const pos = this.ringPos(260);
    const b = {
      kind: 'boss',
      boss: true,
      elite: false,
      idx,
      x: pos.x,
      y: pos.y,
      r: 54 + idx * 2,
      hp,
      maxHp: hp,
      dmg: 20 * this.diffCfg.dmg * (1 + idx * 0.1),
      speed: 64,
      color: '#f43f5e',
      sides: 6,
      rot: 0,
      spin: 0.4,
      flash: 0,
      slow: 0,
      kx: 0,
      ky: 0,
      xp: 60 + idx * 20,
      goldChance: 1,
      goldRange: [30 + idx * 8, 50 + idx * 12],
      shootCd: 2,
      seed: 0,
      bladeCd: 0,
      dead: false,
      pattern: 'none',
      patT: 0,
      patStep: 0,
      attackCd: 2.4,
      fired: false,
      spiralA: 0,
      chargeDir: { x: 1, y: 0 },
    };
    this.enemies.push(b);
    this.shake = Math.max(this.shake, 18);
    this.bossFlash = 1;
    this.addText(b.x, b.y - 90, 'WÄCHTER  ' + (idx + 1), '#fb7185', 26);
    this.addRing(b.x, b.y, 220, '#f43f5e', 0.8, 6);
    sfx.boss();
  }

  /* ---------------------------------------------------------------- combat */

  shoot(x, y, ang, speed, dmg, color, r, pierce = 0) {
    if (this.bullets.length >= MAX_BULLETS) return;
    this.bullets.push({
      x, y,
      px: x, py: y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      r, dmg, color, pierce,
      life: 1.2,
      hits: new Set(),
      dead: false,
    });
  }

  enemyShot(x, y, nx, ny, speed, dmg, r = 5) {
    if (this.eBullets.length > 700) return;
    this.eBullets.push({
      x, y, vx: nx * speed, vy: ny * speed, r, dmg, life: 6.5, dead: false,
    });
  }

  dealDamage(e, base) {
    if (e.dead) return 0;
    const st = this.player.stats;
    const crit = Math.random() < st.crit;
    const dmg = base * st.dmgMul * (crit ? st.critMul : 1);
    this.hitEnemy(e, dmg, crit);
    return dmg;
  }

  hitEnemy(e, dmg, crit) {
    if (e.dead) return;
    e.hp -= dmg;
    e.flash = 0.1;
    this.addText(
      e.x + rand(-6, 6),
      e.y - e.r - 6,
      Math.round(dmg),
      crit ? '#fde047' : '#e2e8f0',
      crit ? 20 : 13,
      crit,
    );
    sfx.hit();
    if (e.hp <= 0) this.killEnemy(e);
  }

  killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    const p = this.player;
    p.kills++;
    this.addRing(e.x, e.y, e.r * 2.4, e.color, 0.32, 2);
    this.burst(e.x, e.y, e.color, e.boss ? 70 : Math.min(16, 6 + e.r / 2));
    sfx.kill();

    this.dropPickup('xp', e.x, e.y, Math.max(1, Math.round(e.xp)), e.boss ? '#a3e635' : '#22d3ee');
    if (e.boss || chance(e.goldChance)) {
      const lo = e.goldRange[0];
      const hi = e.goldRange[1];
      this.dropPickup('gold', e.x + rand(-12, 12), e.y + rand(-12, 12), randInt(lo, hi), '#facc15');
    }
    if (e.kind === 'splitter') {
      for (let i = 0; i < 2; i++) {
        const a = rand(0, TAU);
        this.spawnEnemy('mini', e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 26, false);
      }
    }
    if (e.boss) {
      this.shake = Math.max(this.shake, 24);
      sfx.boom();
      this.addRing(e.x, e.y, 280, '#f43f5e', 0.7, 8);
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.15);
      for (let i = 0; i < 3; i++) {
        this.dropPickup('gold', e.x + rand(-50, 50), e.y + rand(-50, 50), randInt(15, 30), '#facc15');
      }
      this.addText(e.x, e.y - 40, '+15% LEBEN', '#86efac', 20);
    }
  }

  hurtPlayer(amount) {
    const p = this.player;
    if (!p || this.mode !== 'playing') return;
    if (p.iframes > 0 || p.dashTime > 0) return;
    if (p.stats.dodge > 0 && Math.random() < p.stats.dodge) {
      p.iframes = 0.35;
      this.addText(p.x, p.y - 28, 'AUSGEWICHEN', '#f9a8d4', 15);
      this.addRing(p.x, p.y, 60, '#f9a8d4', 0.3, 2);
      return;
    }
    const dmg = amount * (1 - p.stats.armor);
    this.hurtFlash = 1;
    p.hp -= dmg;
    p.iframes = 0.85;
    this.shake = Math.max(this.shake, 12);
    sfx.hurt();
    // push the crowd away so you never get locked in place
    for (const e of this.enemies) {
      if (e.dead || e.boss) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 150 && d > 0.01) {
        e.kx += (dx / d) * 300;
        e.ky += (dy / d) * 300;
      }
    }
    this.addRing(p.x, p.y, 150, '#22d3ee', 0.3, 3);
    for (let i = 0; i < 10; i++) this.addParticle(p.x, p.y, '#fda4af', rand(60, 260), rand(0, TAU), rand(0.25, 0.6), rand(1.5, 4));
    this.addText(p.x, p.y - 26, '-' + Math.round(dmg), '#fda4af', 16);
    if (p.hp <= 0) {
      if (p.revives > 0) {
        p.revives--;
        p.hp = p.maxHp * 0.6;
        p.iframes = 2.2;
        this.addRing(p.x, p.y, 380, '#f472b6', 0.9, 8);
        for (const e of this.enemies) {
          if (e.boss) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < 420) this.dealDamage(e, 220);
        }
        this.shake = 28;
        this.addText(p.x, p.y - 60, 'ERHOLT!', '#f9a8d4', 26);
        sfx.upgrade();
      } else {
        p.hp = 0;
        this.die();
      }
    }
  }

  explode(x, y, radius, baseDmg) {
    this.addRing(x, y, radius, '#f9a8d4', 0.4, 4);
    this.shake = Math.max(this.shake, 5);
    for (let i = 0; i < 12; i++) this.addParticle(x, y, '#fbcfe8', rand(60, 320), rand(0, TAU), rand(0.2, 0.5), rand(1.5, 4));
    for (const e of this.grid.near(x, y, radius + 30)) {
      if (e.dead) continue;
      if (dist2(x, y, e.x, e.y) <= (radius + e.r) ** 2) this.dealDamage(e, baseDmg);
    }
    sfx.kill();
  }

  dropPickup(kind, x, y, value, color) {
    if (this.pickups.length > 260) {
      const same = this.pickups.find((pk) => pk.kind === kind && !pk.dead);
      if (same) {
        same.value += value;
        return;
      }
    }
    this.pickups.push({
      kind,
      x,
      y,
      vx: rand(-55, 55),
      vy: rand(-55, 55),
      value,
      color,
      r: kind === 'xp' ? 5 : 6,
      t: 0,
      dead: false,
    });
  }

  collect(g) {
    if (g.dead) return;
    g.dead = true;
    const p = this.player;
    if (g.kind === 'xp') {
      this.addXP(g.value);
      sfx.pickup();
      this.addParticle(g.x, g.y, g.color, 60, rand(0, TAU), 0.3, 3);
    } else {
      const v = Math.max(1, Math.round(g.value * p.stats.greed));
      p.gold += v;
      sfx.gold();
      this.addText(g.x, g.y - 8, '+' + v, '#fde047', 14);
      this.addParticle(g.x, g.y, g.color, 60, rand(0, TAU), 0.3, 3);
    }
  }

  addXP(v) {
    const p = this.player;
    p.xp += v * (p.stats.xpMul || 1);
    while (p.xp >= p.xpNeed) {
      p.xp -= p.xpNeed;
      p.level++;
      p.xpNeed = XP_NEED(p.level);
      this.pendingLevels++;
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.08);
    }
    // Late in a long run the card pool runs dry. Apply the bonus cards at once
    // so level-ups never stack into a pile of empty overlays.
    while (this.pendingLevels > 6) {
      this.pendingLevels--;
      this.applyBonus(pick(this.bonusCards()));
    }
    if (this.pendingLevels > 0 && this.mode === 'playing') {
      this.mode = 'levelup';
      this.choices = this.rollChoices();
      sfx.upgrade();
      this.addRing(p.x, p.y, 160, '#fde047', 0.6, 4);
      if (this.hooks.levelup) this.hooks.levelup(this.choices);
    }
  }

  rollChoices() {
    const p = this.player;
    const pool = [];
    for (const w of p.weapons) {
      const def = WEAPON_BY_ID[w.id];
      if (!def || w.level >= def.max) continue;
      pool.push({
        key: 'wu:' + w.id,
        kind: 'weaponUp',
        id: w.id,
        name: def.name,
        icon: def.icon,
        color: def.color,
        level: w.level + 1,
        max: def.max,
        desc: def.up ? def.up(w.level + 1) : def.blurb,
        tag: 'WAFFE  Lv.' + (w.level + 1),
      });
    }
    if (p.weapons.length < 6) {
      for (const def of WEAPONS) {
        if (p.weapons.some((w) => w.id === def.id)) continue;
        pool.push({
          key: 'nw:' + def.id,
          kind: 'weapon',
          id: def.id,
          name: def.name,
          icon: def.icon,
          color: def.color,
          level: 1,
          max: def.max,
          desc: def.blurb,
          tag: 'NEUE WAFFE',
        });
      }
    }
    for (const def of PASSIVES) {
      const cur = p.passives[def.id] || 0;
      if (cur >= def.max) continue;
      pool.push({
        key: 'ps:' + def.id,
        kind: 'passive',
        id: def.id,
        name: def.name,
        icon: def.icon,
        color: def.color,
        level: cur + 1,
        max: def.max,
        desc: def.desc(cur + 1),
        tag: 'PASSIV',
      });
    }
    if (!pool.length) return this.bonusCards();
    shuffle(pool);
    const out = pool.slice(0, 3);
    if (out.length < 3) out.push(pick(this.bonusCards()));
    return out;
  }

  // Uncapped rewards keep the level-up loop alive after every upgrade is maxed.
  bonusCards() {
    const gold = Math.round(20 + this.t / 4);
    return [
      {
        key: 'bonus:heal', kind: 'heal', name: 'Reparatur', icon: '✚', color: '#86efac',
        desc: 'Sofort 30% deines Lebens zurück.', tag: 'SOFORT-HILFE', level: 1, max: 0,
      },
      {
        key: 'bonus:gold', kind: 'gold', name: 'Goldraub', icon: '◈', color: '#facc15',
        desc: `Sofort +${gold} Gold für diesen Run.`, tag: 'SOFORT-HILFE', level: 1, max: 0, gold,
      },
      {
        key: 'bonus:rift', kind: 'rift', name: 'Rift-Macht', icon: '✹', color: '#fb923c',
        desc: 'Dauerhaft +3% Schaden in diesem Run. Kein Limit.', tag: 'UNBEGRENZT', level: 1, max: 0,
      },
    ];
  }

  applyBonus(card) {
    const p = this.player;
    if (!p || !card) return;
    if (card.kind === 'heal') {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
      this.addText(p.x, p.y - 30, '+30% LEBEN', '#86efac', 18);
    } else if (card.kind === 'gold') {
      p.gold += card.gold || 0;
      this.addText(p.x, p.y - 30, '+' + (card.gold || 0) + ' GOLD', '#fde047', 18);
    } else if (card.kind === 'rift') {
      p.rift = (p.rift || 0) + 1;
      this.recalcStats();
      this.addText(p.x, p.y - 30, 'RIFT-MACHT ' + p.rift, '#fb923c', 18);
    }
    this.addRing(p.x, p.y, 120, '#fde047', 0.45, 3);
  }

  choose(card) {
    if (!card) return null;
    const p = this.player;
    if (!p) return null;
    if (card.kind === 'weapon') {
      if (p.weapons.length < 6) p.weapons.push({ id: card.id, level: 1, cd: 0 });
    } else if (card.kind === 'weaponUp') {
      const w = p.weapons.find((x) => x.id === card.id);
      const def = WEAPON_BY_ID[card.id];
      if (w && def) w.level = Math.min(def.max, w.level + 1);
    } else if (card.kind === 'passive') {
      p.passives[card.id] = (p.passives[card.id] || 0) + 1;
      const before = p.maxHp;
      this.recalcStats();
      if (p.maxHp > before) p.hp = Math.min(p.maxHp, p.hp + (p.maxHp - before));
    } else if (card.kind === 'heal' || card.kind === 'gold' || card.kind === 'rift') {
      this.applyBonus(card);
    }
    sfx.upgrade();
    this.pendingLevels = Math.max(0, this.pendingLevels - 1);
    if (this.pendingLevels > 0) {
      this.mode = 'levelup';
      this.choices = this.rollChoices();
      return this.choices;
    }
    this.mode = 'playing';
    this.choices = null;
    return null;
  }

  die() {
    if (this.mode === 'over') return;
    const p = this.player;
    this.mode = 'over';
    this.shake = 32;
    sfx.over();
    for (let i = 0; i < 80; i++) {
      this.addParticle(p.x, p.y, pick(['#22d3ee', '#f472b6', '#fde047', '#a78bfa']), rand(80, 640), rand(0, TAU), rand(0.6, 1.5), rand(2, 6));
    }
    this.addRing(p.x, p.y, 500, '#22d3ee', 1, 8);
    const gold = Math.round(p.gold * this.diffCfg.gold);
    const summary = {
      time: this.t,
      kills: p.kills,
      level: p.level,
      gold,
      diff: this.diff,
      diffName: this.diffCfg.name,
      weapons: p.weapons.map((w) => ({ id: w.id, level: w.level })),
    };
    if (this.hooks.death) this.hooks.death(summary);
  }

  /* ------------------------------------------------------------------ info */

  nearestEnemy(x, y, maxDist) {
    let best = null;
    let bd = maxDist * maxDist;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = dist2(x, y, e.x, e.y) * (e.boss ? 0.4 : 1);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  nearestEnemies(count, maxDist, x = this.player.x, y = this.player.y) {
    const arr = [];
    const md = maxDist * maxDist;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = dist2(x, y, e.x, e.y) * (e.boss ? 0.4 : 1);
      if (d <= md) arr.push({ e, d });
    }
    arr.sort((a, b) => a.d - b.d);
    return arr.slice(0, count).map((o) => o.e);
  }

  nearestEnemyExcluding(x, y, maxDist, exclude) {
    let best = null;
    let bd = maxDist * maxDist;
    for (const e of this.enemies) {
      if (e.dead || exclude.has(e)) continue;
      const d = dist2(x, y, e.x, e.y);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  hudData() {
    const p = this.player;
    const boss = this.enemies.find((e) => e.boss && !e.dead);
    return {
      hp: Math.max(0, Math.round(p.hp)),
      maxHp: Math.round(p.maxHp),
      xp: p.xp,
      xpNeed: p.xpNeed,
      level: p.level,
      time: this.t,
      kills: p.kills,
      gold: p.gold,
      weapons: p.weapons.map((w) => ({ id: w.id, level: w.level })),
      boss: boss ? { hp: Math.max(0, boss.hp), max: boss.maxHp, name: 'WÄCHTER ' + (boss.idx + 1) } : null,
      dash: 1 - clamp(p.dashCd / (p.dashCdMax || 1.5), 0, 1),
      revives: p.revives,
    };
  }

  /* ---------------------------------------------------------------- effects */

  addParticle(x, y, color, speed, ang, life, size = 3) {
    if (this.particles.length > 900) return;
    this.particles.push({
      x, y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      life, max: life, color, size,
    });
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      this.addParticle(x, y, color, rand(40, 300), rand(0, TAU), rand(0.25, 0.7), rand(1.5, 4));
    }
  }

  addRing(x, y, r, color, life, width = 3) {
    if (this.rings.length > 60) return;
    this.rings.push({ x, y, r, life, max: life, color, width });
  }

  addText(x, y, text, color, size, crit = false) {
    if (this.texts.length > 70) return;
    this.texts.push({
      x, y, text: String(text), color, size,
      life: crit ? 0.9 : 0.72, max: crit ? 0.9 : 0.72, vy: -46,
    });
  }
}
