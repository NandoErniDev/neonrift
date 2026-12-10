// Every weapon level has a fixed, visible job. Level 1 is the base form,
// levels 2-8 each add something you can see on screen: one more blade,
// one more target, a pierce, a slow, a second wave.
export const WEAPONS = [
  {
    id: 'pulse',
    name: 'Puls-Pistole',
    icon: '✦',
    color: '#5eead4',
    max: 8,
    blurb: 'Schnelle Schüsse auf nahe Ziele.',
    up: (l) => ({
      2: '+Schaden, schnellere Schüsse',
      3: 'Zielt auf +1 Gegner',
      4: 'Schüsse durchschlagen 1 Gegner',
      5: 'Mehr Schaden, schneller',
      6: 'Zielt auf +1 Gegner',
      7: 'Durchschlag für 2 Gegner',
      8: 'Überladung: +Schaden, +Tempo',
    }[l] || ''),
    stats: (l) => ({
      cd: 0.62 - (l - 1) * 0.055,
      dmg: 15 + (l - 1) * 4.4,
      targets: 1 + Math.floor(l / 3),
      pierce: l >= 7 ? 2 : l >= 4 ? 1 : 0,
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
    up: (l) => ({
      2: '+1 Klinge (2)',
      3: '+1 Klinge (3), weiter außen',
      4: 'Klingen drehen schneller',
      5: '+1 Klinge (5), mehr Schaden',
      6: '+1 Klinge (6), größerer Ring',
      7: '+1 Klinge (7), kürzere Trefferpause',
      8: '+1 Klinge (8), maximaler Ring',
    }[l] || ''),
    stats: (l) => ({
      blades: l,
      radius: 78 + l * 7,
      dmg: 9 + l * 2.4,
      spin: 2.4 + l * 0.13,
      hitCd: 0.5 - l * 0.03,
      bladeR: 15 + l * 0.6,
    }),
  },
  {
    id: 'nova',
    name: 'Nova-Welle',
    icon: '◎',
    color: '#38bdf8',
    max: 8,
    blurb: 'Druckwellen schleudern Gegner zurück.',
    up: (l) => ({
      2: '+Schaden, größere Welle',
      3: 'Schnellere Welle',
      4: 'Gegner werden verlangsamt',
      5: '+Schaden, +Radius',
      6: 'Starke Verlangsamung',
      7: 'Zweite Welle folgt',
      8: 'Maximale Welle',
    }[l] || ''),
    stats: (l) => ({
      cd: 2.5 - (l - 1) * 0.15,
      dmg: 12 + (l - 1) * 6.5,
      radius: 140 + (l - 1) * 26,
      knock: 320,
      slow: l >= 6 ? 1.1 : l >= 4 ? 0.5 : 0,
      second: l >= 7,
    }),
  },
  {
    id: 'arc',
    name: 'Bogen-Spule',
    icon: '⚡',
    color: '#fbbf24',
    max: 8,
    blurb: 'Blitze springen von Gegner zu Gegner.',
    up: (l) => ({
      2: '+1 Sprung',
      3: '+Schaden',
      4: '+1 Sprung, größere Reichweite',
      5: 'Blitze betäuben kurz',
      6: '+1 Sprung',
      7: 'Schnellere Blitze',
      8: '+1 Sprung, +Schaden',
    }[l] || ''),
    stats: (l) => ({
      cd: 1.45 - (l - 1) * 0.085,
      dmg: 10 + (l - 1) * 3.6,
      chains: 2 + Math.floor(l / 2),
      range: 270 + l * 14,
      jump: 240 + l * 6,
      slow: l >= 5 ? 0.45 : 0,
    }),
  },
  {
    id: 'rail',
    name: 'Railgun',
    icon: '⌁',
    color: '#fb7185',
    max: 8,
    blurb: 'Durchschlägt alles auf einer Linie.',
    up: (l) => ({
      2: '+Schaden',
      3: 'Breiterer Strahl',
      4: 'Schnellere Aufladung',
      5: 'Explosion am Strahlende',
      6: '+Schaden',
      7: 'Zwei Strahlen',
      8: 'Massiver Strahl',
    }[l] || ''),
    stats: (l) => ({
      cd: 3.1 - (l - 1) * 0.18,
      dmg: 50 + (l - 1) * 19,
      width: 24 + l * 4,
      range: 1500,
      blast: l >= 5 ? 96 : 0,
      beams: l >= 7 ? 2 : 1,
    }),
  },
  {
    id: 'swarm',
    name: 'Schwarm-Raketen',
    icon: '➤',
    color: '#f472b6',
    max: 8,
    blurb: 'Zielsuchende Raketen mit Flächenschaden.',
    up: (l) => ({
      2: '+Schaden',
      3: '+1 Rakete',
      4: 'Größere Explosion',
      5: '+1 Rakete',
      6: 'Bessere Zielsuche',
      7: '+1 Rakete',
      8: '+Schaden, +Fläche',
    }[l] || ''),
    stats: (l) => ({
      cd: 1.9 - (l - 1) * 0.1,
      dmg: 15 + (l - 1) * 5,
      count: 2 + Math.floor(l / 2),
      splash: 76 + l * 7,
      homing: l >= 6 ? 5.2 : 3.6,
    }),
  },
  {
    id: 'mine',
    name: 'Frostminen',
    icon: '❄',
    color: '#67e8f9',
    max: 8,
    blurb: 'Minen vereisen Gegner in der Nähe.',
    up: (l) => ({
      2: '+Schaden',
      3: '2 Minen pro Wurf',
      4: 'Größerer Radius, längere Kälte',
      5: '3 Minen pro Wurf',
      6: '+Schaden',
      7: '4 Minen pro Wurf',
      8: 'Eis-Explosion, maximale Fläche',
    }[l] || ''),
    stats: (l) => ({
      cd: 2.3 - (l - 1) * 0.11,
      dmg: 22 + (l - 1) * 8.5,
      radius: 100 + l * 10,
      slow: 0.55,
      duration: 2.2 + l * 0.14,
      arm: 0.35,
      count: 1 + Math.floor(l / 2),
    }),
  },
  {
    id: 'void',
    name: 'Schwarzloch',
    icon: '◍',
    color: '#c084fc',
    max: 8,
    blurb: 'Zieht Gegner zusammen und zermahlt sie.',
    up: (l) => ({
      2: 'Längere Dauer',
      3: 'Größerer Sog',
      4: 'Mehr Schaden pro Tick',
      5: 'Stärkerer Sog',
      6: 'Schnellere Abklingzeit',
      7: 'Zwei Schwarze Löcher',
      8: 'Maximale Größe und Dauer',
    }[l] || ''),
    stats: (l) => ({
      cd: 6.2 - (l - 1) * 0.32,
      duration: 1.7 + l * 0.17,
      radius: 118 + l * 13,
      pull: 280 + l * 26,
      dmg: 8 + l * 3.1,
      tick: 0.42,
      count: l >= 7 ? 2 : 1,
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
  { id: 'critdmg', name: 'Härte', icon: '✧', color: '#fde047', max: 6, desc: (l) => `+${l * 15}% Krit-Schaden` },
  { id: 'regen', name: 'Regeneration', icon: '♺', color: '#4ade80', max: 6, desc: (l) => `+${(l * 0.4).toFixed(1)} Leben/s` },
  { id: 'area', name: 'Reichweite', icon: '◌', color: '#818cf8', max: 6, desc: (l) => `+${l * 10}% Flächenradius` },
  { id: 'greed', name: 'Gier', icon: '◈', color: '#facc15', max: 6, desc: (l) => `+${l * 10}% Gold` },
  { id: 'armor', name: 'Panzerung', icon: '⬢', color: '#94a3b8', max: 6, desc: (l) => `-${l * 6}% Schaden` },
  { id: 'xp', name: 'Lernen', icon: '≡', color: '#a3e635', max: 5, desc: (l) => `+${l * 10}% Erfahrung` },
  { id: 'dash', name: 'Turbine', icon: '➤', color: '#22d3ee', max: 5, desc: (l) => `-${l * 8}% Dash-Abklingzeit` },
  { id: 'dodge', name: 'Ausweichen', icon: '⊘', color: '#f9a8d4', max: 5, desc: (l) => `${l * 6}% Chance, Treffer zu ignorieren` },
];

export const PASSIVE_BY_ID = Object.fromEntries(PASSIVES.map((p) => [p.id, p]));

export const META = [
  { id: 'might', name: 'Kraft', icon: '⚔', color: '#fb923c', max: 10, base: 45, growth: 1.3, desc: (l) => `+${l * 4}% Schaden` },
  { id: 'vigor', name: 'Vitalität', icon: '✚', color: '#86efac', max: 10, base: 50, growth: 1.3, desc: (l) => `+${l * 10} max. Leben` },
  { id: 'swift', name: 'Flinkheit', icon: '➹', color: '#38bdf8', max: 8, base: 40, growth: 1.3, desc: (l) => `+${(l * 2.5).toFixed(1)}% Tempo` },
  { id: 'magnet', name: 'Magnet', icon: '⌾', color: '#c084fc', max: 6, base: 38, growth: 1.3, desc: (l) => `+${l * 10}% Sammelradius` },
  { id: 'fortune', name: 'Goldgier', icon: '◈', color: '#facc15', max: 8, base: 48, growth: 1.3, desc: (l) => `+${l * 6}% Gold` },
  { id: 'crit', name: 'Präzision', icon: '◇', color: '#fbbf24', max: 8, base: 55, growth: 1.32, desc: (l) => `+${l * 3}% Krit-Chance` },
  { id: 'area', name: 'Fläche', icon: '◌', color: '#818cf8', max: 6, base: 70, growth: 1.3, desc: (l) => `+${l * 5}% Flächenradius` },
  { id: 'regen', name: 'Heilung', icon: '♺', color: '#4ade80', max: 6, base: 90, growth: 1.32, desc: (l) => `+${(l * 0.25).toFixed(2)} Leben/s` },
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
