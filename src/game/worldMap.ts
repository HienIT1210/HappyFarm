import { WorldZoneId } from '../../shared/types';

export const TILE_SIZE = 48;
export const MAP_COLS = 44;
export const MAP_ROWS = 28;
export const WORLD_WIDTH = MAP_COLS * TILE_SIZE;
export const WORLD_HEIGHT = MAP_ROWS * TILE_SIZE;

export type TileKind = 'grass' | 'dirt' | 'path' | 'water' | 'bridge' | 'wood_floor';

export type InteractableKind =
  | 'shipping_bin'
  | 'farmhouse'
  | 'merchant_cart'
  | 'notice_board'
  | 'pet_sanctuary'
  | 'fusion_forge'
  | 'egg_shrine'
  | 'windmill'
  | 'guild_hall'
  | 'greenhouse'
  | 'wishing_fountain'
  | 'orchard_basket'
  | 'red_barn'
  | 'watermill'
  | 'fishing_pier'
  | 'observatory'
  | 'mine_entrance'
  | 'crafting_bench'
  | 'daily_market_stall'
  | 'cooking_stove'
  | 'ore_smelter'
  | 'quarry_mine_gate'
  | 'crop_plot'
  | 'incubator_nest'
  | 'animal_pen'
  | 'event_node';

export interface WorldInteractable {
  id: string;
  kind: InteractableKind;
  label: string;
  col: number;
  row: number;
  widthCols: number;
  heightRows: number;
  index?: number;
}

export interface ZonePortal {
  id: string;
  fromZone: WorldZoneId;
  toZone: WorldZoneId;
  label: string;
  shortLabel: string;
  col: number;
  row: number;
  widthCols: number;
  heightRows: number;
  spawnCol: number;
  spawnRow: number;
}

export interface ZoneConfig {
  id: WorldZoneId;
  nameVi: string;
  subtitleVi: string;
  cols: number;
  rows: number;
  defaultSpawn: { col: number; row: number };
  solidRects: { col: number; row: number; w: number; h: number }[];
  interactables: WorldInteractable[];
  portals: ZonePortal[];
  treeSpots: { col: number; row: number; blossom?: boolean; fruit?: boolean }[];
  campfireSpots: { col: number; row: number }[];
}

// Solid collision rectangles for main Farm (in tile coordinates)
export const SOLID_RECTS: { col: number; row: number; w: number; h: number }[] = [
  // NW Quarter
  { col: 2, row: 1, w: 4, h: 3 }, // Pet Sanctuary Cabin
  { col: 8, row: 2, w: 3, h: 2 }, // Alchemist Fusion Forge
  { col: 4, row: 7, w: 2, h: 2 }, // Egg Hatching Shrine

  // North Homestead & Market Plaza
  { col: 14, row: 1, w: 5, h: 3 }, // Farmhouse
  { col: 19, row: 2, w: 2, h: 2 }, // Shipping Bin
  { col: 22, row: 1, w: 3, h: 3 }, // Windmill & Bakery
  { col: 26, row: 2, w: 1, h: 2 }, // Notice Board
  { col: 29, row: 1, w: 4, h: 3 }, // Merchant Caravan
  { col: 35, row: 1, w: 4, h: 3 }, // Guild Quest Hall

  // Central Botanical & Plaza Structures
  { col: 20, row: 7, w: 5, h: 3 }, // Glass Greenhouse
  { col: 26, row: 7, w: 2, h: 2 }, // Crafting Workbench Gazebo
  { col: 32, row: 7, w: 2, h: 2 }, // Wishing Fountain
  { col: 39, row: 6, w: 4, h: 3 }, // Northeast Cavern Mine Entrance
  { col: 11, row: 11, w: 2, h: 2 }, // Orchard Harvest Stand

  // East Pasture & Red Barn + Silo (cols 28..41, rows 11..20; gate open at col 28 rows 15..17)
  { col: 34, row: 11, w: 6, h: 3 }, // Red Barn & Grain Silo
  { col: 28, row: 11, w: 6, h: 1 }, // Pasture top fence
  { col: 40, row: 11, w: 2, h: 1 }, // Pasture top-right fence
  { col: 28, row: 20, w: 14, h: 1 }, // Pasture bottom fence
  { col: 41, row: 11, w: 1, h: 10 }, // Pasture right fence
  { col: 28, row: 12, w: 1, h: 3 }, // Pasture left-upper fence
  { col: 28, row: 18, w: 1, h: 2 }, // Pasture left-lower fence

  // South Creek & Watermill / Pier / Observatory
  { col: 11, row: 20, w: 3, h: 2 }, // Waterwheel Mill House
  { col: 33, row: 22, w: 4, h: 3 }, // Starlight Observatory

  // River across rows 22..25 cols 0..27 (bridges at cols 6..7 and 17..18; fishing pier cols 20..22)
  { col: 0, row: 22, w: 6, h: 4 },
  { col: 8, row: 22, w: 9, h: 4 },
  { col: 19, row: 22, w: 1, h: 4 },
  { col: 23, row: 22, w: 5, h: 4 },
  // Deep water beyond pier end (row 24..25 under pier)
  { col: 20, row: 25, w: 3, h: 1 },
];

export const CROP_PLOT_TILES: { index: number; col: number; row: number }[] = [
  { index: 0, col: 14, row: 8 },
  { index: 1, col: 15, row: 8 },
  { index: 2, col: 16, row: 8 },
  { index: 3, col: 17, row: 8 },
  { index: 4, col: 14, row: 10 },
  { index: 5, col: 15, row: 10 },
  { index: 6, col: 16, row: 10 },
  { index: 7, col: 17, row: 10 },
];

export const INCUBATOR_NEST_TILES: { slotIndex: number; col: number; row: number }[] = [
  { slotIndex: 0, col: 3, row: 10 },
  { slotIndex: 1, col: 6, row: 10 },
  { slotIndex: 2, col: 3, row: 12 },
  { slotIndex: 3, col: 6, row: 12 },
];

export const ANIMAL_PEN_TILES: { index: number; col: number; row: number }[] = [
  { index: 0, col: 30, row: 14 },
  { index: 1, col: 34, row: 15 },
  { index: 2, col: 31, row: 18 },
  { index: 3, col: 37, row: 17 },
];

export const EVENT_SPAWN_TILES: { col: number; row: number }[] = [
  { col: 10, row: 6 },
  { col: 27, row: 8 },
  { col: 16, row: 18 },
  { col: 30, row: 23 },
];

export const STATIC_INTERACTABLES: WorldInteractable[] = [
  {
    id: 'shipping_bin',
    kind: 'shipping_bin',
    label: 'Thùng Giao Hàng Idle (Nhận thưởng Offline)',
    col: 19,
    row: 2,
    widthCols: 2,
    heightRows: 2,
  },
  {
    id: 'farmhouse',
    kind: 'farmhouse',
    label: 'Nhà Nông Trại (Nghỉ ngơi & Thưởng Idle)',
    col: 15,
    row: 3,
    widthCols: 3,
    heightRows: 1,
  },
  {
    id: 'windmill',
    kind: 'windmill',
    label: 'Cối Xay Gió & Lò Bánh (Bán hết nông sản)',
    col: 22,
    row: 1,
    widthCols: 3,
    heightRows: 3,
  },
  {
    id: 'notice_board',
    kind: 'notice_board',
    label: 'Bảng Thông Báo Làng (Sự kiện)',
    col: 26,
    row: 2,
    widthCols: 1,
    heightRows: 2,
  },
  {
    id: 'merchant_cart',
    kind: 'merchant_cart',
    label: 'Xe Hàng Thương Nhân (Cửa hàng)',
    col: 29,
    row: 1,
    widthCols: 4,
    heightRows: 3,
  },
  {
    id: 'guild_hall',
    kind: 'guild_hall',
    label: 'Hội Quán Nhiệm Vụ (Quests)',
    col: 35,
    row: 1,
    widthCols: 4,
    heightRows: 3,
  },
  {
    id: 'pet_sanctuary',
    kind: 'pet_sanctuary',
    label: 'Nhà Thú Cưng & Sách Sưu Tập',
    col: 2,
    row: 1,
    widthCols: 4,
    heightRows: 3,
  },
  {
    id: 'fusion_forge',
    kind: 'fusion_forge',
    label: 'Lò Dung Hợp Thú Cưng (Pet Fusion)',
    col: 8,
    row: 2,
    widthCols: 3,
    heightRows: 2,
  },
  {
    id: 'egg_shrine',
    kind: 'egg_shrine',
    label: 'Đền Trứng Bí Ẩn & Vườn Ấp',
    col: 4,
    row: 7,
    widthCols: 2,
    heightRows: 2,
  },
  {
    id: 'greenhouse',
    kind: 'greenhouse',
    label: 'Nhà Kính Tưới Nước Tự Động',
    col: 20,
    row: 7,
    widthCols: 5,
    heightRows: 3,
  },
  {
    id: 'wishing_fountain',
    kind: 'wishing_fountain',
    label: 'Đài Phun Nước Ước Nguyện (+Giọt Nắng)',
    col: 32,
    row: 7,
    widthCols: 2,
    heightRows: 2,
  },
  {
    id: 'orchard_basket',
    kind: 'orchard_basket',
    label: 'Vườn Cây Ăn Quả (Hái Bánh Thưởng Pet)',
    col: 11,
    row: 11,
    widthCols: 2,
    heightRows: 2,
  },
  {
    id: 'red_barn',
    kind: 'red_barn',
    label: 'Chuồng Đỏ & Tháp Ngũ Cốc (Nhận nuôi thú)',
    col: 34,
    row: 11,
    widthCols: 6,
    heightRows: 3,
  },
  {
    id: 'watermill',
    kind: 'watermill',
    label: 'Guồng Nước Cổ (Chế Phân Bón & Xu)',
    col: 11,
    row: 20,
    widthCols: 3,
    heightRows: 2,
  },
  {
    id: 'fishing_pier',
    kind: 'fishing_pier',
    label: 'Bến Câu Cá Ven Suối (Câu cá kiếm thưởng)',
    col: 20,
    row: 22,
    widthCols: 3,
    heightRows: 3,
  },
  {
    id: 'observatory',
    kind: 'observatory',
    label: 'Đài Thiên Văn Sao Băng (Sự kiện & AI Lore)',
    col: 33,
    row: 22,
    widthCols: 4,
    heightRows: 3,
  },
  {
    id: 'mine_entrance',
    kind: 'mine_entrance',
    label: 'Hang Mỏ Pha Lê (Vào Hầm Mỏ 2D)',
    col: 39,
    row: 6,
    widthCols: 4,
    heightRows: 3,
  },
  {
    id: 'crafting_bench',
    kind: 'crafting_bench',
    label: 'Bàn Chế Tạo Thủ Công (Vòi tưới & Trang trí)',
    col: 26,
    row: 7,
    widthCols: 2,
    heightRows: 2,
  },
];

export const TREE_DECOR_SPOTS: { col: number; row: number; blossom?: boolean; fruit?: boolean }[] = [
  { col: 0, row: 0, blossom: true },
  { col: 6, row: 1, blossom: false },
  { col: 12, row: 1, blossom: true },
  { col: 27, row: 1, blossom: false },
  { col: 41, row: 1, blossom: true },
  { col: 0, row: 9, blossom: true },
  { col: 0, row: 16, blossom: false },
  { col: 10, row: 10, fruit: true },
  { col: 13, row: 10, fruit: true },
  { col: 10, row: 13, fruit: true },
  { col: 13, row: 13, fruit: true },
  { col: 3, row: 26, blossom: true },
  { col: 12, row: 26, blossom: true },
  { col: 24, row: 26, blossom: false },
  { col: 39, row: 24, blossom: true },
  { col: 42, row: 21, blossom: false },
];

export const CAMPFIRE_SPOTS: { col: number; row: number }[] = [
  { col: 7, row: 17 },
  { col: 14, row: 26 },
];

export const ZONE_PORTALS: Record<WorldZoneId, ZonePortal[]> = {
  farm: [
    {
      id: 'portal_farm_to_market',
      fromZone: 'farm',
      toZone: 'market_plaza',
      label: 'Cổng Đông → Quảng Trường Chợ',
      shortLabel: 'Chợ Đông',
      col: 42,
      row: 14,
      widthCols: 2,
      heightRows: 3,
      spawnCol: 2.8,
      spawnRow: 10.5,
    },
    {
      id: 'portal_farm_to_quarry',
      fromZone: 'farm',
      toZone: 'quarry',
      label: 'Lối Đá Đông Bắc → Khu Khai Thác Đá',
      shortLabel: 'Khu Đá',
      col: 39,
      row: 1,
      widthCols: 3,
      heightRows: 2,
      spawnCol: 3.0,
      spawnRow: 17.5,
    },
  ],
  market_plaza: [
    {
      id: 'portal_market_to_farm',
      fromZone: 'market_plaza',
      toZone: 'farm',
      label: 'Cổng Tây → Nông Trại Happy Farm',
      shortLabel: 'Nông Trại',
      col: 0,
      row: 9,
      widthCols: 2,
      heightRows: 3,
      spawnCol: 40.5,
      spawnRow: 15.2,
    },
    {
      id: 'portal_market_to_quarry',
      fromZone: 'market_plaza',
      toZone: 'quarry',
      label: 'Đường Bắc → Khu Khai Thác Đá',
      shortLabel: 'Khu Đá',
      col: 13,
      row: 0,
      widthCols: 3,
      heightRows: 2,
      spawnCol: 14.5,
      spawnRow: 18.8,
    },
  ],
  quarry: [
    {
      id: 'portal_quarry_to_farm',
      fromZone: 'quarry',
      toZone: 'farm',
      label: 'Đường Tây → Nông Trại Happy Farm',
      shortLabel: 'Nông Trại',
      col: 0,
      row: 16,
      widthCols: 2,
      heightRows: 3,
      spawnCol: 38.2,
      spawnRow: 4.5,
    },
    {
      id: 'portal_quarry_to_market',
      fromZone: 'quarry',
      toZone: 'market_plaza',
      label: 'Cầu Thang Nam → Quảng Trường Chợ',
      shortLabel: 'Quảng Trường',
      col: 13,
      row: 20,
      widthCols: 3,
      heightRows: 2,
      spawnCol: 14.2,
      spawnRow: 2.8,
    },
    {
      id: 'portal_quarry_to_mine',
      fromZone: 'quarry',
      toZone: 'mine_cavern',
      label: 'Hầm Mỏ Pha Lê → Đi Xuống Hầm Mỏ 2D',
      shortLabel: 'Hầm Mỏ',
      col: 24,
      row: 5,
      widthCols: 2,
      heightRows: 2,
      spawnCol: 12.5,
      spawnRow: 4.5,
    },
  ],
  mine_cavern: [
    {
      id: 'portal_mine_to_quarry',
      fromZone: 'mine_cavern',
      toZone: 'quarry',
      label: 'Cửa Hang Sáng → Trở Lại Khu Khai Thác Đá',
      shortLabel: 'Ra Khu Đá',
      col: 11,
      row: 2,
      widthCols: 3,
      heightRows: 2,
      spawnCol: 24.5,
      spawnRow: 7.4,
    },
  ],
};

export const ZONE_CONFIGS: Record<WorldZoneId, ZoneConfig> = {
  farm: {
    id: 'farm',
    nameVi: 'Thung Lũng Nông Trại',
    subtitleVi: 'Sunny Meadow · Nhà gỗ, ruộng vườn & thú cưng',
    cols: MAP_COLS,
    rows: MAP_ROWS,
    defaultSpawn: { col: 16.5, row: 6.5 },
    solidRects: SOLID_RECTS,
    interactables: STATIC_INTERACTABLES,
    portals: ZONE_PORTALS.farm,
    treeSpots: TREE_DECOR_SPOTS,
    campfireSpots: CAMPFIRE_SPOTS,
  },
  market_plaza: {
    id: 'market_plaza',
    nameVi: 'Quảng Trường Chợ Làng',
    subtitleVi: 'Quầy giá ưu đãi +35% · Bếp lửa Đầu Bếp Bơ',
    cols: 28,
    rows: 20,
    defaultSpawn: { col: 4.5, row: 10.5 },
    solidRects: [
      { col: 5, row: 3, w: 4, h: 3 }, // Merchant cart
      { col: 11, row: 3, w: 5, h: 3 }, // Daily Market Stall
      { col: 17, row: 3, w: 3, h: 3 }, // Cooking Stove
      { col: 21, row: 3, w: 4, h: 3 }, // Plaza Guild Hall
      { col: 13, row: 10, w: 2, h: 2 }, // Plaza Fountain
    ],
    interactables: [
      {
        id: 'market_merchant_cart',
        kind: 'merchant_cart',
        label: 'Xe Hàng Lữ Hành (Mua Hạt & Trứng)',
        col: 5,
        row: 3,
        widthCols: 4,
        heightRows: 3,
      },
      {
        id: 'daily_market_stall',
        kind: 'daily_market_stall',
        label: 'Quầy Chợ Nông Sản (+35% Giá Hôm Nay)',
        col: 11,
        row: 3,
        widthCols: 5,
        heightRows: 3,
      },
      {
        id: 'cooking_stove',
        kind: 'cooking_stove',
        label: 'Bếp Lửa Đầu Bếp Bơ (Nấu Món Ăn Ngon)',
        col: 17,
        row: 3,
        widthCols: 3,
        heightRows: 3,
      },
      {
        id: 'market_guild_hall',
        kind: 'guild_hall',
        label: 'Bảng Hội Quán Quảng Trường (Nhiệm Vụ)',
        col: 21,
        row: 3,
        widthCols: 4,
        heightRows: 3,
      },
      {
        id: 'market_fountain',
        kind: 'wishing_fountain',
        label: 'Đài Phun Nước Quảng Trường (+Giọt Nắng)',
        col: 13,
        row: 10,
        widthCols: 2,
        heightRows: 2,
      },
    ],
    portals: ZONE_PORTALS.market_plaza,
    treeSpots: [
      { col: 1, row: 2, blossom: true },
      { col: 25, row: 2, blossom: true },
      { col: 2, row: 16, blossom: true },
      { col: 25, row: 16, blossom: false },
    ],
    campfireSpots: [{ col: 22, row: 14 }],
  },
  quarry: {
    id: 'quarry',
    nameVi: 'Khu Khai Thác Đá',
    subtitleVi: 'Vách đá khoáng sản · Lò Luyện Kim & Đường Ray',
    cols: 30,
    rows: 22,
    defaultSpawn: { col: 4.5, row: 17.5 },
    solidRects: [
      { col: 0, row: 0, w: 30, h: 2 }, // Northern mountain cliff wall
      { col: 8, row: 3, w: 2, h: 2 }, // Mining workbench
      { col: 13, row: 3, w: 4, h: 3 }, // Ore Smelter Furnace
      { col: 23, row: 2, w: 4, h: 3 }, // Deep Mine Gate
    ],
    interactables: [
      {
        id: 'quarry_crafting_bench',
        kind: 'crafting_bench',
        label: 'Bàn Chế Tạo Thợ Mỏ (Chế Vật Phẩm)',
        col: 8,
        row: 3,
        widthCols: 2,
        heightRows: 2,
      },
      {
        id: 'ore_smelter',
        kind: 'ore_smelter',
        label: 'Lò Luyện Kim Ông Kael (Nung Thỏi Đồng/Sắt/Vàng)',
        col: 13,
        row: 3,
        widthCols: 4,
        heightRows: 3,
      },
      {
        id: 'quarry_mine_gate',
        kind: 'quarry_mine_gate',
        label: 'Cửa Hầm Mỏ Pha Lê (Vào Hang 2D)',
        col: 23,
        row: 2,
        widthCols: 4,
        heightRows: 3,
      },
    ],
    portals: ZONE_PORTALS.quarry,
    treeSpots: [
      { col: 3, row: 4, blossom: false },
      { col: 27, row: 10, blossom: false },
      { col: 4, row: 19, blossom: false },
      { col: 26, row: 19, blossom: false },
    ],
    campfireSpots: [{ col: 18, row: 6 }],
  },
  mine_cavern: {
    id: 'mine_cavern',
    nameVi: 'Hầm Mỏ Pha Lê',
    subtitleVi: 'Tầng sâu dưới lòng đất · Ánh đuốc & Kho báu',
    cols: 26,
    rows: 18,
    defaultSpawn: { col: 12.5, row: 4.5 },
    solidRects: [
      { col: 0, row: 0, w: 26, h: 2 },
      { col: 0, row: 16, w: 26, h: 2 },
      { col: 0, row: 2, w: 2, h: 14 },
      { col: 24, row: 2, w: 2, h: 14 },
      { col: 3, row: 4, w: 2, h: 2 }, // Supply crate / Smelter sign
    ],
    interactables: [
      {
        id: 'cavern_supply_crate',
        kind: 'ore_smelter',
        label: 'Rương Thợ Mỏ (Ăn hồi lực & Xem túi quặng)',
        col: 3,
        row: 4,
        widthCols: 2,
        heightRows: 2,
      },
    ],
    portals: ZONE_PORTALS.mine_cavern,
    treeSpots: [],
    campfireSpots: [
      { col: 6, row: 7 },
      { col: 19, row: 7 },
      { col: 6, row: 12 },
      { col: 19, row: 12 },
    ],
  },
};

export function buildZoneTileGrid(zoneId: WorldZoneId): TileKind[][] {
  if (zoneId === 'farm') {
    return buildTileGrid();
  }

  const cfg = ZONE_CONFIGS[zoneId];
  const grid: TileKind[][] = Array.from({ length: cfg.rows }, () =>
    Array.from({ length: cfg.cols }, () =>
      zoneId === 'market_plaza' ? 'grass' : 'dirt'
    )
  );

  if (zoneId === 'market_plaza') {
    // Central cobblestone plaza
    for (let r = 6; r <= 15; r++) {
      for (let c = 4; c <= 23; c++) {
        grid[r][c] = 'path';
      }
    }
    // West avenue to farm gate & north avenue to quarry
    for (let c = 0; c <= 5; c++) {
      for (let r = 9; r <= 11; r++) grid[r][c] = 'path';
    }
    for (let r = 0; r <= 6; r++) {
      for (let c = 13; c <= 15; c++) grid[r][c] = 'path';
    }
    // Wood deck under market stalls
    for (let c = 5; c <= 24; c++) {
      grid[6][c] = 'wood_floor';
    }
    return grid;
  }

  if (zoneId === 'quarry') {
    // Rocky terrace ground with minecart tracks and gravel avenues
    for (let r = 6; r <= 19; r++) {
      for (let c = 4; c <= 25; c++) {
        grid[r][c] = (c + r) % 7 === 0 ? 'path' : 'dirt';
      }
    }
    // Minecart rail lane
    for (let c = 9; c <= 25; c++) {
      grid[7][c] = 'wood_floor';
    }
    for (let c = 0; c <= 8; c++) {
      for (let r = 16; r <= 18; r++) grid[r][c] = 'path';
    }
    for (let r = 16; r <= 21; r++) {
      for (let c = 13; c <= 15; c++) grid[r][c] = 'path';
    }
    return grid;
  }

  // mine_cavern
  for (let r = 2; r <= 15; r++) {
    for (let c = 2; c <= 23; c++) {
      grid[r][c] = 'dirt';
    }
  }
  // Wooden plank platform near mine entrance
  for (let r = 3; r <= 5; r++) {
    for (let c = 10; c <= 14; c++) {
      grid[r][c] = 'wood_floor';
    }
  }
  return grid;
}

export function buildTileGrid(): TileKind[][] {
  const grid: TileKind[][] = Array.from({ length: MAP_ROWS }, () =>
    Array.from({ length: MAP_COLS }, () => 'grass' as TileKind)
  );

  // Main upper boulevard (row 5, cols 3..41)
  for (let c = 3; c <= 41; c++) {
    grid[5][c] = 'path';
  }
  // Path to NE Quarry Portal
  for (let r = 1; r <= 5; r++) {
    grid[r][40] = 'path';
  }
  // Path to East Market Gate
  for (let c = 41; c <= 43; c++) {
    grid[15][c] = 'path';
    grid[16][c] = 'path';
  }
  // Vertical avenues
  for (let r = 5; r <= 19; r++) {
    grid[r][9] = 'path';
    grid[r][19] = 'path';
    grid[r][27] = 'path';
  }
  // Connect NE Fountain, Guild Hall & Mine Entrance
  for (let r = 5; r <= 9; r++) {
    grid[r][36] = 'path';
  }
  for (let c = 27; c <= 42; c++) {
    grid[9][c] = 'path';
  }
  // Central lower promenade (row 15, cols 9..28)
  for (let c = 9; c <= 28; c++) {
    grid[15][c] = 'path';
  }
  // Path down to West Bridge, Watermill, East Bridge, Fishing Pier, Observatory
  for (let c = 6; c <= 32; c++) {
    grid[19][c] = 'path';
  }
  for (let r = 19; r <= 21; r++) {
    grid[r][6] = 'path';
    grid[r][7] = 'path';
    grid[r][17] = 'path';
    grid[r][18] = 'path';
    grid[r][21] = 'path';
  }
  for (let r = 20; r <= 24; r++) {
    grid[r][31] = 'path';
  }
  // South Blossom Island path
  for (let c = 6; c <= 20; c++) {
    grid[26][c] = 'path';
  }

  // Winding River (rows 22..25, cols 0..27) + Two Timber Bridges + Fishing Pier
  for (let r = 22; r <= 25; r++) {
    for (let c = 0; c <= 27; c++) {
      if (c === 6 || c === 7 || c === 17 || c === 18) {
        grid[r][c] = 'bridge';
      } else if (c >= 20 && c <= 22 && r <= 24) {
        grid[r][c] = 'wood_floor';
      } else {
        grid[r][c] = 'water';
      }
    }
  }

  // Mossy Egg Garden clearing (cols 2..7, rows 9..13)
  for (let r = 9; r <= 13; r++) {
    for (let c = 2; c <= 7; c++) {
      grid[r][c] = 'dirt';
    }
  }

  // Tilled Crop Garden bed (cols 14..17, rows 8..10)
  for (let r = 8; r <= 10; r++) {
    for (let c = 14; c <= 17; c++) {
      grid[r][c] = 'dirt';
    }
  }

  return grid;
}

export function isPointWalkableInZone(
  zoneId: WorldZoneId,
  px: number,
  py: number,
  radius = 14
): boolean {
  const cfg = ZONE_CONFIGS[zoneId];
  const worldW = cfg.cols * TILE_SIZE;
  const worldH = cfg.rows * TILE_SIZE;
  if (
    px - radius < 16 ||
    py - radius < 16 ||
    px + radius > worldW - 16 ||
    py + radius > worldH - 16
  ) {
    return false;
  }

  for (const s of cfg.solidRects) {
    const rx = s.col * TILE_SIZE;
    const ry = s.row * TILE_SIZE;
    const rw = s.w * TILE_SIZE;
    const rh = s.h * TILE_SIZE;
    if (
      px + radius > rx + 4 &&
      px - radius < rx + rw - 4 &&
      py + radius > ry + 6 &&
      py - radius < ry + rh - 4
    ) {
      return false;
    }
  }
  return true;
}

export function isPointWalkable(px: number, py: number, radius = 14): boolean {
  return isPointWalkableInZone('farm', px, py, radius);
}
