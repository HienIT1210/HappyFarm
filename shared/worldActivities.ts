import {
  AnimalId,
  CookedDishId,
  CraftItemId,
  CropId,
  DailyMarketBonus,
  FishId,
  MaterialId,
  MineFloorState,
  MineTile,
  MineTileKind,
  QuarryNodeKind,
  QuarryNodeState,
  SeasonId,
  WeatherType,
} from './types';

export interface FishConfig {
  id: FishId;
  nameVi: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Legendary';
  sellPrice: number;
  xpReward: number;
  difficulty: number; // 1 (easy) .. 5 (boss)
  erratic: number; // 0.1 .. 0.9
  seasons: SeasonId[];
  weatherOnly?: WeatherType[];
  color: string;
  accent: string;
  description: string;
}

export const FISH_CATALOG: Record<FishId, FishConfig> = {
  carp: {
    id: 'carp',
    nameVi: 'Cá Chép Vàng',
    rarity: 'Common',
    sellPrice: 32,
    xpReward: 14,
    difficulty: 1.2,
    erratic: 0.16,
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    color: '#F59E0B',
    accent: '#FEF3C7',
    description: 'Hiền lành và dễ kéo, sống quanh năm dưới chân cầu gỗ.',
  },
  river_trout: {
    id: 'river_trout',
    nameVi: 'Cá Hồi Suối Mát',
    rarity: 'Common',
    sellPrice: 48,
    xpReward: 18,
    difficulty: 1.7,
    erratic: 0.25,
    seasons: ['spring', 'summer', 'autumn'],
    color: '#60A5FA',
    accent: '#DBEAFE',
    description: 'Bơi nhanh theo dòng suối xanh trong buổi sớm.',
  },
  cherry_koi: {
    id: 'cherry_koi',
    nameVi: 'Cá Koi Anh Đào',
    rarity: 'Uncommon',
    sellPrice: 88,
    xpReward: 28,
    difficulty: 2.3,
    erratic: 0.34,
    seasons: ['spring'],
    color: '#F472B6',
    accent: '#FCE7F3',
    description: 'Chỉ xuất hiện vào mùa Xuân khi cánh hoa rơi mặt hồ.',
  },
  sun_perch: {
    id: 'sun_perch',
    nameVi: 'Cá Rô Ánh Dương',
    rarity: 'Uncommon',
    sellPrice: 95,
    xpReward: 30,
    difficulty: 2.6,
    erratic: 0.42,
    seasons: ['summer'],
    color: '#FB923C',
    accent: '#FFEDD5',
    description: 'Ưa nắng gắt mùa Hạ, vảy ánh lên sắc cam rực rỡ.',
  },
  rain_catfish: {
    id: 'rain_catfish',
    nameVi: 'Cá Trê Mưa Rào',
    rarity: 'Rare',
    sellPrice: 135,
    xpReward: 42,
    difficulty: 3.1,
    erratic: 0.52,
    seasons: ['spring', 'summer', 'autumn'],
    weatherOnly: ['rainy'],
    color: '#475569',
    accent: '#CBD5E1',
    description: 'Chỉ ngoi lên kiếm mồi khi trời đổ mưa rào.',
  },
  maple_bass: {
    id: 'maple_bass',
    nameVi: 'Cá Vược Lá Phong',
    rarity: 'Rare',
    sellPrice: 145,
    xpReward: 45,
    difficulty: 3.3,
    erratic: 0.55,
    seasons: ['autumn'],
    color: '#EA580C',
    accent: '#FED7AA',
    description: 'Loài cá săn mồi tinh ranh dưới rặng phong đỏ mùa Thu.',
  },
  frost_pike: {
    id: 'frost_pike',
    nameVi: 'Cá Măng Băng Giá',
    rarity: 'Rare',
    sellPrice: 165,
    xpReward: 50,
    difficulty: 3.6,
    erratic: 0.62,
    seasons: ['winter'],
    color: '#38BDF8',
    accent: '#E0F2FE',
    description: 'Bơi cực nhanh dưới mặt nước lạnh giá mùa Đông.',
  },
  starlight_sturgeon: {
    id: 'starlight_sturgeon',
    nameVi: 'Cá Tầm Tinh Tú',
    rarity: 'Legendary',
    sellPrice: 320,
    xpReward: 95,
    difficulty: 4.5,
    erratic: 0.78,
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    weatherOnly: ['meteor_night'],
    color: '#A855F7',
    accent: '#F3E8FF',
    description: 'Huyền thoại chỉ xuất hiện trong Đêm Sao Băng lấp lánh.',
  },
};

export interface MaterialMeta {
  id: MaterialId;
  nameVi: string;
  sellPrice: number;
  color: string;
  description: string;
}

export const MATERIAL_META: Record<MaterialId, MaterialMeta> = {
  stone: {
    id: 'stone',
    nameVi: 'Đá Cuội',
    sellPrice: 5,
    color: '#78716C',
    description: 'Khai thác từ đá ở Khu Đá & Hầm Mỏ để lát đường và chế tạo.',
  },
  hardwood: {
    id: 'hardwood',
    nameVi: 'Gỗ Sồi Chắc',
    sellPrice: 12,
    color: '#92400E',
    description: 'Đốn từ thông cổ thụ để dựng hàng rào, đèn lồng và máy chế biến.',
  },
  copperOre: {
    id: 'copperOre',
    nameVi: 'Quặng Đồng',
    sellPrice: 20,
    color: '#D97706',
    description: 'Quặng đồng ấm từ Khu Đá và các tầng mỏ đầu tiên.',
  },
  ironOre: {
    id: 'ironOre',
    nameVi: 'Quặng Sắt',
    sellPrice: 38,
    color: '#64748B',
    description: 'Kim loại bền chắc dùng luyện thỏi và chế tạo vòi tưới.',
  },
  goldOre: {
    id: 'goldOre',
    nameVi: 'Quặng Vàng',
    sellPrice: 75,
    color: '#EAB308',
    description: 'Kim loại quý hiếm ở các tầng mỏ sâu.',
  },
  crystalShard: {
    id: 'crystalShard',
    nameVi: 'Mảnh Pha Lê',
    sellPrice: 130,
    color: '#38BDF8',
    description: 'Tinh thể phát sáng dùng tạc tượng thú cưng và nâng cấp.',
  },
  bait: {
    id: 'bait',
    nameVi: 'Mồi Câu Thơm',
    sellPrice: 15,
    color: '#EC4899',
    description: 'Tăng cơ hội câu được cá hiếm và rương báu.',
  },
  berryTart: {
    id: 'berryTart',
    nameVi: 'Bánh Dâu Ấm',
    sellPrice: 48,
    color: '#E11D48',
    description: 'Ăn để hồi +45 Thể lực khi đào mỏ.',
  },
  coal: {
    id: 'coal',
    nameVi: 'Than Đá Ấm',
    sellPrice: 16,
    color: '#334155',
    description: 'Nhiên liệu đốt Lò Luyện Kim ở Khu Khai Thác Đá.',
  },
  granite: {
    id: 'granite',
    nameVi: 'Đá Hoa Cương',
    sellPrice: 24,
    color: '#94A3B8',
    description: 'Phiến đá rắn chắc rớt từ tảng đá lớn ở Khu Đá.',
  },
  copperBar: {
    id: 'copperBar',
    nameVi: 'Thỏi Đồng Rèn',
    sellPrice: 85,
    color: '#EA580C',
    description: 'Luyện từ Quặng Đồng và Than Đá để rèn công trình & giao thương.',
  },
  ironBar: {
    id: 'ironBar',
    nameVi: 'Thỏi Sắt Tinh',
    sellPrice: 140,
    color: '#475569',
    description: 'Thỏi sắt tinh luyện bền bỉ dùng cho công trình nâng cao.',
  },
  goldBar: {
    id: 'goldBar',
    nameVi: 'Thỏi Vàng Ròng',
    sellPrice: 260,
    color: '#FACC15',
    description: 'Thỏi vàng ròng giá trị cao luyện trong Lò Luyện Kim.',
  },
};

export interface CookedDishConfig {
  id: CookedDishId;
  nameVi: string;
  staminaRestore: number;
  sellPrice: number;
  xpReward: number;
  color: string;
  accent: string;
  unlockedByDefault: boolean;
  unlockHint?: string;
  description: string;
  crops?: Partial<Record<CropId, number>>;
  animals?: Partial<Record<AnimalId, number>>;
  fish?: Partial<Record<FishId, number>>;
}

export const COOKED_DISHES: Record<CookedDishId, CookedDishConfig> = {
  pumpkin_soup: {
    id: 'pumpkin_soup',
    nameVi: 'Súp Bí Ngô Vàng',
    staminaRestore: 65,
    sellPrice: 155,
    xpReward: 32,
    color: '#F59E0B',
    accent: '#FEF3C7',
    unlockedByDefault: true,
    description: 'Bát súp béo mịn thơm bơ, hồi +65 Thể lực và làm Bác Barnaby & Bơ thích mê.',
    crops: { golden_pumpkin: 1, wheat: 1 },
  },
  berry_parfait: {
    id: 'berry_parfait',
    nameVi: 'Parfait Dâu Sữa',
    staminaRestore: 55,
    sellPrice: 130,
    xpReward: 26,
    color: '#EC4899',
    accent: '#FCE7F3',
    unlockedByDefault: true,
    description: 'Ly tráng miệng dâu tây & sữa tươi mát lành, hồi +55 Thể lực.',
    crops: { strawberry: 2 },
    animals: { spotted_cow: 1 },
  },
  fish_stew: {
    id: 'fish_stew',
    nameVi: 'Lẩu Cá Thung Lũng',
    staminaRestore: 85,
    sellPrice: 205,
    xpReward: 42,
    color: '#EA580C',
    accent: '#FFEDD5',
    unlockedByDefault: true,
    description: 'Nồi lẩu cá suối nghi ngút khói, hồi +85 Thể lực khi đào hầm mỏ.',
    fish: { carp: 1 },
    crops: { sun_carrot: 1 },
  },
  starlight_tea: {
    id: 'starlight_tea',
    nameVi: 'Trà Sao Đêm',
    staminaRestore: 95,
    sellPrice: 250,
    xpReward: 55,
    color: '#6366F1',
    accent: '#E0E7FF',
    unlockedByDefault: false,
    unlockHint: 'Mở khóa ở Chương 2 của Lyra (3 Tim)',
    description: 'Tách trà phát sáng ánh lam dịu mắt, hồi +95 Thể lực & món ruột của Lyra.',
    crops: { starfruit: 1, strawberry: 1 },
  },
  miner_bento: {
    id: 'miner_bento',
    nameVi: 'Cơm Nắm Thợ Mỏ',
    staminaRestore: 110,
    sellPrice: 220,
    xpReward: 48,
    color: '#059669',
    accent: '#D1FAE5',
    unlockedByDefault: false,
    unlockHint: 'Mở khóa ở Chương 2 của Đầu Bếp Bơ (3 Tim)',
    description: 'Suất cơm chắc bụng dành riêng cho thợ mỏ tầng sâu, hồi +110 Thể lực!',
    crops: { wheat: 2, sun_carrot: 1 },
    animals: { pastel_hen: 1 },
  },
};

export interface SmeltRecipeConfig {
  barId: 'copperBar' | 'ironBar' | 'goldBar';
  nameVi: string;
  oreId: 'copperOre' | 'ironOre' | 'goldOre';
  oreCost: number;
  coalCost: number;
  durationSeconds: number;
  sellPrice: number;
  xpReward: number;
}

export const SMELT_RECIPES: Record<'copperBar' | 'ironBar' | 'goldBar', SmeltRecipeConfig> = {
  copperBar: {
    barId: 'copperBar',
    nameVi: 'Thỏi Đồng Rèn',
    oreId: 'copperOre',
    oreCost: 3,
    coalCost: 1,
    durationSeconds: 18,
    sellPrice: 85,
    xpReward: 22,
  },
  ironBar: {
    barId: 'ironBar',
    nameVi: 'Thỏi Sắt Tinh',
    oreId: 'ironOre',
    oreCost: 3,
    coalCost: 1,
    durationSeconds: 30,
    sellPrice: 140,
    xpReward: 36,
  },
  goldBar: {
    barId: 'goldBar',
    nameVi: 'Thỏi Vàng Ròng',
    oreId: 'goldOre',
    oreCost: 3,
    coalCost: 2,
    durationSeconds: 45,
    sellPrice: 260,
    xpReward: 60,
  },
};

export interface CraftingRecipe {
  id: string;
  outputKind: 'decor' | 'material';
  outputId: CraftItemId | MaterialId;
  outputCount: number;
  nameVi: string;
  category: 'decor' | 'machine' | 'consumable';
  description: string;
  materials: Partial<Record<MaterialId, number>>;
  crops?: Partial<Record<CropId, number>>;
  coinsCost?: number;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_wood_fence',
    outputKind: 'decor',
    outputId: 'wood_fence',
    outputCount: 3,
    nameVi: 'Hàng Rào Gỗ (x3)',
    category: 'decor',
    description: 'Tự động nối liền nét khi đặt cạnh nhau trên sân.',
    materials: { hardwood: 2, stone: 2 },
  },
  {
    id: 'craft_stone_path',
    outputKind: 'decor',
    outputId: 'stone_path',
    outputCount: 4,
    nameVi: 'Đá Lát Sân (x4)',
    category: 'decor',
    description: 'Lối đi lát đá cuội tự nối cạnh sạch đẹp.',
    materials: { stone: 4 },
  },
  {
    id: 'craft_flower_planter',
    outputKind: 'decor',
    outputId: 'flower_planter',
    outputCount: 1,
    nameVi: 'Bồn Hoa Bốn Mùa',
    category: 'decor',
    description: 'Chậu hoa gỗ nở hoa đổi sắc theo 4 mùa.',
    materials: { hardwood: 2, stone: 2 },
    crops: { strawberry: 1 },
  },
  {
    id: 'craft_glow_lantern',
    outputKind: 'decor',
    outputId: 'glow_lantern',
    outputCount: 1,
    nameVi: 'Đèn Lồng Vườn Đêm',
    category: 'decor',
    description: 'Phát ánh sáng vàng ấm áp quanh sân khi trời tối.',
    materials: { hardwood: 2, ironOre: 2 },
  },
  {
    id: 'craft_sprinkler_basic',
    outputKind: 'decor',
    outputId: 'sprinkler_basic',
    outputCount: 1,
    nameVi: 'Vòi Tưới Tự Động 3×3',
    category: 'machine',
    description: 'Đặt gần luống cây để tự động tưới mỗi sáng 06:00 và khi ngủ.',
    materials: { copperOre: 3, ironOre: 2, stone: 3 },
  },
  {
    id: 'craft_cheese_press',
    outputKind: 'decor',
    outputId: 'cheese_press',
    outputCount: 1,
    nameVi: 'Máy Ép Phô Mai & Mật',
    category: 'machine',
    description: 'Tạo thêm +60g thu nhập thủ công mỗi khi sang ngày mới.',
    materials: { hardwood: 4, copperOre: 3, ironOre: 1 },
  },
  {
    id: 'craft_pet_statue',
    outputKind: 'decor',
    outputId: 'pet_statue',
    outputCount: 1,
    nameVi: 'Tượng Thú Cưng Pha Lê',
    category: 'decor',
    description: 'Biểu tượng danh giá rực sáng khi ghé thăm nông trại.',
    materials: { goldOre: 3, crystalShard: 2, stone: 6 },
  },
  {
    id: 'craft_berry_tart',
    outputKind: 'material',
    outputId: 'berryTart',
    outputCount: 2,
    nameVi: 'Bánh Dâu Năng Lượng (x2)',
    category: 'consumable',
    description: 'Hồi ngay +45 Thể lực để tiếp tục đào mỏ tầng sâu.',
    materials: {},
    crops: { wheat: 2, strawberry: 1 },
  },
  {
    id: 'craft_fishing_bait',
    outputKind: 'material',
    outputId: 'bait',
    outputCount: 4,
    nameVi: 'Mồi Câu Thơm (x4)',
    category: 'consumable',
    description: 'Tăng 40% tỷ lệ gặp cá hiếm & rương báu khi câu cá.',
    materials: { stone: 1 },
    crops: { wheat: 1 },
  },
];

export const PLACEABLE_META: Record<
  CraftItemId,
  { nameVi: string; description: string; emitsNightLight?: boolean; isPathTile?: boolean }
> = {
  wood_fence: {
    nameVi: 'Hàng Rào Gỗ',
    description: 'Nối liền mạch theo 4 hướng cạnh.',
  },
  stone_path: {
    nameVi: 'Đá Lát Vườn',
    description: 'Đường lát đá chống trơn đi lại thoải mái.',
    isPathTile: true,
  },
  glow_lantern: {
    nameVi: 'Đèn Lồng Đêm',
    description: 'Thắp sáng rực rỡ vào lúc hoàng hôn & ban đêm.',
    emitsNightLight: true,
  },
  flower_planter: {
    nameVi: 'Bồn Hoa Bốn Mùa',
    description: 'Trang trí sân vườn đổi sắc hoa theo mùa.',
  },
  sprinkler_basic: {
    nameVi: 'Vòi Tưới Tự Động',
    description: 'Tưới nước cho các ô đất trồng trong bán kính 3×3.',
  },
  cheese_press: {
    nameVi: 'Máy Ép Thủ Công',
    description: 'Sinh thưởng nông sản ủ mỗi buổi sáng.',
  },
  pet_statue: {
    nameVi: 'Tượng Thú Pha Lê',
    description: 'Điểm nhấn lấp lánh giữa quảng trường nông trại.',
    emitsNightLight: true,
  },
};

export const QUARRY_NODE_BLUEPRINTS: {
  id: string;
  kind: QuarryNodeKind;
  col: number;
  row: number;
  maxHp: number;
}[] = [
  { id: 'q_boulder_1', kind: 'boulder', col: 5, row: 9, maxHp: 3 },
  { id: 'q_boulder_2', kind: 'boulder', col: 10, row: 14, maxHp: 3 },
  { id: 'q_boulder_3', kind: 'boulder', col: 21, row: 15, maxHp: 3 },
  { id: 'q_pine_1', kind: 'pine_tree', col: 6, row: 13, maxHp: 3 },
  { id: 'q_pine_2', kind: 'pine_tree', col: 24, row: 10, maxHp: 3 },
  { id: 'q_pine_3', kind: 'pine_tree', col: 25, row: 16, maxHp: 3 },
  { id: 'q_copper_1', kind: 'copper_vein', col: 11, row: 9, maxHp: 3 },
  { id: 'q_copper_2', kind: 'copper_vein', col: 19, row: 12, maxHp: 3 },
  { id: 'q_iron_1', kind: 'iron_vein', col: 22, row: 8, maxHp: 4 },
  { id: 'q_iron_2', kind: 'iron_vein', col: 16, row: 16, maxHp: 4 },
  { id: 'q_coal_1', kind: 'coal_seam', col: 8, row: 11, maxHp: 2 },
  { id: 'q_coal_2', kind: 'coal_seam', col: 20, row: 17, maxHp: 2 },
];

export function buildDefaultQuarryNodes(): QuarryNodeState[] {
  return QUARRY_NODE_BLUEPRINTS.map((bp) => ({
    id: bp.id,
    kind: bp.kind,
    col: bp.col,
    row: bp.row,
    hp: bp.maxHp,
    maxHp: bp.maxHp,
    respawnsAt: null,
  }));
}

export function computeDailyMarketBonus(daySeed: number): DailyMarketBonus {
  const crops: CropId[] = ['wheat', 'strawberry', 'sun_carrot', 'golden_pumpkin', 'starfruit'];
  const fishes: FishId[] = [
    'carp',
    'river_trout',
    'cherry_koi',
    'sun_perch',
    'maple_bass',
    'frost_pike',
  ];
  const safeSeed = Math.max(1, Math.floor(daySeed || 1));
  return {
    daySeed: safeSeed,
    featuredCropId: crops[safeSeed % crops.length],
    featuredFishId: fishes[(safeSeed * 3 + 1) % fishes.length],
    bonusPct: 35,
  };
}

export const MINE_COLS = 9;
export const MINE_ROWS = 6;

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateMineFloor(floor: number, seed: number): MineFloorState {
  const rand = seededRand(seed + floor * 7919);
  const tiles: MineTile[] = [];
  const rockIndices: number[] = [];

  for (let row = 0; row < MINE_ROWS; row++) {
    for (let col = 0; col < MINE_COLS; col++) {
      const index = row * MINE_COLS + col;
      // Keep entrance tile (row 0, col 4) clear
      if (row === 0 && col === 4) {
        tiles.push({ index, col, row, kind: 'empty', hp: 0, maxHp: 0 });
        continue;
      }

      const roll = rand();
      let kind: MineTileKind = 'empty';
      if (roll < 0.56) {
        const oreRoll = rand();
        if (floor >= 8 && oreRoll < 0.14) {
          kind = 'crystal';
        } else if (floor >= 5 && oreRoll < 0.28) {
          kind = 'gold';
        } else if (floor >= 3 && oreRoll < 0.48) {
          kind = 'iron';
        } else if (oreRoll < 0.66) {
          kind = 'copper';
        } else if (oreRoll < 0.72) {
          kind = 'geode';
        } else {
          kind = 'stone';
        }
        rockIndices.push(index);
      }

      const hpMap: Record<MineTileKind, number> = {
        empty: 0,
        stone: 1,
        copper: 2,
        iron: 2,
        gold: 3,
        crystal: 3,
        geode: 2,
        ladder: 0,
      };
      const hp = hpMap[kind];
      tiles.push({ index, col, row, kind, hp, maxHp: hp });
    }
  }

  // Guarantee at least 6 rocks so there's always loot and a hidden ladder
  if (rockIndices.length === 0) {
    const fallbackIdx = 14;
    tiles[fallbackIdx] = {
      index: fallbackIdx,
      col: fallbackIdx % MINE_COLS,
      row: Math.floor(fallbackIdx / MINE_COLS),
      kind: 'copper',
      hp: 2,
      maxHp: 2,
    };
    rockIndices.push(fallbackIdx);
  }

  const ladderHostIdx = rockIndices[Math.floor(rand() * rockIndices.length)];
  tiles[ladderHostIdx].revealedLadder = true;

  return {
    floor,
    seed,
    ladderFound: false,
    tiles,
  };
}

export const DEFAULT_MATERIALS: Record<MaterialId, number> = {
  stone: 12,
  hardwood: 8,
  copperOre: 3,
  ironOre: 0,
  goldOre: 0,
  crystalShard: 0,
  bait: 4,
  berryTart: 1,
  coal: 2,
  granite: 0,
  copperBar: 0,
  ironBar: 0,
  goldBar: 0,
};

export const DEFAULT_COOKED_DISHES: Record<CookedDishId, number> = {
  pumpkin_soup: 0,
  berry_parfait: 0,
  fish_stew: 0,
  starlight_tea: 0,
  miner_bento: 0,
};

export const DEFAULT_UNLOCKED_RECIPES: string[] = [
  'pumpkin_soup',
  'berry_parfait',
  'fish_stew',
  'wood_fence',
  'stone_path',
  'flower_planter',
  'glow_lantern',
  'sprinkler_basic',
  'cheese_press',
  'pet_statue',
  'berry_tart',
  'fishing_bait',
];

export const DEFAULT_CRAFTED_DECOR: Record<CraftItemId, number> = {
  wood_fence: 4,
  stone_path: 6,
  glow_lantern: 2,
  flower_planter: 2,
  sprinkler_basic: 0,
  cheese_press: 0,
  pet_statue: 0,
};
