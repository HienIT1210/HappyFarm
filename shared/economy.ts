import {
  AnimalConfig,
  AnimalId,
  CropConfig,
  CropId,
  EggConfig,
  EggType,
  EventType,
  PetRarity,
  PetSpecies,
  ResourceId,
} from './types';

export const ECONOMY_LIMITS = {
  MAX_COINS: 9_999_999,
  MAX_RESOURCE_STACK: 500,
  MAX_EGG_STACK_PER_TYPE: 50,
  MAX_PET_ROSTER: 60,
  MAX_EQUIPPED_PETS: 3,
  MAX_CROP_STACK: 500,
  MAX_IDLE_COINS_PER_HOUR_BASE: 420,
  MAX_OFFLINE_CAP_HOURS: 24,
  MIN_OFFLINE_CLAIM_SECONDS: 45,
  FUSION_COST_PETS: 3,
};

export const OFFLINE_CAP_TIERS = [
  { tier: 0, hours: 8, label: '8 Hours (Standard Barn)', upgradeCost: 0 },
  { tier: 1, hours: 12, label: '12 Hours (Cozy Granary)', upgradeCost: 600 },
  { tier: 2, hours: 16, label: '16 Hours (Sunlit Silo)', upgradeCost: 1600 },
  { tier: 3, hours: 24, label: '24 Hours (Golden Homestead)', upgradeCost: 3800 },
] as const;

export const INCUBATOR_SLOT_COSTS: Record<number, number> = {
  0: 0,
  1: 0,
  2: 850,
  3: 2400,
};

export const RARITY_ORDER: PetRarity[] = [
  'Common',
  'Uncommon',
  'Rare',
  'Epic',
  'Legendary',
  'Mythical',
];

export const RARITY_COLORS: Record<
  PetRarity,
  { bg: string; border: string; text: string; glow: string; bar: string }
> = {
  Common: {
    bg: '#F2F5EC',
    border: '#C5D1B8',
    text: '#4A5D3F',
    glow: 'rgba(134, 179, 114, 0.35)',
    bar: '#7EA868',
  },
  Uncommon: {
    bg: '#EAF6F0',
    border: '#99D2B8',
    text: '#1F6A4A',
    glow: 'rgba(67, 170, 125, 0.38)',
    bar: '#3BA174',
  },
  Rare: {
    bg: '#EAF2FC',
    border: '#97BFE8',
    text: '#1E5594',
    glow: 'rgba(72, 138, 212, 0.42)',
    bar: '#4485CC',
  },
  Epic: {
    bg: '#F3ECF9',
    border: '#C5A3E6',
    text: '#673196',
    glow: 'rgba(147, 87, 204, 0.45)',
    bar: '#8E52C9',
  },
  Legendary: {
    bg: '#FDF5DF',
    border: '#EAC15A',
    text: '#925B0A',
    glow: 'rgba(234, 179, 8, 0.55)',
    bar: '#D99B16',
  },
  Mythical: {
    bg: '#FCEBF3',
    border: '#E596BE',
    text: '#96235E',
    glow: 'rgba(219, 80, 146, 0.58)',
    bar: '#CC4688',
  },
};

export const RESOURCE_META: Record<
  ResourceId,
  { name: string; unitPrice: number; description: string; color: string }
> = {
  sunDrops: {
    name: 'Sun Drops',
    unitPrice: 45,
    description: 'Speed up egg incubation by 60 seconds per drop.',
    color: '#D99B16',
  },
  petTreats: {
    name: 'Pet Treats',
    unitPrice: 35,
    description: 'Feed pets to gain XP and boost their passive farm skills.',
    color: '#D97757',
  },
  evolutionEssence: {
    name: 'Evolution Essence',
    unitPrice: 180,
    description: 'Precious botanical essence required for Pet Evolution.',
    color: '#8E52C9',
  },
  fertilizer: {
    name: 'Pastel Compost',
    unitPrice: 25,
    description: 'Instantly finishes growing crops on a farm plot.',
    color: '#5F8D4E',
  },
};

export const SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter'] as const;
export const DAYS_PER_SEASON = 14;
export const DAY_START_MINUTE = 360; // 06:00 AM
export const DAY_END_MINUTE = 1440; // 24:00 AM
export const GAME_MINUTES_PER_REAL_SECOND = 1.8; // ~10 real minutes per in-game day

export const SEASON_META: Record<
  'spring' | 'summer' | 'autumn' | 'winter',
  { nameVi: string; badgeColor: string; textColor: string; description: string }
> = {
  spring: {
    nameVi: 'Mùa Xuân',
    badgeColor: '#FBCFE8',
    textColor: '#831843',
    description: 'Hoa anh đào nở rộ, cây dâu tây & lúa mì lớn nhanh hơn 25%.',
  },
  summer: {
    nameVi: 'Mùa Hạ',
    badgeColor: '#FDE68A',
    textColor: '#78350F',
    description: 'Nắng vàng rực rỡ, cà rốt nắng & dâu tây đạt sản lượng tối đa.',
  },
  autumn: {
    nameVi: 'Mùa Thu',
    badgeColor: '#FED7AA',
    textColor: '#7C2D12',
    description: 'Lá phong nhuộm vàng lối đi, bí ngô bơ & lúa mì chín rộ.',
  },
  winter: {
    nameVi: 'Mùa Đông',
    badgeColor: '#DBEAFE',
    textColor: '#1E3A8A',
    description: 'Tuyết trắng phủ mái ngói, đêm sao băng mang lại phép màu cho trái sao đêm.',
  },
};

export const WEATHER_META: Record<
  'sunny' | 'breeze' | 'rainy' | 'snowy' | 'meteor_night',
  { nameVi: string; shortVi: string; description: string }
> = {
  sunny: {
    nameVi: 'Nắng Ấm',
    shortVi: 'Nắng',
    description: 'Bầu trời quang đãng, tia nắng ấm áp khắp nông trại.',
  },
  breeze: {
    nameVi: 'Gió Nhẹ',
    shortVi: 'Gió mùa',
    description: 'Làn gió mang cánh hoa & lá mùa bay lượn nhẹ nhàng.',
  },
  rainy: {
    nameVi: 'Mưa Rào',
    shortVi: 'Mưa rào',
    description: 'Mưa tự động tưới ẩm toàn bộ ô đất trồng ngoài trời!',
  },
  snowy: {
    nameVi: 'Tuyết Rơi',
    shortVi: 'Tuyết rơi',
    description: 'Bông tuyết êm ái rơi xuống thung lũng mùa đông.',
  },
  meteor_night: {
    nameVi: 'Đêm Sao Băng',
    shortVi: 'Sao băng',
    description: 'Bầu trời đêm rực sáng sao băng và đom đóm quanh thung lũng.',
  },
};

export const CROPS: Record<CropId, CropConfig> = {
  wheat: {
    id: 'wheat',
    name: 'Honey Wheat',
    growSeconds: 20,
    seedCost: 10,
    sellPrice: 24,
    xpReward: 12,
    unlockLevel: 1,
    color: '#E9C46A',
    accentColor: '#C89B3C',
    description: 'Warm golden stalks that sway in the morning breeze.',
    favoriteSeasons: ['spring', 'summer', 'autumn'],
  },
  strawberry: {
    id: 'strawberry',
    name: 'Blush Berry',
    growSeconds: 40,
    seedCost: 22,
    sellPrice: 54,
    xpReward: 22,
    unlockLevel: 1,
    color: '#E77B8B',
    accentColor: '#B84A5B',
    description: 'Sweet pastel strawberries favored by farm bunnies.',
    favoriteSeasons: ['spring', 'summer'],
  },
  sun_carrot: {
    id: 'sun_carrot',
    name: 'Sun Carrot',
    growSeconds: 65,
    seedCost: 38,
    sellPrice: 92,
    xpReward: 34,
    unlockLevel: 2,
    color: '#ED9455',
    accentColor: '#C9682B',
    description: 'Crisp sunlit roots packed with cozy energy.',
    favoriteSeasons: ['summer', 'autumn'],
  },
  golden_pumpkin: {
    id: 'golden_pumpkin',
    name: 'Butter Pumpkin',
    growSeconds: 110,
    seedCost: 70,
    sellPrice: 175,
    xpReward: 55,
    unlockLevel: 3,
    color: '#E8A838',
    accentColor: '#AE7214',
    description: 'Plump harvest pumpkins prized at the village market.',
    favoriteSeasons: ['autumn', 'winter'],
  },
  starfruit: {
    id: 'starfruit',
    name: 'Starlight Melon',
    growSeconds: 160,
    seedCost: 120,
    sellPrice: 310,
    xpReward: 85,
    unlockLevel: 5,
    color: '#73B3A4',
    accentColor: '#3C7A6B',
    description: 'Rare luminous fruit discovered during twilight showers.',
    favoriteSeasons: ['spring', 'summer', 'autumn', 'winter'],
  },
};

export const ANIMALS: Record<AnimalId, AnimalConfig> = {
  pastel_hen: {
    id: 'pastel_hen',
    name: 'Pastel Hen',
    productName: 'Warm Farm Egg',
    cycleSeconds: 45,
    buyCost: 180,
    productSellPrice: 34,
    xpReward: 18,
    unlockLevel: 1,
    color: '#F3D299',
    description: 'Cheerful feathered friend laying cozy breakfast eggs.',
  },
  woolly_sheep: {
    id: 'woolly_sheep',
    name: 'Cloud Sheep',
    productName: 'Fluffy Wool',
    cycleSeconds: 75,
    buyCost: 420,
    productSellPrice: 68,
    xpReward: 30,
    unlockLevel: 2,
    color: '#EDE7DF',
    description: 'Soft cloud-like fleece harvested gently every hour.',
  },
  spotted_cow: {
    id: 'spotted_cow',
    name: 'Clover Cow',
    productName: 'Cream Milk',
    cycleSeconds: 105,
    buyCost: 820,
    productSellPrice: 118,
    xpReward: 48,
    unlockLevel: 3,
    color: '#D8C7B4',
    description: 'Produces rich meadow milk for village bakeries.',
  },
  honey_alpaca: {
    id: 'honey_alpaca',
    name: 'Amber Alpaca',
    productName: 'Golden Yarn',
    cycleSeconds: 140,
    buyCost: 1500,
    productSellPrice: 210,
    xpReward: 75,
    unlockLevel: 4,
    color: '#E6B88A',
    description: 'Gentle orchard guardian spinning prized golden fleece.',
  },
};

export const PET_SPECIES: Record<string, PetSpecies> = {
  sprout_chick: {
    id: 'sprout_chick',
    name: 'Sprout Chick',
    rarity: 'Common',
    skillType: 'crop_speed',
    skillLabel: 'Crop Growth Speed',
    baseSkillPercent: 8,
    perLevelPercent: 2,
    baseStats: { vitality: 42, harvestPower: 55, luck: 30 },
    palette: { body: '#F7DC79', accent: '#7DB568', cheek: '#F0988C', aura: '#FAF0C4' },
    motif: 'chick',
    description: 'A cheerful yellow chick with a fresh clover sprout on its crown.',
    evolutions: [
      { stage: 1, name: 'Sprout Chick', title: 'Garden Hatchling', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Sunburst Hen', title: 'Meadow Tender', minLevel: 5, essenceCost: 2, coinCost: 280, statMultiplier: 1.45 },
      { stage: 3, name: 'Solar Rooster', title: 'Dawn Herald', minLevel: 10, essenceCost: 5, coinCost: 720, statMultiplier: 2.0 },
    ],
  },
  dew_bunny: {
    id: 'dew_bunny',
    name: 'Dew Bunny',
    rarity: 'Common',
    skillType: 'item_luck',
    skillLabel: 'Item Discovery Chance',
    baseSkillPercent: 7,
    perLevelPercent: 2,
    baseStats: { vitality: 46, harvestPower: 38, luck: 58 },
    palette: { body: '#F5D6C6', accent: '#E5989B', cheek: '#EA7A83', aura: '#FCEAE1' },
    motif: 'bunny',
    description: 'Hops along mossy borders sniffing out lost farm treasures.',
    evolutions: [
      { stage: 1, name: 'Dew Bunny', title: 'Clover Hopper', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Clover Hare', title: 'Forage Scout', minLevel: 5, essenceCost: 2, coinCost: 280, statMultiplier: 1.45 },
      { stage: 3, name: 'Moonlit Jackalope', title: 'Twilight Seeker', minLevel: 10, essenceCost: 5, coinCost: 720, statMultiplier: 2.0 },
    ],
  },
  pebble_piglet: {
    id: 'pebble_piglet',
    name: 'Pebble Piglet',
    rarity: 'Common',
    skillType: 'coin_boost',
    skillLabel: 'Market Sale Coins',
    baseSkillPercent: 6,
    perLevelPercent: 2,
    baseStats: { vitality: 58, harvestPower: 48, luck: 36 },
    palette: { body: '#F4BFC7', accent: '#D88290', cheek: '#E56D7E', aura: '#FCE4E8' },
    motif: 'piglet',
    description: 'Loves digging near old oak roots for shiny coins and truffles.',
    evolutions: [
      { stage: 1, name: 'Pebble Piglet', title: 'Truffle Sniffer', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Truffle Boar', title: 'Merchant Buddy', minLevel: 5, essenceCost: 2, coinCost: 300, statMultiplier: 1.45 },
      { stage: 3, name: 'Crystal Tusker', title: 'Vault Keeper', minLevel: 10, essenceCost: 5, coinCost: 750, statMultiplier: 2.0 },
    ],
  },
  honey_bee: {
    id: 'honey_bee',
    name: 'Honey Bee',
    rarity: 'Uncommon',
    skillType: 'crop_speed',
    skillLabel: 'Crop Growth Speed',
    baseSkillPercent: 12,
    perLevelPercent: 2.5,
    baseStats: { vitality: 52, harvestPower: 70, luck: 54 },
    palette: { body: '#F6CE62', accent: '#5D4433', cheek: '#F2947E', aura: '#FEF3CC' },
    motif: 'bee',
    description: 'Pollinates every flowerbed at sunrise so crops ripen faster.',
    evolutions: [
      { stage: 1, name: 'Honey Bee', title: 'Blossom Pollinator', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Amber Queen', title: 'Orchard Monarch', minLevel: 5, essenceCost: 3, coinCost: 420, statMultiplier: 1.5 },
      { stage: 3, name: 'Nectar Seraph', title: 'Golden Hive Spirit', minLevel: 10, essenceCost: 7, coinCost: 1100, statMultiplier: 2.1 },
    ],
  },
  moss_lamb: {
    id: 'moss_lamb',
    name: 'Moss Lamb',
    rarity: 'Uncommon',
    skillType: 'animal_yield',
    skillLabel: 'Animal Production Yield',
    baseSkillPercent: 13,
    perLevelPercent: 2.5,
    baseStats: { vitality: 74, harvestPower: 56, luck: 48 },
    palette: { body: '#EFEAE1', accent: '#83B271', cheek: '#EFA39A', aura: '#EBF4E7' },
    motif: 'lamb',
    description: 'Keeps the barn serene, soothing hens and cows into higher yields.',
    evolutions: [
      { stage: 1, name: 'Moss Lamb', title: 'Barn Comforter', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Meadow Ram', title: 'Pasture Shepherd', minLevel: 5, essenceCost: 3, coinCost: 420, statMultiplier: 1.5 },
      { stage: 3, name: 'Cloud Fleece Guardian', title: 'Sky Shepherd', minLevel: 10, essenceCost: 7, coinCost: 1100, statMultiplier: 2.1 },
    ],
  },
  berry_hedgehog: {
    id: 'berry_hedgehog',
    name: 'Berry Hedgehog',
    rarity: 'Uncommon',
    skillType: 'xp_boost',
    skillLabel: 'Farmer XP Gain',
    baseSkillPercent: 12,
    perLevelPercent: 2.5,
    baseStats: { vitality: 62, harvestPower: 60, luck: 62 },
    palette: { body: '#B98C72', accent: '#D86C84', cheek: '#EA909A', aura: '#F6E8EC' },
    motif: 'hedgehog',
    description: 'Collects sweet berries on its spines and shares farming wisdom.',
    evolutions: [
      { stage: 1, name: 'Berry Hedgehog', title: 'Orchard Scholar', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Bramble Sage', title: 'Harvest Mentor', minLevel: 5, essenceCost: 3, coinCost: 420, statMultiplier: 1.5 },
      { stage: 3, name: 'Elder Thistle', title: 'Grand Agronomist', minLevel: 10, essenceCost: 7, coinCost: 1100, statMultiplier: 2.1 },
    ],
  },
  pond_duckling: {
    id: 'pond_duckling',
    name: 'Pond Duckling',
    rarity: 'Rare',
    skillType: 'egg_luck',
    skillLabel: 'Mystery Egg Discovery',
    baseSkillPercent: 16,
    perLevelPercent: 3,
    baseStats: { vitality: 76, harvestPower: 68, luck: 84 },
    palette: { body: '#9ED2DF', accent: '#F2B84B', cheek: '#F29A9A', aura: '#E5F4F8' },
    motif: 'duckling',
    description: 'Splashes through shallow streams and paddles home with mystery eggs.',
    evolutions: [
      { stage: 1, name: 'Pond Duckling', title: 'Creek Explorer', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'River Mallard', title: 'Nest Pathfinder', minLevel: 5, essenceCost: 4, coinCost: 680, statMultiplier: 1.55 },
      { stage: 3, name: 'Azure Swan', title: 'Tidecaller', minLevel: 10, essenceCost: 9, coinCost: 1600, statMultiplier: 2.2 },
    ],
  },
  clover_calf: {
    id: 'clover_calf',
    name: 'Clover Calf',
    rarity: 'Rare',
    skillType: 'animal_yield',
    skillLabel: 'Animal Production Yield',
    baseSkillPercent: 18,
    perLevelPercent: 3,
    baseStats: { vitality: 95, harvestPower: 82, luck: 60 },
    palette: { body: '#F4EDE4', accent: '#6CA27C', cheek: '#ECA09A', aura: '#E9F5EE' },
    motif: 'calf',
    description: 'Spotted with four-leaf clovers that bless the whole animal barn.',
    evolutions: [
      { stage: 1, name: 'Clover Calf', title: 'Lucky Grazer', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Verdant Ox', title: 'Barn Steward', minLevel: 5, essenceCost: 4, coinCost: 680, statMultiplier: 1.55 },
      { stage: 3, name: 'Emerald Bull', title: 'Harvest Titan', minLevel: 10, essenceCost: 9, coinCost: 1600, statMultiplier: 2.2 },
    ],
  },
  sage_owl: {
    id: 'sage_owl',
    name: 'Sage Owl',
    rarity: 'Rare',
    skillType: 'xp_boost',
    skillLabel: 'Farmer XP Gain',
    baseSkillPercent: 18,
    perLevelPercent: 3,
    baseStats: { vitality: 72, harvestPower: 78, luck: 86 },
    palette: { body: '#A5B7C9', accent: '#6B7E94', cheek: '#E5A49D', aura: '#EAEFF5' },
    motif: 'owl',
    description: 'Watches over moonlit fields and turns every chore into mastery.',
    evolutions: [
      { stage: 1, name: 'Sage Owl', title: 'Barn Lookout', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Lantern Owl', title: 'Twilight Archivist', minLevel: 5, essenceCost: 4, coinCost: 680, statMultiplier: 1.55 },
      { stage: 3, name: 'Astral Strigid', title: 'Starlight Mentor', minLevel: 10, essenceCost: 9, coinCost: 1600, statMultiplier: 2.2 },
    ],
  },
  starlight_fox: {
    id: 'starlight_fox',
    name: 'Starlight Fox',
    rarity: 'Epic',
    skillType: 'coin_boost',
    skillLabel: 'Market Sale Coins',
    baseSkillPercent: 24,
    perLevelPercent: 3.5,
    baseStats: { vitality: 96, harvestPower: 108, luck: 115 },
    palette: { body: '#C6A4E6', accent: '#F8E3B4', cheek: '#EC8FA8', aura: '#F1E8FB' },
    motif: 'fox',
    description: 'A nimble violet fox whose fluffy tail shimmers during market days.',
    evolutions: [
      { stage: 1, name: 'Starlight Fox', title: 'Twilight Trickster', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Aurora Kitsune', title: 'Merchant Spirit', minLevel: 5, essenceCost: 6, coinCost: 1100, statMultiplier: 1.6 },
      { stage: 3, name: 'Astral Nine-Tail', title: 'Sovereign of Fortune', minLevel: 10, essenceCost: 12, coinCost: 2400, statMultiplier: 2.35 },
    ],
  },
  mist_fawn: {
    id: 'mist_fawn',
    name: 'Mist Fawn',
    rarity: 'Epic',
    skillType: 'item_luck',
    skillLabel: 'Item Discovery Chance',
    baseSkillPercent: 24,
    perLevelPercent: 3.5,
    baseStats: { vitality: 104, harvestPower: 98, luck: 120 },
    palette: { body: '#D3B8E0', accent: '#8CC4A8', cheek: '#F09CAE', aura: '#EFE8F6' },
    motif: 'deer',
    description: 'Brings morning mist that reveals hidden essences and rare relics.',
    evolutions: [
      { stage: 1, name: 'Mist Fawn', title: 'Grove Whisperer', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Sylvan Stag', title: 'Blossom Warden', minLevel: 5, essenceCost: 6, coinCost: 1100, statMultiplier: 1.6 },
      { stage: 3, name: 'Celestial Hart', title: 'Spirit of the Glade', minLevel: 10, essenceCost: 12, coinCost: 2400, statMultiplier: 2.35 },
    ],
  },
  solar_phoenix: {
    id: 'solar_phoenix',
    name: 'Solar Phoenix',
    rarity: 'Legendary',
    skillType: 'crop_speed',
    skillLabel: 'Crop Growth Speed',
    baseSkillPercent: 34,
    perLevelPercent: 4.5,
    baseStats: { vitality: 138, harvestPower: 155, luck: 132 },
    palette: { body: '#F4B956', accent: '#DE6E4B', cheek: '#F5977B', aura: '#FDF0CF' },
    motif: 'phoenix',
    description: 'Radiates gentle golden warmth, accelerating every crop across the valley.',
    evolutions: [
      { stage: 1, name: 'Sun Ember Chick', title: 'Golden Spark', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Solar Phoenix', title: 'Sunbeam Herald', minLevel: 5, essenceCost: 9, coinCost: 1800, statMultiplier: 1.65 },
      { stage: 3, name: 'Aurelia Firebird', title: 'Eternal Summer', minLevel: 10, essenceCost: 18, coinCost: 3800, statMultiplier: 2.5 },
    ],
  },
  golden_mooncat: {
    id: 'golden_mooncat',
    name: 'Gilded Mooncat',
    rarity: 'Legendary',
    skillType: 'egg_luck',
    skillLabel: 'Mystery Egg Discovery',
    baseSkillPercent: 32,
    perLevelPercent: 4.5,
    baseStats: { vitality: 130, harvestPower: 142, luck: 160 },
    palette: { body: '#F5D68B', accent: '#8E6CB8', cheek: '#F29DA8', aura: '#FCF2D9' },
    motif: 'mooncat',
    description: 'Naps beside mossy nests and draws rare Mystery Eggs into the garden.',
    evolutions: [
      { stage: 1, name: 'Gilded Kitten', title: 'Nest Whisperer', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Gilded Mooncat', title: 'Garden Oracle', minLevel: 5, essenceCost: 9, coinCost: 1800, statMultiplier: 1.65 },
      { stage: 3, name: 'Crown Sphinx', title: 'Keeper of Shells', minLevel: 10, essenceCost: 18, coinCost: 3800, statMultiplier: 2.5 },
    ],
  },
  blossom_dragon: {
    id: 'blossom_dragon',
    name: 'Blossom Dragon',
    rarity: 'Mythical',
    skillType: 'coin_boost',
    skillLabel: 'Market Sale Coins',
    baseSkillPercent: 45,
    perLevelPercent: 6,
    baseStats: { vitality: 185, harvestPower: 195, luck: 190 },
    palette: { body: '#ECA4C5', accent: '#79B69A', cheek: '#E8739A', aura: '#FCE6F1' },
    motif: 'dragon',
    description: 'A mythical orchard dragon whose petal breath turns harvests to fortune.',
    evolutions: [
      { stage: 1, name: 'Petal Dragonet', title: 'Mythic Hatchling', minLevel: 1, essenceCost: 0, coinCost: 0, statMultiplier: 1 },
      { stage: 2, name: 'Blossom Drake', title: 'Spring Sovereign', minLevel: 5, essenceCost: 14, coinCost: 2800, statMultiplier: 1.75 },
      { stage: 3, name: 'Verdant Elder Dragon', title: 'Guardian of Happy Farm', minLevel: 10, essenceCost: 26, coinCost: 5600, statMultiplier: 2.7 },
    ],
  },
};

export const EGG_CONFIGS: Record<EggType, EggConfig> = {
  common: {
    type: 'common',
    name: 'Common Egg',
    rarity: 'Common',
    incubationSeconds: 30,
    shopPrice: 120,
    unlockLevel: 1,
    primaryColor: '#EAE6D8',
    secondaryColor: '#90B483',
    glowColor: 'rgba(144, 180, 131, 0.45)',
    imageUrl: '/src/assets/images/egg_common_pastel_1796118360137.jpg',
    description: 'Warm speckled meadow egg laid near sunlit haystacks.',
    dropPool: [
      { id: 'c_chick', kind: 'pet', speciesId: 'sprout_chick', rarity: 'Common', label: 'Sprout Chick', weightBp: 2400 },
      { id: 'c_bunny', kind: 'pet', speciesId: 'dew_bunny', rarity: 'Common', label: 'Dew Bunny', weightBp: 2200 },
      { id: 'c_piglet', kind: 'pet', speciesId: 'pebble_piglet', rarity: 'Common', label: 'Pebble Piglet', weightBp: 1900 },
      { id: 'c_bee', kind: 'pet', speciesId: 'honey_bee', rarity: 'Uncommon', label: 'Honey Bee', weightBp: 700 },
      { id: 'c_lamb', kind: 'pet', speciesId: 'moss_lamb', rarity: 'Uncommon', label: 'Moss Lamb', weightBp: 500 },
      { id: 'c_treats', kind: 'item', itemId: 'petTreats', itemAmount: 4, rarity: 'Common', label: '4x Pet Treats', weightBp: 1300 },
      { id: 'c_sun', kind: 'item', itemId: 'sunDrops', itemAmount: 2, rarity: 'Common', label: '2x Sun Drops', weightBp: 1000 },
    ],
  },
  uncommon: {
    type: 'uncommon',
    name: 'Uncommon Egg',
    rarity: 'Uncommon',
    incubationSeconds: 90,
    shopPrice: 320,
    unlockLevel: 2,
    primaryColor: '#CBEBD9',
    secondaryColor: '#5BA37D',
    glowColor: 'rgba(91, 163, 125, 0.48)',
    description: 'Mint-tinted shell glowing softly beneath clover leaves.',
    dropPool: [
      { id: 'u_chick', kind: 'pet', speciesId: 'sprout_chick', rarity: 'Common', label: 'Sprout Chick', weightBp: 1300 },
      { id: 'u_bunny', kind: 'pet', speciesId: 'dew_bunny', rarity: 'Common', label: 'Dew Bunny', weightBp: 1200 },
      { id: 'u_bee', kind: 'pet', speciesId: 'honey_bee', rarity: 'Uncommon', label: 'Honey Bee', weightBp: 2000 },
      { id: 'u_lamb', kind: 'pet', speciesId: 'moss_lamb', rarity: 'Uncommon', label: 'Moss Lamb', weightBp: 1700 },
      { id: 'u_hedge', kind: 'pet', speciesId: 'berry_hedgehog', rarity: 'Uncommon', label: 'Berry Hedgehog', weightBp: 1500 },
      { id: 'u_duck', kind: 'pet', speciesId: 'pond_duckling', rarity: 'Rare', label: 'Pond Duckling', weightBp: 800 },
      { id: 'u_treats', kind: 'item', itemId: 'petTreats', itemAmount: 7, rarity: 'Uncommon', label: '7x Pet Treats', weightBp: 1500 },
    ],
  },
  rare: {
    type: 'rare',
    name: 'Rare Egg',
    rarity: 'Rare',
    incubationSeconds: 240,
    shopPrice: 780,
    unlockLevel: 3,
    primaryColor: '#CCE2F8',
    secondaryColor: '#4A89CF',
    glowColor: 'rgba(74, 137, 207, 0.5)',
    description: 'Sky-blue shell swirled with brook mist and morning dew.',
    dropPool: [
      { id: 'r_bee', kind: 'pet', speciesId: 'honey_bee', rarity: 'Uncommon', label: 'Honey Bee', weightBp: 1200 },
      { id: 'r_lamb', kind: 'pet', speciesId: 'moss_lamb', rarity: 'Uncommon', label: 'Moss Lamb', weightBp: 1000 },
      { id: 'r_hedge', kind: 'pet', speciesId: 'berry_hedgehog', rarity: 'Uncommon', label: 'Berry Hedgehog', weightBp: 1000 },
      { id: 'r_duck', kind: 'pet', speciesId: 'pond_duckling', rarity: 'Rare', label: 'Pond Duckling', weightBp: 1800 },
      { id: 'r_calf', kind: 'pet', speciesId: 'clover_calf', rarity: 'Rare', label: 'Clover Calf', weightBp: 1600 },
      { id: 'r_owl', kind: 'pet', speciesId: 'sage_owl', rarity: 'Rare', label: 'Sage Owl', weightBp: 1400 },
      { id: 'r_fox', kind: 'pet', speciesId: 'starlight_fox', rarity: 'Epic', label: 'Starlight Fox', weightBp: 800 },
      { id: 'r_essence', kind: 'item', itemId: 'evolutionEssence', itemAmount: 2, rarity: 'Rare', label: '2x Evolution Essence', weightBp: 1200 },
    ],
  },
  epic: {
    type: 'epic',
    name: 'Epic Egg',
    rarity: 'Epic',
    incubationSeconds: 480,
    shopPrice: 1800,
    unlockLevel: 4,
    primaryColor: '#E5D3F8',
    secondaryColor: '#8E52C9',
    glowColor: 'rgba(142, 82, 201, 0.52)',
    description: 'Velvet lavender shell hums with twilight orchard magic.',
    dropPool: [
      { id: 'e_duck', kind: 'pet', speciesId: 'pond_duckling', rarity: 'Rare', label: 'Pond Duckling', weightBp: 1300 },
      { id: 'e_calf', kind: 'pet', speciesId: 'clover_calf', rarity: 'Rare', label: 'Clover Calf', weightBp: 1200 },
      { id: 'e_owl', kind: 'pet', speciesId: 'sage_owl', rarity: 'Rare', label: 'Sage Owl', weightBp: 1000 },
      { id: 'e_fox', kind: 'pet', speciesId: 'starlight_fox', rarity: 'Epic', label: 'Starlight Fox', weightBp: 2500 },
      { id: 'e_fawn', kind: 'pet', speciesId: 'mist_fawn', rarity: 'Epic', label: 'Mist Fawn', weightBp: 2200 },
      { id: 'e_phoenix', kind: 'pet', speciesId: 'solar_phoenix', rarity: 'Legendary', label: 'Solar Phoenix', weightBp: 400 },
      { id: 'e_mooncat', kind: 'pet', speciesId: 'golden_mooncat', rarity: 'Legendary', label: 'Gilded Mooncat', weightBp: 400 },
      { id: 'e_essence', kind: 'item', itemId: 'evolutionEssence', itemAmount: 4, rarity: 'Epic', label: '4x Evolution Essence', weightBp: 1000 },
    ],
  },
  legendary: {
    type: 'legendary',
    name: 'Legendary Egg',
    rarity: 'Legendary',
    incubationSeconds: 900,
    shopPrice: 4200,
    unlockLevel: 6,
    primaryColor: '#FDE8B0',
    secondaryColor: '#D99B16',
    glowColor: 'rgba(217, 155, 22, 0.6)',
    imageUrl: '/src/assets/images/egg_legendary_golden_1796118361112.jpg',
    description: 'Embossed in warm harvest gold with sun-leaf filigree.',
    dropPool: [
      { id: 'l_fox', kind: 'pet', speciesId: 'starlight_fox', rarity: 'Epic', label: 'Starlight Fox', weightBp: 1800 },
      { id: 'l_fawn', kind: 'pet', speciesId: 'mist_fawn', rarity: 'Epic', label: 'Mist Fawn', weightBp: 1600 },
      { id: 'l_phoenix', kind: 'pet', speciesId: 'solar_phoenix', rarity: 'Legendary', label: 'Solar Phoenix', weightBp: 2700 },
      { id: 'l_mooncat', kind: 'pet', speciesId: 'golden_mooncat', rarity: 'Legendary', label: 'Gilded Mooncat', weightBp: 2500 },
      { id: 'l_dragon', kind: 'pet', speciesId: 'blossom_dragon', rarity: 'Mythical', label: 'Blossom Dragon', weightBp: 600 },
      { id: 'l_essence', kind: 'item', itemId: 'evolutionEssence', itemAmount: 8, rarity: 'Legendary', label: '8x Evolution Essence', weightBp: 800 },
    ],
  },
  mythical: {
    type: 'mythical',
    name: 'Mythical Egg',
    rarity: 'Mythical',
    incubationSeconds: 1800,
    shopPrice: null,
    unlockLevel: 8,
    primaryColor: '#F7D2E6',
    secondaryColor: '#8B5EA8',
    glowColor: 'rgba(204, 70, 136, 0.65)',
    imageUrl: '/src/assets/images/egg_mythical_celestial_1796118362875.jpg',
    description: 'Celestial moon-etched egg forged only by events, quests, or fusion.',
    dropPool: [
      { id: 'm_phoenix', kind: 'pet', speciesId: 'solar_phoenix', rarity: 'Legendary', label: 'Solar Phoenix', weightBp: 2200 },
      { id: 'm_mooncat', kind: 'pet', speciesId: 'golden_mooncat', rarity: 'Legendary', label: 'Gilded Mooncat', weightBp: 2000 },
      { id: 'm_dragon', kind: 'pet', speciesId: 'blossom_dragon', rarity: 'Mythical', label: 'Blossom Dragon', weightBp: 5000 },
      { id: 'm_essence', kind: 'item', itemId: 'evolutionEssence', itemAmount: 14, rarity: 'Mythical', label: '14x Evolution Essence', weightBp: 800 },
    ],
  },
  event: {
    type: 'event',
    name: 'Event Egg',
    rarity: 'Epic',
    incubationSeconds: 180,
    shopPrice: null,
    unlockLevel: 1,
    primaryColor: '#FBE0D4',
    secondaryColor: '#DE6B7E',
    glowColor: 'rgba(222, 107, 126, 0.56)',
    description: 'Festival-ribboned egg awarded exclusively during Random Farm Events.',
    dropPool: [
      { id: 'ev_duck', kind: 'pet', speciesId: 'pond_duckling', rarity: 'Rare', label: 'Pond Duckling', weightBp: 1500 },
      { id: 'ev_owl', kind: 'pet', speciesId: 'sage_owl', rarity: 'Rare', label: 'Sage Owl', weightBp: 1500 },
      { id: 'ev_fox', kind: 'pet', speciesId: 'starlight_fox', rarity: 'Epic', label: 'Starlight Fox', weightBp: 2000 },
      { id: 'ev_fawn', kind: 'pet', speciesId: 'mist_fawn', rarity: 'Epic', label: 'Mist Fawn', weightBp: 1800 },
      { id: 'ev_phoenix', kind: 'pet', speciesId: 'solar_phoenix', rarity: 'Legendary', label: 'Solar Phoenix', weightBp: 900 },
      { id: 'ev_mooncat', kind: 'pet', speciesId: 'golden_mooncat', rarity: 'Legendary', label: 'Gilded Mooncat', weightBp: 900 },
      { id: 'ev_dragon', kind: 'pet', speciesId: 'blossom_dragon', rarity: 'Mythical', label: 'Blossom Dragon', weightBp: 600 },
      { id: 'ev_sundrops', kind: 'item', itemId: 'sunDrops', itemAmount: 8, rarity: 'Epic', label: '8x Sun Drops', weightBp: 800 },
    ],
  },
};

export interface EventTemplate {
  type: EventType;
  title: string;
  storyLore: string;
  spawnCondition: string;
  durationSeconds: number;
  objectiveLabel: string;
  targetProgress: number;
  rewards: {
    coins: number;
    sunDrops: number;
    petTreats: number;
    eggType?: EggType;
    eggCount?: number;
  };
}

export const EVENT_TEMPLATES: Record<EventType, EventTemplate> = {
  golden_egg_hunt: {
    type: 'golden_egg_hunt',
    title: 'Golden Egg Hunt',
    storyLore: 'Warm dawn light glints off hidden straw nests scattered behind the apple orchard.',
    spawnCondition: 'Morning sunbeams · Farm Lv. 1+',
    durationSeconds: 3600,
    objectiveLabel: 'Search orchard nests',
    targetProgress: 5,
    rewards: { coins: 420, sunDrops: 5, petTreats: 6, eggType: 'rare', eggCount: 1 },
  },
  treasure_hunt: {
    type: 'treasure_hunt',
    title: 'Treasure Hunt',
    storyLore: 'Your barn pets uncovered weathered brass map scraps near the stone bridge.',
    spawnCondition: '1+ Pet equipped · Clear weather',
    durationSeconds: 4200,
    objectiveLabel: 'Dig meadow clues',
    targetProgress: 5,
    rewards: { coins: 580, sunDrops: 4, petTreats: 8, eggType: 'event', eggCount: 1 },
  },
  meteor_shower: {
    type: 'meteor_shower',
    title: 'Meteor Shower',
    storyLore: 'Pastel starlight pebbles drift softly onto the pasture, charging eggs with cosmic warmth.',
    spawnCondition: 'Twilight sky · Incubation active',
    durationSeconds: 3000,
    objectiveLabel: 'Collect fallen stardust',
    targetProgress: 4,
    rewards: { coins: 350, sunDrops: 10, petTreats: 5, eggType: 'epic', eggCount: 1 },
  },
  lucky_rain: {
    type: 'lucky_rain',
    title: 'Lucky Rain',
    storyLore: 'Gentle silver rain sprinkles clover fields, hydrating every crop bed across the valley.',
    spawnCondition: 'Midday breeze · 2+ Crops planted',
    durationSeconds: 3600,
    objectiveLabel: 'Catch raindrop jars',
    targetProgress: 4,
    rewards: { coins: 320, sunDrops: 6, petTreats: 8, eggType: 'uncommon', eggCount: 2 },
  },
  golden_chicken: {
    type: 'golden_chicken',
    title: 'Golden Chicken',
    storyLore: 'A shimmering heirloom hen wandered into the coop and leaves gilded feathers wherever she struts.',
    spawnCondition: 'Animal Barn unlocked · Farm Lv. 1+',
    durationSeconds: 3300,
    objectiveLabel: 'Gather gilded feathers',
    targetProgress: 5,
    rewards: { coins: 650, sunDrops: 4, petTreats: 6, eggType: 'legendary', eggCount: 1 },
  },
  pet_parade: {
    type: 'pet_parade',
    title: 'Pet Parade',
    storyLore: 'Companions across Happy Farm gather along the cobblestone lane wearing daisy garlands.',
    spawnCondition: '2+ Pets in roster',
    durationSeconds: 3600,
    objectiveLabel: 'Cheer parade floats',
    targetProgress: 5,
    rewards: { coins: 400, sunDrops: 5, petTreats: 14, eggType: 'event', eggCount: 1 },
  },
  mystery_merchant: {
    type: 'mystery_merchant',
    title: 'Mystery Merchant',
    storyLore: 'Barnaby’s pastel caravan rolled over the bridge carrying curiosities and rare shells.',
    spawnCondition: 'Valley road open · Farm Lv. 2+',
    durationSeconds: 4500,
    objectiveLabel: 'Complete caravan trades',
    targetProgress: 4,
    rewards: { coins: 740, sunDrops: 6, petTreats: 6, eggType: 'epic', eggCount: 1 },
  },
  rare_seed_discovery: {
    type: 'rare_seed_discovery',
    title: 'Rare Seed Discovery',
    storyLore: 'Songbirds dropped luminous heirloom seeds along the fence beside the Mystery Egg Garden.',
    spawnCondition: '3+ Crops harvested',
    durationSeconds: 3900,
    objectiveLabel: 'Sprout heirloom samples',
    targetProgress: 5,
    rewards: { coins: 480, sunDrops: 7, petTreats: 7, eggType: 'rare', eggCount: 1 },
  },
};

export function verifyEconomyPools(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  (Object.keys(EGG_CONFIGS) as EggType[]).forEach((eggType) => {
    const cfg = EGG_CONFIGS[eggType];
    const sum = cfg.dropPool.reduce((acc, entry) => acc + entry.weightBp, 0);
    if (sum !== 10000) {
      errors.push(`Egg ${eggType} dropPool sums to ${sum}bp instead of 10000bp`);
    }
  });
  return { valid: errors.length === 0, errors };
}

export function getPublishedRarityRates(eggType: EggType): Record<PetRarity, number> {
  const cfg = EGG_CONFIGS[eggType];
  const totals: Record<PetRarity, number> = {
    Common: 0,
    Uncommon: 0,
    Rare: 0,
    Epic: 0,
    Legendary: 0,
    Mythical: 0,
  };
  for (const entry of cfg.dropPool) {
    totals[entry.rarity] += entry.weightBp / 100;
  }
  return totals;
}
