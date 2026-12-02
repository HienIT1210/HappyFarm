import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { DAYS_PER_SEASON, DAY_END_MINUTE, SEASON_ORDER } from '../shared/economy';
import { ALL_NPC_IDS, createDefaultNpcRelations } from '../shared/npcs';
import { createDefaultNpcStories } from '../shared/storyChapters';
import {
  buildDefaultQuarryNodes,
  computeDailyMarketBonus,
  DEFAULT_COOKED_DISHES,
  DEFAULT_CRAFTED_DECOR,
  DEFAULT_MATERIALS,
  DEFAULT_UNLOCKED_RECIPES,
} from '../shared/worldActivities';
import {
  CookedDishId,
  CraftItemId,
  DailyMarketBonus,
  MaterialId,
  NpcId,
  NpcRelationState,
  NpcStoryState,
  PlayerFarmState,
  PublicFarmSnapshot,
  RelicId,
  SeasonId,
  WeatherType,
  WorldCalendarState,
  WorldZoneId,
} from '../shared/types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

function sanitizeValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = sanitizeValue(v);
      }
    }
    return out as T;
  }
  return value;
}

function buildFarmFields(user: User, state: PlayerFarmState) {
  const safeName = String(state.farmName || 'Sunny Meadow')
    .trim()
    .slice(0, 80) || 'Sunny Meadow';

  return sanitizeValue({
    ownerUid: user.uid,
    farmName: safeName,
    level: Math.max(1, Math.min(999, Math.floor(state.level || 1))),
    xp: Math.max(0, Number(state.xp) || 0),
    coins: Math.max(0, Number(state.coins) || 0),
    offlineCapTier: Math.max(0, Math.min(3, Math.floor(state.offlineCapTier || 0))),
    lastLoginAt: Number(state.lastLoginAt) || Date.now(),
    lastServerSyncAt: Number(state.lastServerSyncAt) || Date.now(),
    lastIdleClaimAt: Number(state.lastIdleClaimAt) || Date.now(),
    totalEggsHatched: Math.max(0, Math.floor(state.totalEggsHatched || 0)),
    totalCropsHarvested: Math.max(0, Math.floor(state.totalCropsHarvested || 0)),
    totalEventsCompleted: Math.max(0, Math.floor(state.totalEventsCompleted || 0)),
    resources: {
      sunDrops: Math.max(0, Number(state.resources?.sunDrops) || 0),
      petTreats: Math.max(0, Number(state.resources?.petTreats) || 0),
      evolutionEssence: Math.max(0, Number(state.resources?.evolutionEssence) || 0),
      fertilizer: Math.max(0, Number(state.resources?.fertilizer) || 0),
    },
    seeds: {
      wheat: Math.max(0, Number(state.seeds?.wheat) || 0),
      strawberry: Math.max(0, Number(state.seeds?.strawberry) || 0),
      sun_carrot: Math.max(0, Number(state.seeds?.sun_carrot) || 0),
      golden_pumpkin: Math.max(0, Number(state.seeds?.golden_pumpkin) || 0),
      starfruit: Math.max(0, Number(state.seeds?.starfruit) || 0),
    },
    harvestedCrops: {
      wheat: Math.max(0, Number(state.harvestedCrops?.wheat) || 0),
      strawberry: Math.max(0, Number(state.harvestedCrops?.strawberry) || 0),
      sun_carrot: Math.max(0, Number(state.harvestedCrops?.sun_carrot) || 0),
      golden_pumpkin: Math.max(0, Number(state.harvestedCrops?.golden_pumpkin) || 0),
      starfruit: Math.max(0, Number(state.harvestedCrops?.starfruit) || 0),
    },
    animalGoods: {
      pastel_hen: Math.max(0, Number(state.animalGoods?.pastel_hen) || 0),
      woolly_sheep: Math.max(0, Number(state.animalGoods?.woolly_sheep) || 0),
      spotted_cow: Math.max(0, Number(state.animalGoods?.spotted_cow) || 0),
      honey_alpaca: Math.max(0, Number(state.animalGoods?.honey_alpaca) || 0),
    },
    eggs: {
      common: Math.max(0, Number(state.eggs?.common) || 0),
      uncommon: Math.max(0, Number(state.eggs?.uncommon) || 0),
      rare: Math.max(0, Number(state.eggs?.rare) || 0),
      epic: Math.max(0, Number(state.eggs?.epic) || 0),
      legendary: Math.max(0, Number(state.eggs?.legendary) || 0),
      mythical: Math.max(0, Number(state.eggs?.mythical) || 0),
      event: Math.max(0, Number(state.eggs?.event) || 0),
    },
    plots: (state.plots || []).slice(0, 16),
    pens: (state.pens || []).slice(0, 10),
    incubators: (state.incubators || []).slice(0, 8),
    pets: (state.pets || []).slice(0, 80),
    equippedPetUids: (state.equippedPetUids || []).slice(0, 3),
    discoveredSpeciesIds: (state.discoveredSpeciesIds || []).slice(0, 30),
    quests: (state.quests || []).slice(0, 20),
    events: (state.events || []).slice(0, 15),
    claimHistory: (state.claimHistory || []).slice(0, 25),
    hatchHistory: (state.hatchHistory || []).slice(0, 30),
    processedActionIds: (state.processedActionIds || []).slice(-40),
    worldCalendar: buildSafeWorldCalendar(state.worldCalendar),
    npcRelations: buildSafeNpcRelations(state.npcRelations),
    stamina: Math.max(0, Math.min(300, Math.floor(state.stamina ?? 100))),
    maxStamina: Math.max(50, Math.min(300, Math.floor(state.maxStamina ?? 100))),
    deepestMineFloor: Math.max(1, Math.min(99, Math.floor(state.deepestMineFloor ?? 1))),
    fishInventory: sanitizeNumberMap(state.fishInventory),
    materials: buildSafeMaterials(state.materials),
    craftedDecor: buildSafeCraftedDecor(state.craftedDecor),
    placedStructures: (state.placedStructures || []).slice(0, 80),
    currentZone: buildSafeZone(state.currentZone),
    cookedDishes: buildSafeCookedDishes(state.cookedDishes),
    quarryNodes: (
      Array.isArray(state.quarryNodes) && state.quarryNodes.length > 0
        ? state.quarryNodes
        : buildDefaultQuarryNodes()
    ).slice(0, 20),
    smeltJobs: (state.smeltJobs || []).slice(0, 6),
    unlockedRecipes: (
      Array.isArray(state.unlockedRecipes) && state.unlockedRecipes.length > 0
        ? state.unlockedRecipes
        : DEFAULT_UNLOCKED_RECIPES
    ).slice(0, 40),
    relics: (state.relics || []).slice(0, 12),
    dailyMarketBonus: buildSafeDailyMarketBonus(
      state.dailyMarketBonus,
      state.worldCalendar?.totalDays || 1
    ),
    npcStories: buildSafeNpcStories(state.npcStories),
  });
}

function sanitizeNumberMap(m?: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  if (!m) return out;
  for (const [k, v] of Object.entries(m)) {
    out[k] = Math.max(0, Math.floor(Number(v) || 0));
  }
  return out;
}

const VALID_ZONES: WorldZoneId[] = ['farm', 'market_plaza', 'quarry', 'mine_cavern'];

function buildSafeZone(zone?: string): WorldZoneId {
  return zone && (VALID_ZONES as readonly string[]).includes(zone)
    ? (zone as WorldZoneId)
    : 'farm';
}

function buildSafeMaterials(m?: Partial<Record<MaterialId, number>>): Record<MaterialId, number> {
  return {
    stone: Math.max(0, Math.floor(m?.stone ?? DEFAULT_MATERIALS.stone)),
    hardwood: Math.max(0, Math.floor(m?.hardwood ?? DEFAULT_MATERIALS.hardwood)),
    copperOre: Math.max(0, Math.floor(m?.copperOre ?? DEFAULT_MATERIALS.copperOre)),
    ironOre: Math.max(0, Math.floor(m?.ironOre ?? DEFAULT_MATERIALS.ironOre)),
    goldOre: Math.max(0, Math.floor(m?.goldOre ?? DEFAULT_MATERIALS.goldOre)),
    crystalShard: Math.max(0, Math.floor(m?.crystalShard ?? DEFAULT_MATERIALS.crystalShard)),
    bait: Math.max(0, Math.floor(m?.bait ?? DEFAULT_MATERIALS.bait)),
    berryTart: Math.max(0, Math.floor(m?.berryTart ?? DEFAULT_MATERIALS.berryTart)),
    coal: Math.max(0, Math.floor(m?.coal ?? DEFAULT_MATERIALS.coal)),
    granite: Math.max(0, Math.floor(m?.granite ?? DEFAULT_MATERIALS.granite)),
    copperBar: Math.max(0, Math.floor(m?.copperBar ?? DEFAULT_MATERIALS.copperBar)),
    ironBar: Math.max(0, Math.floor(m?.ironBar ?? DEFAULT_MATERIALS.ironBar)),
    goldBar: Math.max(0, Math.floor(m?.goldBar ?? DEFAULT_MATERIALS.goldBar)),
  };
}

function buildSafeCookedDishes(
  m?: Partial<Record<CookedDishId, number>>
): Record<CookedDishId, number> {
  return {
    pumpkin_soup: Math.max(0, Math.floor(m?.pumpkin_soup ?? DEFAULT_COOKED_DISHES.pumpkin_soup)),
    berry_parfait: Math.max(0, Math.floor(m?.berry_parfait ?? DEFAULT_COOKED_DISHES.berry_parfait)),
    fish_stew: Math.max(0, Math.floor(m?.fish_stew ?? DEFAULT_COOKED_DISHES.fish_stew)),
    starlight_tea: Math.max(0, Math.floor(m?.starlight_tea ?? DEFAULT_COOKED_DISHES.starlight_tea)),
    miner_bento: Math.max(0, Math.floor(m?.miner_bento ?? DEFAULT_COOKED_DISHES.miner_bento)),
  };
}

function buildSafeDailyMarketBonus(
  b?: Partial<DailyMarketBonus>,
  fallbackDaySeed = 1
): DailyMarketBonus {
  const fallback = computeDailyMarketBonus(fallbackDaySeed);
  return {
    daySeed: Math.max(1, Math.floor(Number(b?.daySeed) || fallback.daySeed)),
    featuredCropId: b?.featuredCropId || fallback.featuredCropId,
    featuredFishId: b?.featuredFishId || fallback.featuredFishId,
    bonusPct: Math.max(0, Math.min(100, Math.floor(Number(b?.bonusPct ?? fallback.bonusPct)))),
  };
}

function buildSafeCraftedDecor(
  m?: Partial<Record<CraftItemId, number>>
): Record<CraftItemId, number> {
  return {
    wood_fence: Math.max(0, Math.floor(m?.wood_fence ?? DEFAULT_CRAFTED_DECOR.wood_fence)),
    stone_path: Math.max(0, Math.floor(m?.stone_path ?? DEFAULT_CRAFTED_DECOR.stone_path)),
    glow_lantern: Math.max(0, Math.floor(m?.glow_lantern ?? DEFAULT_CRAFTED_DECOR.glow_lantern)),
    flower_planter: Math.max(
      0,
      Math.floor(m?.flower_planter ?? DEFAULT_CRAFTED_DECOR.flower_planter)
    ),
    sprinkler_basic: Math.max(
      0,
      Math.floor(m?.sprinkler_basic ?? DEFAULT_CRAFTED_DECOR.sprinkler_basic)
    ),
    cheese_press: Math.max(0, Math.floor(m?.cheese_press ?? DEFAULT_CRAFTED_DECOR.cheese_press)),
    pet_statue: Math.max(0, Math.floor(m?.pet_statue ?? DEFAULT_CRAFTED_DECOR.pet_statue)),
  };
}

const VALID_WEATHERS: WeatherType[] = ['sunny', 'breeze', 'rainy', 'snowy', 'meteor_night'];

function buildSafeWorldCalendar(wc?: Partial<WorldCalendarState>): WorldCalendarState {
  const season: SeasonId =
    wc?.season && (SEASON_ORDER as readonly string[]).includes(wc.season)
      ? wc.season
      : 'spring';
  const weather: WeatherType =
    wc?.weather && VALID_WEATHERS.includes(wc.weather) ? wc.weather : 'sunny';
  const tomorrowWeather: WeatherType =
    wc?.tomorrowWeather && VALID_WEATHERS.includes(wc.tomorrowWeather)
      ? wc.tomorrowWeather
      : 'breeze';
  return {
    season,
    day: Math.max(1, Math.min(DAYS_PER_SEASON, Math.floor(wc?.day || 1))),
    totalDays: Math.max(1, Math.floor(wc?.totalDays || 1)),
    minuteOfDay: Math.max(0, Math.min(DAY_END_MINUTE, Number(wc?.minuteOfDay ?? 540))),
    weather,
    tomorrowWeather,
    lastTickAt: Math.max(0, Number(wc?.lastTickAt) || Date.now()),
  };
}

function buildSafeNpcRelations(
  rels?: Partial<Record<NpcId, Partial<NpcRelationState>>>
): Record<NpcId, NpcRelationState> {
  const defaults = createDefaultNpcRelations();
  for (const id of ALL_NPC_IDS) {
    const incoming = rels?.[id];
    if (incoming) {
      defaults[id] = {
        points: Math.max(0, Math.min(1000, Math.floor(incoming.points || 0))),
        talkedToday: Boolean(incoming.talkedToday),
        giftedToday: Boolean(incoming.giftedToday),
        claimedMilestones: Array.isArray(incoming.claimedMilestones)
          ? incoming.claimedMilestones
              .map((n) => Math.floor(Number(n)))
              .filter((n) => Number.isFinite(n) && n > 0)
              .slice(0, 4)
          : [],
      };
    }
  }
  return defaults;
}

function buildSafeNpcStories(
  stories?: Partial<Record<NpcId, Partial<NpcStoryState>>>
): Record<NpcId, NpcStoryState> {
  const defaults = createDefaultNpcStories();
  for (const id of ALL_NPC_IDS) {
    const incoming = stories?.[id];
    if (incoming) {
      const choicesMade: Record<string, string> = {};
      if (incoming.choicesMade && typeof incoming.choicesMade === 'object') {
        for (const [k, v] of Object.entries(incoming.choicesMade)) {
          if (typeof v === 'string') {
            choicesMade[String(k).slice(0, 8)] = v.slice(0, 40);
          }
        }
      }
      defaults[id] = {
        completedChapters: Array.isArray(incoming.completedChapters)
          ? incoming.completedChapters
              .map((n) => Math.floor(Number(n)))
              .filter((n) => n >= 1 && n <= 4)
              .slice(0, 4)
          : [],
        choicesMade,
        claimedTaskChapters: Array.isArray(incoming.claimedTaskChapters)
          ? incoming.claimedTaskChapters
              .map((n) => Math.floor(Number(n)))
              .filter((n) => n >= 1 && n <= 4)
              .slice(0, 4)
          : [],
      };
    }
  }
  return defaults;
}

export async function ensureUserProfileDocs(
  user: User,
  farmName = 'Sunny Meadow'
): Promise<void> {
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  const displayName =
    String(user.displayName || user.email?.split('@')[0] || 'Farmer')
      .trim()
      .slice(0, 80) || 'Farmer';
  const photoURL = String(user.photoURL || '').slice(0, 512);
  const safeFarmName = String(farmName || 'Sunny Meadow').trim().slice(0, 80) || 'Sunny Meadow';

  let profileSnap;
  try {
    profileSnap = await getDoc(doc(db, 'users', user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!profileSnap.exists()) {
    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        displayName,
        photoURL,
        farmName: safeFarmName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  } else {
    const existing = profileSnap.data();
    if (existing.displayName !== displayName || existing.photoURL !== photoURL) {
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName,
          photoURL,
          farmName: String(existing.farmName || safeFarmName).slice(0, 80),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    }
  }

  if (user.email) {
    let privateSnap;
    try {
      privateSnap = await getDoc(doc(db, 'users', user.uid, 'private', 'info'));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, privatePath);
    }
    const safeEmail = user.email.slice(0, 254);
    if (!privateSnap.exists()) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
          uid: user.uid,
          email: safeEmail,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, privatePath);
      }
    } else if (privateSnap.data().email !== safeEmail) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'private', 'info'), {
          email: safeEmail,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, privatePath);
      }
    }
  }
}

export async function loadUserFarmFromFirestore(
  user: User
): Promise<PlayerFarmState | null> {
  await ensureUserProfileDocs(user);
  const savePath = `users/${user.uid}/farm/save`;
  let snap;
  try {
    snap = await getDoc(doc(db, 'users', user.uid, 'farm', 'save'));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }

  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    playerId: user.uid,
    farmName: d.farmName,
    level: d.level,
    xp: d.xp,
    coins: d.coins,
    resources: d.resources,
    seeds: d.seeds,
    harvestedCrops: d.harvestedCrops,
    animalGoods: d.animalGoods,
    eggs: d.eggs,
    plots: d.plots,
    pens: d.pens,
    incubators: d.incubators,
    pets: d.pets,
    equippedPetUids: d.equippedPetUids,
    discoveredSpeciesIds: d.discoveredSpeciesIds,
    quests: d.quests,
    events: d.events,
    offlineCapTier: d.offlineCapTier,
    lastLoginAt: d.lastLoginAt,
    lastServerSyncAt: d.lastServerSyncAt,
    lastIdleClaimAt: d.lastIdleClaimAt,
    totalEggsHatched: d.totalEggsHatched,
    totalCropsHarvested: d.totalCropsHarvested,
    totalEventsCompleted: d.totalEventsCompleted,
    claimHistory: d.claimHistory,
    hatchHistory: d.hatchHistory,
    processedActionIds: d.processedActionIds,
    worldCalendar: buildSafeWorldCalendar(d.worldCalendar),
    npcRelations: buildSafeNpcRelations(d.npcRelations),
    stamina: Number(d.stamina ?? 100),
    maxStamina: Number(d.maxStamina ?? 100),
    deepestMineFloor: Number(d.deepestMineFloor ?? 1),
    fishInventory: sanitizeNumberMap(d.fishInventory),
    materials: buildSafeMaterials(d.materials),
    craftedDecor: buildSafeCraftedDecor(d.craftedDecor),
    placedStructures: Array.isArray(d.placedStructures) ? d.placedStructures : [],
    currentZone: buildSafeZone(d.currentZone),
    cookedDishes: buildSafeCookedDishes(d.cookedDishes),
    quarryNodes:
      Array.isArray(d.quarryNodes) && d.quarryNodes.length > 0
        ? d.quarryNodes
        : buildDefaultQuarryNodes(),
    smeltJobs: Array.isArray(d.smeltJobs) ? d.smeltJobs : [],
    unlockedRecipes:
      Array.isArray(d.unlockedRecipes) && d.unlockedRecipes.length > 0
        ? d.unlockedRecipes
        : [...DEFAULT_UNLOCKED_RECIPES],
    relics: Array.isArray(d.relics) ? (d.relics as RelicId[]) : [],
    dailyMarketBonus: buildSafeDailyMarketBonus(
      d.dailyMarketBonus,
      Number(d.worldCalendar?.totalDays || 1)
    ),
    npcStories: buildSafeNpcStories(d.npcStories),
  } as PlayerFarmState;
}

export async function saveUserFarmToFirestore(
  user: User,
  state: PlayerFarmState
): Promise<void> {
  await ensureUserProfileDocs(user, state.farmName);
  const savePath = `users/${user.uid}/farm/save`;
  const ref = doc(db, 'users', user.uid, 'farm', 'save');

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }

  const fields = buildFarmFields(user, state);

  if (!existingSnap.exists()) {
    try {
      await setDoc(ref, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, savePath);
    }
  } else {
    const { ownerUid: _owner, ...updatableFields } = fields;
    try {
      await updateDoc(ref, {
        ...updatableFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, savePath);
    }
  }

  // Also publish sanitized public farm snapshot for friend visiting
  await publishPublicFarmSnapshot(user, state);
}

export async function publishPublicFarmSnapshot(
  user: User,
  state: PlayerFarmState
): Promise<void> {
  const path = `publicFarms/${user.uid}`;
  const ref = doc(db, 'publicFarms', user.uid);
  const now = Date.now();
  const safeOwnerName =
    String(user.displayName || user.email?.split('@')[0] || 'Nông dân')
      .trim()
      .slice(0, 80) || 'Nông dân';
  const safeFarmName =
    String(state.farmName || 'Sunny Meadow')
      .trim()
      .slice(0, 80) || 'Sunny Meadow';

  const plotsPreview = (state.plots || []).slice(0, 16).map((p) => ({
    index: p.index,
    cropId: p.cropId,
    watered: Boolean(p.watered),
    ready: Boolean(p.readyAt && now >= p.readyAt),
  }));

  let existingHelpCount = 0;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      existingHelpCount = Number(existing.data().waterHelpsReceived || 0);
    }
  } catch {
    existingHelpCount = 0;
  }

  const cal = buildSafeWorldCalendar(state.worldCalendar);
  const payload = sanitizeValue({
    ownerUid: user.uid,
    ownerName: safeOwnerName,
    farmName: safeFarmName,
    level: Math.max(1, Math.min(999, Math.floor(state.level || 1))),
    season: cal.season,
    weather: cal.weather,
    minuteOfDay: cal.minuteOfDay,
    placedStructures: (state.placedStructures || []).slice(0, 80),
    plotsPreview,
    waterHelpsReceived: existingHelpCount,
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicFarms(maxItems = 12): Promise<PublicFarmSnapshot[]> {
  const path = 'publicFarms';
  try {
    const q = query(
      collection(db, 'publicFarms'),
      where('level', '>=', 1),
      orderBy('level', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ownerUid: data.ownerUid,
        ownerName: data.ownerName,
        farmName: data.farmName,
        level: Number(data.level || 1),
        season: data.season || 'spring',
        weather: data.weather || 'sunny',
        minuteOfDay: Number(data.minuteOfDay || 540),
        placedStructures: Array.isArray(data.placedStructures) ? data.placedStructures : [],
        plotsPreview: Array.isArray(data.plotsPreview) ? data.plotsPreview : [],
        waterHelpsReceived: Number(data.waterHelpsReceived || 0),
        updatedAt: Date.now(),
      } as PublicFarmSnapshot;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicFarmByUid(uid: string): Promise<PublicFarmSnapshot | null> {
  const path = `publicFarms/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'publicFarms', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ownerUid: data.ownerUid,
      ownerName: data.ownerName,
      farmName: data.farmName,
      level: Number(data.level || 1),
      season: data.season || 'spring',
      weather: data.weather || 'sunny',
      minuteOfDay: Number(data.minuteOfDay || 540),
      placedStructures: Array.isArray(data.placedStructures) ? data.placedStructures : [],
      plotsPreview: Array.isArray(data.plotsPreview) ? data.plotsPreview : [],
      waterHelpsReceived: Number(data.waterHelpsReceived || 0),
      updatedAt: Date.now(),
    } as PublicFarmSnapshot;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function helpWaterPublicFarm(
  hostUid: string,
  plotIndex: number
): Promise<PublicFarmSnapshot | null> {
  const path = `publicFarms/${hostUid}`;
  const ref = doc(db, 'publicFarms', hostUid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    const plots = Array.isArray(data.plotsPreview) ? [...data.plotsPreview] : [];
    const targetIdx = plots.findIndex((p) => p.index === plotIndex);
    if (targetIdx >= 0) {
      plots[targetIdx] = { ...plots[targetIdx], watered: true };
    }
    const nextHelp = Number(data.waterHelpsReceived || 0) + 1;
    await updateDoc(ref, {
      plotsPreview: plots,
      waterHelpsReceived: nextHelp,
      updatedAt: serverTimestamp(),
    });
    return {
      ownerUid: data.ownerUid,
      ownerName: data.ownerName,
      farmName: data.farmName,
      level: Number(data.level || 1),
      season: data.season || 'spring',
      weather: data.weather || 'sunny',
      minuteOfDay: Number(data.minuteOfDay || 540),
      placedStructures: Array.isArray(data.placedStructures) ? data.placedStructures : [],
      plotsPreview: plots,
      waterHelpsReceived: nextHelp,
      updatedAt: Date.now(),
    } as PublicFarmSnapshot;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged };
export type { User };
