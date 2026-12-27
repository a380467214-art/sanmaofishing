import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { computeTitleKey } from './game/data';
import type { GameState, LeaderboardEntry } from './game/types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid,
      email: u?.email,
      emailVerified: u?.emailVerified,
      isAnonymous: u?.isAnonymous,
      tenantId: u?.tenantId,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getStandaloneSignInUrl(): string {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export function isEmbeddedPreview(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithGooglePopup(): Promise<{
  user: User | null;
  needsExternalWindow: boolean;
  errorCode?: string;
}> {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { user: null, needsExternalWindow: false };
  }

  try {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    return { user: cred.user, needsExternalWindow: false };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || 'auth/unknown';
    const needsExternal =
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain';
    return { user: null, needsExternalWindow: needsExternal, errorCode: code };
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function sanitizeNickname(raw: string | null | undefined): string {
  const trimmed = (raw || '').trim();
  // Never expose an email address as public nickname
  if (!trimmed || trimmed.includes('@')) {
    return '老街渔夫喵';
  }
  return trimmed.slice(0, 32);
}

export async function loadPlayerSaveFromCloud(user: User): Promise<GameState | null> {
  const path = `playerSaves/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'playerSaves', user.uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const nested = typeof d.stateJson === 'string' ? JSON.parse(d.stateJson) : {};
    return {
      version: 1,
      nickname: sanitizeNickname(d.nickname || user.displayName),
      coins: typeof d.coins === 'number' ? d.coins : 45,
      totalEarned: typeof d.totalEarned === 'number' ? d.totalEarned : 45,
      totalCaught: typeof d.totalCaught === 'number' ? d.totalCaught : 0,
      rodId: typeof d.rodId === 'string' ? d.rodId : 'bamboo',
      ownedRods: Array.isArray(d.ownedRods) ? d.ownedRods : ['bamboo'],
      ownedDecors: Array.isArray(d.ownedDecors) ? d.ownedDecors : [],
      hasSecretRecipe: Boolean(d.hasSecretRecipe),
      cats: nested.cats,
      fishDex: nested.fishDex || {},
      fishBasket: Array.isArray(nested.fishBasket) ? nested.fishBasket : [],
      lastActiveAt: typeof d.updatedAt === 'number' ? d.updatedAt : Date.now(),
      updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : Date.now(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function syncPlayerSaveToCloud(user: User, state: GameState): Promise<void> {
  const safeNick = sanitizeNickname(state.nickname || user.displayName);
  const now = Date.now();
  const stateJson = JSON.stringify({
    cats: state.cats,
    fishDex: state.fishDex,
    fishBasket: state.fishBasket.slice(0, 40),
  });

  const savePayload = {
    ownerId: user.uid,
    nickname: safeNick,
    coins: Math.max(0, Math.floor(state.coins)),
    totalEarned: Math.max(0, Math.floor(state.totalEarned)),
    totalCaught: Math.max(0, Math.floor(state.totalCaught)),
    rodId: state.rodId,
    ownedRods: state.ownedRods.slice(0, 10),
    ownedDecors: state.ownedDecors.slice(0, 16),
    hasSecretRecipe: Boolean(state.hasSecretRecipe),
    stateJson,
    updatedAt: now,
  };

  const dexCount = Object.keys(state.fishDex).length;
  const leaderboardPayload = {
    ownerId: user.uid,
    nickname: safeNick,
    dexCount: Math.min(18, Math.max(0, dexCount)),
    coins: Math.max(0, Math.floor(state.coins)),
    totalCaught: Math.max(0, Math.floor(state.totalCaught)),
    titleKey: computeTitleKey(dexCount, state.coins),
    updatedAt: now,
  };

  const savePath = `playerSaves/${user.uid}`;
  try {
    await setDoc(doc(db, 'playerSaves', user.uid), savePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, savePath);
  }

  const lbPath = `leaderboard/${user.uid}`;
  try {
    await setDoc(doc(db, 'leaderboard', user.uid), leaderboardPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, lbPath);
  }
}

export async function fetchLeaderboard(
  sortBy: 'dexCount' | 'coins',
  user: User | null
): Promise<LeaderboardEntry[]> {
  if (user) {
    const path = 'leaderboard';
    try {
      const q = query(collection(db, 'leaderboard'), orderBy(sortBy, 'desc'), limit(20));
      const snap = await getDocs(q);
      return snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          nickname: sanitizeNickname(d.nickname),
          dexCount: typeof d.dexCount === 'number' ? d.dexCount : 0,
          coins: typeof d.coins === 'number' ? d.coins : 0,
          totalCaught: typeof d.totalCaught === 'number' ? d.totalCaught : 0,
          titleKey: typeof d.titleKey === 'string' ? d.titleKey : 'novice',
          updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0,
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  // Guest read-only fallback via server projection (no email or private fields)
  try {
    const res = await fetch(`/api/leaderboard?sort=${sortBy}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { entries?: LeaderboardEntry[] };
    return Array.isArray(data.entries) ? data.entries : [];
  } catch {
    return [];
  }
}
