import crypto from 'crypto';
import {
  ANIMALS,
  CROPS,
  DAYS_PER_SEASON,
  DAY_END_MINUTE,
  DAY_START_MINUTE,
  ECONOMY_LIMITS,
  EGG_CONFIGS,
  EVENT_TEMPLATES,
  GAME_MINUTES_PER_REAL_SECOND,
  INCUBATOR_SLOT_COSTS,
  OFFLINE_CAP_TIERS,
  PET_SPECIES,
  RARITY_ORDER,
  SEASON_ORDER,
} from '../shared/economy';
import {
  ALL_NPC_IDS,
  createDefaultNpcRelations,
  evaluateGiftReaction,
  getNpcHearts,
  GiftItemKey,
  NPC_DEFINITIONS,
  NpcMilestoneReward,
} from '../shared/npcs';
import {
  computePetBonuses,
  getCropGrowSecondsWithBonuses,
  getNextOfflineUpgrade,
  getOfflineCapHours,
  getPetLevelUpCost,
  getSpeedupCostSunDrops,
  xpForNextFarmLevel,
} from '../shared/petHelpers';
import {
  buildDefaultQuarryNodes,
  computeDailyMarketBonus,
  COOKED_DISHES,
  CRAFTING_RECIPES,
  DEFAULT_COOKED_DISHES,
  DEFAULT_CRAFTED_DECOR,
  DEFAULT_MATERIALS,
  DEFAULT_UNLOCKED_RECIPES,
  FISH_CATALOG,
  generateMineFloor,
  MATERIAL_META,
  MINE_COLS,
  MINE_ROWS,
  PLACEABLE_META,
  QUARRY_NODE_BLUEPRINTS,
  SMELT_RECIPES,
} from '../shared/worldActivities';
import {
  createDefaultNpcStories,
  NPC_STORY_CHAPTERS,
  RELIC_META,
  StoryChapterDef,
  StoryChoiceDef,
} from '../shared/storyChapters';
import {
  AnimalId,
  CookedDishId,
  CraftItemId,
  CropId,
  EggDropEntry,
  EggType,
  EventType,
  FishId,
  FishingSession,
  HatchHistoryEntry,
  IdleSourcesBreakdown,
  MaterialId,
  MineFloorState,
  NpcId,
  OfflineRewardPreview,
  PetInstance,
  PetRarity,
  PlacedStructure,
  PlayerFarmState,
  Quest,
  RandomEvent,
  RelicId,
  ResourceId,
  SeasonId,
  SmeltJob,
  WeatherType,
  WorldZoneId,
} from '../shared/types';

const playerStore = new Map<string, PlayerFarmState>();
const forageCooldownMap = new Map<string, number>();
const fishingSessions = new Map<string, { playerId: string; session: FishingSession }>();
const mineFloors = new Map<string, MineFloorState>();

const CROP_COORDS = [
  { index: 0, col: 14, row: 8 },
  { index: 1, col: 15, row: 8 },
  { index: 2, col: 16, row: 8 },
  { index: 3, col: 17, row: 8 },
  { index: 4, col: 14, row: 10 },
  { index: 5, col: 15, row: 10 },
  { index: 6, col: 16, row: 10 },
  { index: 7, col: 17, row: 10 },
];

function clamp(num: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, num));
}

function makeUid(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(5).toString('hex')}`;
}

function addFarmXp(state: PlayerFarmState, rawXp: number): void {
  const bonuses = computePetBonuses(state);
  const gained = Math.max(1, Math.round(rawXp * (1 + bonuses.xpBoostPct / 100)));
  state.xp += gained;
  while (state.xp >= xpForNextFarmLevel(state.level)) {
    state.xp -= xpForNextFarmLevel(state.level);
    state.level += 1;
    // Unlock plot 5 at Lv 2, plot 6 at Lv 3, plot 7 at Lv 4, plot 8 at Lv 5
    state.plots.forEach((p) => {
      if (p.index === 4 && state.level >= 2) p.unlocked = true;
      if (p.index === 5 && state.level >= 3) p.unlocked = true;
      if (p.index === 6 && state.level >= 4) p.unlocked = true;
      if (p.index === 7 && state.level >= 5) p.unlocked = true;
    });
    // Unlock barn pen 3 at Lv 2, pen 4 at Lv 3
    state.pens.forEach((pen) => {
      if (pen.index === 2 && state.level >= 2) pen.unlocked = true;
      if (pen.index === 3 && state.level >= 3) pen.unlocked = true;
    });
  }
}

function incrementQuestProgress(
  state: PlayerFarmState,
  category: Quest['category'],
  amount = 1
): void {
  for (const q of state.quests) {
    if (!q.claimed && q.category === category) {
      q.progress = Math.min(q.target, q.progress + amount);
    }
  }
}

function addResource(state: PlayerFarmState, id: ResourceId, amount: number): void {
  state.resources[id] = clamp(
    (state.resources[id] ?? 0) + amount,
    0,
    ECONOMY_LIMITS.MAX_RESOURCE_STACK
  );
}

function addEgg(state: PlayerFarmState, type: EggType, amount: number): number {
  const current = state.eggs[type] ?? 0;
  const next = clamp(current + amount, 0, ECONOMY_LIMITS.MAX_EGG_STACK_PER_TYPE);
  state.eggs[type] = next;
  return next - current;
}

function addCoins(state: PlayerFarmState, amount: number): void {
  state.coins = clamp(state.coins + Math.round(amount), 0, ECONOMY_LIMITS.MAX_COINS);
}

function rollFromEggPool(eggType: EggType): EggDropEntry {
  const cfg = EGG_CONFIGS[eggType];
  const roll = crypto.randomInt(0, 10000);
  let cursor = 0;
  for (const entry of cfg.dropPool) {
    cursor += entry.weightBp;
    if (roll < cursor) {
      return entry;
    }
  }
  return cfg.dropPool[cfg.dropPool.length - 1];
}

function createEventFromTemplate(type: EventType, now: number): RandomEvent {
  const tpl = EVENT_TEMPLATES[type];
  return {
    id: makeUid('evt'),
    type: tpl.type,
    title: tpl.title,
    storyLore: tpl.storyLore,
    aiGenerated: false,
    spawnCondition: tpl.spawnCondition,
    startTimestamp: now,
    endTimestamp: now + tpl.durationSeconds * 1000,
    objectiveLabel: tpl.objectiveLabel,
    targetProgress: tpl.targetProgress,
    currentProgress: 0,
    status: 'active',
    rewards: { ...tpl.rewards },
    rewardClaimed: false,
  };
}

export function refreshEventStatuses(state: PlayerFarmState, now = Date.now()): void {
  for (const ev of state.events) {
    if (ev.rewardClaimed) {
      ev.status = 'completed';
    } else if (now >= ev.endTimestamp && ev.currentProgress < ev.targetProgress) {
      ev.status = 'expired';
    } else if (now < ev.startTimestamp) {
      ev.status = 'upcoming';
    } else if (ev.currentProgress >= ev.targetProgress) {
      ev.status = 'completed';
    } else {
      ev.status = 'active';
    }
  }
}

export function createDemoState(playerId: string, now = Date.now()): PlayerFarmState {
  // Demo starts with 3h 42m of realistic away time so the player can immediately test Offline Rewards!
  const awayMs = (3 * 3600 + 42 * 60) * 1000;
  const awayStart = now - awayMs;

  const starterPet1: PetInstance = {
    uid: 'pet_starter_chick',
    speciesId: 'sprout_chick',
    level: 2,
    evolutionStage: 1,
    xp: 20,
    obtainedAt: awayStart - 86400_000,
    obtainedFrom: 'starter',
  };

  const starterPet2: PetInstance = {
    uid: 'pet_starter_bunny',
    speciesId: 'dew_bunny',
    level: 2,
    evolutionStage: 1,
    xp: 15,
    obtainedAt: awayStart - 43200_000,
    obtainedFrom: 'starter',
  };

  const starterPet3: PetInstance = {
    uid: 'pet_starter_duck',
    speciesId: 'pond_duckling',
    level: 1,
    evolutionStage: 1,
    xp: 0,
    obtainedAt: awayStart - 21600_000,
    obtainedFrom: 'common',
  };

  const event1 = createEventFromTemplate('golden_egg_hunt', now - 15 * 60 * 1000);
  event1.currentProgress = 2;
  const event2 = createEventFromTemplate('meteor_shower', now - 10 * 60 * 1000);
  event2.currentProgress = 1;
  const event3: RandomEvent = {
    ...createEventFromTemplate('golden_chicken', now + 15 * 60 * 1000),
    status: 'upcoming',
    startTimestamp: now + 15 * 60 * 1000,
    endTimestamp: now + 75 * 60 * 1000,
  };

  return {
    playerId,
    farmName: 'Sunny Meadow Homestead',
    level: 2,
    xp: 45,
    coins: 640,
    stamina: 100,
    maxStamina: 100,
    deepestMineFloor: 1,
    currentZone: 'farm',
    resources: {
      sunDrops: 8,
      petTreats: 10,
      evolutionEssence: 3,
      fertilizer: 4,
    },
    seeds: {
      wheat: 8,
      strawberry: 5,
      sun_carrot: 3,
      golden_pumpkin: 0,
      starfruit: 0,
    },
    harvestedCrops: {
      wheat: 4,
      strawberry: 2,
      sun_carrot: 0,
      golden_pumpkin: 0,
      starfruit: 0,
    },
    animalGoods: {
      pastel_hen: 3,
      woolly_sheep: 1,
      spotted_cow: 0,
      honey_alpaca: 0,
    },
    eggs: {
      common: 2,
      uncommon: 1,
      rare: 1,
      epic: 0,
      legendary: 0,
      mythical: 0,
      event: 1,
    },
    fishInventory: {},
    materials: { ...DEFAULT_MATERIALS },
    cookedDishes: { ...DEFAULT_COOKED_DISHES },
    craftedDecor: { ...DEFAULT_CRAFTED_DECOR },
    quarryNodes: buildDefaultQuarryNodes(),
    smeltJobs: [],
    unlockedRecipes: [...DEFAULT_UNLOCKED_RECIPES],
    relics: [],
    dailyMarketBonus: computeDailyMarketBonus(1),
    placedStructures: [
      {
        uid: 'init_lantern_1',
        itemId: 'glow_lantern',
        col: 18,
        row: 4,
        placedAt: awayStart,
      },
      {
        uid: 'init_planter_1',
        itemId: 'flower_planter',
        col: 14,
        row: 4,
        placedAt: awayStart,
      },
    ],
    plots: [
      { index: 0, unlocked: true, cropId: 'wheat', plantedAt: now - 25000, readyAt: now - 5000, watered: true },
      { index: 1, unlocked: true, cropId: 'strawberry', plantedAt: now - 45000, readyAt: now - 5000, watered: true },
      { index: 2, unlocked: true, cropId: 'sun_carrot', plantedAt: now - 15000, readyAt: now + 45000, watered: false },
      { index: 3, unlocked: true, cropId: null, plantedAt: null, readyAt: null, watered: false },
      { index: 4, unlocked: true, cropId: null, plantedAt: null, readyAt: null, watered: false },
      { index: 5, unlocked: false, cropId: null, plantedAt: null, readyAt: null, watered: false },
      { index: 6, unlocked: false, cropId: null, plantedAt: null, readyAt: null, watered: false },
      { index: 7, unlocked: false, cropId: null, plantedAt: null, readyAt: null, watered: false },
    ],
    pens: [
      { index: 0, unlocked: true, animalId: 'pastel_hen', lastCollectedAt: now - 120000, readyCount: 2 },
      { index: 1, unlocked: true, animalId: 'woolly_sheep', lastCollectedAt: now - 90000, readyCount: 1 },
      { index: 2, unlocked: true, animalId: null, lastCollectedAt: null, readyCount: 0 },
      { index: 3, unlocked: false, animalId: null, lastCollectedAt: null, readyCount: 0 },
    ],
    incubators: [
      // Slot 0 is already ready to hatch on first visit!
      {
        slotIndex: 0,
        unlocked: true,
        eggType: 'common',
        startedAt: now - 35000,
        completesAt: now - 5000,
      },
      {
        slotIndex: 1,
        unlocked: true,
        eggType: null,
        startedAt: null,
        completesAt: null,
      },
      {
        slotIndex: 2,
        unlocked: false,
        eggType: null,
        startedAt: null,
        completesAt: null,
      },
      {
        slotIndex: 3,
        unlocked: false,
        eggType: null,
        startedAt: null,
        completesAt: null,
      },
    ],
    pets: [starterPet1, starterPet2, starterPet3],
    equippedPetUids: [starterPet1.uid, starterPet2.uid],
    discoveredSpeciesIds: ['sprout_chick', 'dew_bunny', 'pond_duckling'],
    quests: [
      {
        id: 'q_harvest_1',
        title: 'Morning Harvest',
        description: 'Harvest 4 ripe crops from your farm plots.',
        category: 'farming',
        target: 4,
        progress: 2,
        rewardCoins: 180,
        rewardXp: 45,
        rewardEgg: { type: 'common', count: 1 },
        claimed: false,
      },
      {
        id: 'q_hatch_1',
        title: 'First Shell Cracks',
        description: 'Hatch 1 Mystery Egg inside the Egg Incubator.',
        category: 'eggs',
        target: 1,
        progress: 0,
        rewardCoins: 240,
        rewardXp: 60,
        rewardEgg: { type: 'uncommon', count: 1 },
        claimed: false,
      },
      {
        id: 'q_pet_care',
        title: 'Pampered Companions',
        description: 'Feed or upgrade a pet in your Pet Collection.',
        category: 'pets',
        target: 1,
        progress: 0,
        rewardCoins: 200,
        rewardXp: 50,
        rewardResource: { id: 'evolutionEssence', amount: 2 },
        claimed: false,
      },
      {
        id: 'q_event_star',
        title: 'Valley Explorer',
        description: 'Make progress in any active Random Farm Event.',
        category: 'events',
        target: 3,
        progress: 1,
        rewardCoins: 300,
        rewardXp: 75,
        rewardEgg: { type: 'rare', count: 1 },
        claimed: false,
      },
    ],
    events: [event1, event2, event3],
    offlineCapTier: 0,
    lastLoginAt: awayStart,
    lastServerSyncAt: awayStart,
    lastIdleClaimAt: awayStart,
    totalEggsHatched: 1,
    totalCropsHarvested: 6,
    totalEventsCompleted: 0,
    claimHistory: [
      {
        id: 'hist_welcome',
        claimedAt: awayStart - 86400_000,
        type: 'quest',
        summary: 'Homestead Starter Pack',
        coinsEarned: 250,
        eggsEarned: { common: 1 },
      },
    ],
    hatchHistory: [
      {
        id: 'hatch_starter',
        hatchedAt: awayStart - 21600_000,
        eggType: 'common',
        resultKind: 'pet',
        resultLabel: 'Pond Duckling',
        rarity: 'Rare',
        petSpeciesId: 'pond_duckling',
      },
    ],
    processedActionIds: [],
    worldCalendar: {
      season: 'spring',
      day: 1,
      totalDays: 1,
      minuteOfDay: 540,
      weather: 'sunny',
      tomorrowWeather: 'breeze',
      lastTickAt: now,
    },
    npcRelations: createDefaultNpcRelations(),
    npcStories: createDefaultNpcStories(),
  };
}

function rollWeatherForSeason(season: SeasonId): WeatherType {
  const r = crypto.randomInt(0, 100);
  if (season === 'winter') {
    if (r < 50) return 'snowy';
    if (r < 80) return 'sunny';
    if (r < 90) return 'breeze';
    return 'meteor_night';
  }
  if (season === 'autumn') {
    if (r < 35) return 'breeze';
    if (r < 70) return 'sunny';
    if (r < 94) return 'rainy';
    return 'meteor_night';
  }
  if (season === 'summer') {
    if (r < 50) return 'sunny';
    if (r < 70) return 'breeze';
    if (r < 90) return 'rainy';
    return 'meteor_night';
  }
  // spring
  if (r < 45) return 'sunny';
  if (r < 75) return 'breeze';
  if (r < 95) return 'rainy';
  return 'meteor_night';
}

function applyRainAutoWater(state: PlayerFarmState, now: number): number {
  if (state.worldCalendar.weather !== 'rainy') return 0;
  let count = 0;
  for (const plot of state.plots) {
    if (plot.unlocked && plot.cropId && plot.readyAt && !plot.watered) {
      if (plot.readyAt > now) {
        const rem = plot.readyAt - now;
        plot.readyAt = now + Math.round(rem * 0.75);
      }
      plot.watered = true;
      count += 1;
    }
  }
  return count;
}

function rollToNextDay(state: PlayerFarmState, now: number): { wateredCount: number } {
  let nextDay = state.worldCalendar.day + 1;
  let nextSeason = state.worldCalendar.season;
  if (nextDay > DAYS_PER_SEASON) {
    nextDay = 1;
    const sIdx = SEASON_ORDER.indexOf(nextSeason);
    nextSeason = SEASON_ORDER[(sIdx + 1) % SEASON_ORDER.length];
  }

  const nextTomorrowSeason =
    nextDay >= DAYS_PER_SEASON
      ? SEASON_ORDER[(SEASON_ORDER.indexOf(nextSeason) + 1) % SEASON_ORDER.length]
      : nextSeason;

  state.worldCalendar.season = nextSeason;
  state.worldCalendar.day = nextDay;
  state.worldCalendar.totalDays += 1;
  state.worldCalendar.minuteOfDay = DAY_START_MINUTE;
  state.worldCalendar.weather = state.worldCalendar.tomorrowWeather;
  state.worldCalendar.tomorrowWeather = rollWeatherForSeason(nextTomorrowSeason);
  state.worldCalendar.lastTickAt = now;

  // Reset NPC daily interaction flags & restore daily stamina
  state.stamina = state.maxStamina || 100;
  for (const npcId of ALL_NPC_IDS) {
    const rel = state.npcRelations[npcId];
    if (rel) {
      rel.talkedToday = false;
      rel.giftedToday = false;
    }
  }

  // Refresh daily market bonus & respawn quarry resource nodes on new day
  state.dailyMarketBonus = computeDailyMarketBonus(state.worldCalendar.totalDays);
  state.quarryNodes = buildDefaultQuarryNodes();

  // Placed artisan Cheese Presses generate cozy morning coin yield (capped at 5 presses)
  const cheesePressCount = Math.min(
    5,
    (state.placedStructures || []).filter((s) => s.itemId === 'cheese_press').length
  );
  if (cheesePressCount > 0) {
    addCoins(state, cheesePressCount * 60);
  }

  // Placed Sprinklers auto-water crops within Chebyshev distance <= 2
  let wateredCount = applyRainAutoWater(state, now);
  wateredCount += applySprinklerAutoWater(state, now);
  return { wateredCount };
}

function applySprinklerAutoWater(state: PlayerFarmState, now: number): number {
  const sprinklers = (state.placedStructures || []).filter(
    (s) => s.itemId === 'sprinkler_basic'
  );
  if (sprinklers.length === 0) return 0;
  let count = 0;
  for (const plot of state.plots) {
    if (!plot.unlocked || !plot.cropId || plot.watered || !plot.readyAt) continue;
    const coord = CROP_COORDS.find((c) => c.index === plot.index);
    if (!coord) continue;
    const covered = sprinklers.some(
      (sp) => Math.abs(sp.col - coord.col) <= 2 && Math.abs(sp.row - coord.row) <= 2
    );
    if (covered) {
      if (plot.readyAt > now) {
        const rem = plot.readyAt - now;
        plot.readyAt = now + Math.round(rem * 0.75);
      }
      plot.watered = true;
      count += 1;
    }
  }
  return count;
}

export function advanceWorldClock(state: PlayerFarmState, now = Date.now()): void {
  if (!state.worldCalendar) {
    state.worldCalendar = {
      season: 'spring',
      day: 1,
      totalDays: 1,
      minuteOfDay: 540,
      weather: 'sunny',
      tomorrowWeather: 'breeze',
      lastTickAt: now,
    };
  }
  if (!state.npcRelations) {
    state.npcRelations = createDefaultNpcRelations();
  } else {
    const defaults = createDefaultNpcRelations();
    for (const id of ALL_NPC_IDS) {
      if (!state.npcRelations[id]) {
        state.npcRelations[id] = defaults[id];
      }
    }
  }
  if (!state.npcStories) {
    state.npcStories = createDefaultNpcStories();
  } else {
    const storyDefaults = createDefaultNpcStories();
    for (const id of ALL_NPC_IDS) {
      if (!state.npcStories[id]) {
        state.npcStories[id] = storyDefaults[id];
      }
    }
  }
  if (!state.currentZone) state.currentZone = 'farm';
  if (!state.dailyMarketBonus) {
    state.dailyMarketBonus = computeDailyMarketBonus(state.worldCalendar.totalDays);
  }

  // Respawn quarry nodes whose cooldown expired
  if (Array.isArray(state.quarryNodes)) {
    for (const node of state.quarryNodes) {
      if (node.hp <= 0 && node.respawnsAt && now >= node.respawnsAt) {
        node.hp = node.maxHp;
        node.respawnsAt = null;
      }
    }
  }

  const elapsedSec = clamp((now - (state.worldCalendar.lastTickAt || now)) / 1000, 0, 1200);
  state.worldCalendar.minuteOfDay += elapsedSec * GAME_MINUTES_PER_REAL_SECOND;
  state.worldCalendar.lastTickAt = now;

  if (state.worldCalendar.minuteOfDay >= DAY_END_MINUTE) {
    rollToNextDay(state, now);
  } else {
    applyRainAutoWater(state, now);
  }
}

export function getOrHydratePlayer(
  playerId: string,
  incomingSnapshot?: PlayerFarmState
): PlayerFarmState {
  const now = Date.now();
  const existing = playerStore.get(playerId);
  if (existing) {
    refreshEventStatuses(existing, now);
    advanceWorldClock(existing, now);
    return existing;
  }

  if (incomingSnapshot && incomingSnapshot.playerId === playerId) {
    const demo = createDemoState(playerId, now);
    // Sanitize & clamp client snapshot on server hydration
    const sanitized: PlayerFarmState = {
      ...demo,
      ...incomingSnapshot,
      playerId,
      coins: clamp(Math.floor(incomingSnapshot.coins || 0), 0, ECONOMY_LIMITS.MAX_COINS),
      level: clamp(Math.floor(incomingSnapshot.level || 1), 1, 99),
      offlineCapTier: clamp(Math.floor(incomingSnapshot.offlineCapTier || 0), 0, OFFLINE_CAP_TIERS.length - 1),
      // Prevent tampered future or ancient timestamps (>72h)
      lastIdleClaimAt: clamp(
        incomingSnapshot.lastIdleClaimAt || now,
        now - 72 * 3600 * 1000,
        now
      ),
      lastLoginAt: clamp(
        incomingSnapshot.lastLoginAt || now,
        now - 72 * 3600 * 1000,
        now
      ),
      lastServerSyncAt: now,
      worldCalendar: incomingSnapshot.worldCalendar
        ? {
            season: SEASON_ORDER.includes(incomingSnapshot.worldCalendar.season)
              ? incomingSnapshot.worldCalendar.season
              : 'spring',
            day: clamp(Math.floor(incomingSnapshot.worldCalendar.day || 1), 1, DAYS_PER_SEASON),
            totalDays: Math.max(1, Math.floor(incomingSnapshot.worldCalendar.totalDays || 1)),
            minuteOfDay: clamp(
              Number(incomingSnapshot.worldCalendar.minuteOfDay ?? 540),
              DAY_START_MINUTE,
              DAY_END_MINUTE
            ),
            weather: incomingSnapshot.worldCalendar.weather || 'sunny',
            tomorrowWeather: incomingSnapshot.worldCalendar.tomorrowWeather || 'breeze',
            lastTickAt: clamp(
              Number(incomingSnapshot.worldCalendar.lastTickAt || now),
              now - 72 * 3600 * 1000,
              now
            ),
          }
        : demo.worldCalendar,
      npcRelations: {
        ...createDefaultNpcRelations(),
        ...(incomingSnapshot.npcRelations || {}),
      },
    };
    // Clamp egg stacks & resources
    (Object.keys(sanitized.eggs) as EggType[]).forEach((et) => {
      sanitized.eggs[et] = clamp(
        Math.floor(sanitized.eggs[et] || 0),
        0,
        ECONOMY_LIMITS.MAX_EGG_STACK_PER_TYPE
      );
    });
    (Object.keys(sanitized.resources) as ResourceId[]).forEach((rid) => {
      sanitized.resources[rid] = clamp(
        Math.floor(sanitized.resources[rid] || 0),
        0,
        ECONOMY_LIMITS.MAX_RESOURCE_STACK
      );
    });
    sanitized.pets = (sanitized.pets || []).slice(0, ECONOMY_LIMITS.MAX_PET_ROSTER);
    sanitized.maxStamina = clamp(Math.floor(incomingSnapshot.maxStamina || 100), 100, 200);
    sanitized.stamina = clamp(
      Math.floor(incomingSnapshot.stamina ?? sanitized.maxStamina),
      0,
      sanitized.maxStamina
    );
    sanitized.deepestMineFloor = clamp(Math.floor(incomingSnapshot.deepestMineFloor || 1), 1, 99);
    sanitized.fishInventory = { ...(incomingSnapshot.fishInventory || {}) };
    sanitized.materials = {
      ...DEFAULT_MATERIALS,
      ...(incomingSnapshot.materials || {}),
    };
    (Object.keys(sanitized.materials) as MaterialId[]).forEach((mid) => {
      sanitized.materials[mid] = clamp(Math.floor(sanitized.materials[mid] || 0), 0, 999);
    });
    sanitized.craftedDecor = {
      ...DEFAULT_CRAFTED_DECOR,
      ...(incomingSnapshot.craftedDecor || {}),
    };
    (Object.keys(sanitized.craftedDecor) as CraftItemId[]).forEach((cid) => {
      sanitized.craftedDecor[cid] = clamp(Math.floor(sanitized.craftedDecor[cid] || 0), 0, 200);
    });
    sanitized.placedStructures = Array.isArray(incomingSnapshot.placedStructures)
      ? incomingSnapshot.placedStructures.slice(0, 80)
      : demo.placedStructures;
    sanitized.currentZone = (['farm', 'market_plaza', 'quarry', 'mine_cavern'] as WorldZoneId[]).includes(
      incomingSnapshot.currentZone
    )
      ? incomingSnapshot.currentZone
      : 'farm';
    sanitized.cookedDishes = {
      ...DEFAULT_COOKED_DISHES,
      ...(incomingSnapshot.cookedDishes || {}),
    };
    (Object.keys(sanitized.cookedDishes) as CookedDishId[]).forEach((did) => {
      sanitized.cookedDishes[did] = clamp(Math.floor(sanitized.cookedDishes[did] || 0), 0, 200);
    });
    sanitized.quarryNodes =
      Array.isArray(incomingSnapshot.quarryNodes) && incomingSnapshot.quarryNodes.length > 0
        ? incomingSnapshot.quarryNodes.slice(0, 20)
        : buildDefaultQuarryNodes();
    sanitized.smeltJobs = Array.isArray(incomingSnapshot.smeltJobs)
      ? incomingSnapshot.smeltJobs.slice(0, 6)
      : [];
    sanitized.unlockedRecipes = Array.isArray(incomingSnapshot.unlockedRecipes)
      ? Array.from(new Set([...DEFAULT_UNLOCKED_RECIPES, ...incomingSnapshot.unlockedRecipes])).slice(0, 40)
      : [...DEFAULT_UNLOCKED_RECIPES];
    sanitized.relics = Array.isArray(incomingSnapshot.relics)
      ? incomingSnapshot.relics.slice(0, 12)
      : [];
    sanitized.dailyMarketBonus = incomingSnapshot.dailyMarketBonus?.daySeed
      ? incomingSnapshot.dailyMarketBonus
      : computeDailyMarketBonus(sanitized.worldCalendar.totalDays);
    sanitized.npcStories = {
      ...createDefaultNpcStories(),
      ...(incomingSnapshot.npcStories || {}),
    };
    refreshEventStatuses(sanitized, now);
    advanceWorldClock(sanitized, now);
    playerStore.set(playerId, sanitized);
    return sanitized;
  }

  const demo = createDemoState(playerId, now);
  playerStore.set(playerId, demo);
  return demo;
}

export function computeOfflineRewardPreview(
  state: PlayerFarmState,
  now = Date.now()
): OfflineRewardPreview {
  const capHours = getOfflineCapHours(state.offlineCapTier);
  const capSeconds = capHours * 3600;
  const offlineSeconds = Math.max(0, Math.floor((now - state.lastIdleClaimAt) / 1000));
  const cappedSeconds = Math.min(offlineSeconds, capSeconds);
  const eligible = cappedSeconds >= ECONOMY_LIMITS.MIN_OFFLINE_CLAIM_SECONDS;

  const bonuses = computePetBonuses(state);
  const hoursFactor = cappedSeconds / 3600;

  // 1. Automatic Crop Production
  const unlockedPlots = state.plots.filter((p) => p.unlocked).length;
  const wheatCount = Math.floor(hoursFactor * unlockedPlots * 1.4 * (1 + bonuses.cropSpeedPct / 100));
  const berryCount = Math.floor(hoursFactor * unlockedPlots * 0.7 * (1 + bonuses.cropSpeedPct / 100));
  const cropCoins = Math.round(
    (wheatCount * CROPS.wheat.sellPrice * 0.45 + berryCount * CROPS.strawberry.sellPrice * 0.4) *
      (1 + bonuses.coinBoostPct / 100)
  );

  // 2. Animal Production
  const activeAnimals = state.pens.filter((p) => p.unlocked && p.animalId);
  const goods: Partial<Record<AnimalId, number>> = {};
  let animalCoins = 0;
  for (const pen of activeAnimals) {
    if (!pen.animalId) continue;
    const cfg = ANIMALS[pen.animalId];
    const produced = Math.floor(hoursFactor * 2.1 * (1 + bonuses.animalYieldPct / 100));
    if (produced > 0) {
      goods[pen.animalId] = (goods[pen.animalId] ?? 0) + produced;
      animalCoins += Math.round(produced * cfg.productSellPrice * 0.45);
    }
  }

  // 3. Automatic Resource Generator
  const sunDrops = Math.min(18, Math.floor(hoursFactor * 1.3));
  const petTreats = Math.min(24, Math.floor(hoursFactor * 1.8));
  const fertilizer = Math.min(12, Math.floor(hoursFactor * 0.9));

  // 4. Mystery Egg Garden (deterministic threshold for preview, bonus roll on claim)
  const eggs: Partial<Record<EggType, number>> = {};
  const eggRate = hoursFactor * (0.65 + bonuses.eggLuckPct / 150);
  if (eggRate >= 0.6) {
    eggs.common = Math.min(4, Math.floor(eggRate));
  }
  if (hoursFactor >= 2.5 && (eggRate >= 1.8 || bonuses.eggLuckPct >= 10)) {
    eggs.uncommon = 1;
  }
  if (hoursFactor >= 6) {
    eggs.rare = 1;
  }

  // 5. Pet Item Discovery
  const equippedCount = state.equippedPetUids.length;
  const discoveryCoins = Math.round(
    equippedCount * hoursFactor * 24 * (1 + bonuses.itemLuckPct / 100)
  );
  const evolutionEssence =
    equippedCount > 0 && hoursFactor >= 2
      ? Math.min(4, Math.floor((hoursFactor * (1 + bonuses.itemLuckPct / 120)) / 2))
      : 0;
  const discoveryTreats = Math.floor(equippedCount * hoursFactor * 0.8);

  // Enforce Anti-Inflation Economy Cap
  const maxIdleCoins = Math.round(
    ECONOMY_LIMITS.MAX_IDLE_COINS_PER_HOUR_BASE *
      (1 + state.level * 0.22) *
      hoursFactor
  );
  const rawTotalCoins = cropCoins + animalCoins + discoveryCoins;
  const totalCoins = Math.min(rawTotalCoins, maxIdleCoins);
  const totalXp = Math.round(hoursFactor * 28 * (1 + bonuses.xpBoostPct / 100));

  const breakdown: IdleSourcesBreakdown = {
    cropProduction: {
      coins: Math.min(cropCoins, totalCoins),
      items: {
        ...(wheatCount > 0 ? { wheat: wheatCount } : {}),
        ...(berryCount > 0 ? { strawberry: berryCount } : {}),
      },
      summary: `${unlockedPlots} active beds tending automatic harvests`,
    },
    animalProduction: {
      coins: animalCoins,
      goods,
      summary:
        activeAnimals.length > 0
          ? `${activeAnimals.length} barn companions producing artisan goods`
          : 'Adopt animals in the Barn to boost idle goods',
    },
    resourceGenerator: {
      sunDrops,
      petTreats,
      fertilizer,
      summary: 'Solar dew collectors & compost bins running quietly',
    },
    mysteryEggGarden: {
      eggs,
      summary: 'Mossy garden nests attracting wandering mystery eggs',
    },
    petItemDiscovery: {
      coins: discoveryCoins,
      evolutionEssence,
      petTreats: discoveryTreats,
      summary:
        equippedCount > 0
          ? `${equippedCount} equipped companion${equippedCount > 1 ? 's' : ''} foraging the meadow`
          : 'Equip pets to unlock bonus foraging discoveries',
    },
  };

  return {
    eligible,
    offlineSeconds,
    cappedSeconds,
    capHours,
    wasCapped: offlineSeconds > capSeconds,
    lastLoginAt: state.lastIdleClaimAt,
    serverNow: now,
    totalCoins,
    totalXp,
    breakdown,
  };
}

function markActionId(state: PlayerFarmState, actionId?: string): boolean {
  if (!actionId) return true;
  if (state.processedActionIds.includes(actionId)) {
    return false;
  }
  state.processedActionIds.push(actionId);
  if (state.processedActionIds.length > 250) {
    state.processedActionIds = state.processedActionIds.slice(-250);
  }
  return true;
}

export function claimOfflineRewards(
  state: PlayerFarmState,
  actionId?: string
): { state: PlayerFarmState; claimed: OfflineRewardPreview; bonusRareEgg?: EggType } {
  if (!markActionId(state, actionId)) {
    throw new Error('DUPLICATE_ACTION');
  }
  const now = Date.now();
  const preview = computeOfflineRewardPreview(state, now);
  if (!preview.eligible) {
    throw new Error('NO_OFFLINE_REWARDS_READY');
  }

  addCoins(state, preview.totalCoins);
  addFarmXp(state, preview.totalXp);

  // Add crops
  const cropItems = preview.breakdown.cropProduction.items;
  (Object.keys(cropItems) as CropId[]).forEach((cid) => {
    const qty = cropItems[cid] ?? 0;
    state.harvestedCrops[cid] = clamp(
      (state.harvestedCrops[cid] ?? 0) + qty,
      0,
      ECONOMY_LIMITS.MAX_CROP_STACK
    );
  });

  // Add animal goods
  const goods = preview.breakdown.animalProduction.goods;
  (Object.keys(goods) as AnimalId[]).forEach((aid) => {
    const qty = goods[aid] ?? 0;
    state.animalGoods[aid] = clamp(
      (state.animalGoods[aid] ?? 0) + qty,
      0,
      ECONOMY_LIMITS.MAX_CROP_STACK
    );
  });

  // Add resources
  addResource(state, 'sunDrops', preview.breakdown.resourceGenerator.sunDrops);
  addResource(
    state,
    'petTreats',
    preview.breakdown.resourceGenerator.petTreats +
      preview.breakdown.petItemDiscovery.petTreats
  );
  addResource(state, 'fertilizer', preview.breakdown.resourceGenerator.fertilizer);
  addResource(
    state,
    'evolutionEssence',
    preview.breakdown.petItemDiscovery.evolutionEssence
  );

  // Add eggs + server-authoritative lucky bonus roll if away >= 1h
  const earnedEggs: Partial<Record<EggType, number>> = {};
  (Object.keys(preview.breakdown.mysteryEggGarden.eggs) as EggType[]).forEach((et) => {
    const qty = preview.breakdown.mysteryEggGarden.eggs[et] ?? 0;
    const added = addEgg(state, et, qty);
    if (added > 0) earnedEggs[et] = added;
  });

  let bonusRareEgg: EggType | undefined;
  const bonuses = computePetBonuses(state);
  if (preview.cappedSeconds >= 3600) {
    const chanceBp = Math.min(2800, 600 + Math.round(bonuses.eggLuckPct * 18));
    if (crypto.randomInt(0, 10000) < chanceBp) {
      bonusRareEgg = 'rare';
      const added = addEgg(state, 'rare', 1);
      if (added > 0) earnedEggs.rare = (earnedEggs.rare ?? 0) + added;
    }
  }

  state.lastIdleClaimAt = now;
  state.lastLoginAt = now;
  state.lastServerSyncAt = now;

  state.claimHistory.unshift({
    id: makeUid('claim'),
    claimedAt: now,
    type: 'offline_idle',
    summary: `Offline Harvest (${Math.round(preview.cappedSeconds / 60)} min)`,
    coinsEarned: preview.totalCoins,
    eggsEarned: Object.keys(earnedEggs).length > 0 ? earnedEggs : undefined,
  });
  state.claimHistory = state.claimHistory.slice(0, 40);

  return { state, claimed: preview, bonusRareEgg };
}

export function startEggIncubation(
  state: PlayerFarmState,
  eggType: EggType,
  slotIndex: number,
  actionId?: string
): PlayerFarmState {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const slot = state.incubators.find((s) => s.slotIndex === slotIndex);
  if (!slot || !slot.unlocked) throw new Error('INCUBATOR_SLOT_LOCKED');
  if (slot.eggType !== null) throw new Error('INCUBATOR_SLOT_BUSY');
  if ((state.eggs[eggType] ?? 0) < 1) throw new Error('INSUFFICIENT_EGGS');

  const now = Date.now();
  const cfg = EGG_CONFIGS[eggType];
  state.eggs[eggType] -= 1;
  slot.eggType = eggType;
  slot.startedAt = now;
  slot.completesAt = now + cfg.incubationSeconds * 1000;
  state.lastServerSyncAt = now;
  return state;
}

export function speedupIncubation(
  state: PlayerFarmState,
  slotIndex: number,
  paymentMode: 'sunDrops' | 'coins',
  actionId?: string
): PlayerFarmState {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const slot = state.incubators.find((s) => s.slotIndex === slotIndex);
  if (!slot || !slot.eggType || !slot.completesAt) throw new Error('NO_ACTIVE_EGG');

  const now = Date.now();
  const remainingSec = Math.max(0, Math.ceil((slot.completesAt - now) / 1000));
  if (remainingSec <= 0) return state;

  const dropsNeeded = getSpeedupCostSunDrops(remainingSec);
  if (paymentMode === 'sunDrops') {
    if (state.resources.sunDrops < dropsNeeded) throw new Error('INSUFFICIENT_SUN_DROPS');
    state.resources.sunDrops -= dropsNeeded;
  } else {
    const coinCost = dropsNeeded * 50;
    if (state.coins < coinCost) throw new Error('INSUFFICIENT_COINS');
    state.coins -= coinCost;
  }

  slot.completesAt = now;
  state.lastServerSyncAt = now;
  return state;
}

export interface HatchResult {
  eggType: EggType;
  entry: EggDropEntry;
  newPet?: PetInstance;
  isNewSpecies: boolean;
  historyEntry: HatchHistoryEntry;
}

export function hatchIncubatorEgg(
  state: PlayerFarmState,
  slotIndex: number,
  actionId?: string
): { state: PlayerFarmState; hatch: HatchResult } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const slot = state.incubators.find((s) => s.slotIndex === slotIndex);
  if (!slot || !slot.eggType || !slot.completesAt) throw new Error('NO_EGG_IN_SLOT');

  const now = Date.now();
  if (now < slot.completesAt) {
    throw new Error('EGG_STILL_INCUBATING');
  }

  const eggType = slot.eggType;
  const entry = rollFromEggPool(eggType);

  let newPet: PetInstance | undefined;
  let isNewSpecies = false;

  if (entry.kind === 'pet' && entry.speciesId) {
    if (state.pets.length >= ECONOMY_LIMITS.MAX_PET_ROSTER) {
      throw new Error('PET_ROSTER_FULL');
    }
    newPet = {
      uid: makeUid('pet'),
      speciesId: entry.speciesId,
      level: 1,
      evolutionStage: 1,
      xp: 0,
      obtainedAt: now,
      obtainedFrom: eggType,
    };
    state.pets.push(newPet);
    if (!state.discoveredSpeciesIds.includes(entry.speciesId)) {
      state.discoveredSpeciesIds.push(entry.speciesId);
      isNewSpecies = true;
    }
  } else if (entry.kind === 'item' && entry.itemId) {
    const qty = entry.itemAmount ?? 1;
    if (entry.itemId === 'coins') {
      addCoins(state, qty);
    } else if (entry.itemId !== 'rare_seed') {
      addResource(state, entry.itemId, qty);
    }
  }

  // Clear slot
  slot.eggType = null;
  slot.startedAt = null;
  slot.completesAt = null;

  state.totalEggsHatched += 1;
  addFarmXp(state, 35);
  incrementQuestProgress(state, 'eggs', 1);

  const historyEntry: HatchHistoryEntry = {
    id: makeUid('hatch'),
    hatchedAt: now,
    eggType,
    resultKind: entry.kind,
    resultLabel: entry.label,
    rarity: entry.rarity,
    petSpeciesId: entry.speciesId,
  };
  state.hatchHistory.unshift(historyEntry);
  state.hatchHistory = state.hatchHistory.slice(0, 50);
  state.lastServerSyncAt = now;

  return {
    state,
    hatch: {
      eggType,
      entry,
      newPet,
      isNewSpecies,
      historyEntry,
    },
  };
}

export function equipOrUnequipPet(
  state: PlayerFarmState,
  petUid: string,
  equip: boolean
): PlayerFarmState {
  const pet = state.pets.find((p) => p.uid === petUid);
  if (!pet) throw new Error('PET_NOT_FOUND');

  if (equip) {
    if (state.equippedPetUids.includes(petUid)) return state;
    if (state.equippedPetUids.length >= ECONOMY_LIMITS.MAX_EQUIPPED_PETS) {
      throw new Error('EQUIP_SLOTS_FULL');
    }
    state.equippedPetUids.push(petUid);
  } else {
    state.equippedPetUids = state.equippedPetUids.filter((id) => id !== petUid);
  }
  state.lastServerSyncAt = Date.now();
  return state;
}

export function upgradePetLevel(
  state: PlayerFarmState,
  petUid: string,
  actionId?: string
): PlayerFarmState {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const pet = state.pets.find((p) => p.uid === petUid);
  if (!pet) throw new Error('PET_NOT_FOUND');
  if (pet.level >= 15) throw new Error('PET_MAX_LEVEL');

  const cost = getPetLevelUpCost(pet.level);
  if (state.resources.petTreats < cost.treats) throw new Error('INSUFFICIENT_TREATS');
  if (state.coins < cost.coins) throw new Error('INSUFFICIENT_COINS');

  state.resources.petTreats -= cost.treats;
  state.coins -= cost.coins;
  pet.level += 1;
  incrementQuestProgress(state, 'pets', 1);
  addFarmXp(state, 15);
  state.lastServerSyncAt = Date.now();
  return state;
}

export function evolvePet(
  state: PlayerFarmState,
  petUid: string,
  actionId?: string
): PlayerFarmState {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const pet = state.pets.find((p) => p.uid === petUid);
  if (!pet) throw new Error('PET_NOT_FOUND');
  if (pet.evolutionStage >= 3) throw new Error('PET_MAX_EVOLUTION');

  const species = PET_SPECIES[pet.speciesId];
  const nextStage =
    pet.evolutionStage === 1
      ? species.evolutions[1]
      : pet.evolutionStage === 2
        ? species.evolutions[2]
        : null;
  if (!nextStage) throw new Error('PET_MAX_EVOLUTION');
  if (pet.level < nextStage.minLevel) throw new Error('PET_LEVEL_TOO_LOW');
  if (state.resources.evolutionEssence < nextStage.essenceCost) {
    throw new Error('INSUFFICIENT_ESSENCE');
  }
  if (state.coins < nextStage.coinCost) throw new Error('INSUFFICIENT_COINS');

  state.resources.evolutionEssence -= nextStage.essenceCost;
  state.coins -= nextStage.coinCost;
  pet.evolutionStage = nextStage.stage;
  incrementQuestProgress(state, 'pets', 1);
  addFarmXp(state, 60);
  state.lastServerSyncAt = Date.now();
  return state;
}

export function fusePets(
  state: PlayerFarmState,
  petUids: string[],
  actionId?: string
): { state: PlayerFarmState; forgedPet: PetInstance; isNewSpecies: boolean } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const uniqueUids = Array.from(new Set(petUids));
  if (uniqueUids.length !== ECONOMY_LIMITS.FUSION_COST_PETS) {
    throw new Error('INVALID_FUSION_COUNT');
  }

  const selected = uniqueUids
    .map((uid) => state.pets.find((p) => p.uid === uid))
    .filter((p): p is PetInstance => Boolean(p));

  if (selected.length !== ECONOMY_LIMITS.FUSION_COST_PETS) {
    throw new Error('PET_NOT_FOUND');
  }

  const rarities = selected.map((p) => PET_SPECIES[p.speciesId]?.rarity);
  const baseRarity = rarities[0];
  if (!baseRarity || !rarities.every((r) => r === baseRarity)) {
    throw new Error('FUSION_RARITY_MISMATCH');
  }

  const rarityIdx = RARITY_ORDER.indexOf(baseRarity);
  if (rarityIdx < 0 || rarityIdx >= RARITY_ORDER.length - 1) {
    throw new Error('CANNOT_FUSE_MYTHICAL');
  }

  const fusionCoinCost = 120 * (rarityIdx + 1);
  if (state.coins < fusionCoinCost) throw new Error('INSUFFICIENT_COINS');

  const targetRarity: PetRarity = RARITY_ORDER[rarityIdx + 1];
  const candidateSpecies = Object.values(PET_SPECIES).filter(
    (s) => s.rarity === targetRarity
  );
  const chosenSpecies =
    candidateSpecies[crypto.randomInt(0, candidateSpecies.length)];

  // Remove sacrificed pets & unequip if equipped
  state.coins -= fusionCoinCost;
  state.pets = state.pets.filter((p) => !uniqueUids.includes(p.uid));
  state.equippedPetUids = state.equippedPetUids.filter(
    (uid) => !uniqueUids.includes(uid)
  );

  const now = Date.now();
  const forgedPet: PetInstance = {
    uid: makeUid('pet'),
    speciesId: chosenSpecies.id,
    level: 1,
    evolutionStage: 1,
    xp: 0,
    obtainedAt: now,
    obtainedFrom: 'fusion',
  };
  state.pets.push(forgedPet);

  let isNewSpecies = false;
  if (!state.discoveredSpeciesIds.includes(chosenSpecies.id)) {
    state.discoveredSpeciesIds.push(chosenSpecies.id);
    isNewSpecies = true;
  }

  addFarmXp(state, 50);
  incrementQuestProgress(state, 'pets', 1);
  state.lastServerSyncAt = now;
  return { state, forgedPet, isNewSpecies };
}

export function performFarmAction(
  state: PlayerFarmState,
  payload: {
    action:
      | 'plant'
      | 'water'
      | 'water_all'
      | 'fertilize'
      | 'harvest'
      | 'collect_animal'
      | 'buy_animal'
      | 'sell_all_goods'
      | 'forage_spot';
    plotIndex?: number;
    penIndex?: number;
    cropId?: CropId;
    animalId?: AnimalId;
    spotId?: string;
    actionId?: string;
  }
): PlayerFarmState {
  if (!markActionId(state, payload.actionId)) throw new Error('DUPLICATE_ACTION');
  const now = Date.now();
  advanceWorldClock(state, now);
  const bonuses = computePetBonuses(state);

  if (payload.action === 'plant') {
    const plot = state.plots.find((p) => p.index === payload.plotIndex);
    const cropId = payload.cropId;
    if (!plot || !plot.unlocked || !cropId) throw new Error('INVALID_PLOT');
    if (plot.cropId !== null) throw new Error('PLOT_OCCUPIED');
    if ((state.seeds[cropId] ?? 0) < 1) throw new Error('NO_SEEDS');
    state.seeds[cropId] -= 1;
    const growSec = getCropGrowSecondsWithBonuses(cropId, bonuses, state.worldCalendar.season);
    const isRainy = state.worldCalendar.weather === 'rainy';
    const finalGrowMs = isRainy ? Math.round(growSec * 0.75 * 1000) : growSec * 1000;
    plot.cropId = cropId;
    plot.plantedAt = now;
    plot.readyAt = now + finalGrowMs;
    plot.watered = isRainy;
  } else if (payload.action === 'water') {
    const plot = state.plots.find((p) => p.index === payload.plotIndex);
    if (!plot || !plot.cropId || !plot.readyAt) throw new Error('EMPTY_PLOT');
    if (!plot.watered && plot.readyAt > now) {
      const rem = plot.readyAt - now;
      plot.readyAt = now + Math.round(rem * 0.75);
      plot.watered = true;
    }
  } else if (payload.action === 'fertilize') {
    const plot = state.plots.find((p) => p.index === payload.plotIndex);
    if (!plot || !plot.cropId || !plot.readyAt) throw new Error('EMPTY_PLOT');
    if (state.resources.fertilizer < 1) throw new Error('NO_FERTILIZER');
    state.resources.fertilizer -= 1;
    plot.readyAt = now;
  } else if (payload.action === 'harvest') {
    const plot = state.plots.find((p) => p.index === payload.plotIndex);
    if (!plot || !plot.cropId || !plot.readyAt) throw new Error('EMPTY_PLOT');
    if (now < plot.readyAt) throw new Error('CROP_NOT_READY');
    const crop = CROPS[plot.cropId];
    state.harvestedCrops[crop.id] = clamp(
      (state.harvestedCrops[crop.id] ?? 0) + 1,
      0,
      ECONOMY_LIMITS.MAX_CROP_STACK
    );
    plot.cropId = null;
    plot.plantedAt = null;
    plot.readyAt = null;
    plot.watered = false;
    state.totalCropsHarvested += 1;
    addFarmXp(state, crop.xpReward);
    incrementQuestProgress(state, 'farming', 1);

    // Small server-side chance to find a Common Egg when harvesting!
    const eggRollBp = 700 + Math.round(bonuses.eggLuckPct * 15);
    if (crypto.randomInt(0, 10000) < eggRollBp) {
      addEgg(state, 'common', 1);
    }
  } else if (payload.action === 'buy_animal') {
    const pen = state.pens.find((p) => p.index === payload.penIndex);
    const animalId = payload.animalId;
    if (!pen || !pen.unlocked || !animalId) throw new Error('INVALID_PEN');
    if (pen.animalId) throw new Error('PEN_OCCUPIED');
    const cfg = ANIMALS[animalId];
    if (state.level < cfg.unlockLevel) throw new Error('LEVEL_TOO_LOW');
    if (state.coins < cfg.buyCost) throw new Error('INSUFFICIENT_COINS');
    state.coins -= cfg.buyCost;
    pen.animalId = animalId;
    pen.lastCollectedAt = now;
    pen.readyCount = 1;
  } else if (payload.action === 'collect_animal') {
    const pen = state.pens.find((p) => p.index === payload.penIndex);
    if (!pen || !pen.unlocked || !pen.animalId) throw new Error('EMPTY_PEN');
    const cfg = ANIMALS[pen.animalId];
    const elapsedSec = pen.lastCollectedAt
      ? Math.floor((now - pen.lastCollectedAt) / 1000)
      : cfg.cycleSeconds;
    const cycles = Math.min(5, pen.readyCount + Math.floor(elapsedSec / cfg.cycleSeconds));
    if (cycles < 1) throw new Error('ANIMAL_NOT_READY');
    const yieldBonus = crypto.randomInt(0, 100) < bonuses.animalYieldPct ? 1 : 0;
    const totalQty = cycles + yieldBonus;
    state.animalGoods[pen.animalId] = clamp(
      (state.animalGoods[pen.animalId] ?? 0) + totalQty,
      0,
      ECONOMY_LIMITS.MAX_CROP_STACK
    );
    pen.readyCount = 0;
    pen.lastCollectedAt = now;
    addFarmXp(state, cfg.xpReward * cycles);
  } else if (payload.action === 'sell_all_goods') {
    let earned = 0;
    (Object.keys(state.harvestedCrops) as CropId[]).forEach((cid) => {
      const qty = state.harvestedCrops[cid] ?? 0;
      if (qty > 0) {
        earned += qty * CROPS[cid].sellPrice;
        state.harvestedCrops[cid] = 0;
      }
    });
    (Object.keys(state.animalGoods) as AnimalId[]).forEach((aid) => {
      const qty = state.animalGoods[aid] ?? 0;
      if (qty > 0) {
        earned += qty * ANIMALS[aid].productSellPrice;
        state.animalGoods[aid] = 0;
      }
    });
    if (earned === 0) throw new Error('NOTHING_TO_SELL');
    const boosted = Math.round(earned * (1 + bonuses.coinBoostPct / 100));
    addCoins(state, boosted);
    state.claimHistory.unshift({
      id: makeUid('sale'),
      claimedAt: now,
      type: 'shop_sell',
      summary: `Market Stall Sale (+${bonuses.coinBoostPct}% Pet Bonus)`,
      coinsEarned: boosted,
    });
    state.claimHistory = state.claimHistory.slice(0, 40);
  } else if (payload.action === 'water_all') {
    let wateredCount = 0;
    for (const plot of state.plots) {
      if (plot.unlocked && plot.cropId && plot.readyAt && !plot.watered && plot.readyAt > now) {
        const rem = plot.readyAt - now;
        plot.readyAt = now + Math.round(rem * 0.75);
        plot.watered = true;
        wateredCount += 1;
      }
    }
    if (wateredCount === 0) throw new Error('NO_UNWATERED_CROPS');
    addFarmXp(state, wateredCount * 4);
  } else if (payload.action === 'forage_spot') {
    const validSpots = ['fishing_pier', 'wishing_fountain', 'orchard', 'watermill'];
    const spotId = validSpots.includes(String(payload.spotId))
      ? String(payload.spotId)
      : 'fishing_pier';
    const cdKey = `${state.playerId}:${spotId}`;
    const readyAt = forageCooldownMap.get(cdKey) ?? 0;
    if (now < readyAt) {
      const waitSec = Math.ceil((readyAt - now) / 1000);
      throw new Error(`COOLDOWN_${waitSec}S`);
    }
    forageCooldownMap.set(cdKey, now + 30_000);

    if (spotId === 'fishing_pier') {
      const coinCatch = 25 + crypto.randomInt(0, 31);
      addCoins(state, coinCatch);
      addResource(state, 'sunDrops', 1);
      addFarmXp(state, 18);
      if (crypto.randomInt(0, 100) < 12 + Math.round(bonuses.eggLuckPct * 0.4)) {
        addEgg(state, 'common', 1);
      }
    } else if (spotId === 'wishing_fountain') {
      addResource(state, 'sunDrops', 2);
      addCoins(state, 15 + crypto.randomInt(0, 20));
      addFarmXp(state, 16);
    } else if (spotId === 'orchard') {
      addResource(state, 'petTreats', 2);
      addResource(state, 'fertilizer', 1);
      addFarmXp(state, 15);
    } else {
      addResource(state, 'fertilizer', 2);
      addCoins(state, 20);
      addFarmXp(state, 16);
    }
  }

  state.lastServerSyncAt = now;
  return state;
}

export function performShopPurchase(
  state: PlayerFarmState,
  payload: {
    category: 'seed' | 'egg' | 'resource' | 'incubator_slot' | 'offline_cap';
    itemId: string;
    quantity?: number;
    actionId?: string;
  }
): PlayerFarmState {
  if (!markActionId(state, payload.actionId)) throw new Error('DUPLICATE_ACTION');
  const qty = clamp(Math.floor(payload.quantity ?? 1), 1, 25);

  if (payload.category === 'seed') {
    const crop = CROPS[payload.itemId as CropId];
    if (!crop) throw new Error('INVALID_ITEM');
    if (state.level < crop.unlockLevel) throw new Error('LEVEL_TOO_LOW');
    const totalCost = crop.seedCost * qty;
    if (state.coins < totalCost) throw new Error('INSUFFICIENT_COINS');
    state.coins -= totalCost;
    state.seeds[crop.id] = clamp(
      (state.seeds[crop.id] ?? 0) + qty,
      0,
      ECONOMY_LIMITS.MAX_CROP_STACK
    );
  } else if (payload.category === 'egg') {
    const egg = EGG_CONFIGS[payload.itemId as EggType];
    if (!egg || egg.shopPrice === null) throw new Error('EGG_NOT_IN_SHOP');
    if (state.level < egg.unlockLevel) throw new Error('LEVEL_TOO_LOW');
    const totalCost = egg.shopPrice * qty;
    if (state.coins < totalCost) throw new Error('INSUFFICIENT_COINS');
    if (
      (state.eggs[egg.type] ?? 0) + qty >
      ECONOMY_LIMITS.MAX_EGG_STACK_PER_TYPE
    ) {
      throw new Error('EGG_STORAGE_FULL');
    }
    state.coins -= totalCost;
    addEgg(state, egg.type, qty);
  } else if (payload.category === 'resource') {
    const rid = payload.itemId as ResourceId;
    const priceMap: Record<ResourceId, number> = {
      sunDrops: 45,
      petTreats: 35,
      evolutionEssence: 180,
      fertilizer: 25,
    };
    const unit = priceMap[rid];
    if (!unit) throw new Error('INVALID_RESOURCE');
    const totalCost = unit * qty;
    if (state.coins < totalCost) throw new Error('INSUFFICIENT_COINS');
    if ((state.resources[rid] ?? 0) + qty > ECONOMY_LIMITS.MAX_RESOURCE_STACK) {
      throw new Error('RESOURCE_STORAGE_FULL');
    }
    state.coins -= totalCost;
    addResource(state, rid, qty);
  } else if (payload.category === 'incubator_slot') {
    const idx = Number(payload.itemId);
    const slot = state.incubators.find((s) => s.slotIndex === idx);
    const cost = INCUBATOR_SLOT_COSTS[idx];
    if (!slot || slot.unlocked || cost === undefined) {
      throw new Error('INVALID_SLOT_UPGRADE');
    }
    if (state.coins < cost) throw new Error('INSUFFICIENT_COINS');
    state.coins -= cost;
    slot.unlocked = true;
  } else if (payload.category === 'offline_cap') {
    const nextTier = getNextOfflineUpgrade(state.offlineCapTier);
    if (!nextTier) throw new Error('MAX_OFFLINE_TIER');
    if (state.coins < nextTier.upgradeCost) throw new Error('INSUFFICIENT_COINS');
    state.coins -= nextTier.upgradeCost;
    state.offlineCapTier = nextTier.tier;
  }

  state.lastServerSyncAt = Date.now();
  return state;
}

export function claimQuestReward(
  state: PlayerFarmState,
  questId: string,
  actionId?: string
): PlayerFarmState {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const quest = state.quests.find((q) => q.id === questId);
  if (!quest) throw new Error('QUEST_NOT_FOUND');
  if (quest.claimed) throw new Error('ALREADY_CLAIMED');
  if (quest.progress < quest.target) throw new Error('QUEST_INCOMPLETE');

  quest.claimed = true;
  addCoins(state, quest.rewardCoins);
  addFarmXp(state, quest.rewardXp);
  if (quest.rewardEgg) {
    addEgg(state, quest.rewardEgg.type, quest.rewardEgg.count);
  }
  if (quest.rewardResource) {
    addResource(state, quest.rewardResource.id, quest.rewardResource.amount);
  }

  const now = Date.now();
  state.claimHistory.unshift({
    id: makeUid('qclaim'),
    claimedAt: now,
    type: 'quest',
    summary: `Quest: ${quest.title}`,
    coinsEarned: quest.rewardCoins,
    eggsEarned: quest.rewardEgg
      ? { [quest.rewardEgg.type]: quest.rewardEgg.count }
      : undefined,
  });
  state.claimHistory = state.claimHistory.slice(0, 40);
  state.lastServerSyncAt = now;
  return state;
}

export function advanceOrClaimEvent(
  state: PlayerFarmState,
  eventId: string,
  action: 'progress' | 'claim' | 'spawn_new',
  actionId?: string
): PlayerFarmState {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const now = Date.now();
  refreshEventStatuses(state, now);

  if (action === 'spawn_new') {
    const activeCount = state.events.filter(
      (e) => e.status === 'active' || e.status === 'upcoming'
    ).length;
    if (activeCount >= 4) throw new Error('MAX_ACTIVE_EVENTS');
    const allTypes = Object.keys(EVENT_TEMPLATES) as EventType[];
    const existingTypes = new Set(
      state.events.filter((e) => e.status === 'active').map((e) => e.type)
    );
    const available = allTypes.filter((t) => !existingTypes.has(t));
    const pool = available.length > 0 ? available : allTypes;
    const chosen = pool[crypto.randomInt(0, pool.length)];
    state.events.unshift(createEventFromTemplate(chosen, now));
    state.events = state.events.slice(0, 10);
    state.lastServerSyncAt = now;
    return state;
  }

  const ev = state.events.find((e) => e.id === eventId);
  if (!ev) throw new Error('EVENT_NOT_FOUND');

  if (action === 'progress') {
    if (ev.status !== 'active') throw new Error('EVENT_NOT_ACTIVE');
    ev.currentProgress = Math.min(ev.targetProgress, ev.currentProgress + 1);
    incrementQuestProgress(state, 'events', 1);
    if (ev.currentProgress >= ev.targetProgress) {
      ev.status = 'completed';
    }
  } else if (action === 'claim') {
    if (ev.rewardClaimed) throw new Error('ALREADY_CLAIMED');
    if (ev.currentProgress < ev.targetProgress) throw new Error('EVENT_INCOMPLETE');
    ev.rewardClaimed = true;
    ev.status = 'completed';
    addCoins(state, ev.rewards.coins);
    addResource(state, 'sunDrops', ev.rewards.sunDrops);
    addResource(state, 'petTreats', ev.rewards.petTreats);
    if (ev.rewards.eggType && ev.rewards.eggCount) {
      addEgg(state, ev.rewards.eggType, ev.rewards.eggCount);
    }
    addFarmXp(state, 80);
    state.totalEventsCompleted += 1;

    state.claimHistory.unshift({
      id: makeUid('evclaim'),
      claimedAt: now,
      type: 'event',
      summary: `Event: ${ev.title}`,
      coinsEarned: ev.rewards.coins,
      eggsEarned:
        ev.rewards.eggType && ev.rewards.eggCount
          ? { [ev.rewards.eggType]: ev.rewards.eggCount }
          : undefined,
    });
    state.claimHistory = state.claimHistory.slice(0, 40);
  }

  state.lastServerSyncAt = now;
  return state;
}

export function simulateAwayTimeForDemo(
  state: PlayerFarmState,
  hoursToAdd: number
): PlayerFarmState {
  const safeHours = clamp(hoursToAdd, 0.5, 8);
  const now = Date.now();
  const capMs = getOfflineCapHours(state.offlineCapTier) * 3600 * 1000;
  const shifted = state.lastIdleClaimAt - safeHours * 3600 * 1000;
  state.lastIdleClaimAt = Math.max(now - capMs, shifted);
  state.lastLoginAt = state.lastIdleClaimAt;
  state.lastServerSyncAt = now;
  return state;
}

function grantNpcMilestones(
  state: PlayerFarmState,
  npcId: NpcId,
  now: number
): NpcMilestoneReward[] {
  const npc = NPC_DEFINITIONS[npcId];
  const rel = state.npcRelations[npcId];
  const hearts = getNpcHearts(rel.points);
  const newlyUnlocked: NpcMilestoneReward[] = [];

  for (const ms of npc.milestones) {
    if (hearts >= ms.hearts && !rel.claimedMilestones.includes(ms.hearts)) {
      rel.claimedMilestones.push(ms.hearts);
      addCoins(state, ms.coins);
      if (ms.sunDrops) addResource(state, 'sunDrops', ms.sunDrops);
      if (ms.petTreats) addResource(state, 'petTreats', ms.petTreats);
      if (ms.evolutionEssence) addResource(state, 'evolutionEssence', ms.evolutionEssence);
      if (ms.eggType && ms.eggCount) addEgg(state, ms.eggType, ms.eggCount);
      addFarmXp(state, 50);

      state.claimHistory.unshift({
        id: makeUid('npcms'),
        claimedAt: now,
        type: 'quest',
        summary: `${npc.name} (${ms.hearts}♥): ${ms.title}`,
        coinsEarned: ms.coins,
        eggsEarned: ms.eggType && ms.eggCount ? { [ms.eggType]: ms.eggCount } : undefined,
      });
      state.claimHistory = state.claimHistory.slice(0, 40);
      newlyUnlocked.push(ms);
    }
  }
  return newlyUnlocked;
}

export function sleepToNextDay(
  state: PlayerFarmState,
  actionId?: string
): { state: PlayerFarmState; wateredCount: number } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const now = Date.now();
  advanceWorldClock(state, now);
  const { wateredCount } = rollToNextDay(state, now);
  state.lastServerSyncAt = now;
  return { state, wateredCount };
}

export function interactWithNpc(
  state: PlayerFarmState,
  npcId: NpcId,
  actionId?: string
): {
  state: PlayerFarmState;
  pointsGained: number;
  unlockedMilestones: NpcMilestoneReward[];
} {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  if (!ALL_NPC_IDS.includes(npcId)) throw new Error('NPC_NOT_FOUND');
  const now = Date.now();
  advanceWorldClock(state, now);

  const rel = state.npcRelations[npcId];
  let pointsGained = 0;
  let unlockedMilestones: NpcMilestoneReward[] = [];
  if (!rel.talkedToday) {
    rel.talkedToday = true;
    const nextPts = clamp(rel.points + 25, 0, 1000);
    pointsGained = nextPts - rel.points;
    rel.points = nextPts;
    addFarmXp(state, 10);
    unlockedMilestones = grantNpcMilestones(state, npcId, now);
  }
  state.lastServerSyncAt = now;
  return { state, pointsGained, unlockedMilestones };
}

export function giftToNpc(
  state: PlayerFarmState,
  npcId: NpcId,
  giftCategory: 'crop' | 'animal_good' | 'dish',
  itemId: string,
  actionId?: string
): {
  state: PlayerFarmState;
  tier: 'love' | 'like' | 'neutral';
  pointsGained: number;
  reactionLine: string;
  unlockedMilestones: NpcMilestoneReward[];
} {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  if (!ALL_NPC_IDS.includes(npcId)) throw new Error('NPC_NOT_FOUND');
  const now = Date.now();
  advanceWorldClock(state, now);

  const rel = state.npcRelations[npcId];
  if (rel.giftedToday) throw new Error('ALREADY_GIFTED_TODAY');

  let giftKey: GiftItemKey;
  if (giftCategory === 'crop') {
    const cid = itemId as CropId;
    if (!CROPS[cid]) throw new Error('INVALID_GIFT_ITEM');
    if ((state.harvestedCrops[cid] ?? 0) < 1) throw new Error('INSUFFICIENT_GIFT_ITEM');
    state.harvestedCrops[cid] -= 1;
    giftKey = `crop:${cid}`;
  } else if (giftCategory === 'dish') {
    const did = itemId as CookedDishId;
    if (!COOKED_DISHES[did]) throw new Error('INVALID_GIFT_ITEM');
    if ((state.cookedDishes?.[did] ?? 0) < 1) throw new Error('INSUFFICIENT_GIFT_ITEM');
    state.cookedDishes[did] -= 1;
    giftKey = `dish:${did}`;
  } else {
    const aid = itemId as AnimalId;
    if (!ANIMALS[aid]) throw new Error('INVALID_GIFT_ITEM');
    if ((state.animalGoods[aid] ?? 0) < 1) throw new Error('INSUFFICIENT_GIFT_ITEM');
    state.animalGoods[aid] -= 1;
    giftKey = `animal:${aid}`;
  }

  const evalRes = evaluateGiftReaction(npcId, giftKey);
  rel.giftedToday = true;
  const nextPts = clamp(rel.points + evalRes.points, 0, 1000);
  const pointsGained = nextPts - rel.points;
  rel.points = nextPts;
  addFarmXp(state, evalRes.tier === 'love' ? 30 : 18);
  const unlockedMilestones = grantNpcMilestones(state, npcId, now);
  state.lastServerSyncAt = now;

  return {
    state,
    tier: evalRes.tier,
    pointsGained,
    reactionLine: evalRes.reactionLine,
    unlockedMilestones,
  };
}

// =============================================================================
// FISHING MINIGAME ENGINE (Server-Authoritative Roll & Completion)
// =============================================================================

export function startFishingCast(
  state: PlayerFarmState,
  useBait = false
): { state: PlayerFarmState; session: FishingSession } {
  const now = Date.now();
  advanceWorldClock(state, now);

  let baitUsed = false;
  if (useBait && (state.materials?.bait ?? 0) > 0) {
    state.materials.bait -= 1;
    baitUsed = true;
  }

  const season = state.worldCalendar.season;
  const weather = state.worldCalendar.weather;
  const eligibleFish = (Object.values(FISH_CATALOG) as (typeof FISH_CATALOG)[FishId][]).filter(
    (f) => {
      const seasonOk = f.seasons.includes(season);
      const weatherOk = !f.weatherOnly || f.weatherOnly.includes(weather);
      return seasonOk && weatherOk;
    }
  );
  const pool = eligibleFish.length > 0 ? eligibleFish : [FISH_CATALOG.carp];

  const bonuses = computePetBonuses(state);
  const rarityWeights: Record<string, number> = {
    Common: 52,
    Uncommon: 28 + (baitUsed ? 10 : 0),
    Rare: 14 + (baitUsed ? 14 : 0) + Math.round(bonuses.itemLuckPct * 0.4),
    Legendary: 6 + (baitUsed ? 10 : 0) + Math.round(bonuses.eggLuckPct * 0.25),
  };

  let totalWeight = 0;
  const weighted = pool.map((f) => {
    const w = rarityWeights[f.rarity] ?? 20;
    totalWeight += w;
    return { fish: f, w };
  });

  let roll = crypto.randomInt(0, Math.max(1, totalWeight));
  let chosen = weighted[0].fish;
  for (const item of weighted) {
    if (roll < item.w) {
      chosen = item.fish;
      break;
    }
    roll -= item.w;
  }

  const treasureChance = 20 + (baitUsed ? 22 : 0) + Math.round(bonuses.itemLuckPct * 0.5);
  const hasTreasure = crypto.randomInt(0, 100) < Math.min(65, treasureChance);

  const session: FishingSession = {
    sessionId: makeUid('fish'),
    fishId: chosen.id,
    hasTreasure,
    difficulty: chosen.difficulty,
    erratic: chosen.erratic,
    barSize: Math.max(20, 32 - chosen.difficulty * 2.1),
    createdAt: now,
  };

  fishingSessions.set(session.sessionId, { playerId: state.playerId, session });
  state.lastServerSyncAt = now;
  return { state, session };
}

export function completeFishingCatch(
  state: PlayerFarmState,
  sessionId: string,
  success: boolean,
  caughtTreasure: boolean,
  actionId?: string
): {
  state: PlayerFarmState;
  fishId: FishId;
  caught: boolean;
  treasureReward?: { coins: number; sunDrops: number; eggType?: EggType };
} {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const record = fishingSessions.get(sessionId);
  if (!record || record.playerId !== state.playerId) {
    throw new Error('FISHING_SESSION_NOT_FOUND');
  }
  fishingSessions.delete(sessionId);

  const now = Date.now();
  if (now - record.session.createdAt > 120_000) {
    throw new Error('FISHING_SESSION_EXPIRED');
  }

  const fish = FISH_CATALOG[record.session.fishId];
  let treasureReward: { coins: number; sunDrops: number; eggType?: EggType } | undefined;

  if (success) {
    state.fishInventory[fish.id] = clamp(
      (state.fishInventory[fish.id] ?? 0) + 1,
      0,
      ECONOMY_LIMITS.MAX_CROP_STACK
    );
    addFarmXp(state, fish.xpReward);
    incrementQuestProgress(state, 'events', 1);

    if (caughtTreasure && record.session.hasTreasure) {
      const coins = 35 + crypto.randomInt(0, 46);
      const sunDrops = 1 + (crypto.randomInt(0, 100) < 35 ? 1 : 0);
      addCoins(state, coins);
      addResource(state, 'sunDrops', sunDrops);
      let eggType: EggType | undefined;
      if (crypto.randomInt(0, 100) < 28) {
        eggType = crypto.randomInt(0, 100) < 30 ? 'rare' : 'uncommon';
        addEgg(state, eggType, 1);
      }
      treasureReward = { coins, sunDrops, eggType };
    }
  }

  state.lastServerSyncAt = now;
  return {
    state,
    fishId: fish.id,
    caught: success,
    treasureReward,
  };
}

export function sellAllFish(
  state: PlayerFarmState,
  actionId?: string
): { state: PlayerFarmState; earned: number; count: number } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const now = Date.now();
  const bonuses = computePetBonuses(state);

  let rawCoins = 0;
  let count = 0;
  for (const [fid, qty] of Object.entries(state.fishInventory || {})) {
    const cfg = FISH_CATALOG[fid as FishId];
    if (cfg && qty > 0) {
      rawCoins += cfg.sellPrice * qty;
      count += qty;
      state.fishInventory[fid] = 0;
    }
  }
  if (count === 0) throw new Error('NO_FISH_TO_SELL');

  const earned = Math.round(rawCoins * (1 + bonuses.coinBoostPct / 100));
  addCoins(state, earned);
  state.claimHistory.unshift({
    id: makeUid('fishsale'),
    claimedAt: now,
    type: 'shop_sell',
    summary: `Bán ${count} cá câu (+${bonuses.coinBoostPct}% Pet Bonus)`,
    coinsEarned: earned,
  });
  state.claimHistory = state.claimHistory.slice(0, 40);
  state.lastServerSyncAt = now;
  return { state, earned, count };
}

// =============================================================================
// PROCEDURAL MINING CAVERN & STAMINA
// =============================================================================

export function enterMineFloor(
  state: PlayerFarmState,
  requestedFloor?: number
): { state: PlayerFarmState; floorState: MineFloorState } {
  const now = Date.now();
  const existing = mineFloors.get(state.playerId);
  const maxAllowed = Math.max(1, state.deepestMineFloor || 1);
  const targetFloor =
    requestedFloor !== undefined
      ? clamp(Math.floor(requestedFloor), 1, maxAllowed)
      : existing?.floor ?? 1;

  if (existing && existing.floor === targetFloor && requestedFloor === undefined) {
    return { state, floorState: existing };
  }

  const seed = crypto.randomInt(1000, 999999);
  const floorState = generateMineFloor(targetFloor, seed);
  mineFloors.set(state.playerId, floorState);
  state.lastServerSyncAt = now;
  return { state, floorState };
}

export function hitMineTile(
  state: PlayerFarmState,
  tileIndex: number,
  actionId?: string
): {
  state: PlayerFarmState;
  floorState: MineFloorState;
  drops: { label: string; color: string }[];
  foundEgg?: EggType;
  ladderRevealed?: boolean;
} {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const floorState = mineFloors.get(state.playerId);
  if (!floorState) throw new Error('NOT_IN_MINE');

  if (tileIndex < 0 || tileIndex >= MINE_COLS * MINE_ROWS) {
    throw new Error('INVALID_MINE_TILE');
  }
  const tile = floorState.tiles[tileIndex];
  if (!tile || tile.kind === 'empty' || tile.kind === 'ladder') {
    throw new Error('NO_ROCK_AT_TILE');
  }
  if ((state.stamina ?? 0) < 4) {
    throw new Error('OUT_OF_STAMINA');
  }

  const now = Date.now();
  state.stamina = Math.max(0, state.stamina - 4);
  tile.hp = Math.max(0, tile.hp - 1);

  const drops: { label: string; color: string }[] = [];
  let foundEgg: EggType | undefined;
  let ladderRevealed = false;

  if (tile.hp <= 0) {
    const brokenKind = tile.kind;
    if (brokenKind === 'stone') {
      const qty = 1 + (crypto.randomInt(0, 100) < 45 ? 1 : 0);
      state.materials.stone = clamp((state.materials.stone ?? 0) + qty, 0, 999);
      drops.push({ label: `+${qty} Đá`, color: '#D6D3D1' });
      if (crypto.randomInt(0, 100) < 18) {
        state.materials.hardwood = clamp((state.materials.hardwood ?? 0) + 1, 0, 999);
        drops.push({ label: '+1 Gỗ sồi', color: '#FDBA74' });
      }
    } else if (brokenKind === 'copper') {
      const qty = 1 + (crypto.randomInt(0, 100) < 40 ? 1 : 0);
      state.materials.copperOre = clamp((state.materials.copperOre ?? 0) + qty, 0, 999);
      drops.push({ label: `+${qty} Quặng Đồng`, color: '#F59E0B' });
    } else if (brokenKind === 'iron') {
      const qty = 1 + (crypto.randomInt(0, 100) < 35 ? 1 : 0);
      state.materials.ironOre = clamp((state.materials.ironOre ?? 0) + qty, 0, 999);
      drops.push({ label: `+${qty} Quặng Sắt`, color: '#CBD5E1' });
    } else if (brokenKind === 'gold') {
      const qty = 1 + (crypto.randomInt(0, 100) < 30 ? 1 : 0);
      state.materials.goldOre = clamp((state.materials.goldOre ?? 0) + qty, 0, 999);
      drops.push({ label: `+${qty} Quặng Vàng`, color: '#FDE047' });
    } else if (brokenKind === 'crystal') {
      state.materials.crystalShard = clamp((state.materials.crystalShard ?? 0) + 1, 0, 999);
      drops.push({ label: '+1 Pha Lê', color: '#38BDF8' });
    } else if (brokenKind === 'geode') {
      addResource(state, 'sunDrops', 1);
      state.materials.copperOre = clamp((state.materials.copperOre ?? 0) + 1, 0, 999);
      drops.push({ label: '+1 Giọt Nắng · +1 Đồng', color: '#FDE68A' });
      if (crypto.randomInt(0, 100) < 22) {
        foundEgg = 'rare';
        addEgg(state, 'rare', 1);
        drops.push({ label: '+1 Trứng Hiếm!', color: '#93C5FD' });
      }
    }

    addFarmXp(state, brokenKind === 'stone' ? 8 : 18);

    if (tile.revealedLadder) {
      tile.kind = 'ladder';
      floorState.ladderFound = true;
      ladderRevealed = true;
    } else {
      tile.kind = 'empty';
    }
  }

  state.lastServerSyncAt = now;
  return { state, floorState, drops, foundEgg, ladderRevealed };
}

export function descendMineLadder(
  state: PlayerFarmState,
  actionId?: string
): { state: PlayerFarmState; floorState: MineFloorState } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const current = mineFloors.get(state.playerId);
  if (!current || !current.ladderFound) throw new Error('LADDER_NOT_FOUND');

  const nextFloor = Math.min(99, current.floor + 1);
  if (nextFloor > (state.deepestMineFloor || 1)) {
    state.deepestMineFloor = nextFloor;
  }
  const seed = crypto.randomInt(1000, 999999);
  const nextState = generateMineFloor(nextFloor, seed);
  mineFloors.set(state.playerId, nextState);
  addFarmXp(state, 20);
  state.lastServerSyncAt = Date.now();
  return { state, floorState: nextState };
}

export function eatSnackForStamina(
  state: PlayerFarmState,
  snackType: 'berryTart' | 'strawberry',
  actionId?: string
): { state: PlayerFarmState; restored: number } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const maxStam = state.maxStamina || 100;
  if (state.stamina >= maxStam) throw new Error('STAMINA_ALREADY_FULL');

  let gain = 0;
  if (snackType === 'berryTart') {
    if ((state.materials.berryTart ?? 0) < 1) throw new Error('NO_BERRY_TART');
    state.materials.berryTart -= 1;
    gain = 45;
  } else {
    if ((state.harvestedCrops.strawberry ?? 0) < 1) throw new Error('NO_STRAWBERRY');
    state.harvestedCrops.strawberry -= 1;
    gain = 18;
  }

  const prev = state.stamina;
  state.stamina = Math.min(maxStam, state.stamina + gain);
  state.lastServerSyncAt = Date.now();
  return { state, restored: state.stamina - prev };
}

// =============================================================================
// CRAFTING & FARM BUILDING / DECORATION
// =============================================================================

export function craftRecipeItem(
  state: PlayerFarmState,
  recipeId: string,
  actionId?: string
): { state: PlayerFarmState; craftedLabel: string } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) throw new Error('RECIPE_NOT_FOUND');

  for (const [mid, req] of Object.entries(recipe.materials)) {
    if ((state.materials[mid as MaterialId] ?? 0) < (req ?? 0)) {
      throw new Error('INSUFFICIENT_MATERIALS');
    }
  }
  if (recipe.crops) {
    for (const [cid, req] of Object.entries(recipe.crops)) {
      if ((state.harvestedCrops[cid as CropId] ?? 0) < (req ?? 0)) {
        throw new Error('INSUFFICIENT_CROPS');
      }
    }
  }
  if (recipe.coinsCost && state.coins < recipe.coinsCost) {
    throw new Error('INSUFFICIENT_COINS');
  }

  // Deduct inputs
  for (const [mid, req] of Object.entries(recipe.materials)) {
    state.materials[mid as MaterialId] -= req ?? 0;
  }
  if (recipe.crops) {
    for (const [cid, req] of Object.entries(recipe.crops)) {
      state.harvestedCrops[cid as CropId] -= req ?? 0;
    }
  }
  if (recipe.coinsCost) {
    state.coins -= recipe.coinsCost;
  }

  if (recipe.outputKind === 'decor') {
    const did = recipe.outputId as CraftItemId;
    state.craftedDecor[did] = clamp((state.craftedDecor[did] ?? 0) + recipe.outputCount, 0, 200);
  } else {
    const mid = recipe.outputId as MaterialId;
    state.materials[mid] = clamp((state.materials[mid] ?? 0) + recipe.outputCount, 0, 999);
  }

  addFarmXp(state, 22);
  state.lastServerSyncAt = Date.now();
  return { state, craftedLabel: recipe.nameVi };
}

export function placeFarmStructure(
  state: PlayerFarmState,
  itemId: CraftItemId,
  col: number,
  row: number,
  actionId?: string
): PlayerFarmState {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  if (!PLACEABLE_META[itemId]) throw new Error('INVALID_STRUCTURE');
  if ((state.craftedDecor[itemId] ?? 0) < 1) throw new Error('NO_ITEM_IN_BAG');
  if ((state.placedStructures || []).length >= 80) throw new Error('MAX_STRUCTURES_REACHED');

  const safeCol = Math.floor(col);
  const safeRow = Math.floor(row);
  if (safeCol < 1 || safeCol > 42 || safeRow < 1 || safeRow > 26) {
    throw new Error('OUT_OF_FARM_BOUNDS');
  }
  // Prevent placing on top of river rows 22..25 cols 0..27
  if (safeRow >= 22 && safeRow <= 25 && safeCol <= 27) {
    throw new Error('CANNOT_BUILD_ON_WATER');
  }
  // Prevent placing directly on crop plots
  if (CROP_COORDS.some((c) => c.col === safeCol && c.row === safeRow)) {
    throw new Error('CANNOT_BUILD_ON_CROP');
  }
  // Prevent duplicate overlap
  if (state.placedStructures.some((s) => s.col === safeCol && s.row === safeRow)) {
    throw new Error('TILE_OCCUPIED');
  }

  state.craftedDecor[itemId] -= 1;
  const placed: PlacedStructure = {
    uid: makeUid('str'),
    itemId,
    col: safeCol,
    row: safeRow,
    placedAt: Date.now(),
  };
  state.placedStructures.push(placed);
  if (itemId === 'sprinkler_basic') {
    applySprinklerAutoWater(state, Date.now());
  }
  state.lastServerSyncAt = Date.now();
  return state;
}

export function removeFarmStructure(
  state: PlayerFarmState,
  structureUid: string,
  actionId?: string
): PlayerFarmState {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const idx = state.placedStructures.findIndex((s) => s.uid === structureUid);
  if (idx === -1) throw new Error('STRUCTURE_NOT_FOUND');

  const [removed] = state.placedStructures.splice(idx, 1);
  state.craftedDecor[removed.itemId] = clamp(
    (state.craftedDecor[removed.itemId] ?? 0) + 1,
    0,
    200
  );
  state.lastServerSyncAt = Date.now();
  return state;
}

export function applyFriendWaterHelp(
  hostState: PlayerFarmState,
  plotIndex: number
): { state: PlayerFarmState; watered: boolean } {
  const now = Date.now();
  const plot = hostState.plots.find((p) => p.index === plotIndex);
  if (!plot || !plot.unlocked || !plot.cropId || plot.watered || !plot.readyAt) {
    return { state: hostState, watered: false };
  }
  if (plot.readyAt > now) {
    const rem = plot.readyAt - now;
    plot.readyAt = now + Math.round(rem * 0.75);
  }
  plot.watered = true;
  hostState.lastServerSyncAt = now;
  return { state: hostState, watered: true };
}

// =============================================================================
// MULTI-ZONE TRAVEL, STORY CHAPTERS, QUARRY, SMELTER & MARKET COOKING
// =============================================================================

export function travelToZone(
  state: PlayerFarmState,
  targetZone: WorldZoneId
): { state: PlayerFarmState; floorState?: MineFloorState } {
  const validZones: WorldZoneId[] = ['farm', 'market_plaza', 'quarry', 'mine_cavern'];
  if (!validZones.includes(targetZone)) {
    throw new Error('INVALID_ZONE');
  }
  const now = Date.now();
  advanceWorldClock(state, now);
  state.currentZone = targetZone;

  const visitToken = `visited:${targetZone}`;
  if (!state.unlockedRecipes.includes(visitToken) && state.unlockedRecipes.length < 40) {
    state.unlockedRecipes.push(visitToken);
  }

  let floorState: MineFloorState | undefined;
  if (targetZone === 'mine_cavern') {
    const mineRes = enterMineFloor(state);
    floorState = mineRes.floorState;
  }

  state.lastServerSyncAt = now;
  return { state, floorState };
}

function grantChapterRewards(
  state: PlayerFarmState,
  npcId: NpcId,
  chapterDef: StoryChapterDef,
  now: number
): void {
  const npc = NPC_DEFINITIONS[npcId];
  addCoins(state, chapterDef.reward.coins);
  if (chapterDef.reward.sunDrops) addResource(state, 'sunDrops', chapterDef.reward.sunDrops);
  if (chapterDef.reward.petTreats) addResource(state, 'petTreats', chapterDef.reward.petTreats);
  if (
    chapterDef.reward.unlockRecipeId &&
    !state.unlockedRecipes.includes(chapterDef.reward.unlockRecipeId) &&
    state.unlockedRecipes.length < 40
  ) {
    state.unlockedRecipes.push(chapterDef.reward.unlockRecipeId);
  }
  if (
    chapterDef.reward.relicId &&
    RELIC_META[chapterDef.reward.relicId] &&
    !state.relics.includes(chapterDef.reward.relicId)
  ) {
    state.relics.push(chapterDef.reward.relicId);
  }
  addFarmXp(state, 45);
  state.claimHistory.unshift({
    id: makeUid('story'),
    claimedAt: now,
    type: 'quest',
    summary: `Cốt truyện ${npc.name} Ch.${chapterDef.chapter}: ${chapterDef.title}`,
    coinsEarned: chapterDef.reward.coins,
  });
  state.claimHistory = state.claimHistory.slice(0, 40);
}

export function makeNpcStoryChoice(
  state: PlayerFarmState,
  npcId: NpcId,
  chapterNumber: number,
  choiceId: string,
  actionId?: string
): {
  state: PlayerFarmState;
  choice: StoryChoiceDef;
  unlockedMilestones: NpcMilestoneReward[];
  completedImmediately: boolean;
} {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  if (!ALL_NPC_IDS.includes(npcId)) throw new Error('NPC_NOT_FOUND');
  const now = Date.now();
  advanceWorldClock(state, now);

  const chapterDef = NPC_STORY_CHAPTERS[npcId]?.find((c) => c.chapter === chapterNumber);
  if (!chapterDef) throw new Error('CHAPTER_NOT_FOUND');

  const rel = state.npcRelations[npcId];
  const hearts = getNpcHearts(rel.points);
  if (hearts < chapterDef.requiredHearts) throw new Error('INSUFFICIENT_HEARTS');

  const story = state.npcStories[npcId];
  const key = String(chapterNumber);
  if (story.choicesMade[key]) throw new Error('CHOICE_ALREADY_MADE');

  const choice = chapterDef.choices.find((ch) => ch.id === choiceId);
  if (!choice) throw new Error('CHOICE_NOT_FOUND');

  story.choicesMade[key] = choice.id;
  rel.points = clamp(rel.points + choice.pointsDelta, 0, 1000);
  const unlockedMilestones = grantNpcMilestones(state, npcId, now);

  let completedImmediately = false;
  if (!chapterDef.task) {
    if (!story.completedChapters.includes(chapterNumber)) {
      story.completedChapters.push(chapterNumber);
    }
    if (!story.claimedTaskChapters.includes(chapterNumber)) {
      story.claimedTaskChapters.push(chapterNumber);
    }
    grantChapterRewards(state, npcId, chapterDef, now);
    completedImmediately = true;
  }

  state.lastServerSyncAt = now;
  return { state, choice, unlockedMilestones, completedImmediately };
}

export function claimNpcStoryTask(
  state: PlayerFarmState,
  npcId: NpcId,
  chapterNumber: number,
  actionId?: string
): {
  state: PlayerFarmState;
  chapterTitle: string;
  unlockedRelic?: RelicId;
  unlockedRecipeId?: string;
} {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  if (!ALL_NPC_IDS.includes(npcId)) throw new Error('NPC_NOT_FOUND');
  const now = Date.now();
  advanceWorldClock(state, now);

  const chapterDef = NPC_STORY_CHAPTERS[npcId]?.find((c) => c.chapter === chapterNumber);
  if (!chapterDef) throw new Error('CHAPTER_NOT_FOUND');

  const story = state.npcStories[npcId];
  if (!story.choicesMade[String(chapterNumber)]) {
    throw new Error('MAKE_CHOICE_FIRST');
  }
  if (story.claimedTaskChapters.includes(chapterNumber)) {
    throw new Error('STORY_TASK_ALREADY_CLAIMED');
  }

  const task = chapterDef.task;
  if (task) {
    if (task.type === 'visit_zone') {
      const visited =
        state.currentZone === task.targetId ||
        state.unlockedRecipes.includes(`visited:${task.targetId}`);
      if (!visited) throw new Error('ZONE_NOT_VISITED_YET');
    } else if (task.type === 'deliver_crop') {
      const cid = task.targetId as CropId;
      if ((state.harvestedCrops[cid] ?? 0) < task.targetCount) {
        throw new Error('INSUFFICIENT_TASK_ITEMS');
      }
      state.harvestedCrops[cid] -= task.targetCount;
    } else if (task.type === 'deliver_material') {
      const mid = task.targetId as MaterialId;
      if ((state.materials[mid] ?? 0) < task.targetCount) {
        throw new Error('INSUFFICIENT_TASK_ITEMS');
      }
      state.materials[mid] -= task.targetCount;
    } else if (task.type === 'deliver_fish') {
      if ((state.fishInventory[task.targetId] ?? 0) < task.targetCount) {
        throw new Error('INSUFFICIENT_TASK_ITEMS');
      }
      state.fishInventory[task.targetId] -= task.targetCount;
    } else if (task.type === 'deliver_dish') {
      const did = task.targetId as CookedDishId;
      if ((state.cookedDishes[did] ?? 0) < task.targetCount) {
        throw new Error('INSUFFICIENT_TASK_ITEMS');
      }
      state.cookedDishes[did] -= task.targetCount;
    }
  }

  if (!story.completedChapters.includes(chapterNumber)) {
    story.completedChapters.push(chapterNumber);
  }
  story.claimedTaskChapters.push(chapterNumber);
  grantChapterRewards(state, npcId, chapterDef, now);

  state.lastServerSyncAt = now;
  return {
    state,
    chapterTitle: chapterDef.title,
    unlockedRelic: chapterDef.reward.relicId,
    unlockedRecipeId: chapterDef.reward.unlockRecipeId,
  };
}

export function hitQuarryNode(
  state: PlayerFarmState,
  nodeId: string,
  actionId?: string
): {
  state: PlayerFarmState;
  drops: { label: string; color: string }[];
  broken: boolean;
} {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const now = Date.now();
  advanceWorldClock(state, now);

  if (!Array.isArray(state.quarryNodes) || state.quarryNodes.length === 0) {
    state.quarryNodes = buildDefaultQuarryNodes();
  }
  const node = state.quarryNodes.find((n) => n.id === nodeId);
  if (!node) throw new Error('QUARRY_NODE_NOT_FOUND');
  if (node.hp <= 0) throw new Error('QUARRY_NODE_DEPLETED');
  if ((state.stamina ?? 0) < 3) throw new Error('OUT_OF_STAMINA');

  state.stamina = Math.max(0, state.stamina - 3);
  node.hp = Math.max(0, node.hp - 1);

  const drops: { label: string; color: string }[] = [];
  let broken = false;

  if (node.hp <= 0) {
    broken = true;
    const bp = QUARRY_NODE_BLUEPRINTS.find((b) => b.id === node.id);
    if (bp) node.maxHp = bp.maxHp;
    node.respawnsAt = now + 90_000;

    if (node.kind === 'boulder') {
      const stoneQty = 2 + crypto.randomInt(0, 2);
      const graniteQty = 1 + (crypto.randomInt(0, 100) < 65 ? 1 : 0);
      state.materials.stone = clamp((state.materials.stone ?? 0) + stoneQty, 0, 999);
      state.materials.granite = clamp((state.materials.granite ?? 0) + graniteQty, 0, 999);
      drops.push({ label: `+${stoneQty} Đá · +${graniteQty} Hoa Cương`, color: '#CBD5E1' });
      addFarmXp(state, 14);
    } else if (node.kind === 'pine_tree') {
      const woodQty = 2 + crypto.randomInt(0, 3);
      state.materials.hardwood = clamp((state.materials.hardwood ?? 0) + woodQty, 0, 999);
      drops.push({ label: `+${woodQty} Gỗ Sồi`, color: '#FDBA74' });
      if (crypto.randomInt(0, 100) < 30) {
        addResource(state, 'fertilizer', 1);
        drops.push({ label: '+1 Phân Bón', color: '#86EFAC' });
      }
      addFarmXp(state, 14);
    } else if (node.kind === 'copper_vein') {
      const oreQty = 2 + crypto.randomInt(0, 2);
      state.materials.copperOre = clamp((state.materials.copperOre ?? 0) + oreQty, 0, 999);
      state.materials.stone = clamp((state.materials.stone ?? 0) + 1, 0, 999);
      drops.push({ label: `+${oreQty} Quặng Đồng`, color: '#F59E0B' });
      addFarmXp(state, 18);
    } else if (node.kind === 'iron_vein') {
      const oreQty = 2 + (crypto.randomInt(0, 100) < 55 ? 1 : 0);
      state.materials.ironOre = clamp((state.materials.ironOre ?? 0) + oreQty, 0, 999);
      state.materials.stone = clamp((state.materials.stone ?? 0) + 1, 0, 999);
      drops.push({ label: `+${oreQty} Quặng Sắt`, color: '#94A3B8' });
      addFarmXp(state, 22);
    } else if (node.kind === 'coal_seam') {
      const coalQty = 2 + crypto.randomInt(0, 2);
      state.materials.coal = clamp((state.materials.coal ?? 0) + coalQty, 0, 999);
      drops.push({ label: `+${coalQty} Than Đá`, color: '#64748B' });
      addFarmXp(state, 16);
    }
  }

  state.lastServerSyncAt = now;
  return { state, drops, broken };
}

export function startSmeltOre(
  state: PlayerFarmState,
  barId: 'copperBar' | 'ironBar' | 'goldBar',
  actionId?: string
): { state: PlayerFarmState; job: SmeltJob } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const recipe = SMELT_RECIPES[barId];
  if (!recipe) throw new Error('INVALID_SMELT_RECIPE');
  if ((state.smeltJobs || []).length >= 3) throw new Error('SMELTER_QUEUE_FULL');

  if ((state.materials[recipe.oreId] ?? 0) < recipe.oreCost) {
    throw new Error('INSUFFICIENT_ORE');
  }
  if ((state.materials.coal ?? 0) < recipe.coalCost) {
    throw new Error('INSUFFICIENT_COAL');
  }

  state.materials[recipe.oreId] -= recipe.oreCost;
  state.materials.coal -= recipe.coalCost;

  const now = Date.now();
  const job: SmeltJob = {
    uid: makeUid('smelt'),
    barId,
    startedAt: now,
    completesAt: now + recipe.durationSeconds * 1000,
  };
  state.smeltJobs.push(job);
  state.lastServerSyncAt = now;
  return { state, job };
}

export function collectSmeltOre(
  state: PlayerFarmState,
  jobUid: string,
  actionId?: string
): { state: PlayerFarmState; barId: 'copperBar' | 'ironBar' | 'goldBar' } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const now = Date.now();
  const idx = (state.smeltJobs || []).findIndex((j) => j.uid === jobUid);
  if (idx === -1) throw new Error('SMELT_JOB_NOT_FOUND');

  const job = state.smeltJobs[idx];
  if (now < job.completesAt) throw new Error('SMELT_NOT_READY');

  state.smeltJobs.splice(idx, 1);
  state.materials[job.barId] = clamp((state.materials[job.barId] ?? 0) + 1, 0, 999);
  addFarmXp(state, SMELT_RECIPES[job.barId].xpReward);
  state.lastServerSyncAt = now;
  return { state, barId: job.barId };
}

export function cookMarketDish(
  state: PlayerFarmState,
  dishId: CookedDishId,
  actionId?: string
): { state: PlayerFarmState; dishName: string } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const dish = COOKED_DISHES[dishId];
  if (!dish) throw new Error('DISH_NOT_FOUND');

  if (!dish.unlockedByDefault && !state.unlockedRecipes.includes(dishId)) {
    throw new Error('RECIPE_LOCKED');
  }

  if (dish.crops) {
    for (const [cid, req] of Object.entries(dish.crops)) {
      if ((state.harvestedCrops[cid as CropId] ?? 0) < (req ?? 0)) {
        throw new Error('INSUFFICIENT_INGREDIENTS');
      }
    }
  }
  if (dish.animals) {
    for (const [aid, req] of Object.entries(dish.animals)) {
      if ((state.animalGoods[aid as AnimalId] ?? 0) < (req ?? 0)) {
        throw new Error('INSUFFICIENT_INGREDIENTS');
      }
    }
  }
  if (dish.fish) {
    for (const [fid, req] of Object.entries(dish.fish)) {
      if ((state.fishInventory[fid] ?? 0) < (req ?? 0)) {
        throw new Error('INSUFFICIENT_INGREDIENTS');
      }
    }
  }

  if (dish.crops) {
    for (const [cid, req] of Object.entries(dish.crops)) {
      state.harvestedCrops[cid as CropId] -= req ?? 0;
    }
  }
  if (dish.animals) {
    for (const [aid, req] of Object.entries(dish.animals)) {
      state.animalGoods[aid as AnimalId] -= req ?? 0;
    }
  }
  if (dish.fish) {
    for (const [fid, req] of Object.entries(dish.fish)) {
      state.fishInventory[fid] -= req ?? 0;
    }
  }

  state.cookedDishes[dishId] = clamp((state.cookedDishes[dishId] ?? 0) + 1, 0, 200);
  addFarmXp(state, dish.xpReward);
  state.lastServerSyncAt = Date.now();
  return { state, dishName: dish.nameVi };
}

export function eatCookedDish(
  state: PlayerFarmState,
  dishId: CookedDishId,
  actionId?: string
): { state: PlayerFarmState; restored: number; dishName: string } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const dish = COOKED_DISHES[dishId];
  if (!dish) throw new Error('DISH_NOT_FOUND');
  if ((state.cookedDishes[dishId] ?? 0) < 1) throw new Error('NO_DISH_IN_BAG');

  const maxStam = state.maxStamina || 100;
  if (state.stamina >= maxStam) throw new Error('STAMINA_ALREADY_FULL');

  state.cookedDishes[dishId] -= 1;
  const prev = state.stamina;
  state.stamina = Math.min(maxStam, state.stamina + dish.staminaRestore);
  state.lastServerSyncAt = Date.now();
  return { state, restored: state.stamina - prev, dishName: dish.nameVi };
}

export function sellAtDailyMarketStall(
  state: PlayerFarmState,
  category: 'crop' | 'fish' | 'dish' | 'material',
  itemId: string,
  quantity: number,
  actionId?: string
): { state: PlayerFarmState; earned: number; bonusApplied: boolean; itemName: string } {
  if (!markActionId(state, actionId)) throw new Error('DUPLICATE_ACTION');
  const qty = Math.max(1, Math.floor(quantity || 1));
  const now = Date.now();
  advanceWorldClock(state, now);

  const bonuses = computePetBonuses(state);
  const dailyBonus = state.dailyMarketBonus || computeDailyMarketBonus(state.worldCalendar.totalDays);

  let unitPrice = 0;
  let bonusApplied = false;
  let itemName = itemId;

  if (category === 'crop') {
    const cid = itemId as CropId;
    const cfg = CROPS[cid];
    if (!cfg) throw new Error('INVALID_ITEM');
    if ((state.harvestedCrops[cid] ?? 0) < qty) throw new Error('INSUFFICIENT_QUANTITY');
    state.harvestedCrops[cid] -= qty;
    unitPrice = cfg.sellPrice;
    itemName = cfg.name;
    if (dailyBonus.featuredCropId === cid) bonusApplied = true;
  } else if (category === 'fish') {
    const fid = itemId as FishId;
    const cfg = FISH_CATALOG[fid];
    if (!cfg) throw new Error('INVALID_ITEM');
    if ((state.fishInventory[fid] ?? 0) < qty) throw new Error('INSUFFICIENT_QUANTITY');
    state.fishInventory[fid] -= qty;
    unitPrice = cfg.sellPrice;
    itemName = cfg.nameVi;
    if (dailyBonus.featuredFishId === fid) bonusApplied = true;
  } else if (category === 'dish') {
    const did = itemId as CookedDishId;
    const cfg = COOKED_DISHES[did];
    if (!cfg) throw new Error('INVALID_ITEM');
    if ((state.cookedDishes[did] ?? 0) < qty) throw new Error('INSUFFICIENT_QUANTITY');
    state.cookedDishes[did] -= qty;
    unitPrice = cfg.sellPrice;
    itemName = cfg.nameVi;
  } else if (category === 'material') {
    const mid = itemId as MaterialId;
    const cfg = MATERIAL_META[mid];
    if (!cfg) throw new Error('INVALID_ITEM');
    if ((state.materials[mid] ?? 0) < qty) throw new Error('INSUFFICIENT_QUANTITY');
    state.materials[mid] -= qty;
    unitPrice = cfg.sellPrice;
    itemName = cfg.nameVi;
  } else {
    throw new Error('INVALID_CATEGORY');
  }

  const dailyMult = bonusApplied ? 1 + dailyBonus.bonusPct / 100 : 1;
  const petMult = 1 + bonuses.coinBoostPct / 100;
  const earned = Math.max(1, Math.round(unitPrice * qty * dailyMult * petMult));
  addCoins(state, earned);

  state.claimHistory.unshift({
    id: makeUid('mkt'),
    claimedAt: now,
    type: 'shop_sell',
    summary: `Chợ Quảng Trường: Bán ${qty}× ${itemName}${bonusApplied ? ' (+35% Hôm Nay)' : ''}`,
    coinsEarned: earned,
  });
  state.claimHistory = state.claimHistory.slice(0, 40);
  state.lastServerSyncAt = now;
  return { state, earned, bonusApplied, itemName };
}


