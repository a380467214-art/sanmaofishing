export type Lang = 'zh' | 'en';
export type TimeMode = 'auto' | 'morning' | 'sunset' | 'night';
export type ResolvedTime = 'morning' | 'sunset' | 'night';
export type TabId = 'fishing' | 'cats' | 'shop' | 'dex' | 'leaderboard';
export type CatId = 'huizong' | 'jiaojiao' | 'yuanbao';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type CatAnimState = 'idle' | 'walk' | 'happy' | 'eat' | 'sleep' | 'play' | 'work';

export interface BilingualText {
  zh: string;
  en: string;
}

export interface FishSpecies {
  id: string;
  name: BilingualText;
  desc: BilingualText;
  rarity: Rarity;
  isEasterEgg?: boolean;
  minCm: number;
  maxCm: number;
  baseCoins: number;
  hungerGain: number;
  moodGain: number;
  affectionGain: number;
  difficulty: number; // 1 to 10 for reel-in mini-game agility
  preferredTime?: ResolvedTime;
}

export interface CaughtFish {
  uid: string;
  speciesId: string;
  sizeCm: number;
  caughtAt: number;
}

export interface DexRecord {
  count: number;
  maxCm: number;
  firstCaughtAt: number;
}

export interface CatState {
  id: CatId;
  hunger: number; // 0..100
  mood: number; // 0..100
  affectionXp: number;
  level: number; // 1..10
  lastPetAt: number;
  lastTeaseAt: number;
}

export interface RodItem {
  id: string;
  name: BilingualText;
  desc: BilingualText;
  price: number;
  barWidthBonus: number; // fraction added to catch bar height
  rareBoost: number; // multiplier for rare+ weights
  progressBonus: number; // extra fill speed
  color: string;
}

export interface DecorItem {
  id: string;
  name: BilingualText;
  desc: BilingualText;
  price: number;
  perk: BilingualText;
}

export interface GameState {
  version: number;
  nickname: string;
  coins: number;
  totalEarned: number;
  totalCaught: number;
  rodId: string;
  ownedRods: string[];
  ownedDecors: string[];
  hasSecretRecipe: boolean;
  cats: Record<CatId, CatState>;
  fishDex: Record<string, DexRecord>;
  fishBasket: CaughtFish[];
  lastActiveAt: number;
  updatedAt: number;
}

export interface OfflineLedgerReport {
  elapsedMinutes: number;
  cakesSold: number;
  coinsEarned: number;
  hungerLost: number;
  moodLost: number;
  yuanbaoHungry: boolean;
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  dexCount: number;
  coins: number;
  totalCaught: number;
  titleKey: string;
  updatedAt: number;
}

export type FishingPhase =
  | 'idle'
  | 'casting'
  | 'waiting'
  | 'bite'
  | 'reeling'
  | 'caught'
  | 'escaped';
