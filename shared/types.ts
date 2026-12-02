export type EggType =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythical'
  | 'event';

export type PetRarity =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythical';

export type PetSkillType =
  | 'crop_speed'
  | 'coin_boost'
  | 'animal_yield'
  | 'item_luck'
  | 'egg_luck'
  | 'xp_boost';

export type CropId =
  | 'wheat'
  | 'strawberry'
  | 'sun_carrot'
  | 'golden_pumpkin'
  | 'starfruit';

export type AnimalId =
  | 'pastel_hen'
  | 'woolly_sheep'
  | 'spotted_cow'
  | 'honey_alpaca';

export type ResourceId =
  | 'sunDrops'
  | 'petTreats'
  | 'evolutionEssence'
  | 'fertilizer';

export type EventType =
  | 'golden_egg_hunt'
  | 'treasure_hunt'
  | 'meteor_shower'
  | 'lucky_rain'
  | 'golden_chicken'
  | 'pet_parade'
  | 'mystery_merchant'
  | 'rare_seed_discovery';

export type EventStatus = 'upcoming' | 'active' | 'completed' | 'expired';

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

export type WeatherType =
  | 'sunny'
  | 'breeze'
  | 'rainy'
  | 'snowy'
  | 'meteor_night';

export type WorldZoneId = 'farm' | 'market_plaza' | 'quarry' | 'mine_cavern';

export type NpcId =
  | 'barnaby'
  | 'iris'
  | 'lyra'
  | 'finn'
  | 'willow'
  | 'bo_chef'
  | 'kael_miner';

export interface WorldCalendarState {
  season: SeasonId;
  day: number; // 1..14 per season
  totalDays: number;
  minuteOfDay: number; // 360 (06:00) .. 1440 (24:00)
  weather: WeatherType;
  tomorrowWeather: WeatherType;
  lastTickAt: number;
}

export interface NpcRelationState {
  points: number; // 0..1000 (100 pts = 1 Heart, max 10 Hearts)
  talkedToday: boolean;
  giftedToday: boolean;
  claimedMilestones: number[]; // e.g. [2, 5, 8, 10]
}

export interface NpcStoryState {
  completedChapters: number[]; // [1, 2, 3, 4]
  choicesMade: Record<string, string>; // "1": "choice_a"
  claimedTaskChapters: number[];
}

export interface CropConfig {
  id: CropId;
  name: string;
  growSeconds: number;
  seedCost: number;
  sellPrice: number;
  xpReward: number;
  unlockLevel: number;
  color: string;
  accentColor: string;
  description: string;
  favoriteSeasons: SeasonId[];
}

export interface AnimalConfig {
  id: AnimalId;
  name: string;
  productName: string;
  cycleSeconds: number;
  buyCost: number;
  productSellPrice: number;
  xpReward: number;
  unlockLevel: number;
  color: string;
  description: string;
}

export interface FarmPlot {
  index: number;
  unlocked: boolean;
  cropId: CropId | null;
  plantedAt: number | null;
  readyAt: number | null;
  watered: boolean;
}

export interface AnimalPen {
  index: number;
  unlocked: boolean;
  animalId: AnimalId | null;
  lastCollectedAt: number | null;
  readyCount: number;
}

export interface EggDropEntry {
  id: string;
  kind: 'pet' | 'item';
  speciesId?: string;
  itemId?: ResourceId | 'coins' | 'rare_seed';
  itemAmount?: number;
  rarity: PetRarity;
  label: string;
  weightBp: number; // Basis points out of 10000 (100.00%)
}

export interface EggConfig {
  type: EggType;
  name: string;
  rarity: PetRarity;
  incubationSeconds: number;
  shopPrice: number | null;
  unlockLevel: number;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  imageUrl?: string;
  description: string;
  dropPool: EggDropEntry[];
}

export interface EvolutionStageInfo {
  stage: 1 | 2 | 3;
  name: string;
  title: string;
  minLevel: number;
  essenceCost: number;
  coinCost: number;
  statMultiplier: number;
}

export interface PetSpecies {
  id: string;
  name: string;
  rarity: PetRarity;
  skillType: PetSkillType;
  skillLabel: string;
  baseSkillPercent: number;
  perLevelPercent: number;
  baseStats: {
    vitality: number;
    harvestPower: number;
    luck: number;
  };
  palette: {
    body: string;
    accent: string;
    cheek: string;
    aura: string;
  };
  motif: 'chick' | 'bunny' | 'piglet' | 'bee' | 'duckling' | 'calf' | 'lamb' | 'fox' | 'owl' | 'hedgehog' | 'deer' | 'phoenix' | 'dragon' | 'mooncat';
  description: string;
  evolutions: [EvolutionStageInfo, EvolutionStageInfo, EvolutionStageInfo];
}

export interface PetInstance {
  uid: string;
  speciesId: string;
  level: number;
  evolutionStage: 1 | 2 | 3;
  xp: number;
  obtainedAt: number;
  obtainedFrom: EggType | 'fusion' | 'starter' | 'event';
}

export interface IncubatorSlot {
  slotIndex: number;
  unlocked: boolean;
  eggType: EggType | null;
  startedAt: number | null;
  completesAt: number | null;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  category: 'farming' | 'eggs' | 'pets' | 'events';
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  rewardEgg?: { type: EggType; count: number };
  rewardResource?: { id: ResourceId; amount: number };
  claimed: boolean;
}

export interface RandomEvent {
  id: string;
  type: EventType;
  title: string;
  storyLore: string;
  aiGenerated?: boolean;
  spawnCondition: string;
  startTimestamp: number;
  endTimestamp: number;
  objectiveLabel: string;
  targetProgress: number;
  currentProgress: number;
  status: EventStatus;
  rewards: {
    coins: number;
    sunDrops: number;
    petTreats: number;
    eggType?: EggType;
    eggCount?: number;
  };
  rewardClaimed: boolean;
}

export interface IdleSourcesBreakdown {
  cropProduction: {
    coins: number;
    items: Partial<Record<CropId, number>>;
    summary: string;
  };
  animalProduction: {
    coins: number;
    goods: Partial<Record<AnimalId, number>>;
    summary: string;
  };
  resourceGenerator: {
    sunDrops: number;
    petTreats: number;
    fertilizer: number;
    summary: string;
  };
  mysteryEggGarden: {
    eggs: Partial<Record<EggType, number>>;
    summary: string;
  };
  petItemDiscovery: {
    coins: number;
    evolutionEssence: number;
    petTreats: number;
    summary: string;
  };
}

export interface OfflineRewardPreview {
  eligible: boolean;
  offlineSeconds: number;
  cappedSeconds: number;
  capHours: number;
  wasCapped: boolean;
  lastLoginAt: number;
  serverNow: number;
  totalCoins: number;
  totalXp: number;
  breakdown: IdleSourcesBreakdown;
}

export interface ClaimHistoryEntry {
  id: string;
  claimedAt: number;
  type: 'offline_idle' | 'quest' | 'event' | 'shop_sell';
  summary: string;
  coinsEarned: number;
  eggsEarned?: Partial<Record<EggType, number>>;
}

export interface HatchHistoryEntry {
  id: string;
  hatchedAt: number;
  eggType: EggType;
  resultKind: 'pet' | 'item';
  resultLabel: string;
  rarity: PetRarity;
  petSpeciesId?: string;
}

export type FishId =
  | 'carp'
  | 'river_trout'
  | 'cherry_koi'
  | 'sun_perch'
  | 'rain_catfish'
  | 'maple_bass'
  | 'frost_pike'
  | 'starlight_sturgeon';

export type MaterialId =
  | 'stone'
  | 'hardwood'
  | 'copperOre'
  | 'ironOre'
  | 'goldOre'
  | 'crystalShard'
  | 'bait'
  | 'berryTart'
  | 'coal'
  | 'granite'
  | 'copperBar'
  | 'ironBar'
  | 'goldBar';

export type CookedDishId =
  | 'pumpkin_soup'
  | 'berry_parfait'
  | 'fish_stew'
  | 'starlight_tea'
  | 'miner_bento';

export type RelicId =
  | 'ancient_windmill_gear'
  | 'crystal_rose_seed'
  | 'starlight_compass'
  | 'golden_ledger'
  | 'beast_whisper_flute'
  | 'master_spatula'
  | 'obsidian_pickaxe';

export type CraftItemId =
  | 'wood_fence'
  | 'stone_path'
  | 'glow_lantern'
  | 'flower_planter'
  | 'sprinkler_basic'
  | 'cheese_press'
  | 'pet_statue';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface PlacedStructure {
  uid: string;
  itemId: CraftItemId;
  col: number;
  row: number;
  placedAt: number;
}

export interface FishingSession {
  sessionId: string;
  fishId: FishId;
  hasTreasure: boolean;
  difficulty: number;
  erratic: number;
  barSize: number;
  createdAt: number;
}

export type MineTileKind =
  | 'empty'
  | 'stone'
  | 'copper'
  | 'iron'
  | 'gold'
  | 'crystal'
  | 'geode'
  | 'ladder';

export interface MineTile {
  index: number;
  col: number;
  row: number;
  kind: MineTileKind;
  hp: number;
  maxHp: number;
  revealedLadder?: boolean;
}

export interface MineFloorState {
  floor: number;
  seed: number;
  ladderFound: boolean;
  tiles: MineTile[];
}

export type QuarryNodeKind =
  | 'boulder'
  | 'pine_tree'
  | 'copper_vein'
  | 'iron_vein'
  | 'coal_seam';

export interface QuarryNodeState {
  id: string;
  kind: QuarryNodeKind;
  col: number;
  row: number;
  hp: number;
  maxHp: number;
  respawnsAt: number | null;
}

export interface SmeltJob {
  uid: string;
  barId: 'copperBar' | 'ironBar' | 'goldBar';
  startedAt: number;
  completesAt: number;
}

export interface DailyMarketBonus {
  daySeed: number;
  featuredCropId: CropId;
  featuredFishId: FishId;
  bonusPct: number;
}

export interface PublicFarmPlotPreview {
  index: number;
  cropId: CropId | null;
  watered: boolean;
  ready: boolean;
}

export interface PublicFarmSnapshot {
  ownerUid: string;
  ownerName: string;
  farmName: string;
  level: number;
  season: SeasonId;
  weather: WeatherType;
  minuteOfDay: number;
  placedStructures: PlacedStructure[];
  plotsPreview: PublicFarmPlotPreview[];
  waterHelpsReceived: number;
  updatedAt: number;
}

export interface PlayerFarmState {
  playerId: string;
  farmName: string;
  level: number;
  xp: number;
  coins: number;
  stamina: number;
  maxStamina: number;
  deepestMineFloor: number;
  currentZone: WorldZoneId;
  resources: Record<ResourceId, number>;
  seeds: Record<CropId, number>;
  harvestedCrops: Record<CropId, number>;
  animalGoods: Record<AnimalId, number>;
  eggs: Record<EggType, number>;
  fishInventory: Record<string, number>;
  materials: Record<MaterialId, number>;
  cookedDishes: Record<CookedDishId, number>;
  craftedDecor: Record<CraftItemId, number>;
  placedStructures: PlacedStructure[];
  quarryNodes: QuarryNodeState[];
  smeltJobs: SmeltJob[];
  unlockedRecipes: string[];
  relics: RelicId[];
  dailyMarketBonus: DailyMarketBonus;
  plots: FarmPlot[];
  pens: AnimalPen[];
  incubators: IncubatorSlot[];
  pets: PetInstance[];
  equippedPetUids: string[];
  discoveredSpeciesIds: string[];
  quests: Quest[];
  events: RandomEvent[];
  offlineCapTier: number; // 0: 8h, 1: 12h, 2: 16h, 3: 24h
  lastLoginAt: number;
  lastServerSyncAt: number;
  lastIdleClaimAt: number;
  totalEggsHatched: number;
  totalCropsHarvested: number;
  totalEventsCompleted: number;
  claimHistory: ClaimHistoryEntry[];
  hatchHistory: HatchHistoryEntry[];
  processedActionIds: string[];
  worldCalendar: WorldCalendarState;
  npcRelations: Record<NpcId, NpcRelationState>;
  npcStories: Record<NpcId, NpcStoryState>;
}

export interface PetBonusSummary {
  cropSpeedPct: number;
  coinBoostPct: number;
  animalYieldPct: number;
  itemLuckPct: number;
  eggLuckPct: number;
  xpBoostPct: number;
}
