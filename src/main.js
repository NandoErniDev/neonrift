import { World } from './game.js';
import { META, WEAPON_BY_ID, DIFFICULTIES, metaCost } from './content.js';
import { loadSave, persist } from './save.js';
import { sfx } from './audio.js';
import { input } from './input.js';
import { formatTime } from './util.js';

const $ = (id) => document.getElementById(id);

const save = loadSave();
sfx.muted = !!save.muted;
let chosenDiff = DIFFICULTIES[save.difficulty] ? save.difficulty : 'normal';

const canvas = $('game');
const hud = $('hud');
const overlays = ['screenMenu', 'screenLevel', 'screenPause', 'screenDeath', 'screenShop', 'screenStats', 'screenHelp'];

const game = new World(canvas, {
  hud: updateHud,
  levelup: showLevelUp,
  death: showDeath,
});
input.init(canvas);

new ResizeObserver(() => game.resize()).observe(canvas);
window.addEventListener('resize', () => game.resize());

function setOverlay(id) {
  for (const s of overlays) $(s).classList.toggle('hidden', s !== id);
  const hudVisible = !id || id === 'screenLevel' || id === 'screenPause';
  hud.classList.toggle('hidden', !hudVisible);
}

/* ------------------------------------------------------------------- menu */

function refreshMenu() {
  $('menuGold').textContent = save.gold;
  $('menuBest').textContent = formatTime(save.stats.bestTime);
  $('menuKills').textContent = save.stats.kills;
  $('menuRuns').textContent = save.stats.runs;
  $('diffNote').textContent = DIFFICULTIES[chosenDiff].note;
  for (const b of $('diffs').querySelectorAll('[data-diff]')) {
    b.classList.toggle('active', b.dataset.diff === chosenDiff);
  }
  $('btnMute').textContent = save.muted ? 'Ton: aus' : 'Ton: an';
}

function startRun() {
  sfx.warm();
  game.start(chosenDiff, save.meta);
  hudKey = '';
  hudTick = 0;
  $('hudWeapons').innerHTML = '';
  bossKey = '';
  setOverlay(null);
  pauseFromLevelup = false;
  $('hintFloat').textContent = input.touch
    ? 'Linke Hälfte ziehen · DASH-Knopf rechts'
    : 'WASD / Pfeiltasten · Leertaste = Dash';
  $('hintFloat').classList.remove('gone');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => $('hintFloat').classList.add('gone'), 6500);
  if (input.touch) $('btnDash').classList.remove('hidden');
  sfx.ui();
}

/* -------------------------------------------------------------------- hud */

let hudKey = '';
let hudTick = 0;
let bossKey = '';
let hintTimer = 0;

function updateHud(h) {
  hudTick++;
  $('hudHpFill').style.width = `${Math.max(0, Math.min(1, h.hp / h.maxHp)) * 100}%`;
  $('hudXpFill').style.width = `${Math.max(0, Math.min(1, h.xp / h.xpNeed)) * 100}%`;
  $('hudDash').style.setProperty('--dash', `${Math.round(h.dash * 100)}%`);

  if (hudTick % 3 !== 0) return;
  $('hudHpText').textContent = `${h.hp} / ${h.maxHp}`;
  $('hudTime').textContent = formatTime(h.time);
  $('hudKills').textContent = `${h.kills} ${h.kills === 1 ? 'Kill' : 'Kills'}`;
  $('hudGold').textContent = h.gold;
  $('hudLvl').textContent = h.level;

  const key = h.weapons.map((w) => w.id + w.level).join(',');
  if (key !== hudKey) {
    hudKey = key;
    $('hudWeapons').innerHTML = h.weapons.map((w) => weaponChip(w.id, w.level)).join('');
  }

  const bk = h.boss ? `${h.boss.name}:${Math.round(h.boss.hp / h.boss.max * 100)}` : '';
  if (bk !== bossKey) {
    bossKey = bk;
    $('bossWrap').classList.toggle('hidden', !h.boss);
    if (h.boss) {
      $('bossName').textContent = h.boss.name;
      $('bossFill').style.width = `${Math.max(0, (h.boss.hp / h.boss.max) * 100)}%`;
    }
  }
}

function weaponChip(id, level) {
  const def = WEAPON_BY_ID[id];
  if (!def) return '';
  return `<div class="wchip" style="--c:${def.color}" title="${def.name} Lv.${level}">
    <span class="wicon">${def.icon}</span><span class="wlv">${level}</span></div>`;
}

/* ---------------------------------------------------------------- level up */

function pips(level, max) {
  let out = '';
  for (let i = 0; i < max; i++) out += `<i class="${i < level ? 'on' : ''}"></i>`;
  return out;
}

function showLevelUp(cards) {
  if (!cards || !cards.length) {
    setOverlay(null);
    game.mode = 'playing';
    return;
  }
  const wrap = $('cards');
  wrap.innerHTML = '';
  cards.forEach((c, i) => {
    const el = document.createElement('button');
    el.className = 'card';
    el.style.setProperty('--c', c.color);
    el.innerHTML = `
      <div class="card-tag">${c.tag}</div>
      <div class="card-icon">${c.icon}</div>
      <div class="card-name">${c.name}</div>
      <div class="card-desc">${c.desc}</div>
      <div class="card-pips">${pips(c.level, c.max)}</div>
      <div class="card-key">${i + 1}</div>`;
    el.addEventListener('click', () => pick(c));
    wrap.appendChild(el);
  });
  $('levelNum').textContent = game.player.level;
  setOverlay('screenLevel');
  sfx.upgrade();
}

function pick(card) {
  const more = game.choose(card);
  sfx.ui();
  if (more) showLevelUp(more);
  else setOverlay(null);
}

/* ------------------------------------------------------------------- death */

function bankRun(summary) {
  save.gold += summary.gold;
  save.stats.runs += 1;
  save.stats.kills += summary.kills;
  save.stats.bestTime = Math.max(save.stats.bestTime, Math.round(summary.time));
  save.stats.bestLevel = Math.max(save.stats.bestLevel || 1, summary.level);
  save.stats.bestGold = Math.max(save.stats.bestGold || 0, summary.gold);
  persist(save);
}

function showDeath(summary) {
  bankRun(summary);

  $('deathTime').textContent = formatTime(summary.time);
  $('deathKills').textContent = summary.kills;
  $('deathLevel').textContent = summary.level;
  $('deathGold').textContent = `+${summary.gold}`;
  $('deathDiff').textContent = summary.diffName;
  $('deathWeapons').innerHTML = summary.weapons.map((w) => weaponChip(w.id, w.level)).join('');
  setOverlay('screenDeath');
  refreshMenu();
}

function quitRun() {
  const p = game.player;
  if (!p) return;
  const gold = Math.round(p.gold * game.diffCfg.gold);
  bankRun({ time: game.t, kills: p.kills, level: p.level, gold });
  pauseFromLevelup = false;
  game.mode = 'menu';
  game.player = null;
  $('btnDash').classList.add('hidden');
  setOverlay('screenMenu');
  refreshMenu();
}

/* ------------------------------------------------------------------ pause */

let pauseFromLevelup = false;

function togglePause() {
  if (game.mode === 'playing' || game.mode === 'levelup') {
    pauseFromLevelup = game.mode === 'levelup';
    game.mode = 'paused';
    setOverlay('screenPause');
    sfx.ui();
  } else if (game.mode === 'paused') {
    game.mode = pauseFromLevelup ? 'levelup' : 'playing';
    input.clearDash();
    setOverlay(pauseFromLevelup ? 'screenLevel' : null);
    sfx.ui();
  }
}

/* ------------------------------------------------------------------- shop */

function renderShop() {
  $('shopGold').textContent = save.gold;
  const grid = $('shopGrid');
  grid.innerHTML = '';
  for (const def of META) {
    const lvl = save.meta[def.id] || 0;
    const maxed = def.repeatable ? false : lvl >= def.max;
    const cost = metaCost(def, lvl);
    const can = !maxed && save.gold >= cost;
    const el = document.createElement('div');
    el.className = 'shop-item' + (maxed ? ' maxed' : '');
    el.style.setProperty('--c', def.color);
    el.innerHTML = `
      <div class="shop-icon">${def.icon}</div>
      <div class="shop-body">
        <div class="shop-name">${def.name}</div>
        <div class="shop-desc">${def.desc(lvl)}${maxed ? '' : ` <span class="next">→ ${def.desc(lvl + 1)}</span>`}</div>
        <div class="shop-pips">${def.repeatable ? `<span class="next">Lv. ${lvl}</span>` : pips(lvl, def.max)}</div>
      </div>
      <button class="buy" ${maxed || !can ? 'disabled' : ''}>${maxed ? 'MAX' : `◈ ${cost}`}</button>`;
    el.querySelector('button').addEventListener('click', () => buyMeta(def));
    grid.appendChild(el);
  }
}

function buyMeta(def) {
  const lvl = save.meta[def.id] || 0;
  if (!def.repeatable && lvl >= def.max) return;
  const cost = metaCost(def, lvl);
  if (save.gold < cost) {
    sfx.hurt();
    return;
  }
  save.gold -= cost;
  save.meta[def.id] = lvl + 1;
  persist(save);
  sfx.upgrade();
  renderShop();
  refreshMenu();
}

function renderStats() {
  $('stRuns').textContent = save.stats.runs;
  $('stBest').textContent = formatTime(save.stats.bestTime);
  $('stKills').textContent = save.stats.kills;
  $('stLevel').textContent = save.stats.bestLevel || 1;
  $('stGold').textContent = save.gold;
  $('stBestGold').textContent = save.stats.bestGold || 0;
}

/* ------------------------------------------------------------------ wiring */

$('btnStart').addEventListener('click', startRun);
$('btnShop').addEventListener('click', () => {
  renderShop();
  setOverlay('screenShop');
  sfx.ui();
});
$('btnShopBack').addEventListener('click', () => {
  setOverlay('screenMenu');
  sfx.ui();
});
$('btnStats').addEventListener('click', () => {
  renderStats();
  setOverlay('screenStats');
  sfx.ui();
});
$('btnStatsBack').addEventListener('click', () => {
  setOverlay('screenMenu');
  sfx.ui();
});
$('btnHelp').addEventListener('click', () => {
  setOverlay('screenHelp');
  sfx.ui();
});
$('btnHelpBack').addEventListener('click', () => {
  setOverlay('screenMenu');
  sfx.ui();
});
$('btnMute').addEventListener('click', () => {
  save.muted = !save.muted;
  sfx.muted = save.muted;
  if (!save.muted) {
    sfx.warm();
    sfx.ui();
  }
  persist(save);
  refreshMenu();
});
$('btnPause').addEventListener('click', togglePause);
$('btnResume').addEventListener('click', togglePause);
$('btnQuit').addEventListener('click', quitRun);
$('btnRetry').addEventListener('click', startRun);
$('btnToMenu').addEventListener('click', () => {
  game.mode = 'menu';
  game.player = null;
  $('btnDash').classList.add('hidden');
  setOverlay('screenMenu');
  refreshMenu();
});

$('diffs').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-diff]');
  if (!btn) return;
  chosenDiff = btn.dataset.diff;
  save.difficulty = chosenDiff;
  persist(save);
  refreshMenu();
  sfx.ui();
});

const dashBtn = $('btnDash');
dashBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  input.dashQueued = true;
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (game.mode === 'levelup' && /^[1-3]$/.test(e.key)) {
    const card = game.choices && game.choices[Number(e.key) - 1];
    if (card) pick(card);
    return;
  }
  if ((k === 'escape' || k === 'p') && (game.mode === 'playing' || game.mode === 'paused' || game.mode === 'levelup')) {
    togglePause();
  }
});

window.addEventListener('blur', () => {
  if (game.mode === 'playing') togglePause();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.mode === 'playing') togglePause();
});

window.addEventListener('pointerdown', () => sfx.warm(), { once: true });
window.addEventListener('keydown', () => sfx.warm(), { once: true });

refreshMenu();
setOverlay('screenMenu');
game.resize();

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  try {
    game.frame(dt);
  } catch (err) {
    console.error('frame error', err);
  }
}
requestAnimationFrame(loop);
