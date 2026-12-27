import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  fetchLeaderboard,
  getStandaloneSignInUrl,
  isEmbeddedPreview,
  loadPlayerSaveFromCloud,
  signInWithGooglePopup,
  signOutUser,
  syncPlayerSaveToCloud,
} from './firebase';
import { pixelAudio } from './game/audio';
import {
  CAT_PROFILES,
  computeTitleKey,
  DECORS,
  FISH_MAP,
  FISH_SPECIES,
  getTitleLabel,
  pickRandom,
  RARITY_META,
  RODS,
  UI_TEXT,
} from './game/data';
import { FISH_SPRITES, getCatSprite, ICON_SPRITES } from './game/sprites';
import {
  addCatAffection,
  applyOfflineProgress,
  getSellMultiplier,
  loadLocalGameState,
  mergeCloudAndLocal,
  saveLocalGameState,
  xpForNextLevel,
} from './game/storage';
import type {
  CatAnimState,
  CatId,
  CaughtFish,
  FishingPhase,
  FishSpecies,
  GameState,
  Lang,
  LeaderboardEntry,
  OfflineLedgerReport,
  ResolvedTime,
  TabId,
  TimeMode,
} from './game/types';
import { FishingMiniGame } from './components/FishingMiniGame';
import { PixelSprite } from './components/PixelSprite';
import { SceneCanvas, type SceneParticle } from './components/SceneCanvas';

function resolveTimeOfDay(mode: TimeMode): ResolvedTime {
  if (mode !== 'auto') return mode;
  const h = new Date().getHours();
  if (h >= 6 && h < 16) return 'morning';
  if (h >= 16 && h < 20) return 'sunset';
  return 'night';
}

function rollFishSpecies(state: GameState, timeOfDay: ResolvedTime): FishSpecies {
  const rod = RODS.find((r) => r.id === state.rodId) || RODS[0];
  const chimeBoost = state.ownedDecors.includes('windchime') ? 1.12 : 1;
  const rareMult = rod.rareBoost * chimeBoost;

  const weighted = FISH_SPECIES.map((sp) => {
    let w = RARITY_META[sp.rarity].weight;
    if (sp.rarity !== 'common') {
      w *= rareMult;
    }
    if (sp.rarity === 'legendary' && rod.id === 'golden') {
      w *= 1.35;
    }
    if (sp.preferredTime === timeOfDay) {
      w *= 1.85;
    }
    return { sp, w };
  });

  const total = weighted.reduce((acc, x) => acc + x.w, 0);
  let r = Math.random() * total;
  for (const item of weighted) {
    r -= item.w;
    if (r <= 0) return item.sp;
  }
  return FISH_SPECIES[0];
}

export default function App() {
  const [lang, setLang] = useState<Lang>('zh');
  const [timeMode, setTimeMode] = useState<TimeMode>('auto');
  const [muted, setMuted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('fishing');

  const [gameState, setGameState] = useState<GameState>(() => {
    const local = loadLocalGameState();
    return local;
  });

  const [ledgerReport, setLedgerReport] = useState<OfflineLedgerReport | null>(null);
  const [speechBubble, setSpeechBubble] = useState<{ catId: CatId; text: string } | null>(null);
  const [catAnims, setCatAnims] = useState<Record<CatId, CatAnimState>>({
    huizong: 'idle',
    jiaojiao: 'idle',
    yuanbao: 'idle',
  });
  const [teaserTarget, setTeaserTarget] = useState<CatId | null>(null);
  const [particleTrigger, setParticleTrigger] = useState<{
    seq: number;
    kind: SceneParticle['kind'];
    catId?: CatId;
    count?: number;
  }>({ seq: 0, kind: 'heart' });

  // Fishing state
  const [fishingPhase, setFishingPhase] = useState<FishingPhase>('idle');
  const [hookedFish, setHookedFish] = useState<FishSpecies | null>(null);
  const [isHoldingReel, setIsHoldingReel] = useState(false);
  const [lastCatchModal, setLastCatchModal] = useState<{
    caught: CaughtFish;
    species: FishSpecies;
    isNew: boolean;
    isRecord: boolean;
    sellPrice: number;
  } | null>(null);

  // Feeding modal
  const [feedTargetCat, setFeedTargetCat] = useState<CatId | null>(null);

  // Auth & Leaderboard
  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [authPopupFallback, setAuthPopupFallback] = useState(false);
  const [rankSort, setRankSort] = useState<'dexCount' | 'coins'>('dexCount');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingRanks, setLoadingRanks] = useState(false);

  const biteTimerRef = useRef<number | null>(null);
  const escapeTimerRef = useRef<number | null>(null);
  const speechTimerRef = useRef<number | null>(null);
  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const resolvedTime = resolveTimeOfDay(timeMode);
  const equippedRod = useMemo(
    () => RODS.find((r) => r.id === gameState.rodId) || RODS[0],
    [gameState.rodId]
  );

  const emitParticles = useCallback(
    (kind: SceneParticle['kind'], catId?: CatId, count = 6) => {
      setParticleTrigger((prev) => ({ seq: prev.seq + 1, kind, catId, count }));
    },
    []
  );

  const showSpeech = useCallback((catId: CatId, text: string) => {
    setSpeechBubble({ catId, text });
    if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => {
      setSpeechBubble(null);
    }, 3600);
  }, []);

  const pulseCatAnim = useCallback((catId: CatId, anim: CatAnimState, durationMs = 1700) => {
    setCatAnims((prev) => ({ ...prev, [catId]: anim }));
    window.setTimeout(() => {
      setCatAnims((prev) => (prev[catId] === anim ? { ...prev, [catId]: 'idle' } : prev));
    }, durationMs);
  }, []);

  // Apply offline ledger check once on mount
  useEffect(() => {
    const { nextState, report } = applyOfflineProgress(loadLocalGameState());
    setGameState(nextState);
    saveLocalGameState(nextState);
    if (report) {
      setLedgerReport(report);
      if (report.yuanbaoHungry) {
        showSpeech('yuanbao', CAT_PROFILES.yuanbao.lines.hungry[0].zh);
      }
    }
  }, [showSpeech]);

  // Persist to localStorage on every state update
  useEffect(() => {
    saveLocalGameState(gameState);
  }, [gameState]);

  // Live gradual pet decay every 60 seconds while open
  useEffect(() => {
    const interval = window.setInterval(() => {
      setGameState((prev) => {
        const hasTeaset = prev.ownedDecors.includes('teaset');
        const next: GameState = {
          ...prev,
          lastActiveAt: Date.now(),
          cats: {
            huizong: {
              ...prev.cats.huizong,
              hunger: Math.max(8, Number((prev.cats.huizong.hunger - 0.35).toFixed(1))),
              mood: Math.max(12, Number((prev.cats.huizong.mood - (hasTeaset ? 0.15 : 0.3)).toFixed(1))),
            },
            jiaojiao: {
              ...prev.cats.jiaojiao,
              hunger: Math.max(8, Number((prev.cats.jiaojiao.hunger - 0.35).toFixed(1))),
              mood: Math.max(12, Number((prev.cats.jiaojiao.mood - (hasTeaset ? 0.15 : 0.3)).toFixed(1))),
            },
            yuanbao: {
              ...prev.cats.yuanbao,
              hunger: Math.max(5, Number((prev.cats.yuanbao.hunger - 0.5).toFixed(1))),
              mood: Math.max(12, Number((prev.cats.yuanbao.mood - (hasTeaset ? 0.15 : 0.3)).toFixed(1))),
            },
          },
        };
        return next;
      });
    }, 60000);
    return () => window.clearInterval(interval);
  }, []);

  // Auth listener & initial cloud merge
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        setSyncStatus('idle');
        return;
      }
      setSyncStatus('syncing');
      try {
        const cloud = await loadPlayerSaveFromCloud(u);
        let merged = stateRef.current;
        if (cloud && cloud.cats) {
          merged = mergeCloudAndLocal(stateRef.current, cloud);
        } else if (u.displayName && !u.displayName.includes('@')) {
          merged = { ...stateRef.current, nickname: u.displayName.slice(0, 32) };
        }
        setGameState(merged);
        saveLocalGameState(merged);
        await syncPlayerSaveToCloud(u, merged);
        setSyncStatus('synced');
      } catch (err) {
        console.error('Cloud sync init failed:', err);
        setSyncStatus('error');
      }
    });
    return () => unsub();
  }, []);

  // Debounced auto-sync to Firestore whenever signed-in user progresses
  useEffect(() => {
    if (!user) return;
    const t = window.setTimeout(async () => {
      setSyncStatus('syncing');
      try {
        await syncPlayerSaveToCloud(user, gameState);
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
      }
    }, 1800);
    return () => window.clearTimeout(t);
  }, [
    user,
    gameState.coins,
    gameState.totalCaught,
    gameState.rodId,
    gameState.ownedDecors.length,
    gameState.ownedRods.length,
    gameState.cats.huizong.level,
    gameState.cats.jiaojiao.level,
    gameState.cats.yuanbao.level,
    gameState.nickname,
  ]);

  // Refresh leaderboard when viewing Ranks tab or toggling sort
  const refreshLeaderboard = useCallback(async () => {
    setLoadingRanks(true);
    try {
      const list = await fetchLeaderboard(rankSort, user);
      setLeaderboard(list);
    } catch {
      setLeaderboard([]);
    } finally {
      setLoadingRanks(false);
    }
  }, [rankSort, user]);

  useEffect(() => {
    if (activeTab === 'leaderboard') {
      refreshLeaderboard();
    }
  }, [activeTab, refreshLeaderboard]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (biteTimerRef.current) window.clearTimeout(biteTimerRef.current);
      if (escapeTimerRef.current) window.clearTimeout(escapeTimerRef.current);
    };
  }, []);

  // ============================================================
  // FISHING FLOW
  // ============================================================

  const clearFishingTimers = useCallback(() => {
    if (biteTimerRef.current) {
      window.clearTimeout(biteTimerRef.current);
      biteTimerRef.current = null;
    }
    if (escapeTimerRef.current) {
      window.clearTimeout(escapeTimerRef.current);
      escapeTimerRef.current = null;
    }
  }, []);

  const handleCast = useCallback(() => {
    clearFishingTimers();
    pixelAudio.cast();
    setFishingPhase('casting');
    pulseCatAnim('huizong', 'work', 700);
    emitParticles('splash', undefined, 7);

    biteTimerRef.current = window.setTimeout(() => {
      setFishingPhase('waiting');
      const waitMs = 1100 + Math.random() * 2100;
      biteTimerRef.current = window.setTimeout(() => {
        const rolled = rollFishSpecies(stateRef.current, resolvedTime);
        setHookedFish(rolled);
        setFishingPhase('bite');
        pixelAudio.bite();
        emitParticles('splash', undefined, 9);

        escapeTimerRef.current = window.setTimeout(() => {
          setFishingPhase('escaped');
          pixelAudio.escape();
          showSpeech(
            'huizong',
            lang === 'zh' ? '啧，反应慢了半拍，大鱼溜了！' : 'Tch, too slow! The fish slipped away!'
          );
          window.setTimeout(() => setFishingPhase('idle'), 900);
        }, 2400);
      }, waitMs);
    }, 360);
  }, [clearFishingTimers, emitParticles, lang, pulseCatAnim, resolvedTime, showSpeech]);

  const handleHookBite = useCallback(() => {
    clearFishingTimers();
    pixelAudio.click();
    setFishingPhase('reeling');
    setIsHoldingReel(false);
  }, [clearFishingTimers]);

  const handleCancelCast = useCallback(() => {
    clearFishingTimers();
    pixelAudio.click();
    setFishingPhase('idle');
    setHookedFish(null);
  }, [clearFishingTimers]);

  const handleReelSuccess = useCallback(() => {
    if (!hookedFish) return;
    const sp = hookedFish;
    const sizeCm = Number((sp.minCm + Math.random() * (sp.maxCm - sp.minCm)).toFixed(1));
    const isLeg = sp.rarity === 'legendary' || sp.rarity === 'epic';
    pixelAudio.catchFish(isLeg);
    emitParticles('sparkle', 'huizong', isLeg ? 12 : 6);
    pulseCatAnim('huizong', 'happy', 1800);

    const caught: CaughtFish = {
      uid: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      speciesId: sp.id,
      sizeCm,
      caughtAt: Date.now(),
    };

    const prev = stateRef.current;
    const prevRec = prev.fishDex[sp.id];
    const isNew = !prevRec;
    const isRecord = !prevRec || sizeCm > prevRec.maxCm;
    const sellPrice = Math.max(
      1,
      Math.round(sp.baseCoins * (0.85 + (sizeCm / sp.maxCm) * 0.35) * getSellMultiplier(prev))
    );

    setGameState((curr) => {
      const existing = curr.fishDex[sp.id];
      const nextDex = {
        ...curr.fishDex,
        [sp.id]: {
          count: (existing?.count || 0) + 1,
          maxCm: Math.max(existing?.maxCm || 0, sizeCm),
          firstCaughtAt: existing?.firstCaughtAt || caught.caughtAt,
        },
      };
      return {
        ...curr,
        totalCaught: curr.totalCaught + 1,
        hasSecretRecipe: curr.hasSecretRecipe || sp.id === 'secret_recipe',
        fishDex: nextDex,
        updatedAt: Date.now(),
      };
    });

    setFishingPhase('caught');
    setIsHoldingReel(false);
    setLastCatchModal({ caught, species: sp, isNew, isRecord, sellPrice });

    if (isLeg) {
      const speaker: CatId = sp.id === 'secret_recipe' ? 'jiaojiao' : 'huizong';
      showSpeech(speaker, pickRandom(CAT_PROFILES[speaker].lines.catchBig)[lang]);
    }
  }, [emitParticles, hookedFish, lang, pulseCatAnim, showSpeech]);

  const handleReelEscape = useCallback(() => {
    pixelAudio.escape();
    setFishingPhase('escaped');
    setIsHoldingReel(false);
    showSpeech(
      'huizong',
      lang === 'zh' ? '力气真大！差点就拉上来了，再来一竿！' : 'Strong fighter! Almost had it—cast again!'
    );
    window.setTimeout(() => {
      setFishingPhase('idle');
      setHookedFish(null);
    }, 950);
  }, [lang, showSpeech]);

  const handleDecisionGrillNow = () => {
    if (!lastCatchModal) return;
    pixelAudio.grillCoin();
    emitParticles('coin', 'jiaojiao', 8);
    pulseCatAnim('jiaojiao', 'work', 1400);
    const { sellPrice, species } = lastCatchModal;
    setGameState((curr) => ({
      ...curr,
      coins: curr.coins + sellPrice,
      totalEarned: curr.totalEarned + sellPrice,
      updatedAt: Date.now(),
    }));
    showSpeech(
      'jiaojiao',
      lang === 'zh'
        ? `滋啦~【${species.name.zh}】烤成金黄鱼饼，入账 +${sellPrice} 币！`
        : `*Sizzle*~ Grilled ${species.name.en} into golden fish cakes: +${sellPrice} coins!`
    );
    setLastCatchModal(null);
    setFishingPhase('idle');
    setHookedFish(null);
  };

  const handleDecisionKeepBasket = () => {
    if (!lastCatchModal) return;
    pixelAudio.click();
    const { caught } = lastCatchModal;
    setGameState((curr) => ({
      ...curr,
      fishBasket: [caught, ...curr.fishBasket].slice(0, 40),
      updatedAt: Date.now(),
    }));
    setLastCatchModal(null);
    setFishingPhase('idle');
    setHookedFish(null);
  };

  // Single-hand SPACEBAR shortcut for desktop fishing!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      if (lastCatchModal || ledgerReport || feedTargetCat) return;
      if (activeTab !== 'fishing') return;
      e.preventDefault();
      if (fishingPhase === 'idle') {
        handleCast();
      } else if (fishingPhase === 'bite') {
        handleHookBite();
      } else if (fishingPhase === 'reeling') {
        setIsHoldingReel(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      if (fishingPhase === 'reeling') {
        setIsHoldingReel(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeTab, feedTargetCat, fishingPhase, handleCast, handleHookBite, lastCatchModal, ledgerReport]);

  // ============================================================
  // CAT INTERACTIONS & STALL GRILLING
  // ============================================================

  const handlePetCat = useCallback(
    (catId: CatId) => {
      pixelAudio.purr();
      emitParticles('heart', catId, 6);
      pulseCatAnim(catId, 'happy', 1600);
      showSpeech(catId, pickRandom(CAT_PROFILES[catId].lines.pet)[lang]);

      setGameState((curr) => {
        const now = Date.now();
        const cat = curr.cats[catId];
        const canGainXp = now - cat.lastPetAt > 4000;
        const updatedCat = addCatAffection(
          {
            ...cat,
            mood: Math.min(100, Math.round(cat.mood + 10)),
            lastPetAt: now,
          },
          canGainXp ? 8 : 2,
          curr.ownedDecors.includes('pillow')
        );
        return {
          ...curr,
          cats: { ...curr.cats, [catId]: updatedCat },
          updatedAt: now,
        };
      });
    },
    [emitParticles, lang, pulseCatAnim, showSpeech]
  );

  const handleTeaseCat = (catId: CatId) => {
    pixelAudio.tease();
    setTeaserTarget(catId);
    emitParticles('sparkle', catId, 7);
    pulseCatAnim(catId, 'play', 1800);
    showSpeech(catId, pickRandom(CAT_PROFILES[catId].lines.tease)[lang]);
    window.setTimeout(() => setTeaserTarget(null), 1700);

    setGameState((curr) => {
      const now = Date.now();
      const cat = curr.cats[catId];
      const updatedCat = addCatAffection(
        {
          ...cat,
          mood: Math.min(100, Math.round(cat.mood + 16)),
          hunger: Math.max(5, Math.round(cat.hunger - 3)),
          lastTeaseAt: now,
        },
        12,
        curr.ownedDecors.includes('pillow')
      );
      return {
        ...curr,
        cats: { ...curr.cats, [catId]: updatedCat },
        updatedAt: now,
      };
    });
  };

  const handleFeedCatWithFish = (catId: CatId, fishUid: string) => {
    const item = gameState.fishBasket.find((f) => f.uid === fishUid);
    if (!item) return;
    const sp = FISH_MAP[item.speciesId];
    if (!sp) return;

    pixelAudio.eat();
    emitParticles('heart', catId, 8);
    pulseCatAnim(catId, 'eat', 1800);
    showSpeech(catId, pickRandom(CAT_PROFILES[catId].lines.feed)[lang]);

    setGameState((curr) => {
      const cat = curr.cats[catId];
      const updatedCat = addCatAffection(
        {
          ...cat,
          hunger: Math.min(100, Math.round(cat.hunger + sp.hungerGain)),
          mood: Math.min(100, Math.round(cat.mood + sp.moodGain)),
        },
        sp.affectionGain,
        curr.ownedDecors.includes('pillow')
      );
      return {
        ...curr,
        fishBasket: curr.fishBasket.filter((f) => f.uid !== fishUid),
        cats: { ...curr.cats, [catId]: updatedCat },
        updatedAt: Date.now(),
      };
    });
    setFeedTargetCat(null);
  };

  const handleGrillBasketFish = (fishUid: string) => {
    const item = gameState.fishBasket.find((f) => f.uid === fishUid);
    if (!item) return;
    const sp = FISH_MAP[item.speciesId];
    if (!sp) return;
    const price = Math.max(
      1,
      Math.round(sp.baseCoins * (0.85 + (item.sizeCm / sp.maxCm) * 0.35) * getSellMultiplier(gameState))
    );
    pixelAudio.grillCoin();
    emitParticles('coin', 'jiaojiao', 7);
    pulseCatAnim('jiaojiao', 'work', 1400);
    showSpeech(
      'jiaojiao',
      lang === 'zh'
        ? `滋啦~烤好【${sp.name.zh}】鱼饼，赚到 +${price} 币！`
        : `*Sizzle*~ Grilled ${sp.name.en} cake for +${price} coins!`
    );
    setGameState((curr) => ({
      ...curr,
      coins: curr.coins + price,
      totalEarned: curr.totalEarned + price,
      fishBasket: curr.fishBasket.filter((f) => f.uid !== fishUid),
      updatedAt: Date.now(),
    }));
  };

  const handleGrillAllBasket = () => {
    if (gameState.fishBasket.length === 0) return;
    const mult = getSellMultiplier(gameState);
    let totalGain = 0;
    for (const item of gameState.fishBasket) {
      const sp = FISH_MAP[item.speciesId];
      if (!sp) continue;
      totalGain += Math.max(1, Math.round(sp.baseCoins * (0.85 + (item.sizeCm / sp.maxCm) * 0.35) * mult));
    }
    pixelAudio.grillCoin();
    emitParticles('coin', 'jiaojiao', 12);
    pulseCatAnim('jiaojiao', 'work', 1600);
    showSpeech(
      'jiaojiao',
      lang === 'zh'
        ? `整整一篓鱼全烤成金黄鱼饼啦！净赚 +${totalGain} 鱼饼币！`
        : `Whole basket grilled into golden fish cakes! Earned +${totalGain} coins!`
    );
    setGameState((curr) => ({
      ...curr,
      coins: curr.coins + totalGain,
      totalEarned: curr.totalEarned + totalGain,
      fishBasket: [],
      updatedAt: Date.now(),
    }));
  };

  // ============================================================
  // SHOP PURCHASES
  // ============================================================

  const handleBuyOrEquipRod = (rodId: string) => {
    const rod = RODS.find((r) => r.id === rodId);
    if (!rod) return;
    if (gameState.ownedRods.includes(rodId)) {
      pixelAudio.click();
      setGameState((curr) => ({ ...curr, rodId, updatedAt: Date.now() }));
      return;
    }
    if (gameState.coins < rod.price) return;
    pixelAudio.buyItem();
    emitParticles('sparkle', 'huizong', 10);
    showSpeech(
      'huizong',
      lang === 'zh' ? `好竿！【${rod.name.zh}】已上手，今晚必出大货！` : `Sweet! Equipped ${rod.name.en}—let's land a legend!`
    );
    setGameState((curr) => ({
      ...curr,
      coins: curr.coins - rod.price,
      ownedRods: [...curr.ownedRods, rodId],
      rodId,
      updatedAt: Date.now(),
    }));
  };

  const handleBuyDecor = (decorId: string) => {
    const decor = DECORS.find((d) => d.id === decorId);
    if (!decor || gameState.ownedDecors.includes(decorId)) return;
    if (gameState.coins < decor.price) return;
    pixelAudio.buyItem();
    emitParticles('sparkle', 'yuanbao', 10);
    showSpeech(
      'yuanbao',
      lang === 'zh'
        ? `哇！咱家老街摊位摆上【${decor.name.zh}】更好看啦！`
        : `Whoa! Our Jiangnan stall looks so cozy with ${decor.name.en}!`
    );
    setGameState((curr) => ({
      ...curr,
      coins: curr.coins - decor.price,
      ownedDecors: [...curr.ownedDecors, decorId],
      updatedAt: Date.now(),
    }));
  };

  // ============================================================
  // LEDGER & AUTH HANDLERS
  // ============================================================

  const handleCollectLedger = () => {
    if (!ledgerReport) return;
    pixelAudio.grillCoin();
    emitParticles('coin', 'jiaojiao', 10);
    const gain = ledgerReport.coinsEarned;
    setGameState((curr) => ({
      ...curr,
      coins: curr.coins + gain,
      totalEarned: curr.totalEarned + gain,
      updatedAt: Date.now(),
    }));
    setLedgerReport(null);
  };

  const handleGoogleSignIn = async () => {
    pixelAudio.click();
    if (isEmbeddedPreview()) {
      setAuthPopupFallback(true);
      return;
    }
    const res = await signInWithGooglePopup();
    if (res.needsExternalWindow) {
      setAuthPopupFallback(true);
    } else if (res.user) {
      setAuthPopupFallback(false);
    }
  };

  const cycleTimeMode = () => {
    pixelAudio.click();
    const order: TimeMode[] = ['auto', 'morning', 'sunset', 'night'];
    const idx = order.indexOf(timeMode);
    setTimeMode(order[(idx + 1) % order.length]);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    pixelAudio.muted = next;
    if (!next) pixelAudio.click();
  };

  const dexCount = Object.keys(gameState.fishDex).length;
  const myTitleKey = computeTitleKey(dexCount, gameState.coins);

  return (
    <div className="app-shell">
      {/* TOP BAR */}
      <header className="top-hud">
        <div>
          <div className="brand-title">{UI_TEXT.title[lang]}</div>
          <div className="brand-sub">
            {UI_TEXT.timeLabels[resolvedTime][lang]} · {dexCount}/18 {lang === 'zh' ? '图鉴' : 'Dex'}
          </div>
        </div>
        <div className="hud-actions">
          <button className="mini-pill" onClick={cycleTimeMode} title="Time of Day">
            {resolvedTime === 'morning' ? '🌅' : resolvedTime === 'sunset' ? '🌇' : '🏮'}
            <span>{UI_TEXT.timeLabels[timeMode][lang]}</span>
          </button>
          <button
            className="mini-pill"
            onClick={() => {
              pixelAudio.click();
              setLang((l) => (l === 'zh' ? 'en' : 'zh'));
            }}
          >
            {lang === 'zh' ? 'EN' : '中文'}
          </button>
          <button className="mini-pill" onClick={toggleMute} aria-label="Toggle Sound">
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
      </header>

      {/* LIVE 16-BIT JIANGNAN PIXEL SCENE */}
      <section className="scene-wrapper">
        <SceneCanvas
          timeOfDay={resolvedTime}
          ownedDecors={gameState.ownedDecors}
          rodColor={equippedRod.color}
          fishingPhase={fishingPhase}
          catAnims={catAnims}
          teaserTarget={teaserTarget}
          particleTrigger={particleTrigger}
          onCatClick={handlePetCat}
          onWaterClick={() => {
            if (fishingPhase === 'idle') handleCast();
            else if (fishingPhase === 'bite') handleHookBite();
          }}
        />

        {/* TOP OVERLAY: COINS & GOOGLE AUTH STATUS */}
        <div className="scene-overlay-top">
          <div className="coin-badge">
            <PixelSprite matrix={ICON_SPRITES.coin} scale={2} />
            <span>{gameState.coins}</span>
            {gameState.hasSecretRecipe && (
              <span style={{ fontSize: 10, color: '#9df7ad' }}>+15%</span>
            )}
          </div>
          <div className="auth-bar">
            {user ? (
              <>
                <span className="mini-pill gold" style={{ cursor: 'default' }}>
                  ☁ {syncStatus === 'syncing' ? '...' : UI_TEXT.cloudSynced[lang]}
                </span>
                <button
                  className="mini-pill"
                  onClick={() => {
                    pixelAudio.click();
                    signOutUser();
                  }}
                >
                  {UI_TEXT.signOut[lang]}
                </button>
              </>
            ) : (
              <button className="mini-pill gold" onClick={handleGoogleSignIn}>
                👤 {UI_TEXT.signIn[lang]}
              </button>
            )}
          </div>
        </div>

        {/* REEL-IN MINI GAME OVERLAY */}
        {fishingPhase === 'reeling' && hookedFish && (
          <FishingMiniGame
            fish={hookedFish}
            barHeightRatio={Math.min(0.46, 0.27 + equippedRod.barWidthBonus)}
            progressSpeedBonus={
              equippedRod.progressBonus + (gameState.cats.huizong.level - 1) * 0.04
            }
            isHolding={isHoldingReel}
            lang={lang}
            onSuccess={handleReelSuccess}
            onEscape={handleReelEscape}
          />
        )}

        {/* CAT SPEECH BUBBLE TOAST */}
        {speechBubble && (
          <div className="speech-toast" onClick={() => setSpeechBubble(null)}>
            <PixelSprite
              matrix={getCatSprite(speechBubble.catId, 'happy', 0)}
              scale={1.5}
            />
            <div>
              <strong style={{ color: CAT_PROFILES[speechBubble.catId].accent }}>
                {CAT_PROFILES[speechBubble.catId].name[lang]}：
              </strong>
              <span>{speechBubble.text}</span>
            </div>
          </div>
        )}
      </section>

      {/* EMBEDDED PREVIEW / POPUP FALLBACK SIGN-IN LINK */}
      {authPopupFallback && !user && (
        <div
          className="pixel-box"
          style={{
            margin: '8px 10px 0',
            padding: '8px 10px',
            background: '#3d2c19',
            borderColor: '#f2c97d',
            fontSize: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span>
            {lang === 'zh'
              ? '弹窗受限，请在新标签页打开以完成 Google 登录：'
              : 'Popup blocked. Open in a browser tab to sign in with Google:'}
          </span>
          <a
            href={getStandaloneSignInUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="pixel-btn"
            style={{ textDecoration: 'none', fontSize: 11, padding: '5px 8px', whiteSpace: 'nowrap' }}
          >
            {lang === 'zh' ? '浏览器打开' : 'Open in Browser to Sign In'}
          </a>
        </div>
      )}

      {/* MAIN TAB CONTENT */}
      <main className="main-panel">
        {/* ==================== TAB 1: FISHING ==================== */}
        {activeTab === 'fishing' && (
          <>
            <div className="pixel-box" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: '#cbd5e1' }}>
                  🎣 {equippedRod.name[lang]}
                </span>
                <span style={{ fontSize: 11, color: '#ffd970' }}>
                  {lang === 'zh' ? `总渔获 ${gameState.totalCaught} 条` : `Caught: ${gameState.totalCaught}`}
                </span>
              </div>

              {/* PRIMARY ONE-HAND FISHING ACTION BUTTON */}
              {fishingPhase === 'idle' || fishingPhase === 'escaped' ? (
                <button
                  className="pixel-btn"
                  style={{ width: '100%', padding: '14px 12px', fontSize: 16 }}
                  onClick={handleCast}
                >
                  🎣 {UI_TEXT.cast[lang]}
                </button>
              ) : fishingPhase === 'casting' || fishingPhase === 'waiting' ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="pixel-btn secondary"
                    style={{ flex: 1, padding: '13px 10px', fontSize: 14 }}
                    disabled
                  >
                    🌊 {UI_TEXT.waiting[lang]}
                  </button>
                  <button className="pixel-btn secondary" onClick={handleCancelCast}>
                    {UI_TEXT.cancelCast[lang]}
                  </button>
                </div>
              ) : fishingPhase === 'bite' ? (
                <button
                  className="pixel-btn red"
                  style={{ width: '100%', padding: '15px 12px', fontSize: 17 }}
                  onClick={handleHookBite}
                >
                  ❗ {UI_TEXT.biteNow[lang]}
                </button>
              ) : fishingPhase === 'reeling' ? (
                <button
                  className="pixel-btn green"
                  style={{ width: '100%', padding: '16px 12px', fontSize: 16, touchAction: 'none' }}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setIsHoldingReel(true);
                  }}
                  onPointerUp={() => setIsHoldingReel(false)}
                  onPointerLeave={() => setIsHoldingReel(false)}
                  onPointerCancel={() => setIsHoldingReel(false)}
                >
                  ⬆ {UI_TEXT.holdBtn[lang]} ({UI_TEXT.pullPrompt[lang]})
                </button>
              ) : null}

              <div style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center' }}>
                {UI_TEXT.spaceHint[lang]} ·{' '}
                {lang === 'zh' ? '点击画面中的三只猫可直接撸毛！' : 'Tap any cat in the scene to pet!'}
              </div>
            </div>

            {/* FISH BASKET QUICK PANEL */}
            <div className="pixel-box" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 13, color: '#ffe082' }}>
                  🧺 {UI_TEXT.basket[lang]} ({gameState.fishBasket.length}/40)
                </strong>
                {gameState.fishBasket.length > 0 && (
                  <button
                    className="pixel-btn"
                    style={{ fontSize: 11, padding: '5px 8px' }}
                    onClick={handleGrillAllBasket}
                  >
                    🍳 {UI_TEXT.grillAll[lang]}
                  </button>
                )}
              </div>

              {gameState.fishBasket.length === 0 ? (
                <div style={{ fontSize: 12, color: '#94a3b8', padding: '10px 4px', textAlign: 'center' }}>
                  {UI_TEXT.emptyBasket[lang]}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
                  {gameState.fishBasket.map((item) => {
                    const sp = FISH_MAP[item.speciesId];
                    if (!sp) return null;
                    const price = Math.max(
                      1,
                      Math.round(
                        sp.baseCoins * (0.85 + (item.sizeCm / sp.maxCm) * 0.35) * getSellMultiplier(gameState)
                      )
                    );
                    return (
                      <div
                        key={item.uid}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          padding: '6px 8px',
                          background: '#1a202c',
                          border: '2px solid #0c1017',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <PixelSprite matrix={FISH_SPRITES[sp.id]} scale={2} />
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: RARITY_META[sp.rarity].color }}>
                              {sp.name[lang]}
                            </div>
                            <div style={{ fontSize: 10, color: '#94a3b8' }}>
                              {item.sizeCm} cm · {RARITY_META[sp.rarity].label[lang]}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 5 }}>
                          <button
                            className="mini-pill gold"
                            onClick={() => handleGrillBasketFish(item.uid)}
                          >
                            🍳+{price}
                          </button>
                          <button
                            className="mini-pill"
                            onClick={() => {
                              pixelAudio.click();
                              setActiveTab('cats');
                            }}
                          >
                            🐾{UI_TEXT.feed[lang]}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ==================== TAB 2: THREE CATS PET CARE ==================== */}
        {activeTab === 'cats' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: '#cbd5e1' }}>
                {lang === 'zh'
                  ? `鱼篓可投喂：${gameState.fishBasket.length} 条 · 烤鱼饼倍率 ${Math.round(getSellMultiplier(gameState) * 100)}%`
                  : `Basket: ${gameState.fishBasket.length} fish · Stall mult ${Math.round(getSellMultiplier(gameState) * 100)}%`}
              </span>
              <button
                className="mini-pill gold"
                onClick={() => {
                  pixelAudio.click();
                  setLedgerReport({
                    elapsedMinutes: 15,
                    cakesSold: 3,
                    coinsEarned: 0,
                    hungerLost: 0,
                    moodLost: 0,
                    yuanbaoHungry: gameState.cats.yuanbao.hunger < 65,
                  });
                }}
              >
                📒 {UI_TEXT.ledgerBtn[lang]}
              </button>
            </div>

            {(['huizong', 'jiaojiao', 'yuanbao'] as CatId[]).map((cid) => {
              const cat = gameState.cats[cid];
              const prof = CAT_PROFILES[cid];
              const nextXp = xpForNextLevel(cat.level);
              const xpPct = cat.level >= 10 ? 100 : Math.min(100, Math.round((cat.affectionXp / nextXp) * 100));
              return (
                <div key={cid} className="pixel-box cat-card">
                  <div className="cat-header">
                    <div className="portrait-frame">
                      <PixelSprite matrix={getCatSprite(cid, catAnims[cid], 0)} scale={2} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ color: prof.accent, fontSize: 14 }}>{prof.name[lang]}</strong>
                        <span
                          className="rarity-tag"
                          style={{ background: '#3a2d1b', color: '#ffd970' }}
                        >
                          Lv.{cat.level} {cat.level >= 10 ? 'MAX' : ''}
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 2 }}>{prof.role[lang]}</div>
                      <div style={{ fontSize: 10, color: '#8fd9a8', marginTop: 2 }}>{prof.perkDesc[lang]}</div>
                    </div>
                  </div>

                  {/* STATS BARS */}
                  <div className="grid-3">
                    <div>
                      <div style={{ fontSize: 10, display: 'flex', justifyContent: 'space-between' }}>
                        <span>🍖 {UI_TEXT.hunger[lang]}</span>
                        <span>{Math.round(cat.hunger)}%</span>
                      </div>
                      <div className="stat-bar-track">
                        <div
                          className="stat-bar-fill"
                          style={{
                            width: `${cat.hunger}%`,
                            background: cat.hunger < 30 ? '#e5534b' : '#f4a261',
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, display: 'flex', justifyContent: 'space-between' }}>
                        <span>💛 {UI_TEXT.mood[lang]}</span>
                        <span>{Math.round(cat.mood)}%</span>
                      </div>
                      <div className="stat-bar-track">
                        <div
                          className="stat-bar-fill"
                          style={{
                            width: `${cat.mood}%`,
                            background: '#ffd166',
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, display: 'flex', justifyContent: 'space-between' }}>
                        <span>♥ {UI_TEXT.affection[lang]}</span>
                        <span>{xpPct}%</span>
                      </div>
                      <div className="stat-bar-track">
                        <div
                          className="stat-bar-fill"
                          style={{
                            width: `${xpPct}%`,
                            background: '#ff6b9d',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* ACTIONS */}
                  <div className="grid-3">
                    <button
                      className="pixel-btn secondary"
                      style={{ fontSize: 12, padding: '7px 4px' }}
                      onClick={() => handlePetCat(cid)}
                    >
                      🤚 {UI_TEXT.pet[lang]}
                    </button>
                    <button
                      className="pixel-btn"
                      style={{ fontSize: 12, padding: '7px 4px' }}
                      onClick={() => {
                        pixelAudio.click();
                        setFeedTargetCat(cid);
                      }}
                    >
                      🐟 {UI_TEXT.feed[lang]}
                    </button>
                    <button
                      className="pixel-btn green"
                      style={{ fontSize: 12, padding: '7px 4px' }}
                      onClick={() => handleTeaseCat(cid)}
                    >
                      🪶 {UI_TEXT.tease[lang]}
                    </button>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* ==================== TAB 3: PIXEL SHOP ==================== */}
        {activeTab === 'shop' && (
          <>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#ffe082' }}>
              🎣 {UI_TEXT.rodsTitle[lang]}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {RODS.map((rod) => {
                const owned = gameState.ownedRods.includes(rod.id);
                const equipped = gameState.rodId === rod.id;
                return (
                  <div
                    key={rod.id}
                    className="pixel-box"
                    style={{
                      padding: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: rod.color }}>{rod.name[lang]}</div>
                      <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>{rod.desc[lang]}</div>
                    </div>
                    <button
                      className={`pixel-btn ${equipped ? 'secondary' : owned ? 'green' : ''}`}
                      disabled={equipped || (!owned && gameState.coins < rod.price)}
                      style={{ whiteSpace: 'nowrap', fontSize: 12 }}
                      onClick={() => handleBuyOrEquipRod(rod.id)}
                    >
                      {equipped
                        ? UI_TEXT.equipped[lang]
                        : owned
                          ? UI_TEXT.equip[lang]
                          : `${UI_TEXT.buy[lang]} ${rod.price}`}
                    </button>
                  </div>
                );
              })}
            </div>

            <div style={{ fontSize: 13, fontWeight: 800, color: '#ffe082', marginTop: 6 }}>
              🏮 {UI_TEXT.decorsTitle[lang]}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {DECORS.map((decor) => {
                const owned = gameState.ownedDecors.includes(decor.id);
                return (
                  <div
                    key={decor.id}
                    className="pixel-box"
                    style={{
                      padding: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#ffdf8e' }}>{decor.name[lang]}</div>
                      <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 2 }}>{decor.desc[lang]}</div>
                      <div style={{ fontSize: 10, color: '#8fd9a8', marginTop: 2 }}>✨ {decor.perk[lang]}</div>
                    </div>
                    <button
                      className={`pixel-btn ${owned ? 'secondary' : ''}`}
                      disabled={owned || gameState.coins < decor.price}
                      style={{ whiteSpace: 'nowrap', fontSize: 12 }}
                      onClick={() => handleBuyDecor(decor.id)}
                    >
                      {owned ? UI_TEXT.placed[lang] : `${UI_TEXT.buy[lang]} ${decor.price}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== TAB 4: FISH DEX ==================== */}
        {activeTab === 'dex' && (
          <>
            <div
              className="pixel-box"
              style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <strong style={{ fontSize: 13, color: '#ffe082' }}>
                📖 {lang === 'zh' ? '像素鱼类图鉴收集进度' : 'Pixel Fish Dex Progress'}
              </strong>
              <span style={{ fontSize: 13, fontWeight: 800, color: '#7be68f' }}>
                {dexCount} / {FISH_SPECIES.length}
              </span>
            </div>

            <div className="grid-3">
              {FISH_SPECIES.map((sp) => {
                const rec = gameState.fishDex[sp.id];
                const rm = RARITY_META[sp.rarity];
                return (
                  <div
                    key={sp.id}
                    className={`pixel-box dex-card ${rec ? '' : 'locked'}`}
                    onClick={() => {
                      if (!rec) return;
                      pixelAudio.click();
                      showSpeech('jiaojiao', `${sp.name[lang]}：${sp.desc[lang]}`);
                    }}
                    style={{ cursor: rec ? 'pointer' : 'default' }}
                  >
                    <PixelSprite
                      matrix={FISH_SPRITES[sp.id]}
                      scale={2.5}
                      silhouette={!rec}
                    />
                    <span className="rarity-tag" style={{ background: rm.bg, color: rm.color }}>
                      {rm.label[lang]}
                    </span>
                    <div style={{ fontSize: 11, fontWeight: 800, color: rec ? '#f6eedc' : '#64748b' }}>
                      {rec ? sp.name[lang] : '???'}
                    </div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>
                      {rec
                        ? `${lang === 'zh' ? '最大' : 'Max'} ${rec.maxCm}cm`
                        : sp.preferredTime
                          ? UI_TEXT.timeLabels[sp.preferredTime][lang]
                          : lang === 'zh'
                            ? '未解锁'
                            : 'Undiscovered'}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== TAB 5: GLOBAL LEADERBOARD ==================== */}
        {activeTab === 'leaderboard' && (
          <>
            <div className="pixel-box" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#ffe082' }}>
                    {gameState.nickname}
                  </div>
                  <div style={{ fontSize: 11, color: '#8fd9a8' }}>
                    {getTitleLabel(myTitleKey, lang)} · {dexCount}/18 · {gameState.coins}🪙
                  </div>
                </div>
                {!user ? (
                  <button className="pixel-btn" style={{ fontSize: 11 }} onClick={handleGoogleSignIn}>
                    {UI_TEXT.signIn[lang]}
                  </button>
                ) : (
                  <button
                    className="mini-pill"
                    onClick={() => {
                      const nextNick = window.prompt(
                        lang === 'zh' ? '修改公开昵称（不显示邮箱）：' : 'Set public nickname (never email):',
                        gameState.nickname
                      );
                      if (nextNick && nextNick.trim() && !nextNick.includes('@')) {
                        setGameState((curr) => ({
                          ...curr,
                          nickname: nextNick.trim().slice(0, 30),
                          updatedAt: Date.now(),
                        }));
                      }
                    }}
                  >
                    ✏ {lang === 'zh' ? '改昵称' : 'Edit Name'}
                  </button>
                )}
              </div>
              <div style={{ fontSize: 10, color: '#94a3b8' }}>🔒 {UI_TEXT.privacyNote[lang]}</div>
            </div>

            <div className="grid-2">
              <button
                className={`pixel-btn ${rankSort === 'dexCount' ? '' : 'secondary'}`}
                onClick={() => {
                  pixelAudio.click();
                  setRankSort('dexCount');
                }}
              >
                📖 {UI_TEXT.rankDex[lang]}
              </button>
              <button
                className={`pixel-btn ${rankSort === 'coins' ? '' : 'secondary'}`}
                onClick={() => {
                  pixelAudio.click();
                  setRankSort('coins');
                }}
              >
                💰 {UI_TEXT.rankCoins[lang]}
              </button>
            </div>

            <div className="pixel-box" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {loadingRanks ? (
                <div style={{ fontSize: 12, textAlign: 'center', padding: 14, color: '#94a3b8' }}>
                  {lang === 'zh' ? '正在读取全服老街榜单…' : 'Loading global leaderboard…'}
                </div>
              ) : leaderboard.length === 0 ? (
                <div style={{ fontSize: 12, textAlign: 'center', padding: 14, color: '#94a3b8' }}>
                  {lang === 'zh'
                    ? '暂无上榜记录！点击上方 Google 登录即可成为第一位榜一大佬！'
                    : 'No entries yet! Sign in with Google to claim #1!'}
                </div>
              ) : (
                leaderboard.map((entry, idx) => (
                  <div
                    key={entry.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '7px 8px',
                      background: user?.uid === entry.id ? '#362d1c' : '#1a202c',
                      border: user?.uid === entry.id ? '2px solid #ffd166' : '2px solid #0c1017',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong
                        style={{
                          width: 24,
                          color: idx === 0 ? '#ffd659' : idx === 1 ? '#d8e2dc' : idx === 2 ? '#e39c62' : '#94a3b8',
                        }}
                      >
                        #{idx + 1}
                      </strong>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 800 }}>{entry.nickname}</div>
                        <div style={{ fontSize: 10, color: '#8fd9a8' }}>
                          {getTitleLabel(entry.titleKey, lang)}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: 11 }}>
                      <div style={{ color: '#ffe082', fontWeight: 800 }}>
                        {rankSort === 'dexCount' ? `${entry.dexCount}/18 📖` : `${entry.coins} 🪙`}
                      </div>
                      <div style={{ color: '#94a3b8', fontSize: 10 }}>
                        {rankSort === 'dexCount' ? `${entry.coins} 🪙` : `${entry.dexCount}/18 📖`}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </main>

      {/* BOTTOM NAVIGATION */}
      <nav className="bottom-nav">
        {(
          [
            ['fishing', '🎣'],
            ['cats', '🐾'],
            ['shop', '🏪'],
            ['dex', '📖'],
            ['leaderboard', '🏆'],
          ] as [TabId, string][]
        ).map(([id, icon]) => (
          <button
            key={id}
            className={`nav-btn ${activeTab === id ? 'active' : ''}`}
            onClick={() => {
              pixelAudio.click();
              setActiveTab(id);
            }}
          >
            <span className="nav-icon">{icon}</span>
            <span>{UI_TEXT.tabs[id][lang]}</span>
          </button>
        ))}
      </nav>

      {/* ==================== MODAL: CATCH CELEBRATION ==================== */}
      {lastCatchModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                className="rarity-tag"
                style={{
                  background: RARITY_META[lastCatchModal.species.rarity].bg,
                  color: RARITY_META[lastCatchModal.species.rarity].color,
                }}
              >
                {RARITY_META[lastCatchModal.species.rarity].label[lang]}
              </span>
              <div style={{ display: 'flex', gap: 5 }}>
                {lastCatchModal.isNew && (
                  <span className="rarity-tag" style={{ background: '#b8322a', color: '#fff' }}>
                    NEW!
                  </span>
                )}
                {lastCatchModal.isRecord && !lastCatchModal.isNew && (
                  <span className="rarity-tag" style={{ background: '#267837', color: '#fff' }}>
                    {lang === 'zh' ? '破纪录!' : 'RECORD!'}
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '6px 0' }}>
              <PixelSprite matrix={FISH_SPRITES[lastCatchModal.species.id]} scale={4} />
              <div style={{ fontSize: 18, fontWeight: 800, color: '#ffe082' }}>
                {lastCatchModal.species.name[lang]}
              </div>
              <div style={{ fontSize: 12, color: '#9dd9f3' }}>
                📏 {lastCatchModal.caught.sizeCm} cm
              </div>
              <div style={{ fontSize: 12, color: '#cbd5e1', textAlign: 'center', lineHeight: 1.45 }}>
                {lastCatchModal.species.desc[lang]}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="pixel-btn" onClick={handleDecisionGrillNow}>
                🍳 {UI_TEXT.grillOne[lang]} (+{lastCatchModal.sellPrice} 🪙)
              </button>
              <button className="pixel-btn green" onClick={handleDecisionKeepBasket}>
                🧺 {UI_TEXT.keepInBasket[lang]}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: FEED CAT SELECTOR ==================== */}
      {feedTargetCat && (
        <div className="modal-backdrop" onClick={() => setFeedTargetCat(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <PixelSprite matrix={getCatSprite(feedTargetCat, 'eat', 1)} scale={2} />
              <div>
                <strong style={{ color: CAT_PROFILES[feedTargetCat].accent }}>
                  {lang === 'zh'
                    ? `选一条鱼喂给 ${CAT_PROFILES[feedTargetCat].name.zh}`
                    : `Pick a fish to feed ${CAT_PROFILES[feedTargetCat].name.en}`}
                </strong>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>
                  {lang === 'zh' ? '直接触发大口吃播动画并增加亲密度！' : 'Boosts hunger, mood & bond XP!'}
                </div>
              </div>
            </div>

            {gameState.fishBasket.length === 0 ? (
              <div style={{ fontSize: 12, textAlign: 'center', padding: '14px 4px', color: '#cbd5e1' }}>
                {UI_TEXT.emptyBasket[lang]}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 260, overflowY: 'auto' }}>
                {gameState.fishBasket.map((item) => {
                  const sp = FISH_MAP[item.speciesId];
                  if (!sp) return null;
                  return (
                    <button
                      key={item.uid}
                      className="pixel-btn secondary"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        textAlign: 'left',
                      }}
                      onClick={() => handleFeedCatWithFish(feedTargetCat, item.uid)}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <PixelSprite matrix={FISH_SPRITES[sp.id]} scale={2} />
                        <span>
                          {sp.name[lang]} ({item.sizeCm}cm)
                        </span>
                      </span>
                      <span style={{ fontSize: 11, color: '#8fd9a8' }}>
                        +{sp.hungerGain}🍖 +{sp.affectionGain}♥
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <button className="pixel-btn secondary" onClick={() => setFeedTargetCat(null)}>
              {lang === 'zh' ? '关闭' : 'Close'}
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODAL: JIAOJIAO OFFLINE PIXEL LEDGER ==================== */}
      {ledgerReport && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <PixelSprite matrix={getCatSprite('jiaojiao', 'work', 0)} scale={2} />
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#ffd84d' }}>
                  📒 {UI_TEXT.ledgerTitle[lang]}
                </div>
                <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                  {ledgerReport.coinsEarned > 0
                    ? lang === 'zh'
                      ? `你离开了 ${ledgerReport.elapsedMinutes} 分钟，鱼饼摊照常营业！`
                      : `Away for ${ledgerReport.elapsedMinutes} min—stall kept sizzling!`
                    : lang === 'zh'
                      ? '当前鱼饼摊实时收益概览'
                      : 'Live Fish-Cake Stall Overview'}
                </div>
              </div>
            </div>

            <div className="pixel-box" style={{ padding: 10, fontSize: 12, display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>🍳 {lang === 'zh' ? '售出金黄鱼饼' : 'Fish Cakes Sold'}</span>
                <strong style={{ color: '#ffe082' }}>{ledgerReport.cakesSold}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>🪙 {lang === 'zh' ? '待领取摊位收益' : 'Stall Earnings'}</span>
                <strong style={{ color: '#7be68f' }}>+{ledgerReport.coinsEarned}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>📈 {lang === 'zh' ? '当前售价加成' : 'Current Price Bonus'}</span>
                <strong>{Math.round(getSellMultiplier(gameState) * 100)}%</strong>
              </div>
            </div>

            {ledgerReport.yuanbaoHungry && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: 8,
                  background: '#38221d',
                  border: '2px solid #ff9f68',
                  fontSize: 12,
                }}
              >
                <PixelSprite matrix={getCatSprite('yuanbao', 'idle', 0)} scale={1.5} />
                <span>
                  <strong style={{ color: '#ff9f68' }}>{CAT_PROFILES.yuanbao.name[lang]}：</strong>
                  {CAT_PROFILES.yuanbao.lines.hungry[0][lang]}
                </span>
              </div>
            )}

            <button className="pixel-btn" onClick={handleCollectLedger}>
              {ledgerReport.coinsEarned > 0
                ? `🪙 ${UI_TEXT.collectBtn[lang]} (+${ledgerReport.coinsEarned})`
                : lang === 'zh'
                  ? '我知道啦'
                  : 'Got It'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
