export const WEAPONS = [
  {
    id: 'pulse',
    name: 'Puls-Pistole',
    icon: '✦',
    color: '#5eead4',
    max: 8,
    blurb: 'Schnelle Schüsse auf nahe Ziele.',
    stats: (l) => ({
      cd: 0.62 - l * 0.05,
      dmg: 15 + l * 2.6,
      targets: 1 + Math.floor(l / 3),
      speed: 900,
    }),
  },
  {
    id: 'orbit',
    name: 'Orbit-Klingen',
    icon: '☲',
    color: '#a78bfa',
    max: 8,
    blurb: 'Klingen kreisen um dich und schneiden alles.',
    stats: (l) => ({
      blades: 1 + Math.ceil(l / 2),
      radius: 74 + l * 6,
      dmg: 8 + l * 2.7,
      spin: 2.7,
      hitCd: 0.45,
    }),
  },
  {
    id: 'nova',
    name: 'Nova-Welle',
    icon: '◎',
    color: '#38bdf8',
    max: 8,
    blurb: 'Druckwellen schleudern Gegner zurück.',
    stats: (l) => ({
      cd: 2.5 - l * 0.16,
      dmg: 13 + l * 5.5,
      radius: 132 + l * 22,
      knock: 320,
    }),
  },
  {
    id: 'arc',
    name: 'Bogen-Spule',
    icon: '⚡',
    color: '#fbbf24',
    max: 8,
    blurb: 'Blitze springen von Gegner zu Gegner.',
    stats: (l) => ({
      cd: 1.5 - l * 0.09,
      dmg: 10 + l * 3.2,
      chains: 2 + Math.ceil(l / 2),
      range: 270 + l * 10,
      jump: 240,
    }),
  },
  {
    id: 'rail',
    name: 'Railgun',
    icon: '⌁',
    color: '#fb7185',
    max: 8,
    blurb: 'Durchschlägt alles auf einer Linie.',
    stats: (l) => ({
      cd: 3.1 - l * 0.17,
      dmg: 46 + l * 16,
      width: 22 + l * 3.5,
      range: 1500,
    }),
  },
  {
    id: 'swarm',
    name: 'Schwarm-Raketen',
    icon: '➤',
    color: '#f472b6',
    max: 8,
    blurb: 'Zielsuchende Raketen mit Flächenschaden.',
    stats: (l) => ({
      cd: 1.9 - l * 0.1,
      dmg: 16 + l * 4.5,
      count: 2 + Math.floor(l / 2),
      splash: 74 + l * 6,
    }),
  },
  {
    id: 'mine',
    name: 'Frostminen',
    icon: '❄',
    color: '#67e8f9',
    max: 8,
    blurb: 'Minen vereisen Gegner in der Nähe.',
    stats: (l) => ({
      cd: 2.3 - l * 0.12,
      dmg: 24 + l * 7,
      radius: 96 + l * 8,
      slow: 0.55,
      duration: 2.2 + l * 0.1,
      arm: 0.35,
    }),
  },
  {
    id: 'void',
    name: 'Schwarzloch',
    icon: '◍',
    color: '#c084fc',
    max: 8,
    blurb: 'Zieht Gegner zusammen und zermahlt sie.',
    stats: (l) => ({
      cd: 6.2 - l * 0.35,
      duration: 1.7 + l * 0.18,
      radius: 120 + l * 12,
      pull: 280 + l * 22,
      dmg: 8 + l * 2.8,
      tick: 0.45,
    }),
  },
];

export const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));

export const PASSIVES = [
  { id: 'might', name: 'Wucht', icon: '✹', color: '#fb923c', max: 8, desc: (l) => `+${l * 8}% Schaden` },
  { id: 'haste', name: 'Tempo', icon: '≫', color: '#5eead4', max: 8, desc: (l) => `-${l * 7}% Abklingzeit` },
  { id: 'vigor', name: 'Vitalität', icon: '✚', color: '#86efac', max: 8, desc: (l) => `+${l * 12} max. Leben` },
  { id: 'swift', name: 'Flinkheit', icon: '➹', color: '#38bdf8', max: 6, desc: (l) => `+${l * 6}% Tempo` },
  { id: 'magnet', name: 'Magnet', icon: '⌾', color: '#c084fc', max: 5, desc: (l) => `+${l * 18}% Sammelradius` },
  { id: 'crit', name: 'Präzision', icon: '◇', color: '#fbbf24', max: 8, desc: (l) => `+${l * 5}% Krit-Chance` },
  { id: 'regen', name: 'Regeneration', icon: '♺', color: '#4ade80', max: 6, desc: (l) => `+${(l * 0.4).toFixed(1)} Leben/s` },
  { id: 'area', name: 'Reichweite', icon: '◌', color: '#818cf8', max: 6, desc: (l) => `+${l * 10}% Flächenradius` },
  { id: 'greed', name: 'Gier', icon: '◈', color: '#facc15', max: 6, desc: (l) => `+${l * 10}% Gold` },
  { id: 'armor', name: 'Panzerung', icon: '⬢', color: '#94a3b8', max: 6, desc: (l) => `-${l * 6}% Schaden` },
];

export const PASSIVE_BY_ID = Object.fromEntries(PASSIVES.map((p) => [p.id, p]));

export const META = [
  { id: 'might', name: 'Kraft', icon: '⚔', color: '#fb923c', max: 10, base: 45, growth: 1.3, desc: (l) => `+${l * 4}% Schaden` },
  { id: 'vigor', name: 'Vitalität', icon: '✚', color: '#86efac', max: 10, base: 50, growth: 1.3, desc: (l) => `+${l * 10} max. Leben` },
  { id: 'swift', name: 'Flinkheit', icon: '➹', color: '#38bdf8', max: 8, base: 40, growth: 1.3, desc: (l) => `+${(l * 2.5).toFixed(1)}% Tempo` },
  { id: 'magnet', name: 'Magnet', icon: '⌾', color: '#c084fc', max: 6, base: 38, growth: 1.3, desc: (l) => `+${l * 10}% Sammelradius` },
  { id: 'fortune', name: 'Goldgier', icon: '◈', color: '#facc15', max: 8, base: 48, growth: 1.3, desc: (l) => `+${l * 6}% Gold` },
  { id: 'crit', name: 'Präzision', icon: '◇', color: '#fbbf24', max: 8, base: 55, growth: 1.32, desc: (l) => `+${l * 3}% Krit-Chance` },
  { id: 'revive', name: 'Wiederbelebung', icon: '♻', color: '#f472b6', max: 2, base: 220, growth: 2, desc: (l) => `${l} Extra-Leben` },
  { id: 'rift', name: 'Rift-Macht', icon: '✹', color: '#fb923c', max: 0, repeatable: true, base: 300, growth: 1.16, desc: (l) => `+${l * 6}% Schaden, ohne Limit` },
];

export const META_BY_ID = Object.fromEntries(META.map((m) => [m.id, m]));

export function metaCost(def, level) {
  return Math.round(def.base * Math.pow(def.growth, level));
}

export const DIFFICULTIES = {
  normal: { name: 'Normal', hp: 1, dmg: 1, gold: 1, spawn: 1, note: 'Ausgewogen. Ideal zum Start.' },
  hard: { name: 'Schwer', hp: 1.55, dmg: 1.35, gold: 1.7, spawn: 1.25, note: 'Zähere Gegner, mehr Gold.' },
  nightmare: { name: 'Albtraum', hp: 2.3, dmg: 1.75, gold: 2.6, spawn: 1.5, note: 'Nur für Profis.' },
};

export const ENEMIES = {
  grunt: { name: 'Kriecher', r: 14, hp: 16, speed: 92, dmg: 8, xp: 1, color: '#f472b6', sides: 6, goldChance: 0.17, gold: [1, 3] },
  runner: { name: 'Läufer', r: 11, hp: 11, speed: 165, dmg: 7, xp: 1, color: '#fb7185', sides: 3, goldChance: 0.14, gold: [1, 2] },
  shooter: { name: 'Schütze', r: 15, hp: 28, speed: 74, dmg: 8, xp: 2, color: '#a78bfa', sides: 4, goldChance: 0.25, gold: [2, 3], ranged: true },
  brute: { name: 'Brocken', r: 25, hp: 95, speed: 62, dmg: 18, xp: 4, color: '#f97316', sides: 5, goldChance: 0.4, gold: [3, 5] },
  splitter: { name: 'Teiler', r: 18, hp: 48, speed: 88, dmg: 11, xp: 3, color: '#34d399', sides: 8, goldChance: 0.25, gold: [2, 3] },
  mini: { name: 'Splitter', r: 9, hp: 8, speed: 155, dmg: 6, xp: 1, color: '#6ee7b7', sides: 4, goldChance: 0.04, gold: [1, 1] },
};

export const SPAWN_TABLE = [
  { kind: 'grunt', from: 0, weight: 1.1 },
  { kind: 'runner', from: 22, weight: 0.95 },
  { kind: 'shooter', from: 58, weight: 0.6 },
  { kind: 'brute', from: 95, weight: 0.45 },
  { kind: 'splitter', from: 150, weight: 0.55 },
];

export const XP_NEED = (level) => Math.round(5 + level * 4);
