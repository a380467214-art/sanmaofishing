import type { CatId, CatState, GameState, OfflineLedgerReport } from './types';

export const STORAGE_KEY = 'sanmao_pixel_fishing_save_v1';

export function xpForNextLevel(level: number): number {
  return 40 + (level - 1) * 35;
}

export function addCatAffection(cat: CatState, rawXp: number, hasPillow: boolean): CatState {
  const gain = Math.round(rawXp * (hasPillow ? 1.25 : 1));
  let xp = cat.affectionXp + gain;
  let level = cat.level;
  while (level < 10 && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
  }
  if (level >= 10) {
    level = 10;
    xp = Math.min(xp, xpForNextLevel(10));
  }
  return { ...cat, level, affectionXp: xp };
}

export function createInitialGameState(): GameState {
  const now = Date.now();
  return {
    version: 1,
    nickname: '老街猫友',
    coins: 45,
    totalEarned: 45,
    totalCaught: 0,
    rodId: 'bamboo',
    ownedRods: ['bamboo'],
    ownedDecors: [],
    hasSecretRecipe: false,
    cats: {
      huizong: { id: 'huizong', hunger: 82, mood: 78, affectionXp: 0, level: 1, lastPetAt: 0, lastTeaseAt: 0 },
      jiaojiao: { id: 'jiaojiao', hunger: 84, mood: 80, affectionXp: 0, level: 1, lastPetAt: 0, lastTeaseAt: 0 },
      yuanbao: { id: 'yuanbao', hunger: 72, mood: 85, affectionXp: 0, level: 1, lastPetAt: 0, lastTeaseAt: 0 },
    },
    fishDex: {},
    fishBasket: [],
    lastActiveAt: now,
    updatedAt: now,
  };
}

export function loadLocalGameState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialGameState();
    const mergedCats: Record<CatId, CatState> = {
      huizong: { ...base.cats.huizong, ...(parsed.cats?.huizong || {}) },
      jiaojiao: { ...base.cats.jiaojiao, ...(parsed.cats?.jiaojiao || {}) },
      yuanbao: { ...base.cats.yuanbao, ...(parsed.cats?.yuanbao || {}) },
    };
    return {
      ...base,
      ...parsed,
      cats: mergedCats,
      ownedRods: Array.isArray(parsed.ownedRods) && parsed.ownedRods.length ? parsed.ownedRods : ['bamboo'],
      ownedDecors: Array.isArray(parsed.ownedDecors) ? parsed.ownedDecors : [],
      fishDex: parsed.fishDex && typeof parsed.fishDex === 'object' ? parsed.fishDex : {},
      fishBasket: Array.isArray(parsed.fishBasket) ? parsed.fishBasket.slice(0, 40) : [],
    };
  } catch {
    return createInitialGameState();
  }
}

export function saveLocalGameState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in restricted browsers
  }
}

export function getSellMultiplier(state: GameState): number {
  let mult = 1;
  mult += (state.cats.jiaojiao.level - 1) * 0.05;
  if (state.ownedDecors.includes('lanterns')) mult += 0.1;
  if (state.ownedDecors.includes('luckycat')) mult += 0.2;
  if (state.hasSecretRecipe) mult += 0.15;
  return mult;
}

export function applyOfflineProgress(
  state: GameState,
  now = Date.now()
): { nextState: GameState; report: OfflineLedgerReport | null } {
  const elapsedMs = Math.max(0, now - (state.lastActiveAt || now));
  const elapsedMinutes = Math.floor(elapsedMs / 60000);

  if (elapsedMinutes < 2) {
    return { nextState: { ...state, lastActiveAt: now }, report: null };
  }

  const cappedMin = Math.min(elapsedMinutes, 12 * 60); // up to 12h offline cap
  const hasTeaset = state.ownedDecors.includes('teaset');
  const hasLuckyCat = state.ownedDecors.includes('luckycat');
  const hasLanterns = state.ownedDecors.includes('lanterns');

  // Slow realistic pet decay (~10 hunger/hour, ~7 mood/hour)
  const hungerLost = Math.min(58, Math.round((cappedMin / 60) * 9.5));
  const moodLost = Math.min(45, Math.round((cappedMin / 60) * (hasTeaset ? 3.5 : 7.0)));

  const nextCats: Record<CatId, CatState> = {
    huizong: {
      ...state.cats.huizong,
      hunger: Math.max(12, Math.round(state.cats.huizong.hunger - hungerLost)),
      mood: Math.max(18, Math.round(state.cats.huizong.mood - moodLost)),
    },
    jiaojiao: {
      ...state.cats.jiaojiao,
      hunger: Math.max(12, Math.round(state.cats.jiaojiao.hunger - hungerLost)),
      mood: Math.max(18, Math.round(state.cats.jiaojiao.mood - moodLost)),
    },
    yuanbao: {
      ...state.cats.yuanbao,
      hunger: Math.max(8, Math.round(state.cats.yuanbao.hunger - hungerLost * 1.25)),
      mood: Math.max(16, Math.round(state.cats.yuanbao.mood - moodLost)),
    },
  };

  // Offline fish-cake stall passive income
  let coinsPerMin = 0.55;
  coinsPerMin *= 1 + (state.cats.yuanbao.level - 1) * 0.08;
  if (hasLanterns) coinsPerMin *= 1.1;
  if (hasLuckyCat) coinsPerMin *= 1.2;
  if (hasTeaset) coinsPerMin *= 1.25;
  if (state.hasSecretRecipe) coinsPerMin *= 1.15;

  const coinsEarned = Math.max(4, Math.min(680, Math.round(cappedMin * coinsPerMin)));
  const cakesSold = Math.max(1, Math.round(coinsEarned / 8));

  const nextState: GameState = {
    ...state,
    cats: nextCats,
    lastActiveAt: now,
    updatedAt: now,
  };

  const report: OfflineLedgerReport = {
    elapsedMinutes: cappedMin,
    cakesSold,
    coinsEarned,
    hungerLost,
    moodLost,
    yuanbaoHungry: nextCats.yuanbao.hunger < 65,
  };

  return { nextState, report };
}

export function mergeCloudAndLocal(local: GameState, cloud: GameState): GameState {
  // Prefer richer/newer progress while unioning fishDex, rods, and decors so no catches are ever lost
  const mergedDex = { ...local.fishDex };
  for (const [id, rec] of Object.entries(cloud.fishDex || {})) {
    const existing = mergedDex[id];
    if (!existing) {
      mergedDex[id] = rec;
    } else {
      mergedDex[id] = {
        count: Math.max(existing.count, rec.count),
        maxCm: Math.max(existing.maxCm, rec.maxCm),
        firstCaughtAt: Math.min(existing.firstCaughtAt, rec.firstCaughtAt),
      };
    }
  }
  const ownedRods = Array.from(new Set([...local.ownedRods, ...(cloud.ownedRods || [])]));
  const ownedDecors = Array.from(new Set([...local.ownedDecors, ...(cloud.ownedDecors || [])]));

  const primary = cloud.totalCaught >= local.totalCaught ? cloud : local;
  const mergeCat = (id: CatId): CatState => {
    const a = local.cats[id];
    const b = cloud.cats[id];
    if (!b) return a;
    if (b.level > a.level || (b.level === a.level && b.affectionXp >= a.affectionXp)) {
      return b;
    }
    return a;
  };

  return {
    ...primary,
    nickname: cloud.nickname || local.nickname,
    coins: Math.max(local.coins, cloud.coins),
    totalEarned: Math.max(local.totalEarned, cloud.totalEarned),
    totalCaught: Math.max(local.totalCaught, cloud.totalCaught),
    ownedRods,
    ownedDecors,
    rodId: ownedRods.includes(primary.rodId) ? primary.rodId : ownedRods[ownedRods.length - 1],
    hasSecretRecipe: local.hasSecretRecipe || cloud.hasSecretRecipe,
    cats: {
      huizong: mergeCat('huizong'),
      jiaojiao: mergeCat('jiaojiao'),
      yuanbao: mergeCat('yuanbao'),
    },
    fishDex: mergedDex,
    fishBasket: primary.fishBasket,
    lastActiveAt: Date.now(),
    updatedAt: Date.now(),
  };
}
