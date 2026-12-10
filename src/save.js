const KEY = 'neonrift.save.v1';

function base() {
  return {
    gold: 0,
    meta: { might: 0, vigor: 0, swift: 0, magnet: 0, fortune: 0, crit: 0, revive: 0 },
    stats: { runs: 0, bestTime: 0, kills: 0, bestLevel: 1, bestGold: 0 },
    muted: false,
    difficulty: 'normal',
  };
}

export function loadSave() {
  const fallback = base();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      ...fallback,
      ...parsed,
      gold: Number(parsed.gold) || 0,
      meta: { ...fallback.meta, ...(parsed.meta || {}) },
      stats: { ...fallback.stats, ...(parsed.stats || {}) },
      muted: !!parsed.muted,
      difficulty: parsed.difficulty || 'normal',
    };
  } catch (err) {
    return fallback;
  }
}

export function persist(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch (err) {
    /* storage can be blocked, ignore */
  }
}

export function resetSave() {
  try {
    localStorage.removeItem(KEY);
  } catch (err) {
    /* ignore */
  }
  return base();
}
