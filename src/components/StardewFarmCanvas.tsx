import React, { useEffect, useRef } from 'react';
import { ANIMALS, CROPS, EGG_CONFIGS, PET_SPECIES } from '../../shared/economy';
import {
  ALL_NPC_IDS,
  getNpcCurrentPlacement,
  getNpcHearts,
  NPC_DEFINITIONS,
} from '../../shared/npcs';
import { getInterpolatedMinuteOfDay } from '../../shared/petHelpers';
import {
  AnimalId,
  CraftItemId,
  CropId,
  EggType,
  GraphicsQuality,
  MineFloorState,
  NpcId,
  OfflineRewardPreview,
  PlacedStructure,
  PlayerFarmState,
  PublicFarmSnapshot,
  RandomEvent,
  SeasonId,
  WeatherType,
  WorldZoneId,
} from '../../shared/types';
import { MINE_COLS, MINE_ROWS } from '../../shared/worldActivities';
import {
  computeGrid4BitMask,
  computeStructure4BitMask,
  drawAutoTiledDirtTile,
  drawAutoTiledPathTile,
  drawDiagonalCastShadow,
  drawSeasonRoofTrim,
  drawVectorEmotionBubble,
  GRAPHICS_QUALITY_SETTINGS,
  PASTEL_WORLD_PALETTE,
} from '../game/spriteAtlas';
import {
  ANIMAL_PEN_TILES,
  buildTileGrid,
  buildZoneTileGrid,
  CAMPFIRE_SPOTS,
  CROP_PLOT_TILES,
  EVENT_SPAWN_TILES,
  INCUBATOR_NEST_TILES,
  isPointWalkableInZone,
  MAP_COLS,
  MAP_ROWS,
  SOLID_RECTS,
  STATIC_INTERACTABLES,
  TILE_SIZE,
  TREE_DECOR_SPOTS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  ZONE_CONFIGS,
  ZonePortal,
} from '../game/worldMap';
import {
  AnimatedFarmerState,
  BarnAnimalMotion,
  drawAnimatedBarnAnimal,
  drawAnimatedFarmer,
  drawAnimatedNpc,
  drawAnimatedWorldPet,
  drawCookingStoveBuilding,
  drawCraftingBenchBuilding,
  drawMarketStallBuilding,
  drawMine2DNode,
  drawMineEntranceBuilding,
  drawOreSmelterBuilding,
  drawPlacedStructure,
  drawQuarryNode,
  drawRemoteFarmer,
  drawZonePortalSign,
  NpcMotionState,
} from '../game/worldSprites';
import type { RemoteFarmPlayer } from '../game/wsClient';

export type HotbarTool =
  | { kind: 'watering_can'; label: string }
  | { kind: 'harvest_basket'; label: string }
  | { kind: 'seed'; cropId: CropId; label: string }
  | { kind: 'compost'; label: string }
  | { kind: 'egg_pouch'; eggType: EggType; label: string }
  | { kind: 'pet_treats'; label: string };

export interface FloatingWorldText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  createdAt: number;
}

export interface WorldInteractionEvent {
  kind:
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
    | 'zone_portal'
    | 'quarry_node'
    | 'mine_tile'
    | 'mine_ladder'
    | 'crop_plot'
    | 'incubator_nest'
    | 'animal_pen'
    | 'event_node'
    | 'pet_companion'
    | 'npc_villager';
  index?: number;
  eventId?: string;
  petUid?: string;
  npcId?: NpcId;
  portal?: ZonePortal;
  quarryNodeId?: string;
  mineTileIndex?: number;
  worldX: number;
  worldY: number;
}

interface StardewFarmCanvasProps {
  state: PlayerFarmState;
  offlinePreview: OfflineRewardPreview | null;
  selectedTool: HotbarTool;
  floatingTexts: FloatingWorldText[];
  mobileMoveVec: { dx: number; dy: number };
  visitingFarm?: PublicFarmSnapshot | null;
  remotePlayers?: RemoteFarmPlayer[];
  localChatBubble?: { text: string; expiresAt: number } | null;
  graphicsQuality?: GraphicsQuality;
  buildModeItem?: CraftItemId | 'remove' | null;
  mineFloorState?: MineFloorState | null;
  onZoneTravel?: (toZone: WorldZoneId, spawnCol: number, spawnRow: number) => void;
  onPlayerTileChange?: (col: number, row: number) => void;
  onPlaceOrRemoveStructure?: (col: number, row: number) => void;
  onVisitWaterHelp?: (plotIndex: number, worldX: number, worldY: number) => void;
  onPlayerMove?: (
    x: number,
    y: number,
    dir: 'up' | 'down' | 'left' | 'right',
    isMoving: boolean
  ) => void;
  onInteract: (target: WorldInteractionEvent) => void;
  onNearestHintChange: (hint: string | null) => void;
}

interface TargetCandidate {
  event: WorldInteractionEvent;
  label: string;
  cx: number;
  cy: number;
  radius: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  kind: 'petal' | 'butterfly' | 'firefly';
  color: string;
}

interface DustPuff {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

interface ActionParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'circle' | 'droplet' | 'leaf' | 'sparkle' | 'ring' | 'gold';
  rot: number;
  vrot: number;
}

interface DepthRenderable {
  sortY: number;
  draw: () => void;
}

const TILE_GRID = buildTileGrid();
const ZONE_TILE_GRIDS: Record<WorldZoneId, ReturnType<typeof buildZoneTileGrid>> = {
  farm: TILE_GRID,
  market_plaza: buildZoneTileGrid('market_plaza'),
  quarry: buildZoneTileGrid('quarry'),
  mine_cavern: buildZoneTileGrid('mine_cavern'),
};

const SEASON_TERRAIN_PALETTES: Record<
  SeasonId,
  {
    gradA: string;
    gradB: string;
    gradC: string;
    tuft: string;
    sunWash: string;
    shadeWash: string;
    flowerA: string;
    flowerB: string;
    pathBed: string;
    pathInner: string;
    stoneColors: string[];
    bankColor: string;
    curbOuter: string;
    curbInner: string;
  }
> = {
  spring: {
    gradA: '#81B765',
    gradB: '#76AB5B',
    gradC: '#689C50',
    tuft: '#53883F',
    sunWash: 'rgba(202, 232, 132, 0.34)',
    shadeWash: 'rgba(64, 108, 50, 0.2)',
    flowerA: '#FFF9D2',
    flowerB: '#FBCFE8',
    pathBed: '#C9AE7E',
    pathInner: '#D8C094',
    stoneColors: ['#EBDCB8', '#E4D1A8', '#E5D3AD', '#EEE0BE'],
    bankColor: '#DCC28E',
    curbOuter: '#6E7A69',
    curbInner: '#93A38B',
  },
  summer: {
    gradA: '#70B153',
    gradB: '#62A047',
    gradC: '#518C3A',
    tuft: '#3E752B',
    sunWash: 'rgba(218, 240, 120, 0.32)',
    shadeWash: 'rgba(42, 92, 34, 0.22)',
    flowerA: '#FEF08A',
    flowerB: '#FDBA74',
    pathBed: '#CFAF77',
    pathInner: '#DEC28E',
    stoneColors: ['#F2E2BA', '#EAD6A6', '#EEDBBE', '#F5E7C4'],
    bankColor: '#E5CA90',
    curbOuter: '#737B62',
    curbInner: '#99A383',
  },
  autumn: {
    gradA: '#C29B59',
    gradB: '#B18849',
    gradC: '#9B7339',
    tuft: '#845927',
    sunWash: 'rgba(245, 198, 102, 0.34)',
    shadeWash: 'rgba(116, 70, 26, 0.22)',
    flowerA: '#F59E0B',
    flowerB: '#EF4444',
    pathBed: '#B89566',
    pathInner: '#C9A97D',
    stoneColors: ['#E2CCA7', '#D8BC92', '#DEC49C', '#E8D4B2'],
    bankColor: '#C9A46E',
    curbOuter: '#7A6855',
    curbInner: '#A38E77',
  },
  winter: {
    gradA: '#DDE9EE',
    gradB: '#CCDDE5',
    gradC: '#B6CDD7',
    tuft: '#8FAEC0',
    sunWash: 'rgba(255, 255, 255, 0.48)',
    shadeWash: 'rgba(128, 158, 182, 0.24)',
    flowerA: '#E0F2FE',
    flowerB: '#BAE6FD',
    pathBed: '#B8C4CC',
    pathInner: '#CFD9DF',
    stoneColors: ['#E8EFF3', '#DCE5EB', '#E2EBEF', '#F1F6F9'],
    bankColor: '#C4D5DF',
    curbOuter: '#7D8E99',
    curbInner: '#A9BAC4',
  },
};

function buildTerrainLayer(zoneId: WorldZoneId, season: SeasonId): HTMLCanvasElement {
  const zoneCfg = ZONE_CONFIGS[zoneId];
  const zoneW = zoneCfg.cols * TILE_SIZE;
  const zoneH = zoneCfg.rows * TILE_SIZE;
  const grid = ZONE_TILE_GRIDS[zoneId];
  const pal = SEASON_TERRAIN_PALETTES[season];
  const off = document.createElement('canvas');
  off.width = zoneW;
  off.height = zoneH;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  if (zoneId === 'quarry') {
    const qGrad = ctx.createLinearGradient(0, 0, zoneW, zoneH);
    qGrad.addColorStop(0, season === 'winter' ? '#C7D3DC' : '#7D7B76');
    qGrad.addColorStop(0.55, season === 'winter' ? '#A8B7C2' : '#66635E');
    qGrad.addColorStop(1, season === 'winter' ? '#8E9EAB' : '#4E4B47');
    ctx.fillStyle = qGrad;
    ctx.fillRect(0, 0, zoneW, zoneH);

    for (let r = 0; r < zoneCfg.rows; r++) {
      for (let c = 0; c < zoneCfg.cols; c++) {
        const kind = grid[r][c];
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;
        const seed = (r * 73 + c * 139) % 100;
        if (r < 2) {
          // Northern cliff face
          ctx.fillStyle = r === 0 ? '#3E3B38' : '#57534E';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = '#292524';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
          continue;
        }
        if (kind === 'path') {
          const mask = computeGrid4BitMask(
            grid,
            r,
            c,
            (k) => k === 'path' || k === 'wood_floor'
          );
          drawAutoTiledPathTile(
            ctx,
            x,
            y,
            TILE_SIZE,
            mask,
            '#8E887E',
            '#A6A095',
            ['#BDB8AD', '#AEA89E', '#C9C4B8', '#9D978D']
          );
        } else if (kind === 'wood_floor') {
          ctx.fillStyle = '#524942';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#7C5332';
          ctx.fillRect(x + 6, y + 8, 8, TILE_SIZE - 16);
          ctx.fillRect(x + 28, y + 8, 8, TILE_SIZE - 16);
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(x, y + 14, TILE_SIZE, 4);
          ctx.fillRect(x, y + 32, TILE_SIZE, 4);
        } else if (seed % 7 === 0) {
          ctx.fillStyle = 'rgba(41, 37, 36, 0.25)';
          ctx.beginPath();
          ctx.ellipse(x + 22, y + 26, 7, 4, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    return off;
  }

  if (zoneId === 'mine_cavern') {
    const mGrad = ctx.createLinearGradient(0, 0, zoneW, zoneH);
    mGrad.addColorStop(0, '#272230');
    mGrad.addColorStop(1, '#1A1722');
    ctx.fillStyle = mGrad;
    ctx.fillRect(0, 0, zoneW, zoneH);

    for (let r = 0; r < zoneCfg.rows; r++) {
      for (let c = 0; c < zoneCfg.cols; c++) {
        const kind = grid[r][c];
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;
        const isWall = r < 2 || r >= zoneCfg.rows - 2 || c < 2 || c >= zoneCfg.cols - 2;
        if (isWall) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#14111A' : '#1B1724';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = '#312A3E';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          continue;
        }
        if (kind === 'wood_floor') {
          ctx.fillStyle = (c + r) % 2 === 0 ? '#6E492B' : '#5D3D23';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = '#3B2314';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
        } else {
          ctx.fillStyle = (c * 13 + r * 7) % 5 === 0 ? '#2D2738' : '#241F2D';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          if ((c + r) % 4 === 0) {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
            ctx.beginPath();
            ctx.arc(x + 18, y + 24, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    // Subtle mining grid border (cols 8..16, rows 6..11)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      8 * TILE_SIZE - 2,
      6 * TILE_SIZE - 2,
      MINE_COLS * TILE_SIZE + 4,
      MINE_ROWS * TILE_SIZE + 4
    );
    return off;
  }

  if (zoneId === 'market_plaza') {
    const baseGrad = ctx.createLinearGradient(0, 0, zoneW, zoneH);
    baseGrad.addColorStop(0, pal.gradA);
    baseGrad.addColorStop(0.6, pal.gradB);
    baseGrad.addColorStop(1, pal.gradC);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, zoneW, zoneH);

    for (let r = 0; r < zoneCfg.rows; r++) {
      for (let c = 0; c < zoneCfg.cols; c++) {
        const kind = grid[r][c];
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;
        const seed = (r * 73 + c * 139) % 100;
        if (kind === 'path') {
          const mask = computeGrid4BitMask(
            grid,
            r,
            c,
            (k) => k === 'path' || k === 'wood_floor'
          );
          drawAutoTiledPathTile(
            ctx,
            x,
            y,
            TILE_SIZE,
            mask,
            pal.pathBed,
            pal.pathInner,
            pal.stoneColors
          );
        } else if (kind === 'wood_floor') {
          ctx.fillStyle = (c + r) % 2 === 0 ? '#A47141' : '#946335';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = '#5E3B1B';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
        } else if (seed < 14 && season !== 'winter') {
          ctx.fillStyle = pal.flowerA;
          ctx.beginPath();
          ctx.arc(x + 20, y + 22, 2.5, 0, Math.PI * 2);
          ctx.arc(x + 28, y + 26, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Plaza ornamental stone rim
    ctx.strokeStyle = pal.curbOuter;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(4 * TILE_SIZE, 6 * TILE_SIZE, 20 * TILE_SIZE, 10 * TILE_SIZE, 12);
    ctx.stroke();
    return off;
  }

  // Default: 'farm'
  const baseGrad = ctx.createLinearGradient(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  baseGrad.addColorStop(0, pal.gradA);
  baseGrad.addColorStop(0.5, pal.gradB);
  baseGrad.addColorStop(1, pal.gradC);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  const sakuraWash = ctx.createRadialGradient(
    3.5 * TILE_SIZE,
    5 * TILE_SIZE,
    30,
    3.5 * TILE_SIZE,
    5 * TILE_SIZE,
    320
  );
  sakuraWash.addColorStop(
    0,
    season === 'winter'
      ? 'rgba(255, 255, 255, 0.35)'
      : season === 'autumn'
        ? 'rgba(249, 115, 22, 0.16)'
        : 'rgba(247, 212, 224, 0.22)'
  );
  sakuraWash.addColorStop(1, 'rgba(247, 212, 224, 0)');
  ctx.fillStyle = sakuraWash;
  ctx.fillRect(0, 0, 520, 520);

  const pastureWash = ctx.createRadialGradient(
    35 * TILE_SIZE,
    16 * TILE_SIZE,
    40,
    35 * TILE_SIZE,
    16 * TILE_SIZE,
    340
  );
  pastureWash.addColorStop(0, pal.sunWash);
  pastureWash.addColorStop(1, 'rgba(186, 219, 114, 0)');
  ctx.fillStyle = pastureWash;
  ctx.fillRect(26 * TILE_SIZE, 10 * TILE_SIZE, 18 * TILE_SIZE, 13 * TILE_SIZE);

  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      const kind = TILE_GRID[r][c];
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;
      const seed = (r * 73 + c * 139) % 100;

      if (kind === 'grass') {
        if (seed % 6 === 0) {
          const sun = ctx.createRadialGradient(x + 24, y + 24, 4, x + 24, y + 24, 36);
          sun.addColorStop(0, pal.sunWash);
          sun.addColorStop(1, 'rgba(202, 232, 132, 0)');
          ctx.fillStyle = sun;
          ctx.fillRect(x - 10, y - 10, TILE_SIZE + 20, TILE_SIZE + 20);
        } else if (seed % 9 === 0) {
          const shade = ctx.createRadialGradient(x + 24, y + 24, 4, x + 24, y + 24, 34);
          shade.addColorStop(0, pal.shadeWash);
          shade.addColorStop(1, 'rgba(64, 108, 50, 0)');
          ctx.fillStyle = shade;
          ctx.fillRect(x - 8, y - 8, TILE_SIZE + 16, TILE_SIZE + 16);
        }

        ctx.strokeStyle = pal.tuft;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        for (let b = 0; b < 3; b++) {
          const bx = x + 9 + ((seed * (b + 3)) % 30);
          const by = y + 14 + ((seed * (b + 7)) % 24);
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx - 2, by - 6, bx - 4, by - 7.5);
          ctx.moveTo(bx + 2, by);
          ctx.quadraticCurveTo(bx + 3.5, by - 7, bx + 5.5, by - 8);
          ctx.stroke();
        }

        if (seed < 12 && season !== 'winter') {
          const fx = x + 18;
          const fy = y + 20;
          ctx.fillStyle = pal.flowerA;
          for (let p = 0; p < 5; p++) {
            const ang = (p * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.arc(fx + Math.cos(ang) * 3.2, fy + Math.sin(ang) * 3.2, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(fx, fy, 1.7, 0, Math.PI * 2);
          ctx.fill();
        } else if (seed >= 40 && seed < 50) {
          const fx = x + 31;
          const fy = y + 28;
          ctx.fillStyle = c < 10 || r >= 25 ? pal.flowerB : pal.flowerA;
          for (let p = 0; p < 4; p++) {
            const ang = (p * Math.PI) / 2;
            ctx.beginPath();
            ctx.arc(fx + Math.cos(ang) * 2.5, fy + Math.sin(ang) * 2.5, 1.9, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = season === 'winter' ? '#FFFFFF' : '#FEF08A';
          ctx.beginPath();
          ctx.arc(fx, fy, 1.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (seed >= 72 && seed < 78) {
          ctx.fillStyle = pal.tuft;
          ctx.beginPath();
          ctx.arc(x + 22, y + 32, 2.3, 0, Math.PI * 2);
          ctx.arc(x + 26, y + 32, 2.3, 0, Math.PI * 2);
          ctx.arc(x + 24, y + 29, 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (seed >= 86 && seed < 90) {
          ctx.fillStyle = '#8F9B88';
          ctx.beginPath();
          ctx.ellipse(x + 26, y + 34, 4.5, 2.8, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = season === 'winter' ? '#F0F9FF' : '#B8C4B2';
          ctx.beginPath();
          ctx.ellipse(x + 25, y + 33, 2.5, 1.4, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (kind === 'path') {
        const mask = computeGrid4BitMask(
          TILE_GRID,
          r,
          c,
          (k) => k === 'path' || k === 'bridge' || k === 'wood_floor'
        );
        drawAutoTiledPathTile(
          ctx,
          x,
          y,
          TILE_SIZE,
          mask,
          pal.pathBed,
          pal.pathInner,
          pal.stoneColors
        );
      } else if (kind === 'dirt') {
        const mask = computeGrid4BitMask(TILE_GRID, r, c, (k) => k === 'dirt');
        drawAutoTiledDirtTile(ctx, x, y, TILE_SIZE, mask, season, seed, c);
      }
    }
  }

  const bankTop = ctx.createLinearGradient(0, 21.7 * TILE_SIZE, 0, 22.35 * TILE_SIZE);
  bankTop.addColorStop(0, 'rgba(218, 193, 142, 0)');
  bankTop.addColorStop(0.6, pal.bankColor);
  bankTop.addColorStop(1, pal.pathBed);
  ctx.fillStyle = bankTop;
  ctx.fillRect(0, 21.7 * TILE_SIZE, 28 * TILE_SIZE, 0.65 * TILE_SIZE);

  const bankBot = ctx.createLinearGradient(0, 25.75 * TILE_SIZE, 0, 26.25 * TILE_SIZE);
  bankBot.addColorStop(0, pal.pathBed);
  bankBot.addColorStop(0.5, pal.bankColor);
  bankBot.addColorStop(1, 'rgba(218, 193, 142, 0)');
  ctx.fillStyle = bankBot;
  ctx.fillRect(0, 25.75 * TILE_SIZE, 28 * TILE_SIZE, 0.55 * TILE_SIZE);

  ctx.strokeStyle = '#6B4423';
  ctx.lineWidth = 6;
  ctx.strokeRect(
    14 * TILE_SIZE - 3,
    8 * TILE_SIZE - 3,
    4 * TILE_SIZE + 6,
    3 * TILE_SIZE + 6
  );
  ctx.strokeStyle = '#9C683A';
  ctx.lineWidth = 2;
  ctx.strokeRect(
    14 * TILE_SIZE - 3,
    8 * TILE_SIZE - 3,
    4 * TILE_SIZE + 6,
    3 * TILE_SIZE + 6
  );

  ctx.strokeStyle = pal.curbOuter;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(
    2 * TILE_SIZE - 3,
    9 * TILE_SIZE - 3,
    6 * TILE_SIZE + 6,
    5 * TILE_SIZE + 6,
    16
  );
  ctx.stroke();
  ctx.strokeStyle = pal.curbInner;
  ctx.lineWidth = 2;
  ctx.stroke();

  return off;
}

export const StardewFarmCanvas: React.FC<StardewFarmCanvasProps> = ({
  state,
  offlinePreview,
  selectedTool,
  floatingTexts,
  mobileMoveVec,
  visitingFarm = null,
  remotePlayers = [],
  localChatBubble = null,
  graphicsQuality = 'high',
  buildModeItem = null,
  mineFloorState = null,
  onZoneTravel,
  onPlayerTileChange,
  onPlaceOrRemoveStructure,
  onVisitWaterHelp,
  onPlayerMove,
  onInteract,
  onNearestHintChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const terrainCacheRef = useRef<Record<string, HTMLCanvasElement>>({});
  const stateRef = useRef(state);
  const offlineRef = useRef(offlinePreview);
  const toolRef = useRef(selectedTool);
  const floatingRef = useRef(floatingTexts);
  const mobileVecRef = useRef(mobileMoveVec);
  const visitingRef = useRef<PublicFarmSnapshot | null>(visitingFarm);
  const remotePlayersRef = useRef<RemoteFarmPlayer[]>(remotePlayers);
  const localChatRef = useRef(localChatBubble);
  const qualityRef = useRef<GraphicsQuality>(graphicsQuality);
  const buildModeRef = useRef<CraftItemId | 'remove' | null>(buildModeItem);
  const mineFloorRef = useRef<MineFloorState | null>(mineFloorState);
  const onZoneTravelRef = useRef(onZoneTravel);
  const onPlayerTileRef = useRef(onPlayerTileChange);
  const onPlaceRemoveRef = useRef(onPlaceOrRemoveStructure);
  const onVisitWaterRef = useRef(onVisitWaterHelp);
  const onPlayerMoveRef = useRef(onPlayerMove);
  const onInteractRef = useRef(onInteract);
  const onHintRef = useRef(onNearestHintChange);

  stateRef.current = state;
  offlineRef.current = offlinePreview;
  toolRef.current = selectedTool;
  floatingRef.current = floatingTexts;
  mobileVecRef.current = mobileMoveVec;
  visitingRef.current = visitingFarm;
  remotePlayersRef.current = remotePlayers;
  localChatRef.current = localChatBubble;
  qualityRef.current = graphicsQuality;
  buildModeRef.current = buildModeItem;
  mineFloorRef.current = mineFloorState;
  onZoneTravelRef.current = onZoneTravel;
  onPlayerTileRef.current = onPlayerTileChange;
  onPlaceRemoveRef.current = onPlaceOrRemoveStructure;
  onVisitWaterRef.current = onVisitWaterHelp;
  onPlayerMoveRef.current = onPlayerMove;
  onInteractRef.current = onInteract;
  onHintRef.current = onNearestHintChange;

  const farmerRef = useRef<AnimatedFarmerState>({
    x: 16.5 * TILE_SIZE,
    y: 5.5 * TILE_SIZE,
    dir: 'down',
    walkPhase: 0,
    isMoving: false,
    swingUntil: 0,
  });

  const prevZoneRef = useRef<WorldZoneId>(visitingFarm ? 'farm' : state.currentZone || 'farm');
  const pendingSpawnRef = useRef<{ col: number; row: number } | null>(null);
  const portalCooldownUntilRef = useRef(0);
  const transitionUntilRef = useRef(0);
  const zoneBannerRef = useRef<{ nameVi: string; subtitleVi: string; until: number } | null>(null);
  const lastReportedTileRef = useRef<{ col: number; row: number }>({ col: -1, row: -1 });

  const animalMotionsRef = useRef<
    Record<
      number,
      BarnAnimalMotion & { targetX: number; targetY: number; pauseUntil: number }
    >
  >({});

  const npcMotionsRef = useRef<Partial<Record<NpcId, NpcMotionState>>>({});

  const keysRef = useRef<Set<string>>(new Set());
  const clickMoveRef = useRef<{
    x: number;
    y: number;
    pendingAction?: WorldInteractionEvent;
  } | null>(null);

  const hoverTileRef = useRef<{ col: number; row: number } | null>(null);
  const cameraRef = useRef({ x: 0, y: 0 });
  const petOffsetsRef = useRef<
    Record<string, { x: number; y: number; facing: 1 | -1; moving: boolean }>
  >({});
  const lastHintRef = useRef<string | null>(null);
  const dustRef = useRef<DustPuff[]>([]);
  const actionParticlesRef = useRef<ActionParticle[]>([]);
  const interactBouncesRef = useRef<Record<string, number>>({});
  const lastDustAtRef = useRef(0);
  const wasMovingRef = useRef(false);

  const triggerBounce = (key: string) => {
    interactBouncesRef.current[key] = performance.now() + 340;
  };

  const getBounce = (key: string, now: number): number => {
    const until = interactBouncesRef.current[key];
    if (!until || now >= until) return 0;
    const p = 1 - (until - now) / 340;
    return Math.sin(p * Math.PI);
  };

  const getActiveZone = (st: PlayerFarmState): WorldZoneId => {
    if (visitingRef.current) return 'farm';
    return st.currentZone && ZONE_CONFIGS[st.currentZone] ? st.currentZone : 'farm';
  };

  const spawnActionBurst = (
    x: number,
    y: number,
    kind: 'water' | 'soil' | 'harvest' | 'build' | 'pet' | 'mine'
  ) => {
    const qCfg = GRAPHICS_QUALITY_SETTINGS[qualityRef.current];
    const cap = qCfg.maxActionParticles;
    const count = kind === 'harvest' || kind === 'pet' ? 12 : 10;
    const palette =
      kind === 'water'
        ? ['#7DD3FC', '#38BDF8', '#E0F2FE']
        : kind === 'harvest'
          ? ['#FDE047', '#86EFAC', '#FACC15']
          : kind === 'pet'
            ? ['#F472B6', '#FBCFE8', '#FDE047']
            : kind === 'build'
              ? ['#FCD34D', '#D97706', '#FFFBEB']
              : kind === 'mine'
                ? ['#94A3B8', '#FACC15', '#38BDF8']
                : ['#A16207', '#78350F', '#D97706'];

    if (kind === 'water') {
      actionParticlesRef.current.push({
        x,
        y: y + 6,
        vx: 0,
        vy: 0,
        r: 6,
        color: '#BAE6FD',
        life: 0,
        maxLife: 0.44,
        shape: 'ring',
        rot: 0,
        vrot: 0,
      });
    }

    for (let i = 0; i < count; i++) {
      if (actionParticlesRef.current.length >= cap) {
        actionParticlesRef.current.shift();
      }
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 28 + Math.random() * 48;
      const shape: ActionParticle['shape'] =
        kind === 'water'
          ? 'droplet'
          : kind === 'harvest'
            ? i % 3 === 0
              ? 'gold'
              : i % 2 === 0
                ? 'leaf'
                : 'sparkle'
            : kind === 'pet'
              ? i % 2 === 0
                ? 'sparkle'
                : 'circle'
              : kind === 'build' || kind === 'mine'
                ? i % 2 === 0
                  ? 'sparkle'
                  : 'circle'
                : 'circle';
      actionParticlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (kind === 'pet' ? 38 : 24),
        r: shape === 'leaf' ? 3.5 + Math.random() * 2 : 2.2 + Math.random() * 2.2,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        shape,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
      });
    }
  };

  const ambientRef = useRef<AmbientMote[]>(
    Array.from({ length: 48 }, (_, i) => ({
      x: (i * 137) % WORLD_WIDTH,
      y: (i * 97) % WORLD_HEIGHT,
      vx: 10 + (i % 4) * 5,
      vy: 4 + (i % 3) * 3,
      size: 2.5 + (i % 3),
      phase: i * 1.1,
      kind: i % 5 === 0 ? 'butterfly' : i % 4 === 0 ? 'firefly' : 'petal',
      color: i % 5 === 0 ? '#FFE082' : i % 4 === 0 ? '#FFF59D' : '#F8BBD0',
    }))
  );

  const buildTargets = (st: PlayerFarmState, zoneId: WorldZoneId, minuteOfDay: number): TargetCandidate[] => {
    const list: TargetCandidate[] = [];
    const zoneCfg = ZONE_CONFIGS[zoneId];

    // Walkable Zone Portals
    for (const portal of zoneCfg.portals) {
      list.push({
        event: {
          kind: 'zone_portal',
          portal,
          worldX: (portal.col + portal.widthCols / 2) * TILE_SIZE,
          worldY: (portal.row + portal.heightRows / 2) * TILE_SIZE,
        },
        label: portal.label,
        cx: (portal.col + portal.widthCols / 2) * TILE_SIZE,
        cy: (portal.row + portal.heightRows / 2) * TILE_SIZE,
        radius: Math.max(portal.widthCols, portal.heightRows) * TILE_SIZE * 0.65,
      });
    }

    // Zone Static Interactables
    for (const s of zoneCfg.interactables) {
      list.push({
        event: {
          kind: s.kind,
          worldX: (s.col + s.widthCols / 2) * TILE_SIZE,
          worldY: (s.row + s.heightRows / 2) * TILE_SIZE,
        },
        label: s.label,
        cx: (s.col + s.widthCols / 2) * TILE_SIZE,
        cy: (s.row + s.heightRows / 2) * TILE_SIZE,
        radius: Math.max(s.widthCols, s.heightRows) * TILE_SIZE * 0.65,
      });
    }

    if (zoneId === 'farm') {
      for (const pt of CROP_PLOT_TILES) {
        const plot = st.plots.find((p) => p.index === pt.index);
        if (!plot) continue;
        const cx = (pt.col + 0.5) * TILE_SIZE;
        const cy = (pt.row + 0.5) * TILE_SIZE;
        let label = `Ô đất #${pt.index + 1}`;
        if (!plot.unlocked) label = `Ô khóa (Mở ở Lv.${pt.index - 2})`;
        else if (!plot.cropId) label = `Gieo hạt vào Ô #${pt.index + 1}`;
        else if (plot.readyAt && Date.now() >= plot.readyAt)
          label = `Thu hoạch ${CROPS[plot.cropId].name}`;
        else label = `Chăm sóc ${CROPS[plot.cropId].name}`;

        list.push({
          event: { kind: 'crop_plot', index: pt.index, worldX: cx, worldY: cy },
          label,
          cx,
          cy,
          radius: 54,
        });
      }

      for (const nt of INCUBATOR_NEST_TILES) {
        const slot = st.incubators.find((s) => s.slotIndex === nt.slotIndex);
        if (!slot) continue;
        const cx = (nt.col + 0.5) * TILE_SIZE;
        const cy = (nt.row + 0.5) * TILE_SIZE;
        let label = `Tổ ấp #${nt.slotIndex + 1}`;
        if (!slot.unlocked) label = `Mở khóa Tổ ấp #${nt.slotIndex + 1}`;
        else if (!slot.eggType) label = `Đặt trứng vào Tổ #${nt.slotIndex + 1}`;
        else if (slot.completesAt && Date.now() >= slot.completesAt)
          label = `Ấp nở ${EGG_CONFIGS[slot.eggType].name}!`;
        else label = `Xem ${EGG_CONFIGS[slot.eggType].name}`;

        list.push({
          event: {
            kind: 'incubator_nest',
            index: nt.slotIndex,
            worldX: cx,
            worldY: cy,
          },
          label,
          cx,
          cy,
          radius: 60,
        });
      }

      for (const ap of ANIMAL_PEN_TILES) {
        const pen = st.pens.find((p) => p.index === ap.index);
        if (!pen) continue;
        const motion = animalMotionsRef.current[ap.index];
        const cx = motion ? motion.x : (ap.col + 0.5) * TILE_SIZE;
        const cy = motion ? motion.y : (ap.row + 0.5) * TILE_SIZE;
        let label = `Chuồng thú #${ap.index + 1}`;
        if (!pen.unlocked) label = `Chuồng khóa (Lv.${ap.index})`;
        else if (!pen.animalId) label = `Nhận nuôi vật nuôi ở Chuồng #${ap.index + 1}`;
        else label = `Thu hoạch từ ${ANIMALS[pen.animalId].name}`;

        list.push({
          event: { kind: 'animal_pen', index: ap.index, worldX: cx, worldY: cy },
          label,
          cx,
          cy,
          radius: 60,
        });
      }

      const activeEvents = st.events.filter(
        (e) => e.status === 'active' || (e.status === 'completed' && !e.rewardClaimed)
      );
      activeEvents.slice(0, EVENT_SPAWN_TILES.length).forEach((ev, idx) => {
        const spot = EVENT_SPAWN_TILES[idx];
        const cx = (spot.col + 0.5) * TILE_SIZE;
        const cy = (spot.row + 0.5) * TILE_SIZE;
        list.push({
          event: { kind: 'event_node', eventId: ev.id, worldX: cx, worldY: cy },
          label:
            ev.status === 'completed'
              ? `Mở Rương Sự Kiện: ${ev.title}!`
              : `${ev.title} (${ev.currentProgress}/${ev.targetProgress})`,
          cx,
          cy,
          radius: 58,
        });
      });
    } else if (zoneId === 'quarry') {
      for (const qn of st.quarryNodes || []) {
        if (qn.hp <= 0) continue;
        const cx = (qn.col + 0.5) * TILE_SIZE;
        const cy = (qn.row + 0.5) * TILE_SIZE;
        const qLabelMap: Record<string, string> = {
          boulder: 'Đá Hoa Cương',
          pine_tree: 'Cây Thông Đá',
          copper_vein: 'Mạch Quặng Đồng',
          iron_vein: 'Mạch Quặng Sắt',
          coal_seam: 'Mạch Than Đá',
        };
        list.push({
          event: { kind: 'quarry_node', quarryNodeId: qn.id, worldX: cx, worldY: cy },
          label: `Đập ${qLabelMap[qn.kind] ?? 'Khoáng Sản'} (${qn.hp}/${qn.maxHp})`,
          cx,
          cy,
          radius: 44,
        });
      }
    } else if (zoneId === 'mine_cavern' && mineFloorRef.current) {
      const floorState = mineFloorRef.current;
      for (const tile of floorState.tiles) {
        if (tile.kind === 'empty') continue;
        const worldCol = 8 + tile.col;
        const worldRow = 6 + tile.row;
        const cx = (worldCol + 0.5) * TILE_SIZE;
        const cy = (worldRow + 0.5) * TILE_SIZE;
        if (tile.kind === 'ladder') {
          list.push({
            event: { kind: 'mine_ladder', worldX: cx, worldY: cy },
            label: `Cầu Thang xuống Tầng ${floorState.floor + 1}!`,
            cx,
            cy,
            radius: 44,
          });
        } else {
          const mNames: Record<string, string> = {
            stone: 'Đá Hang',
            copper: 'Quặng Đồng',
            iron: 'Quặng Sắt',
            gold: 'Quặng Vàng',
            crystal: 'Tinh Thể Pha Lê',
            geode: 'Ngọc Địa Chất',
          };
          list.push({
            event: { kind: 'mine_tile', mineTileIndex: tile.index, worldX: cx, worldY: cy },
            label: `Đào ${mNames[tile.kind] ?? 'Đá'} (${tile.hp}/${tile.maxHp})`,
            cx,
            cy,
            radius: 42,
          });
        }
      }
    }

    st.equippedPetUids.forEach((uid) => {
      const pos = petOffsetsRef.current[uid];
      const pet = st.pets.find((p) => p.uid === uid);
      if (!pos || !pet) return;
      const sp = PET_SPECIES[pet.speciesId];
      list.push({
        event: { kind: 'pet_companion', petUid: uid, worldX: pos.x, worldY: pos.y },
        label: `Vuốt ve ${sp?.evolutions[pet.evolutionStage - 1]?.name ?? 'Thú cưng'}`,
        cx: pos.x,
        cy: pos.y - 4,
        radius: 20,
      });
    });

    for (const npcId of ALL_NPC_IDS) {
      const placement = getNpcCurrentPlacement(npcId, minuteOfDay);
      if (placement.zone !== zoneId) continue;
      const cfg = NPC_DEFINITIONS[npcId];
      const m = npcMotionsRef.current[npcId];
      const cx = m ? m.x : placement.col * TILE_SIZE;
      const cy = m ? m.y : placement.row * TILE_SIZE;
      list.push({
        event: { kind: 'npc_villager', npcId, worldX: cx, worldY: cy },
        label: `Trò chuyện & Cốt truyện: ${cfg.name}`,
        cx,
        cy,
        radius: 50,
      });
    }

    return list;
  };

  const findNearestTarget = (
    st: PlayerFarmState,
    zoneId: WorldZoneId,
    minuteOfDay: number
  ): TargetCandidate | null => {
    const f = farmerRef.current;
    const targets = buildTargets(st, zoneId, minuteOfDay);
    let bestWorldTarget: TargetCandidate | null = null;
    let bestWorldDist = Infinity;
    let bestPetTarget: TargetCandidate | null = null;
    let bestPetDist = Infinity;

    for (const t of targets) {
      const d = Math.hypot(t.cx - f.x, t.cy - f.y);
      if (t.event.kind === 'pet_companion') {
        if (d <= t.radius + 34 && d < bestPetDist) {
          bestPetDist = d;
          bestPetTarget = t;
        }
      } else if (d <= t.radius + 28 && d < bestWorldDist) {
        bestWorldDist = d;
        bestWorldTarget = t;
      }
    }

    // Always prefer buildings, portals, crops, pens, nodes, and NPCs over trailing pets
    return bestWorldTarget ?? bestPetTarget;
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keysRef.current.add(k);
        clickMoveRef.current = null;
      } else if (k === 'e' || k === ' ') {
        e.preventDefault();
        const st = stateRef.current;
        const zoneId = getActiveZone(st);
        const minuteOfDay = visitingRef.current
          ? visitingRef.current.minuteOfDay
          : getInterpolatedMinuteOfDay(st.worldCalendar, Date.now());
        const nearest = findNearestTarget(st, zoneId, minuteOfDay);
        if (nearest) {
          if (nearest.event.kind === 'zone_portal' && nearest.event.portal) {
            const p = nearest.event.portal;
            pendingSpawnRef.current = { col: p.spawnCol, row: p.spawnRow };
            portalCooldownUntilRef.current = performance.now() + 1600;
            onZoneTravelRef.current?.(p.toZone, p.spawnCol, p.spawnRow);
            return;
          }
          farmerRef.current.swingUntil = performance.now() + 260;
          onInteractRef.current(nearest.event);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!terrainCacheRef.current['farm:spring']) {
      terrainCacheRef.current['farm:spring'] = buildTerrainLayer('farm', 'spring');
    }

    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const maxDpr = GRAPHICS_QUALITY_SETTINGS[qualityRef.current].maxDpr;
      const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);
    const onQualityResize = () => resize();
    window.addEventListener('happyfarm:quality-change', onQualityResize);

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const f = farmerRef.current;
      const st = stateRef.current;
      const visiting = visitingRef.current;
      const activeZone = getActiveZone(st);
      const zoneCfg = ZONE_CONFIGS[activeZone];
      const zoneW = zoneCfg.cols * TILE_SIZE;
      const zoneH = zoneCfg.rows * TILE_SIZE;

      // Zone Transition Detection + 300ms warm shutter curtain
      if (activeZone !== prevZoneRef.current) {
        prevZoneRef.current = activeZone;
        const spawn = pendingSpawnRef.current ?? zoneCfg.defaultSpawn;
        pendingSpawnRef.current = null;
        f.x = spawn.col * TILE_SIZE;
        f.y = spawn.row * TILE_SIZE;
        f.isMoving = false;
        clickMoveRef.current = null;
        petOffsetsRef.current = {};
        npcMotionsRef.current = {};
        portalCooldownUntilRef.current = now + 1500;
        transitionUntilRef.current = now + 340;
        zoneBannerRef.current = {
          nameVi: zoneCfg.nameVi,
          subtitleVi: zoneCfg.subtitleVi,
          until: now + 2600,
        };
        const viewW0 = canvas.clientWidth;
        const viewH0 = canvas.clientHeight;
        cameraRef.current.x = Math.max(0, Math.min(zoneW - viewW0, f.x - viewW0 / 2));
        cameraRef.current.y = Math.max(0, Math.min(zoneH - viewH0, f.y - viewH0 / 2));
      }

      const season: SeasonId = visiting?.season ?? st.worldCalendar?.season ?? 'spring';
      const weather: WeatherType = visiting?.weather ?? st.worldCalendar?.weather ?? 'sunny';
      const minuteOfDay = visiting
        ? visiting.minuteOfDay
        : getInterpolatedMinuteOfDay(st.worldCalendar, Date.now());

      // 1. Farmer Movement
      let vx = mobileVecRef.current.dx;
      let vy = mobileVecRef.current.dy;
      const keys = keysRef.current;
      if (keys.has('w') || keys.has('arrowup')) vy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) vy += 1;
      if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
      if (keys.has('d') || keys.has('arrowright')) vx += 1;

      if (vx === 0 && vy === 0 && clickMoveRef.current) {
        const dest = clickMoveRef.current;
        const dx = dest.x - f.x;
        const dy = dest.y - f.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 14) {
          if (dest.pendingAction) {
            if (dest.pendingAction.kind === 'zone_portal' && dest.pendingAction.portal) {
              const p = dest.pendingAction.portal;
              pendingSpawnRef.current = { col: p.spawnCol, row: p.spawnRow };
              portalCooldownUntilRef.current = now + 1600;
              onZoneTravelRef.current?.(p.toZone, p.spawnCol, p.spawnRow);
            } else {
              f.swingUntil = now + 260;
              onInteractRef.current(dest.pendingAction);
            }
          }
          clickMoveRef.current = null;
        } else {
          vx = dx / dist;
          vy = dy / dist;
          if (dest.pendingAction && dist < 58) {
            if (dest.pendingAction.kind === 'zone_portal' && dest.pendingAction.portal) {
              const p = dest.pendingAction.portal;
              pendingSpawnRef.current = { col: p.spawnCol, row: p.spawnRow };
              portalCooldownUntilRef.current = now + 1600;
              onZoneTravelRef.current?.(p.toZone, p.spawnCol, p.spawnRow);
            } else {
              f.swingUntil = now + 260;
              onInteractRef.current(dest.pendingAction);
            }
            clickMoveRef.current = null;
            vx = 0;
            vy = 0;
          }
        }
      }

      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        const speed = 248;
        const stepX = (vx / len) * speed * dt;
        const stepY = (vy / len) * speed * dt;

        if (Math.abs(vx) >= Math.abs(vy)) {
          f.dir = vx > 0 ? 'right' : 'left';
        } else {
          f.dir = vy > 0 ? 'down' : 'up';
        }

        if (isPointWalkableInZone(activeZone, f.x + stepX, f.y)) f.x += stepX;
        if (isPointWalkableInZone(activeZone, f.x, f.y + stepY)) f.y += stepY;
        f.walkPhase += dt * 12;
        f.isMoving = true;
        wasMovingRef.current = true;
        onPlayerMoveRef.current?.(f.x, f.y, f.dir, true);

        if (now - lastDustAtRef.current > 150) {
          lastDustAtRef.current = now;
          dustRef.current.push({
            x: f.x + (Math.random() - 0.5) * 6,
            y: f.y + 15,
            r: 3 + Math.random() * 2,
            alpha: 0.45,
          });
          if (dustRef.current.length > 16) dustRef.current.shift();
        }
      } else {
        f.isMoving = false;
        if (wasMovingRef.current) {
          wasMovingRef.current = false;
          onPlayerMoveRef.current?.(f.x, f.y, f.dir, false);
        }
      }

      // Report farmer tile for HUD compact minimap
      const tileCol = Math.max(0, Math.min(zoneCfg.cols - 1, Math.floor(f.x / TILE_SIZE)));
      const tileRow = Math.max(0, Math.min(zoneCfg.rows - 1, Math.floor(f.y / TILE_SIZE)));
      if (
        tileCol !== lastReportedTileRef.current.col ||
        tileRow !== lastReportedTileRef.current.row
      ) {
        lastReportedTileRef.current = { col: tileCol, row: tileRow };
        onPlayerTileRef.current?.(tileCol, tileRow);
      }

      // Auto-trigger walk-in border portals
      if (!visiting && now >= portalCooldownUntilRef.current && onZoneTravelRef.current) {
        for (const portal of zoneCfg.portals) {
          const px0 = portal.col * TILE_SIZE - 4;
          const py0 = portal.row * TILE_SIZE - 4;
          const px1 = (portal.col + portal.widthCols) * TILE_SIZE + 4;
          const py1 = (portal.row + portal.heightRows) * TILE_SIZE + 4;
          if (f.x >= px0 && f.x <= px1 && f.y >= py0 && f.y <= py1) {
            portalCooldownUntilRef.current = now + 1800;
            pendingSpawnRef.current = { col: portal.spawnCol, row: portal.spawnRow };
            clickMoveRef.current = null;
            onZoneTravelRef.current(portal.toZone, portal.spawnCol, portal.spawnRow);
            break;
          }
        }
      }

      for (const puff of dustRef.current) {
        puff.r += dt * 10;
        puff.alpha -= dt * 1.15;
      }
      dustRef.current = dustRef.current.filter((p) => p.alpha > 0.02);

      for (const ap of actionParticlesRef.current) {
        ap.life += dt;
        ap.x += ap.vx * dt;
        ap.y += ap.vy * dt;
        ap.rot += ap.vrot * dt;
        if (ap.shape === 'ring') {
          ap.r += dt * 42;
        } else {
          ap.vy += (ap.shape === 'leaf' ? 35 : 92) * dt;
        }
      }
      actionParticlesRef.current = actionParticlesRef.current.filter((p) => p.life < p.maxLife);

      // 2. Barn Animals Autonomous Strolling & Grazing AI inside East Pasture (Farm only)
      if (activeZone === 'farm') {
        for (const ap of ANIMAL_PEN_TILES) {
          const homeX = (ap.col + 0.5) * TILE_SIZE;
          const homeY = (ap.row + 0.5) * TILE_SIZE;
          if (!animalMotionsRef.current[ap.index]) {
            animalMotionsRef.current[ap.index] = {
              x: homeX,
              y: homeY,
              vx: 0,
              vy: 0,
              facing: ap.index % 2 === 0 ? 1 : -1,
              walkPhase: ap.index * 1.4,
              grazing: true,
              targetX: homeX,
              targetY: homeY,
              pauseUntil: now + 1500 + ap.index * 700,
            };
          }
          const m = animalMotionsRef.current[ap.index];
          const dx = m.targetX - m.x;
          const dy = m.targetY - m.y;
          const dist = Math.hypot(dx, dy);

          if (dist > 6) {
            const animalSpeed = 36;
            m.x += (dx / dist) * animalSpeed * dt;
            m.y += (dy / dist) * animalSpeed * dt;
            m.facing = dx >= 0 ? 1 : -1;
            m.walkPhase += dt * 7.5;
            m.grazing = false;
          } else {
            m.grazing = true;
            if (now >= m.pauseUntil) {
              const seed = Math.sin(now * 0.013 + ap.index * 19.7);
              const seed2 = Math.cos(now * 0.017 + ap.index * 11.3);
              m.targetX = Math.max(
                29.6 * TILE_SIZE,
                Math.min(39.6 * TILE_SIZE, homeX + seed * 85)
              );
              m.targetY = Math.max(
                14.6 * TILE_SIZE,
                Math.min(19.2 * TILE_SIZE, homeY + seed2 * 52)
              );
              m.pauseUntil = now + 2600 + ((ap.index * 650) % 1800);
            }
          }
        }
      }

      // 3. Equipped Pets Follow Farmer Calmly in Active Zone (flanking behind so they don't crowd click targets)
      st.equippedPetUids.forEach((uid, idx) => {
        const flankX = idx === 0 ? -48 : idx === 1 ? 48 : 0;
        const flankY = idx === 2 ? 52 : 34;
        if (!petOffsetsRef.current[uid]) {
          petOffsetsRef.current[uid] = {
            x: f.x + flankX,
            y: f.y + flankY,
            facing: 1,
            moving: false,
          };
        }
        const p = petOffsetsRef.current[uid];
        const targetX = f.x + flankX + Math.cos(idx * 2.1 + now * 0.0005) * 12;
        const targetY = f.y + flankY + Math.sin(idx * 2.1 + now * 0.0005) * 8;
        const dx = targetX - p.x;
        const dy = targetY - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 10) {
          p.x += (dx / d) * Math.min(148 * dt, d);
          p.y += (dy / d) * Math.min(148 * dt, d);
          p.facing = dx >= 0 ? 1 : -1;
          p.moving = true;
        } else {
          p.moving = false;
        }
      });

      // 3.5. Zone-aware Village NPCs Autonomous Patrol & Farmer Greeting Turn
      for (let ni = 0; ni < ALL_NPC_IDS.length; ni++) {
        const npcId = ALL_NPC_IDS[ni];
        const placement = getNpcCurrentPlacement(npcId, minuteOfDay);
        if (placement.zone !== activeZone) {
          delete npcMotionsRef.current[npcId];
          continue;
        }
        const cfg = NPC_DEFINITIONS[npcId];
        const homeX = placement.col * TILE_SIZE;
        const homeY = placement.row * TILE_SIZE;
        if (!npcMotionsRef.current[npcId]) {
          npcMotionsRef.current[npcId] = {
            x: homeX,
            y: homeY,
            dir: 'down',
            walkPhase: ni * 1.3,
            isMoving: false,
            targetX: homeX,
            targetY: homeY,
            pauseUntil: now + 1800 + ni * 600,
          };
        }
        const m = npcMotionsRef.current[npcId]!;
        const distToFarmer = Math.hypot(f.x - m.x, f.y - m.y);
        if (distToFarmer < 82) {
          m.isMoving = false;
          const fdx = f.x - m.x;
          const fdy = f.y - m.y;
          if (Math.abs(fdx) >= Math.abs(fdy)) {
            m.dir = fdx >= 0 ? 'right' : 'left';
          } else {
            m.dir = fdy >= 0 ? 'down' : 'up';
          }
          m.pauseUntil = now + 900;
        } else {
          const dx = m.targetX - m.x;
          const dy = m.targetY - m.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 6) {
            const npcSpeed = 42;
            const nx = m.x + (dx / dist) * npcSpeed * dt;
            const ny = m.y + (dy / dist) * npcSpeed * dt;
            if (isPointWalkableInZone(activeZone, nx, ny, 14)) {
              m.x = nx;
              m.y = ny;
              m.walkPhase += dt * 7.5;
              m.isMoving = true;
              if (Math.abs(dx) >= Math.abs(dy)) {
                m.dir = dx >= 0 ? 'right' : 'left';
              } else {
                m.dir = dy >= 0 ? 'down' : 'up';
              }
            } else {
              m.targetX = homeX;
              m.targetY = homeY;
              m.isMoving = false;
            }
          } else {
            m.isMoving = false;
            if (now >= m.pauseUntil) {
              const ang = (now * 0.0017 + ni * 2.1) % (Math.PI * 2);
              const rad = cfg.patrolRadiusPx * (0.45 + ((ni * 37) % 50) / 100);
              const candX = homeX + Math.cos(ang) * rad;
              const candY = homeY + Math.sin(ang) * (rad * 0.65);
              if (isPointWalkableInZone(activeZone, candX, candY, 16)) {
                m.targetX = candX;
                m.targetY = candY;
              } else {
                m.targetX = homeX;
                m.targetY = homeY;
              }
              m.pauseUntil = now + 2600 + ((ni * 730) % 2100);
            }
          }
        }
      }

      // 4. Ambient Motes bounded to Active Zone
      for (const m of ambientRef.current) {
        m.x += (m.vx + Math.sin(now * 0.002 + m.phase) * 8) * dt;
        m.y += (m.vy + Math.cos(now * 0.002 + m.phase) * 6) * dt;
        if (m.x > zoneW + 20) m.x = -20;
        if (m.y > zoneH + 20) m.y = -20;
      }

      const nearest = findNearestTarget(st, activeZone, minuteOfDay);
      const nextHint = nearest ? nearest.label : null;
      if (nextHint !== lastHintRef.current) {
        lastHintRef.current = nextHint;
        onHintRef.current(nextHint);
      }

      const qCfg = GRAPHICS_QUALITY_SETTINGS[qualityRef.current];
      const terrainKey = `${activeZone}:${season}`;
      if (!terrainCacheRef.current[terrainKey]) {
        terrainCacheRef.current[terrainKey] = buildTerrainLayer(activeZone, season);
      }

      const viewW = canvas.clientWidth;
      const viewH = canvas.clientHeight;
      const targetCamX = Math.max(0, Math.min(zoneW - viewW, f.x - viewW / 2));
      const targetCamY = Math.max(0, Math.min(zoneH - viewH, f.y - viewH / 2));
      cameraRef.current.x += (targetCamX - cameraRef.current.x) * 0.14;
      cameraRef.current.y += (targetCamY - cameraRef.current.y) * 0.14;

      const camX = zoneW <= viewW ? -(viewW - zoneW) / 2 : cameraRef.current.x;
      const camY = zoneH <= viewH ? -(viewH - zoneH) / 2 : cameraRef.current.y;

      ctx.clearRect(0, 0, viewW, viewH);
      ctx.fillStyle =
        activeZone === 'mine_cavern'
          ? '#120F18'
          : activeZone === 'quarry'
            ? '#474542'
            : SEASON_TERRAIN_PALETTES[season].gradC;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      ctx.translate(-Math.round(camX), -Math.round(camY));

      const cachedTerrain = terrainCacheRef.current[terrainKey];
      if (cachedTerrain) {
        ctx.drawImage(cachedTerrain, 0, 0);
      }

      const activeStructures: PlacedStructure[] =
        activeZone === 'farm' ? visiting?.placedStructures ?? st.placedStructures ?? [] : [];

      if (activeZone === 'farm') {
        drawAnimatedRiverBridgesAndPier(ctx, now);
        drawDetailedPasture(ctx);

        for (const ps of activeStructures) {
          if (ps.itemId === 'stone_path') {
            const mask = computeStructure4BitMask(activeStructures, ps.col, ps.row, 'stone_path');
            drawPlacedStructure(ctx, ps, mask, season, now);
          }
        }

        drawCropPlots(ctx, st, now, visiting);
        drawIncubatorNests(ctx, st, now);
      }

      // Build Mode Grid Placement Preview Cursor (Farm only)
      const activeBuildItem = activeZone === 'farm' && !visiting ? buildModeRef.current : null;
      if (activeBuildItem && hoverTileRef.current) {
        const { col, row } = hoverTileRef.current;
        const canPlace = canPlaceStructureAtTile(col, row, activeStructures);
        const hasHere = activeStructures.some((s) => s.col === col && s.row === row);
        const isValid = activeBuildItem === 'remove' ? hasHere : canPlace;

        ctx.save();
        if (activeBuildItem === 'sprinkler_basic') {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
          ctx.strokeStyle = 'rgba(14, 165, 233, 0.7)';
          ctx.lineWidth = 2;
          ctx.fillRect((col - 1) * TILE_SIZE, (row - 1) * TILE_SIZE, TILE_SIZE * 3, TILE_SIZE * 3);
          ctx.strokeRect((col - 1) * TILE_SIZE, (row - 1) * TILE_SIZE, TILE_SIZE * 3, TILE_SIZE * 3);
        }
        ctx.fillStyle = isValid ? 'rgba(74, 222, 128, 0.36)' : 'rgba(248, 113, 113, 0.36)';
        ctx.strokeStyle = isValid ? '#16A34A' : '#DC2626';
        ctx.lineWidth = 2.5;
        ctx.fillRect(col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        ctx.strokeRect(col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE);

        if (activeBuildItem !== 'remove' && isValid) {
          const previewStruct: PlacedStructure = {
            uid: 'preview',
            itemId: activeBuildItem,
            col,
            row,
            placedAt: now,
          };
          const mask = computeStructure4BitMask(activeStructures, col, row, activeBuildItem);
          drawPlacedStructure(ctx, previewStruct, mask, season, now, 0.68);
        }
        ctx.restore();
      }

      // Footstep dust puffs on ground
      for (const puff of dustRef.current) {
        ctx.fillStyle =
          activeZone === 'mine_cavern'
            ? `rgba(148, 163, 184, ${puff.alpha})`
            : season === 'winter'
              ? `rgba(240, 249, 255, ${puff.alpha})`
              : `rgba(242, 232, 206, ${puff.alpha})`;
        ctx.beginPath();
        ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2.5D Y-Sorted Draw Queue
      const renderQueue: DepthRenderable[] = [];

      // Zone Portals
      for (const portal of zoneCfg.portals) {
        renderQueue.push({
          sortY: (portal.row + portal.heightRows) * TILE_SIZE - 4,
          draw: () =>
            drawZonePortalSign(
              ctx,
              portal.col,
              portal.row,
              portal.widthCols,
              portal.heightRows,
              portal.shortLabel,
              now,
              drawSignLabel
            ),
        });
      }

      if (activeZone === 'farm') {
        collectSortedBuildings(
          renderQueue,
          ctx,
          st,
          offlineRef.current,
          now,
          season,
          minuteOfDay,
          qCfg.enableShadows
        );

        for (const ps of activeStructures) {
          if (ps.itemId === 'stone_path') continue;
          const mask = computeStructure4BitMask(activeStructures, ps.col, ps.row, ps.itemId);
          renderQueue.push({
            sortY: (ps.row + 0.5) * TILE_SIZE + 16,
            draw: () => drawPlacedStructure(ctx, ps, mask, season, now),
          });
        }

        for (const ap of ANIMAL_PEN_TILES) {
          const pen = st.pens.find((p) => p.index === ap.index);
          if (!pen || !pen.unlocked) continue;
          if (!pen.animalId) {
            renderQueue.push({
              sortY: (ap.row + 0.5) * TILE_SIZE,
              draw: () => {
                ctx.strokeStyle = 'rgba(255, 250, 230, 0.55)';
                ctx.setLineDash([4, 4]);
                ctx.strokeRect(ap.col * TILE_SIZE + 8, ap.row * TILE_SIZE + 8, 32, 32);
                ctx.setLineDash([]);
              },
            });
            continue;
          }
          const motion = animalMotionsRef.current[ap.index];
          if (!motion) continue;
          const cfg = ANIMALS[pen.animalId];
          const elapsedSec = pen.lastCollectedAt
            ? Math.floor((Date.now() - pen.lastCollectedAt) / 1000)
            : cfg.cycleSeconds;
          const readyQty = Math.min(
            5,
            pen.readyCount + Math.floor(elapsedSec / cfg.cycleSeconds)
          );
          renderQueue.push({
            sortY: motion.y + 15,
            draw: () =>
              drawAnimatedBarnAnimal(
                ctx,
                pen.animalId!,
                motion,
                readyQty,
                now,
                drawSignLabel,
                minuteOfDay,
                getBounce(`pen:${ap.index}`, now)
              ),
          });
        }

        if (!visiting) {
          const activeEvents: RandomEvent[] = st.events.filter(
            (e) => e.status === 'active' || (e.status === 'completed' && !e.rewardClaimed)
          );
          activeEvents.slice(0, EVENT_SPAWN_TILES.length).forEach((ev, idx) => {
            const spot = EVENT_SPAWN_TILES[idx];
            renderQueue.push({
              sortY: (spot.row + 0.5) * TILE_SIZE + 12,
              draw: () => drawSingleEventNode(ctx, ev, spot.col, spot.row, idx, now),
            });
          });
        }
      } else if (activeZone === 'market_plaza') {
        collectSortedMarketPlazaBuildings(
          renderQueue,
          ctx,
          st,
          now,
          season,
          minuteOfDay,
          qCfg.enableShadows
        );
      } else if (activeZone === 'quarry') {
        collectSortedQuarryBuildings(
          renderQueue,
          ctx,
          st,
          now,
          season,
          minuteOfDay,
          qCfg.enableShadows
        );
      } else if (activeZone === 'mine_cavern') {
        collectSortedMineCavernNodes(renderQueue, ctx, mineFloorRef.current, now);
      }

      for (const spot of zoneCfg.campfireSpots) {
        const sy = (spot.row + 0.5) * TILE_SIZE + 10;
        renderQueue.push({
          sortY: sy,
          draw: () => drawSingleCampfire(ctx, spot.col, spot.row, now),
        });
      }

      for (const npcId of ALL_NPC_IDS) {
        const placement = getNpcCurrentPlacement(npcId, minuteOfDay);
        if (placement.zone !== activeZone) continue;
        const cfg = NPC_DEFINITIONS[npcId];
        const m = npcMotionsRef.current[npcId];
        const rel = st.npcRelations?.[npcId];
        if (!m) continue;
        renderQueue.push({
          sortY: m.y + 16,
          draw: () =>
            drawAnimatedNpc(
              ctx,
              cfg,
              m,
              Boolean(rel?.talkedToday),
              Boolean(rel?.giftedToday),
              getNpcHearts(rel?.points ?? 0),
              now,
              drawSignLabel,
              season,
              minuteOfDay,
              qCfg.enableShadows
            ),
        });
      }

      if (!visiting) {
        st.equippedPetUids.forEach((uid) => {
          const pet = st.pets.find((p) => p.uid === uid);
          const pos = petOffsetsRef.current[uid];
          if (!pet || !pos) return;
          renderQueue.push({
            sortY: pos.y + 12,
            draw: () =>
              drawAnimatedWorldPet(
                ctx,
                pos.x,
                pos.y,
                pet.speciesId,
                pet.evolutionStage,
                pos.facing,
                pos.moving,
                now,
                minuteOfDay,
                getBounce(`pet:${uid}`, now)
              ),
          });
        });
      }

      if (activeZone === 'farm') {
        for (const rp of remotePlayersRef.current) {
          renderQueue.push({
            sortY: rp.y + 16,
            draw: () => drawRemoteFarmer(ctx, rp, Date.now()),
          });
        }
      }

      renderQueue.push({
        sortY: f.y + 16,
        draw: () => {
          drawAnimatedFarmer(
            ctx,
            f,
            toolRef.current,
            now,
            season,
            minuteOfDay,
            qCfg.enableShadows
          );
          const lc = localChatRef.current;
          if (lc && Date.now() < lc.expiresAt) {
            ctx.save();
            ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
            const mw = Math.max(44, ctx.measureText(lc.text).width + 16);
            ctx.fillStyle = '#FFFDF8';
            ctx.strokeStyle = '#3B2314';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(f.x - mw / 2, f.y - 68, mw, 22, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#2D1B0E';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(lc.text, f.x, f.y - 57);
            ctx.restore();
          }
        },
      });

      for (const t of zoneCfg.treeSpots) {
        const cy = (t.row + 0.5) * TILE_SIZE;
        renderQueue.push({
          sortY: cy + 24,
          draw: () => drawSingleTree(ctx, t, now, season),
        });
      }

      renderQueue.sort((a, b) => a.sortY - b.sortY);
      for (const item of renderQueue) {
        item.draw();
      }

      // Shaped Action Particle Bursts (water droplets, leaves, gold flecks, sparkles, splash rings)
      for (const ap of actionParticlesRef.current) {
        const alpha = Math.max(0, 1 - ap.life / ap.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(ap.x, ap.y);
        if (ap.shape === 'ring') {
          ctx.strokeStyle = ap.color;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, ap.r, ap.r * 0.48, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (ap.shape === 'droplet') {
          ctx.fillStyle = ap.color;
          ctx.beginPath();
          ctx.moveTo(0, -ap.r * 1.4);
          ctx.quadraticCurveTo(ap.r, 0, 0, ap.r);
          ctx.quadraticCurveTo(-ap.r, 0, 0, -ap.r * 1.4);
          ctx.fill();
        } else if (ap.shape === 'leaf') {
          ctx.rotate(ap.rot);
          ctx.fillStyle = ap.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, ap.r * 1.3, ap.r * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (ap.shape === 'sparkle') {
          ctx.rotate(ap.rot);
          ctx.fillStyle = ap.color;
          const sr = ap.r * 1.45;
          ctx.beginPath();
          ctx.moveTo(0, -sr);
          ctx.lineTo(sr * 0.3, -sr * 0.3);
          ctx.lineTo(sr, 0);
          ctx.lineTo(sr * 0.3, sr * 0.3);
          ctx.lineTo(0, sr);
          ctx.lineTo(-sr * 0.3, sr * 0.3);
          ctx.lineTo(-sr, 0);
          ctx.lineTo(-sr * 0.3, -sr * 0.3);
          ctx.closePath();
          ctx.fill();
        } else if (ap.shape === 'gold') {
          ctx.fillStyle = '#FACC15';
          ctx.strokeStyle = '#92400E';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(0, 0, ap.r * 1.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = ap.color;
          ctx.beginPath();
          ctx.arc(0, 0, ap.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (nearest && !activeBuildItem) {
        ctx.save();
        const pulse = Math.sin(now * 0.007) * 2.5;
        ctx.strokeStyle = 'rgba(255, 240, 128, 0.95)';
        ctx.lineWidth = 2.8;
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.roundRect(
          nearest.cx - 26 - pulse,
          nearest.cy - 26 - pulse,
          52 + pulse * 2,
          52 + pulse * 2,
          8
        );
        ctx.stroke();
        ctx.restore();
      }

      if (clickMoveRef.current) {
        const d = clickMoveRef.current;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 250, 215, 0.9)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 10 + Math.sin(now * 0.012) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (activeZone === 'mine_cavern') {
        // Dynamic radial torchlight darkness centered on the farmer
        drawMineTorchlightOverlay(
          ctx,
          f.x,
          f.y - 10,
          camX,
          camY,
          viewW,
          viewH,
          zoneCfg.campfireSpots,
          now
        );
      } else {
        drawTimeOfDayLighting(
          ctx,
          minuteOfDay,
          weather,
          camX,
          camY,
          viewW,
          viewH,
          now,
          activeStructures,
          qCfg.enableAdditiveGlow,
          activeZone,
          zoneCfg.campfireSpots
        );
      }

      if (activeZone !== 'mine_cavern') {
        drawAmbientAndWeather(
          ctx,
          st,
          ambientRef.current,
          season,
          weather,
          minuteOfDay,
          now,
          qCfg.maxMotes,
          qCfg.rainDrops,
          qCfg.snowFlakes
        );
        if (qCfg.enableSunbeams) {
          drawGoldenSunbeams(ctx, camX, camY, viewW, viewH, minuteOfDay, weather, now);
        }
      }
      drawFloatingPopups(ctx, floatingRef.current, now);
      ctx.restore();

      // Atmospheric Vignette
      const vig = ctx.createRadialGradient(
        viewW / 2,
        viewH / 2,
        Math.min(viewW, viewH) * 0.36,
        viewW / 2,
        viewH / 2,
        Math.max(viewW, viewH) * 0.78
      );
      vig.addColorStop(0, 'rgba(255, 248, 220, 0)');
      vig.addColorStop(1, activeZone === 'mine_cavern' ? 'rgba(8, 6, 14, 0.42)' : 'rgba(42, 30, 16, 0.22)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, viewW, viewH);

      // Zone arrival banner
      const banner = zoneBannerRef.current;
      if (banner && now < banner.until) {
        const rem = banner.until - now;
        const alpha = Math.min(1, rem / 450);
        ctx.save();
        ctx.globalAlpha = alpha;
        const bw = 320;
        const bh = 54;
        const bx = (viewW - bw) / 2;
        const by = 88;
        ctx.fillStyle = 'rgba(45, 27, 14, 0.9)';
        ctx.strokeStyle = '#E5B24C';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(banner.nameVi, viewW / 2, by + 22);
        ctx.fillStyle = '#F6E7C8';
        ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(banner.subtitleVi, viewW / 2, by + 40);
        ctx.restore();
      }

      // 300ms warm shutter transition curtain
      if (now < transitionUntilRef.current) {
        const tAlpha = Math.max(0, Math.min(1, (transitionUntilRef.current - now) / 340));
        ctx.fillStyle = `rgba(34, 21, 12, ${tAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('happyfarm:quality-change', onQualityResize);
    };
  }, []);

  useEffect(() => {
    window.dispatchEvent(new Event('happyfarm:quality-change'));
  }, [graphicsQuality]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const viewW = canvas.clientWidth;
    const viewH = canvas.clientHeight;
    const zoneCfg = ZONE_CONFIGS[getActiveZone(stateRef.current)];
    const zoneW = zoneCfg.cols * TILE_SIZE;
    const zoneH = zoneCfg.rows * TILE_SIZE;
    const camX = zoneW <= viewW ? -(viewW - zoneW) / 2 : cameraRef.current.x;
    const camY = zoneH <= viewH ? -(viewH - zoneH) / 2 : cameraRef.current.y;
    const wx = e.clientX - rect.left + camX;
    const wy = e.clientY - rect.top + camY;
    const col = Math.max(0, Math.min(zoneCfg.cols - 1, Math.floor(wx / TILE_SIZE)));
    const row = Math.max(0, Math.min(zoneCfg.rows - 1, Math.floor(wy / TILE_SIZE)));
    hoverTileRef.current = { col, row };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const viewW = canvas.clientWidth;
    const viewH = canvas.clientHeight;
    const st = stateRef.current;
    const activeZone = getActiveZone(st);
    const zoneCfg = ZONE_CONFIGS[activeZone];
    const zoneW = zoneCfg.cols * TILE_SIZE;
    const zoneH = zoneCfg.rows * TILE_SIZE;

    const camX = zoneW <= viewW ? -(viewW - zoneW) / 2 : cameraRef.current.x;
    const camY = zoneH <= viewH ? -(viewH - zoneH) / 2 : cameraRef.current.y;
    const wx = clickX + camX;
    const wy = clickY + camY;

    // 1. Build Mode placement/removal on tile (Farm only)
    if (
      activeZone === 'farm' &&
      !visitingRef.current &&
      buildModeRef.current &&
      onPlaceRemoveRef.current
    ) {
      const col = Math.max(0, Math.min(MAP_COLS - 1, Math.floor(wx / TILE_SIZE)));
      const row = Math.max(0, Math.min(MAP_ROWS - 1, Math.floor(wy / TILE_SIZE)));
      spawnActionBurst((col + 0.5) * TILE_SIZE, (row + 0.5) * TILE_SIZE, 'build');
      onPlaceRemoveRef.current(col, row);
      return;
    }

    // 2. Visiting Friend Mode: allow helping water crop plots!
    if (visitingRef.current) {
      for (const pt of CROP_PLOT_TILES) {
        const cx = (pt.col + 0.5) * TILE_SIZE;
        const cy = (pt.row + 0.5) * TILE_SIZE;
        if (Math.hypot(cx - wx, cy - wy) <= 34) {
          spawnActionBurst(cx, cy, 'water');
          onVisitWaterRef.current?.(pt.index, cx, cy);
          return;
        }
      }
      if (wx >= 16 && wy >= 16 && wx <= WORLD_WIDTH - 16 && wy <= WORLD_HEIGHT - 16) {
        clickMoveRef.current = { x: wx, y: wy };
      }
      return;
    }

    const minuteOfDay = getInterpolatedMinuteOfDay(st.worldCalendar, Date.now());
    const targets = buildTargets(st, activeZone, minuteOfDay);
    const matchingTargets = targets.filter(
      (t) => Math.hypot(t.cx - wx, t.cy - wy) <= t.radius
    );
    const worldHits = matchingTargets.filter((t) => t.event.kind !== 'pet_companion');
    const pool = worldHits.length > 0 ? worldHits : matchingTargets;
    const hit =
      pool.length > 0
        ? pool.reduce((best, cur) =>
            Math.hypot(cur.cx - wx, cur.cy - wy) < Math.hypot(best.cx - wx, best.cy - wy)
              ? cur
              : best
          )
        : undefined;

    const f = farmerRef.current;
    if (hit) {
      const burstKind =
        hit.event.kind === 'pet_companion' || hit.event.kind === 'animal_pen'
          ? 'pet'
          : hit.event.kind === 'quarry_node' || hit.event.kind === 'mine_tile'
            ? 'mine'
            : toolRef.current.kind === 'watering_can'
              ? 'water'
              : hit.event.kind === 'crop_plot'
                ? 'harvest'
                : 'soil';
      const distToFarmer = Math.hypot(hit.cx - f.x, hit.cy - f.y);
      if (distToFarmer <= hit.radius + 36) {
        if (hit.event.kind === 'zone_portal' && hit.event.portal) {
          const p = hit.event.portal;
          pendingSpawnRef.current = { col: p.spawnCol, row: p.spawnRow };
          portalCooldownUntilRef.current = performance.now() + 1600;
          onZoneTravelRef.current?.(p.toZone, p.spawnCol, p.spawnRow);
          clickMoveRef.current = null;
          return;
        }
        if (hit.event.kind === 'pet_companion' && hit.event.petUid) {
          triggerBounce(`pet:${hit.event.petUid}`);
        } else if (hit.event.kind === 'animal_pen' && hit.event.index !== undefined) {
          triggerBounce(`pen:${hit.event.index}`);
        }
        f.swingUntil = performance.now() + 260;
        spawnActionBurst(hit.cx, hit.cy, burstKind);
        onInteract(hit.event);
        clickMoveRef.current = null;
      } else {
        clickMoveRef.current = { x: hit.cx, y: hit.cy, pendingAction: hit.event };
      }
      return;
    }

    if (wx >= 16 && wy >= 16 && wx <= zoneW - 16 && wy <= zoneH - 16) {
      clickMoveRef.current = { x: wx, y: wy };
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      className="w-full h-full block cursor-pointer touch-none"
    />
  );
};

function drawWarmLanternGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r = 24) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, 'rgba(255, 224, 130, 0.72)');
  g.addColorStop(0.45, 'rgba(255, 196, 92, 0.25)');
  g.addColorStop(1, 'rgba(255, 196, 92, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoldenSunbeams(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  minuteOfDay: number,
  weather: WeatherType,
  now: number
) {
  if (minuteOfDay >= 1080 || weather === 'rainy' || weather === 'snowy') return;
  const beamAlpha =
    minuteOfDay >= 990 ? Math.max(0, 1 - (minuteOfDay - 990) / 90) : 1;
  if (beamAlpha <= 0.02) return;

  ctx.save();
  ctx.globalAlpha = beamAlpha;
  for (let i = 0; i < 4; i++) {
    const offset = ((now * 0.015 + i * 420) % (viewW + 600)) - 300;
    const x0 = camX + offset;
    const y0 = camY - 40;
    const grad = ctx.createLinearGradient(x0, y0, x0 + 180, y0 + viewH + 80);
    grad.addColorStop(0, 'rgba(255, 248, 210, 0.08)');
    grad.addColorStop(0.5, 'rgba(255, 244, 195, 0.045)');
    grad.addColorStop(1, 'rgba(255, 244, 195, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + 110, y0);
    ctx.lineTo(x0 + 340, y0 + viewH + 80);
    ctx.lineTo(x0 + 210, y0 + viewH + 80);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function canPlaceStructureAtTile(
  col: number,
  row: number,
  existing: PlacedStructure[]
): boolean {
  if (col < 1 || col >= MAP_COLS - 1 || row < 1 || row >= MAP_ROWS - 1) return false;
  for (const s of SOLID_RECTS) {
    if (col >= s.col && col < s.col + s.w && row >= s.row && row < s.row + s.h) {
      return false;
    }
  }
  if (CROP_PLOT_TILES.some((p) => p.col === col && p.row === row)) return false;
  if (INCUBATOR_NEST_TILES.some((p) => p.col === col && p.row === row)) return false;
  if (existing.some((p) => p.col === col && p.row === row)) return false;
  return true;
}

function drawTimeOfDayLighting(
  ctx: CanvasRenderingContext2D,
  minuteOfDay: number,
  weather: WeatherType,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  now: number,
  placedStructures: PlacedStructure[],
  enableAdditiveGlow: boolean,
  activeZone: WorldZoneId,
  campfireSpots: { col: number; row: number }[]
) {
  let tint: string | null = null;
  if (minuteOfDay < 480) {
    const t = 1 - Math.max(0, (minuteOfDay - 360) / 120);
    tint = `rgba(255, 194, 148, ${(0.18 * t).toFixed(3)})`;
  } else if (minuteOfDay >= 1020 && minuteOfDay < 1140) {
    const t = (minuteOfDay - 1020) / 120;
    const r = Math.round(255 - 160 * t);
    const g = Math.round(145 - 88 * t);
    const b = Math.round(70 + 60 * t);
    const a = 0.14 + 0.2 * t;
    tint = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
  } else if (minuteOfDay >= 1140) {
    const t = Math.min(1, (minuteOfDay - 1140) / 90);
    const a = 0.34 + 0.12 * t;
    tint = `rgba(18, 28, 68, ${a.toFixed(3)})`;
  } else if (weather === 'rainy') {
    tint = 'rgba(56, 82, 114, 0.16)';
  }

  if (tint) {
    ctx.save();
    ctx.fillStyle = tint;
    ctx.fillRect(camX - 10, camY - 10, viewW + 20, viewH + 20);
    ctx.restore();
  }

  // Additive Warm Lantern, Window & Campfire Glows at Dusk / Night
  if (enableAdditiveGlow && minuteOfDay >= 1020) {
    const nightStrength = Math.min(1, (minuteOfDay - 1020) / 110);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.38 + nightStrength * 0.55;

    const lights: [number, number, number][] =
      activeZone === 'farm'
        ? [
            [14 * TILE_SIZE + 90, 1 * TILE_SIZE + 92, 68],
            [14 * TILE_SIZE + 53, 1 * TILE_SIZE + 88, 52],
            [14 * TILE_SIZE + 183, 1 * TILE_SIZE + 88, 52],
            [2 * TILE_SIZE + 68, 1 * TILE_SIZE + 94, 62],
            [35 * TILE_SIZE + 66, 1 * TILE_SIZE + 94, 62],
            [33 * TILE_SIZE + 56, 22 * TILE_SIZE + 110, 70],
            [6 * TILE_SIZE, 21.8 * TILE_SIZE + 6, 48],
            [8 * TILE_SIZE, 21.8 * TILE_SIZE + 6, 48],
            [17 * TILE_SIZE, 21.8 * TILE_SIZE + 6, 48],
            [19 * TILE_SIZE, 21.8 * TILE_SIZE + 6, 48],
            [20 * TILE_SIZE + 14, 24.7 * TILE_SIZE, 56],
            [39 * TILE_SIZE + 96, 6 * TILE_SIZE + 96, 62],
            [26 * TILE_SIZE + 48, 7 * TILE_SIZE + 36, 54],
          ]
        : activeZone === 'market_plaza'
          ? [
              [13.5 * TILE_SIZE, 4.5 * TILE_SIZE, 86],
              [18.5 * TILE_SIZE, 5 * TILE_SIZE, 88],
              [23 * TILE_SIZE, 4.8 * TILE_SIZE, 64],
              [14 * TILE_SIZE, 11 * TILE_SIZE, 66],
            ]
          : [
              [15 * TILE_SIZE, 5 * TILE_SIZE, 92],
              [25 * TILE_SIZE, 4 * TILE_SIZE, 68],
            ];
    for (const ps of placedStructures) {
      if (ps.itemId === 'glow_lantern' || ps.itemId === 'pet_statue') {
        lights.push([(ps.col + 0.5) * TILE_SIZE, (ps.row + 0.5) * TILE_SIZE, 74]);
      }
    }
    for (const [lx, ly, lr] of lights) {
      drawWarmLanternGlow(ctx, lx, ly, lr);
    }

    for (const spot of campfireSpots) {
      const fx = (spot.col + 0.5) * TILE_SIZE;
      const fy = (spot.row + 0.5) * TILE_SIZE;
      const pulse = 84 + Math.sin(now * 0.012 + spot.col) * 8;
      drawWarmLanternGlow(ctx, fx, fy, pulse);
    }
    ctx.restore();
  }
}

function drawMineTorchlightOverlay(
  ctx: CanvasRenderingContext2D,
  farmerX: number,
  farmerY: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  torches: { col: number; row: number }[],
  now: number
) {
  ctx.save();
  const radius = 215 + Math.sin(now * 0.008) * 7;
  const g = ctx.createRadialGradient(farmerX, farmerY, 34, farmerX, farmerY, radius);
  g.addColorStop(0, 'rgba(10, 8, 18, 0)');
  g.addColorStop(0.55, 'rgba(10, 8, 18, 0.34)');
  g.addColorStop(1, 'rgba(10, 8, 18, 0.72)');
  ctx.fillStyle = g;
  ctx.fillRect(camX - 10, camY - 10, viewW + 20, viewH + 20);

  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.42;
  drawWarmLanternGlow(ctx, farmerX, farmerY, 85);
  for (const t of torches) {
    drawWarmLanternGlow(
      ctx,
      (t.col + 0.5) * TILE_SIZE,
      (t.row + 0.5) * TILE_SIZE,
      78 + Math.sin(now * 0.01 + t.col) * 6
    );
  }
  ctx.restore();
}

function drawAnimatedRiverBridgesAndPier(ctx: CanvasRenderingContext2D, now: number) {
  const rx = 0;
  const ry = 22 * TILE_SIZE + 8;
  const rw = 28 * TILE_SIZE;
  const rh = 4 * TILE_SIZE - 8;

  const grad = ctx.createLinearGradient(0, ry, 0, ry + rh);
  grad.addColorStop(0, '#5AA8C9');
  grad.addColorStop(0.35, '#408AAF');
  grad.addColorStop(0.85, '#2C6A8C');
  grad.addColorStop(1, '#3D7D9E');
  ctx.fillStyle = grad;
  ctx.fillRect(rx, ry, rw, rh);

  // Shimmering animated wave crests along top and bottom banks
  ctx.strokeStyle = 'rgba(235, 250, 255, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= rw; x += 20) {
    const wy = ry + 3 + Math.sin(now * 0.003 + x * 0.06) * 1.8;
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();

  // Animated swimming Koi / Trout silhouettes under the water
  for (let k = 0; k < 5; k++) {
    const fx = ((k * 270 + now * (0.032 + (k % 2) * 0.012)) % (rw - 120)) + 60;
    const fy = ry + 40 + (k % 3) * 44 + Math.sin(now * 0.004 + k) * 6;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.fillStyle = k % 2 === 0 ? 'rgba(248, 138, 92, 0.55)' : 'rgba(30, 68, 92, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    const tail = Math.sin(now * 0.014 + k) * 3;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-13, -3 + tail);
    ctx.lineTo(-13, 3 + tail);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Sunlit water caustic glints
  ctx.fillStyle = 'rgba(225, 248, 255, 0.45)';
  for (let i = 0; i < 28; i++) {
    const sx = ((i * 59 + now * 0.025) % (rw - 30)) + 10;
    const sy = ry + 18 + (i % 6) * 27;
    ctx.fillRect(sx, sy, 18 + (i % 3) * 5, 2.2);
  }

  // Blooming Water Lilies
  for (const [px, py] of [
    [95, ry + 54],
    [160, ry + 102],
    [470, ry + 64],
    [540, ry + 115],
    [710, ry + 78],
    [1190, ry + 66],
  ]) {
    ctx.fillStyle = '#4B9652';
    ctx.beginPath();
    ctx.arc(px, py, 11.5, 0.3, Math.PI * 2 - 0.3);
    ctx.lineTo(px, py);
    ctx.fill();
    ctx.fillStyle = '#F9B4C8';
    ctx.beginPath();
    ctx.arc(px + 2, py - 2, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(px + 2, py - 2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // West & East Timber Bridges with glowing corner lanterns
  for (const bCol of [6, 17]) {
    const bx = bCol * TILE_SIZE;
    const by = 21.8 * TILE_SIZE;
    const bw = 2 * TILE_SIZE;
    const bh = 4.3 * TILE_SIZE;

    ctx.fillStyle = 'rgba(15, 32, 46, 0.32)';
    ctx.fillRect(bx + 6, by + 10, bw, bh);

    for (let py = by; py < by + bh; py += 12) {
      ctx.fillStyle = py % 24 === 0 ? '#AD7846' : '#9B6738';
      ctx.strokeStyle = '#573619';
      ctx.lineWidth = 1.4;
      ctx.fillRect(bx, py, bw, 11);
      ctx.strokeRect(bx, py, bw, 11);
    }
    ctx.fillStyle = '#7B4C24';
    ctx.fillRect(bx - 3, by, 7, bh);
    ctx.fillRect(bx + bw - 4, by, 7, bh);

    for (const [lx, ly] of [
      [bx, by + 6],
      [bx + bw, by + 6],
      [bx, by + bh - 6],
      [bx + bw, by + bh - 6],
    ]) {
      drawWarmLanternGlow(ctx, lx, ly, 20);
      ctx.fillStyle = '#FCD34D';
      ctx.beginPath();
      ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fishing Pier & Tackle Dock
  const px = 20 * TILE_SIZE;
  const py = 22 * TILE_SIZE;
  const pw = 3 * TILE_SIZE;
  const ph = 3 * TILE_SIZE;
  ctx.fillStyle = 'rgba(15, 32, 46, 0.32)';
  ctx.fillRect(px + 8, py + 10, pw, ph);

  for (let y = py; y < py + ph; y += 14) {
    ctx.fillStyle = y % 28 === 0 ? '#B57F4C' : '#A16D3D';
    ctx.strokeStyle = '#573619';
    ctx.lineWidth = 1.5;
    ctx.fillRect(px, y, pw, 13);
    ctx.strokeRect(px, y, pw, 13);
  }
  ctx.fillStyle = '#8C582B';
  ctx.fillRect(px + 10, py + 12, 24, 20);
  ctx.strokeRect(px + 10, py + 12, 24, 20);
  drawWarmLanternGlow(ctx, px + 14, py + ph - 16, 26);

  // Fishing rod & bobbing red/white float + expanding ripple ring
  ctx.strokeStyle = '#6E4223';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px + pw - 16, py + ph - 12);
  ctx.lineTo(px + pw + 18, py + ph - 32);
  ctx.stroke();
  const bobFloatY = py + ph + 14 + Math.sin(now * 0.006) * 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(px + pw + 18, py + ph - 32);
  ctx.lineTo(px + pw + 18, bobFloatY);
  ctx.stroke();
  const rip = ((now * 0.025) % 16) + 5;
  ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, 0.65 - rip / 24)})`;
  ctx.beginPath();
  ctx.ellipse(px + pw + 18, py + ph + 16, rip, rip * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(px + pw + 18, bobFloatY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(px + pw + 18, bobFloatY + 1.8, 2.2, 0, Math.PI);
  ctx.fill();
  drawSignLabel(ctx, px + pw / 2, py + ph + 28, 'Bến Câu Cá');
}

function drawDetailedPasture(ctx: CanvasRenderingContext2D) {
  const drawPost = (px: number, py: number) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(px + 5, py + 22, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8C582B';
    ctx.strokeStyle = '#4A2C12';
    ctx.lineWidth = 1.5;
    ctx.fillRect(px, py, 8, 22);
    ctx.strokeRect(px, py, 8, 22);
  };

  ctx.fillStyle = '#9D6A3B';
  ctx.strokeStyle = '#4A2C12';
  ctx.lineWidth = 1.5;
  ctx.fillRect(28 * TILE_SIZE, 11.35 * TILE_SIZE, 6 * TILE_SIZE, 6);
  ctx.fillRect(40 * TILE_SIZE, 11.35 * TILE_SIZE, 1.5 * TILE_SIZE, 6);
  ctx.fillRect(28 * TILE_SIZE, 20.25 * TILE_SIZE, 13.5 * TILE_SIZE, 6);
  ctx.fillRect(41.35 * TILE_SIZE, 11.35 * TILE_SIZE, 6, 9 * TILE_SIZE);
  ctx.fillRect(28 * TILE_SIZE, 11.35 * TILE_SIZE, 6, 3.3 * TILE_SIZE);
  ctx.fillRect(28 * TILE_SIZE, 18 * TILE_SIZE, 6, 2.3 * TILE_SIZE);

  for (let c = 28; c <= 33; c++) drawPost(c * TILE_SIZE, 11.1 * TILE_SIZE);
  for (let c = 28; c <= 41; c++) drawPost(c * TILE_SIZE, 20.0 * TILE_SIZE);
  for (let r = 12; r <= 19; r++) drawPost(41.3 * TILE_SIZE, r * TILE_SIZE);

  // Shaded Golden Hay Bales & Water Trough
  const hayG = ctx.createLinearGradient(30.5 * TILE_SIZE, 12.6 * TILE_SIZE, 30.5 * TILE_SIZE, 13.2 * TILE_SIZE);
  hayG.addColorStop(0, '#F5D478');
  hayG.addColorStop(1, '#CCA03D');
  ctx.fillStyle = hayG;
  ctx.strokeStyle = '#7D5B16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(30.5 * TILE_SIZE, 12.6 * TILE_SIZE, 44, 26, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7D4F24';
  ctx.fillRect(38.5 * TILE_SIZE, 18.4 * TILE_SIZE, 54, 22);
  ctx.fillStyle = '#6FB7D6';
  ctx.fillRect(38.5 * TILE_SIZE + 4, 18.4 * TILE_SIZE + 4, 46, 14);
}

function drawSignLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  highlight = false
) {
  ctx.save();
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(34, 22, 12, 0.35)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2 + 1, y - 10, w, 22, 6);
  ctx.fill();

  ctx.fillStyle = highlight ? '#FFF3C4' : '#F6E7C8';
  ctx.strokeStyle = highlight ? '#D99B16' : '#6B421D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 12, w, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2D1B0E';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - 1);
  ctx.restore();
}

function collectSortedBuildings(
  queue: DepthRenderable[],
  ctx: CanvasRenderingContext2D,
  state: PlayerFarmState,
  offline: OfflineRewardPreview | null,
  now: number,
  season: SeasonId = 'spring',
  minuteOfDay = 600,
  enableShadows = true
) {
  // 1. Farmhouse (cols 14..18, rows 1..3)
  queue.push({
    sortY: 4 * TILE_SIZE - 4,
    draw: () => {
      const fx = 14 * TILE_SIZE;
      const fy = 1 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, fx + 10, fy + 130, 220, 32, minuteOfDay, enableShadows);
      ctx.fillStyle = 'rgba(28, 24, 16, 0.24)';
      ctx.beginPath();
      ctx.roundRect(fx + 14, fy + 58, 226, 86, 8);
      ctx.fill();

      ctx.fillStyle = '#8F887D';
      ctx.fillRect(fx + 10, fy + 124, 220, 14);
      const wallGrad = ctx.createLinearGradient(fx, fy + 48, fx, fy + 128);
      wallGrad.addColorStop(0, '#F5D5A4');
      wallGrad.addColorStop(1, '#DFB57C');
      ctx.fillStyle = wallGrad;
      ctx.strokeStyle = '#543418';
      ctx.lineWidth = 2.6;
      ctx.fillRect(fx + 10, fy + 48, 220, 78);
      ctx.strokeRect(fx + 10, fy + 48, 220, 78);

      const roofGrad = ctx.createLinearGradient(fx, fy + 4, fx, fy + 58);
      roofGrad.addColorStop(0, '#D97157');
      roofGrad.addColorStop(1, '#A94B34');
      ctx.fillStyle = roofGrad;
      ctx.beginPath();
      ctx.moveTo(fx - 4, fy + 58);
      ctx.lineTo(fx + 120, fy + 2);
      ctx.lineTo(fx + 244, fy + 58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle shingle lines on roof
      ctx.strokeStyle = 'rgba(84, 32, 20, 0.25)';
      ctx.lineWidth = 1.4;
      for (let ry = 18; ry <= 48; ry += 10) {
        ctx.beginPath();
        ctx.moveTo(fx + 120 - ry * 2.1, fy + ry);
        ctx.lineTo(fx + 120 + ry * 2.1, fy + ry);
        ctx.stroke();
      }
      drawSeasonRoofTrim(ctx, fx - 4, fx + 120, fx + 244, fy + 58, fy + 2, season, 1);

      // Chimney & Smoke
      ctx.fillStyle = '#8E7D70';
      ctx.strokeStyle = '#543418';
      ctx.lineWidth = 2.4;
      ctx.fillRect(fx + 176, fy + 8, 24, 38);
      ctx.strokeRect(fx + 176, fy + 8, 24, 38);
      for (let s = 0; s < 3; s++) {
        const puff = (now * 0.022 + s * 14) % 42;
        ctx.fillStyle = `rgba(255, 252, 245, ${Math.max(0, 0.68 - puff / 55)})`;
        ctx.beginPath();
        ctx.arc(fx + 188 + Math.sin(now * 0.002 + s) * 6, fy + 4 - puff, 6 + puff * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Door & Porch Lantern
      ctx.fillStyle = '#754621';
      ctx.fillRect(fx + 100, fy + 80, 38, 48);
      ctx.strokeRect(fx + 100, fy + 80, 38, 48);
      drawWarmLanternGlow(ctx, fx + 90, fy + 92, 24);
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(fx + 90, fy + 92, 3.2, 0, Math.PI * 2);
      ctx.fill();

      for (const wx of [fx + 34, fx + 164]) {
        ctx.fillStyle = '#FFF3B0';
        ctx.fillRect(wx, fy + 74, 38, 30);
        ctx.strokeRect(wx, fy + 74, 38, 30);
        // Window crossbars
        ctx.beginPath();
        ctx.moveTo(wx + 19, fy + 74);
        ctx.lineTo(wx + 19, fy + 104);
        ctx.moveTo(wx, fy + 89);
        ctx.lineTo(wx + 38, fy + 89);
        ctx.stroke();

        ctx.fillStyle = '#8B5A2B';
        ctx.fillRect(wx - 2, fy + 104, 42, 8);
        ctx.fillStyle = '#EC6A81';
        ctx.beginPath();
        ctx.arc(wx + 8, fy + 103, 3.5, 0, Math.PI * 2);
        ctx.arc(wx + 19, fy + 103, 3.5, 0, Math.PI * 2);
        ctx.arc(wx + 30, fy + 103, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSignLabel(ctx, fx + 120, fy + 148, 'Nhà Nông Trại');
    },
  });

  // 2. Shipping Bin (cols 19..20, rows 2..3)
  queue.push({
    sortY: 4 * TILE_SIZE - 4,
    draw: () => {
      const sx = 19.15 * TILE_SIZE;
      const sy = 2.15 * TILE_SIZE;
      const bounce = offline?.eligible ? Math.abs(Math.sin(now * 0.005)) * 4 : 0;
      ctx.fillStyle = '#9C6231';
      ctx.strokeStyle = '#4A2C12';
      ctx.lineWidth = 2.5;
      ctx.fillRect(sx, sy + 18, 76, 54);
      ctx.strokeRect(sx, sy + 18, 76, 54);
      ctx.fillStyle = offline?.eligible ? '#EBB434' : '#B97C44';
      ctx.fillRect(sx - 4, sy + 8 - bounce, 84, 18);
      ctx.strokeRect(sx - 4, sy + 8 - bounce, 84, 18);
      drawSignLabel(
        ctx,
        sx + 38,
        sy + 86,
        offline?.eligible ? `Rương Idle (+${offline.totalCoins}g)` : 'Thùng Idle',
        Boolean(offline?.eligible)
      );
    },
  });

  // 3. Windmill & Bakery (cols 22..24, rows 1..3)
  queue.push({
    sortY: 4 * TILE_SIZE - 4,
    draw: () => {
      const wx = 22 * TILE_SIZE;
      const wy = 1 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, wx + 32, wy + 130, 80, 26, minuteOfDay, enableShadows);
      ctx.fillStyle = 'rgba(28, 24, 16, 0.24)';
      ctx.beginPath();
      ctx.ellipse(wx + 72, wy + 128, 56, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      const towerG = ctx.createLinearGradient(wx + 34, wy + 34, wx + 110, wy + 132);
      towerG.addColorStop(0, '#FFF5E0');
      towerG.addColorStop(1, '#E2CDA8');
      ctx.fillStyle = towerG;
      ctx.strokeStyle = '#543418';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(wx + 34, wy + 132);
      ctx.lineTo(wx + 48, wy + 34);
      ctx.lineTo(wx + 96, wy + 34);
      ctx.lineTo(wx + 110, wy + 132);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#B8523E';
      ctx.beginPath();
      ctx.moveTo(wx + 40, wy + 36);
      ctx.lineTo(wx + 72, wy + 2);
      ctx.lineTo(wx + 104, wy + 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawSeasonRoofTrim(ctx, wx + 40, wx + 72, wx + 104, wy + 36, wy + 2, season, 2);

      ctx.fillStyle = '#754621';
      ctx.fillRect(wx + 58, wy + 96, 28, 36);
      ctx.strokeRect(wx + 58, wy + 96, 28, 36);

      ctx.save();
      ctx.translate(wx + 72, wy + 44);
      ctx.rotate(now * 0.0011);
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI / 2);
        ctx.strokeStyle = '#543418';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -56);
        ctx.stroke();
        ctx.fillStyle = '#FFFDF5';
        ctx.strokeStyle = '#B89D70';
        ctx.lineWidth = 1.5;
        ctx.fillRect(2, -54, 16, 40);
        ctx.strokeRect(2, -54, 16, 40);
      }
      ctx.fillStyle = '#6B421D';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawSignLabel(ctx, wx + 72, wy + 148, 'Cối Xay & Bán Hàng');
    },
  });

  // 4. Notice Board (col 26, rows 2..3)
  queue.push({
    sortY: 4 * TILE_SIZE - 4,
    draw: () => {
      const nx = 26 * TILE_SIZE;
      const ny = 2.1 * TILE_SIZE;
      ctx.fillStyle = '#6B421D';
      ctx.fillRect(nx + 10, ny + 54, 8, 28);
      ctx.fillRect(nx + 32, ny + 54, 8, 28);
      ctx.fillStyle = '#E5C694';
      ctx.strokeStyle = '#543418';
      ctx.lineWidth = 2.5;
      ctx.fillRect(nx + 3, ny + 14, 44, 42);
      ctx.strokeRect(nx + 3, ny + 14, 44, 42);
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(nx + 9, ny + 21, 14, 17);
      ctx.fillStyle = '#FAD2CF';
      ctx.fillRect(nx + 27, ny + 25, 14, 15);
      const pendingEvents = state.events.some(
        (e) => e.status === 'active' || (e.status === 'completed' && !e.rewardClaimed)
      );
      drawSignLabel(ctx, nx + 25, ny + 94, 'Bảng Sự Kiện', pendingEvents);
    },
  });

  // 5. Merchant Caravan (cols 29..32, rows 1..3)
  queue.push({
    sortY: 4 * TILE_SIZE - 4,
    draw: () => {
      const mx = 29 * TILE_SIZE;
      const my = 1.2 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, mx + 12, my + 122, 164, 24, minuteOfDay, enableShadows);
      ctx.fillStyle = '#F5E7CE';
      ctx.strokeStyle = '#543418';
      ctx.lineWidth = 2.6;
      ctx.fillRect(mx + 14, my + 48, 160, 74);
      ctx.strokeRect(mx + 14, my + 48, 160, 74);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#D96B60' : '#FFF9EC';
        ctx.fillRect(mx + 8 + i * 28, my + 24, 28, 28);
        ctx.beginPath();
        ctx.arc(mx + 22 + i * 28, my + 52, 14, 0, Math.PI);
        ctx.fill();
      }
      ctx.strokeRect(mx + 8, my + 24, 168, 28);
      if (season === 'winter') {
        ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
        ctx.fillRect(mx + 8, my + 20, 168, 7);
      }
      for (const wheelX of [mx + 46, mx + 144]) {
        ctx.fillStyle = '#6E4726';
        ctx.beginPath();
        ctx.arc(wheelX, my + 122, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      drawSignLabel(ctx, mx + 94, my + 146, 'Cửa Hàng Thương Nhân');
    },
  });

  // 6. Guild Quest Hall (cols 35..38, rows 1..3)
  queue.push({
    sortY: 4 * TILE_SIZE - 4,
    draw: () => {
      const gx = 35 * TILE_SIZE;
      const gy = 1 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, gx + 8, gy + 130, 176, 28, minuteOfDay, enableShadows);
      ctx.fillStyle = 'rgba(28, 24, 16, 0.24)';
      ctx.beginPath();
      ctx.roundRect(gx + 10, gy + 54, 176, 86, 8);
      ctx.fill();

      ctx.fillStyle = '#DFC9A6';
      ctx.strokeStyle = '#4A2C12';
      ctx.lineWidth = 2.6;
      ctx.fillRect(gx + 8, gy + 48, 176, 84);
      ctx.strokeRect(gx + 8, gy + 48, 176, 84);

      const guildRoof = ctx.createLinearGradient(gx, gy + 4, gx, gy + 54);
      guildRoof.addColorStop(0, '#5A82A3');
      guildRoof.addColorStop(1, '#3D5E7A');
      ctx.fillStyle = guildRoof;
      ctx.beginPath();
      ctx.moveTo(gx, gy + 54);
      ctx.lineTo(gx + 96, gy + 4);
      ctx.lineTo(gx + 192, gy + 54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawSeasonRoofTrim(ctx, gx, gx + 96, gx + 192, gy + 54, gy + 4, season, 4);

      ctx.fillStyle = '#6E4322';
      ctx.fillRect(gx + 76, gy + 84, 40, 48);
      ctx.strokeRect(gx + 76, gy + 84, 40, 48);
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath();
      ctx.arc(gx + 96, gy + 66, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawWarmLanternGlow(ctx, gx + 66, gy + 94, 22);
      const readyQuests = state.quests.filter((q) => !q.claimed && q.progress >= q.target).length;
      drawSignLabel(
        ctx,
        gx + 96,
        gy + 146,
        readyQuests > 0 ? `Hội Nhiệm Vụ (${readyQuests}!)` : 'Hội Nhiệm Vụ',
        readyQuests > 0
      );
    },
  });

  // 7. Pet Sanctuary Cabin (cols 2..5, rows 1..3)
  queue.push({
    sortY: 4 * TILE_SIZE - 4,
    draw: () => {
      const px = 2 * TILE_SIZE;
      const py = 1 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, px + 10, py + 132, 168, 28, minuteOfDay, enableShadows);
      ctx.fillStyle = '#F6E4EE';
      ctx.strokeStyle = '#543418';
      ctx.lineWidth = 2.6;
      ctx.fillRect(px + 12, py + 48, 168, 86);
      ctx.strokeRect(px + 12, py + 48, 168, 86);
      const petRoof = ctx.createLinearGradient(px, py + 8, px, py + 56);
      petRoof.addColorStop(0, '#AF8BD6');
      petRoof.addColorStop(1, '#7D5BA6');
      ctx.fillStyle = petRoof;
      ctx.beginPath();
      ctx.moveTo(px + 2, py + 54);
      ctx.lineTo(px + 96, py + 6);
      ctx.lineTo(px + 190, py + 54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawSeasonRoofTrim(ctx, px + 2, px + 96, px + 190, py + 54, py + 6, season, 5);
      ctx.fillStyle = '#7B5432';
      ctx.fillRect(px + 78, py + 84, 36, 50);
      ctx.strokeRect(px + 78, py + 84, 36, 50);
      drawWarmLanternGlow(ctx, px + 68, py + 94, 22);
      drawSignLabel(ctx, px + 96, py + 146, `Nhà Thú Cưng (${state.pets.length})`);
    },
  });

  // 8. Alchemist Fusion Forge (cols 8..10, rows 2..3)
  queue.push({
    sortY: 4 * TILE_SIZE - 4,
    draw: () => {
      const afx = 8 * TILE_SIZE;
      const afy = 2 * TILE_SIZE;
      ctx.fillStyle = '#8A8496';
      ctx.strokeStyle = '#3B3447';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(afx + 12, afy + 22, 120, 68, 14);
      ctx.fill();
      ctx.stroke();
      const brewGlow = ctx.createRadialGradient(afx + 72, afy + 48, 4, afx + 72, afy + 48, 36);
      brewGlow.addColorStop(0, 'rgba(216, 180, 254, 0.95)');
      brewGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = brewGlow;
      ctx.beginPath();
      ctx.arc(afx + 72, afy + 48, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3B2F4A';
      ctx.beginPath();
      ctx.arc(afx + 72, afy + 54, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#C084FC';
      ctx.beginPath();
      ctx.ellipse(afx + 72, afy + 49, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Rising magic bubbles
      for (let b = 0; b < 3; b++) {
        const lift = ((now * 0.02 + b * 8) % 24);
        ctx.fillStyle = `rgba(243, 212, 255, ${1 - lift / 26})`;
        ctx.beginPath();
        ctx.arc(afx + 64 + b * 8, afy + 46 - lift, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSignLabel(ctx, afx + 72, afy + 104, 'Lò Dung Hợp Pet');
    },
  });

  // 9. Egg Hatching Shrine Pedestal (cols 4..5, rows 7..8)
  queue.push({
    sortY: 9 * TILE_SIZE - 4,
    draw: () => {
      const ex = 4 * TILE_SIZE;
      const ey = 7 * TILE_SIZE;
      ctx.fillStyle = '#C9C4B8';
      ctx.strokeStyle = '#5A5348';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(ex + 8, ey + 14, 80, 62, 16);
      ctx.fill();
      ctx.stroke();
      const shrineGlow = ctx.createRadialGradient(ex + 48, ey + 44, 4, ex + 48, ey + 44, 26);
      shrineGlow.addColorStop(0, '#FFFBEB');
      shrineGlow.addColorStop(0.6, '#FDE68A');
      shrineGlow.addColorStop(1, '#D6C49A');
      ctx.fillStyle = shrineGlow;
      ctx.beginPath();
      ctx.arc(ex + 48, ey + 44, 22, 0, Math.PI * 2);
      ctx.fill();
      drawSignLabel(ctx, ex + 48, ey + 88, 'Đền Trứng Bí Ẩn');
    },
  });

  // 10. Glass Greenhouse Conservatory (cols 20..24, rows 7..9)
  queue.push({
    sortY: 10 * TILE_SIZE - 4,
    draw: () => {
      const ghx = 20 * TILE_SIZE;
      const ghy = 7 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, ghx + 10, ghy + 132, 220, 26, minuteOfDay, enableShadows);
      ctx.fillStyle = 'rgba(28, 24, 16, 0.22)';
      ctx.beginPath();
      ctx.roundRect(ghx + 8, ghy + 34, 224, 108, 12);
      ctx.fill();
      ctx.fillStyle = '#A86248';
      ctx.strokeStyle = '#543418';
      ctx.lineWidth = 2.4;
      ctx.fillRect(ghx + 10, ghy + 96, 220, 38);
      ctx.strokeRect(ghx + 10, ghy + 96, 220, 38);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.beginPath();
      ctx.roundRect(ghx + 10, ghy + 18, 220, 84, [34, 34, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Seasonal blooming plant beds inside glass
      const bloomColor =
        season === 'spring'
          ? '#F472B6'
          : season === 'summer'
            ? '#FACC15'
            : season === 'autumn'
              ? '#FB923C'
              : '#A5F3FC';
      ctx.fillStyle = '#4B9652';
      for (let p = 0; p < 5; p++) {
        ctx.beginPath();
        ctx.arc(ghx + 38 + p * 41, ghy + 82, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bloomColor;
        ctx.beginPath();
        ctx.arc(ghx + 38 + p * 41, ghy + 75, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4B9652';
      }

      // Diagonal glass specular sheen + warm condensation glow
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.moveTo(ghx + 34, ghy + 22);
      ctx.lineTo(ghx + 62, ghy + 22);
      ctx.lineTo(ghx + 36, ghy + 94);
      ctx.lineTo(ghx + 14, ghy + 94);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(ghx + 140, ghy + 22);
      ctx.lineTo(ghx + 158, ghy + 22);
      ctx.lineTo(ghx + 132, ghy + 94);
      ctx.lineTo(ghx + 114, ghy + 94);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 2;
      for (let r = 1; r <= 4; r++) {
        ctx.beginPath();
        ctx.moveTo(ghx + 10 + r * 44, ghy + 20);
        ctx.lineTo(ghx + 10 + r * 44, ghy + 98);
        ctx.stroke();
      }
      if (season === 'winter') {
        ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
        ctx.beginPath();
        ctx.roundRect(ghx + 36, ghy + 14, 168, 7, 4);
        ctx.fill();
      }
      drawSignLabel(ctx, ghx + 120, ghy + 148, 'Nhà Kính Tưới Nước');
    },
  });

  // 11. Wishing Fountain (cols 32..33, rows 7..8)
  queue.push({
    sortY: 9 * TILE_SIZE - 4,
    draw: () => {
      const wfx = 32 * TILE_SIZE;
      const wfy = 7 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, wfx + 10, wfy + 66, 76, 18, minuteOfDay, enableShadows);
      ctx.fillStyle = '#D6D0C4';
      ctx.strokeStyle = '#5E584D';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(wfx + 48, wfy + 52, 42, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const poolG = ctx.createRadialGradient(wfx + 48, wfy + 50, 4, wfx + 48, wfy + 50, 34);
      poolG.addColorStop(0, '#93DCF7');
      poolG.addColorStop(1, '#3E9BC4');
      ctx.fillStyle = poolG;
      ctx.beginPath();
      ctx.ellipse(wfx + 48, wfy + 50, 33, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      const splash = Math.abs(Math.sin(now * 0.008)) * 10;
      ctx.fillStyle = '#E0F7FF';
      ctx.beginPath();
      ctx.arc(wfx + 48, wfy + 30 - splash, 5, 0, Math.PI * 2);
      ctx.arc(wfx + 39, wfy + 38 - splash * 0.5, 3, 0, Math.PI * 2);
      ctx.arc(wfx + 57, wfy + 38 - splash * 0.5, 3, 0, Math.PI * 2);
      ctx.fill();
      drawSignLabel(ctx, wfx + 48, wfy + 94, 'Đài Phun Nước Ước');
    },
  });

  // 12. Orchard Harvest Stand + Seasonal Apple Tree (cols 11..12, rows 11..12)
  queue.push({
    sortY: 13 * TILE_SIZE - 4,
    draw: () => {
      const ox = 11 * TILE_SIZE;
      const oy = 11 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, ox + 12, oy + 68, 72, 18, minuteOfDay, enableShadows);

      // Orchard Tree behind stand showing 4 seasonal variants (blossom / green / autumn / winter bare+snow)
      const tx = ox + 48;
      const ty = oy + 18;
      ctx.fillStyle = '#6E421D';
      ctx.strokeStyle = '#3B2314';
      ctx.lineWidth = 1.8;
      ctx.fillRect(tx - 5, ty - 6, 10, 32);
      ctx.strokeRect(tx - 5, ty - 6, 10, 32);
      if (season === 'winter') {
        // Bare frosted winter branches
        ctx.strokeStyle = '#543418';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tx, ty - 4);
        ctx.lineTo(tx - 16, ty - 18);
        ctx.moveTo(tx, ty - 6);
        ctx.lineTo(tx + 16, ty - 17);
        ctx.stroke();
        ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
        ctx.beginPath();
        ctx.ellipse(tx - 14, ty - 19, 8, 3.5, -0.2, 0, Math.PI * 2);
        ctx.ellipse(tx + 14, ty - 18, 8, 3.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const canopyCol =
          season === 'spring'
            ? '#FBCFE8'
            : season === 'autumn'
              ? '#EA580C'
              : '#5C9B4E';
        ctx.fillStyle = canopyCol;
        ctx.strokeStyle = season === 'spring' ? '#9D4D6B' : season === 'autumn' ? '#7C2D12' : '#2E5425';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(tx - 12, ty - 12, 13, 0, Math.PI * 2);
        ctx.arc(tx + 12, ty - 12, 13, 0, Math.PI * 2);
        ctx.arc(tx, ty - 22, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (season === 'spring') {
          ctx.fillStyle = '#FFFDF5';
          ctx.beginPath();
          ctx.arc(tx - 8, ty - 16, 2.5, 0, Math.PI * 2);
          ctx.arc(tx + 9, ty - 18, 2.5, 0, Math.PI * 2);
          ctx.arc(tx + 1, ty - 24, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(tx - 10, ty - 12, 3.2, 0, Math.PI * 2);
          ctx.arc(tx + 10, ty - 13, 3.2, 0, Math.PI * 2);
          ctx.arc(tx + 2, ty - 21, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Wooden Fruit Crate Stand
      ctx.fillStyle = '#A67242';
      ctx.strokeStyle = '#543418';
      ctx.lineWidth = 2.2;
      ctx.fillRect(ox + 12, oy + 24, 72, 48);
      ctx.strokeRect(ox + 12, oy + 24, 72, 48);
      ctx.fillStyle = season === 'winter' ? '#F59E0B' : '#E55353';
      for (const [ax, ay] of [
        [ox + 26, oy + 38],
        [ox + 38, oy + 36],
        [ox + 54, oy + 40],
        [ox + 68, oy + 37],
      ]) {
        ctx.beginPath();
        ctx.arc(ax, ay, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FECACA';
        ctx.beginPath();
        ctx.arc(ax - 1.5, ay - 1.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = season === 'winter' ? '#F59E0B' : '#E55353';
      }
      drawSignLabel(ctx, ox + 48, oy + 86, 'Vườn Táo (Hái Quà)');
    },
  });

  // 13. Red Barn + Tall Grain Silo (cols 34..39, rows 11..13)
  queue.push({
    sortY: 14 * TILE_SIZE - 4,
    draw: () => {
      const bx = 34 * TILE_SIZE;
      const by = 11 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, bx + 8, by + 132, 232, 30, minuteOfDay, enableShadows);
      const barnGrad = ctx.createLinearGradient(bx, by + 44, bx, by + 136);
      barnGrad.addColorStop(0, '#D4624E');
      barnGrad.addColorStop(1, '#A64334');
      ctx.fillStyle = barnGrad;
      ctx.strokeStyle = '#4A241A';
      ctx.lineWidth = 2.6;
      ctx.fillRect(bx + 8, by + 44, 176, 92);
      ctx.strokeRect(bx + 8, by + 44, 176, 92);
      ctx.fillStyle = '#8F3629';
      ctx.beginPath();
      ctx.moveTo(bx, by + 50);
      ctx.lineTo(bx + 96, by + 4);
      ctx.lineTo(bx + 192, by + 50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawSeasonRoofTrim(ctx, bx, bx + 96, bx + 192, by + 50, by + 4, season, 6);
      ctx.fillStyle = '#EBD9BE';
      ctx.fillRect(bx + 68, by + 76, 56, 60);
      ctx.strokeRect(bx + 68, by + 76, 56, 60);
      // X-brace on barn door
      ctx.beginPath();
      ctx.moveTo(bx + 68, by + 76);
      ctx.lineTo(bx + 124, by + 136);
      ctx.moveTo(bx + 124, by + 76);
      ctx.lineTo(bx + 68, by + 136);
      ctx.stroke();

      const siloX = 38.2 * TILE_SIZE;
      ctx.fillStyle = '#D9D5CD';
      ctx.strokeStyle = '#544B42';
      ctx.fillRect(siloX, by + 26, 56, 110);
      ctx.strokeRect(siloX, by + 26, 56, 110);
      ctx.fillStyle = '#B85443';
      ctx.beginPath();
      ctx.arc(siloX + 28, by + 26, 28, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      if (season === 'winter') {
        ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
        ctx.beginPath();
        ctx.arc(siloX + 28, by + 24, 24, Math.PI + 0.35, -0.35);
        ctx.fill();
      }
      drawSignLabel(ctx, bx + 118, by + 148, 'Chuồng Đỏ & Nuôi Thú');
    },
  });

  // 14. Waterwheel Mill (cols 11..13, rows 20..21)
  queue.push({
    sortY: 22 * TILE_SIZE - 4,
    draw: () => {
      const wmx = 11 * TILE_SIZE;
      const wmy = 20 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, wmx + 8, wmy + 86, 116, 22, minuteOfDay, enableShadows);
      ctx.fillStyle = '#C9A87C';
      ctx.strokeStyle = '#543418';
      ctx.lineWidth = 2.4;
      ctx.fillRect(wmx + 8, wmy + 22, 116, 68);
      ctx.strokeRect(wmx + 8, wmy + 22, 116, 68);
      ctx.fillStyle = '#8A5B32';
      ctx.beginPath();
      ctx.moveTo(wmx, wmy + 26);
      ctx.lineTo(wmx + 66, wmy - 6);
      ctx.lineTo(wmx + 132, wmy + 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawSeasonRoofTrim(ctx, wmx, wmx + 66, wmx + 132, wmy + 26, wmy - 6, season, 7);
      ctx.save();
      ctx.translate(wmx + 126, wmy + 76);
      ctx.rotate(-now * 0.0022);
      ctx.strokeStyle = '#5E3818';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(0, 24);
        ctx.stroke();
      }
      ctx.restore();
      drawSignLabel(ctx, wmx + 66, wmy + 104, 'Guồng Nước (Phân Bón)');
    },
  });

  // 15. Starlight Observatory Tower (cols 33..36, rows 22..24)
  queue.push({
    sortY: 25 * TILE_SIZE - 4,
    draw: () => {
      const obx = 33 * TILE_SIZE;
      const oby = 22 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, obx + 28, oby + 134, 128, 28, minuteOfDay, enableShadows);
      ctx.fillStyle = '#E6DFD3';
      ctx.strokeStyle = '#4A433D';
      ctx.lineWidth = 2.6;
      ctx.fillRect(obx + 28, oby + 46, 128, 92);
      ctx.strokeRect(obx + 28, oby + 46, 128, 92);
      const domeGrad = ctx.createLinearGradient(obx + 24, oby, obx + 160, oby + 64);
      domeGrad.addColorStop(0, '#6287BF');
      domeGrad.addColorStop(1, '#364F75');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.arc(obx + 92, oby + 48, 66, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (season === 'winter') {
        ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
        ctx.beginPath();
        ctx.arc(obx + 92, oby + 46, 62, Math.PI + 0.4, -0.4);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(obx + 114, oby + 18);
      ctx.rotate(-0.45 + Math.sin(now * 0.0008) * 0.08);
      ctx.fillStyle = '#E5B24C';
      ctx.fillRect(0, -5, 42, 10);
      ctx.strokeRect(0, -5, 42, 10);
      ctx.restore();
      drawWarmLanternGlow(ctx, obx + 56, oby + 110, 24);
      drawSignLabel(ctx, obx + 92, oby + 148, 'Đài Thiên Văn (Sự Kiện)');
    },
  });

  // 16. Northeast Crystal Mine Cavern (cols 39..42, rows 6..8)
  queue.push({
    sortY: 9 * TILE_SIZE - 4,
    draw: () =>
      drawMineEntranceBuilding(
        ctx,
        now,
        state.deepestMineFloor ?? 1,
        drawSignLabel,
        season,
        minuteOfDay,
        enableShadows
      ),
  });

  // 17. Crafting Workbench Gazebo (cols 26..27, rows 7..8)
  queue.push({
    sortY: 9 * TILE_SIZE - 4,
    draw: () =>
      drawCraftingBenchBuilding(ctx, now, drawSignLabel, season, minuteOfDay, enableShadows),
  });
}

function collectSortedMarketPlazaBuildings(
  queue: DepthRenderable[],
  ctx: CanvasRenderingContext2D,
  state: PlayerFarmState,
  now: number,
  season: SeasonId = 'spring',
  minuteOfDay = 600,
  enableShadows = true
) {
  // Merchant Caravan at (5, 3) (Farm origin 29, 1)
  queue.push({
    sortY: 6 * TILE_SIZE - 4,
    draw: () => {
      ctx.save();
      ctx.translate((5 - 29) * TILE_SIZE, (3 - 1) * TILE_SIZE);
      const mx = 29 * TILE_SIZE;
      const my = 1.2 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, mx + 14, my + 118, 160, 22, minuteOfDay, enableShadows);
      ctx.fillStyle = '#F5E7CE';
      ctx.strokeStyle = '#543418';
      ctx.lineWidth = 2.6;
      ctx.fillRect(mx + 14, my + 48, 160, 74);
      ctx.strokeRect(mx + 14, my + 48, 160, 74);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#D96B60' : '#FFF9EC';
        ctx.fillRect(mx + 8 + i * 28, my + 24, 28, 28);
        ctx.beginPath();
        ctx.arc(mx + 22 + i * 28, my + 52, 14, 0, Math.PI);
        ctx.fill();
      }
      ctx.strokeRect(mx + 8, my + 24, 168, 28);
      if (season === 'winter') {
        ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
        ctx.fillRect(mx + 8, my + 20, 168, 7);
      }
      for (const wheelX of [mx + 46, mx + 144]) {
        ctx.fillStyle = '#6E4726';
        ctx.beginPath();
        ctx.arc(wheelX, my + 122, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      drawSignLabel(ctx, mx + 94, my + 146, 'Xe Hàng Lữ Hành');
      ctx.restore();
    },
  });

  // Daily Market Stall at (11, 3)
  queue.push({
    sortY: 6 * TILE_SIZE - 4,
    draw: () =>
      drawMarketStallBuilding(
        ctx,
        11,
        3,
        state.dailyMarketBonus?.bonusPct ?? 35,
        now,
        drawSignLabel,
        season,
        minuteOfDay,
        enableShadows
      ),
  });

  // Cooking Stove at (17, 3)
  queue.push({
    sortY: 6 * TILE_SIZE - 4,
    draw: () =>
      drawCookingStoveBuilding(
        ctx,
        17,
        3,
        now,
        drawSignLabel,
        season,
        minuteOfDay,
        enableShadows
      ),
  });

  // Plaza Guild Hall at (21, 3)
  queue.push({
    sortY: 6 * TILE_SIZE - 4,
    draw: () => {
      ctx.save();
      ctx.translate((21 - 35) * TILE_SIZE, (3 - 1) * TILE_SIZE);
      const gx = 35 * TILE_SIZE;
      const gy = 1 * TILE_SIZE;
      drawDiagonalCastShadow(ctx, gx + 8, gy + 130, 176, 26, minuteOfDay, enableShadows);
      ctx.fillStyle = 'rgba(28, 24, 16, 0.24)';
      ctx.beginPath();
      ctx.roundRect(gx + 10, gy + 54, 176, 86, 8);
      ctx.fill();
      ctx.fillStyle = '#DFC9A6';
      ctx.strokeStyle = '#4A2C12';
      ctx.lineWidth = 2.6;
      ctx.fillRect(gx + 8, gy + 48, 176, 84);
      ctx.strokeRect(gx + 8, gy + 48, 176, 84);
      const guildRoof = ctx.createLinearGradient(gx, gy + 4, gx, gy + 54);
      guildRoof.addColorStop(0, '#5A82A3');
      guildRoof.addColorStop(1, '#3D5E7A');
      ctx.fillStyle = guildRoof;
      ctx.beginPath();
      ctx.moveTo(gx, gy + 54);
      ctx.lineTo(gx + 96, gy + 4);
      ctx.lineTo(gx + 192, gy + 54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawSeasonRoofTrim(ctx, gx, gx + 96, gx + 192, gy + 54, gy + 4, season, 8);
      ctx.fillStyle = '#6E4322';
      ctx.fillRect(gx + 76, gy + 84, 40, 48);
      ctx.strokeRect(gx + 76, gy + 84, 40, 48);
      drawSignLabel(ctx, gx + 96, gy + 146, 'Hội Quán Nhiệm Vụ');
      ctx.restore();
    },
  });

  // Plaza Wishing Fountain at (13, 10)
  queue.push({
    sortY: 12 * TILE_SIZE - 4,
    draw: () => {
      const wfx = 13 * TILE_SIZE;
      const wfy = 10 * TILE_SIZE;
      ctx.fillStyle = '#D6D0C4';
      ctx.strokeStyle = '#5E584D';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(wfx + 48, wfy + 52, 42, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const poolG = ctx.createRadialGradient(wfx + 48, wfy + 50, 4, wfx + 48, wfy + 50, 34);
      poolG.addColorStop(0, '#93DCF7');
      poolG.addColorStop(1, '#3E9BC4');
      ctx.fillStyle = poolG;
      ctx.beginPath();
      ctx.ellipse(wfx + 48, wfy + 50, 33, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      const splash = Math.abs(Math.sin(now * 0.008)) * 10;
      ctx.fillStyle = '#E0F7FF';
      ctx.beginPath();
      ctx.arc(wfx + 48, wfy + 30 - splash, 5, 0, Math.PI * 2);
      ctx.fill();
      drawSignLabel(ctx, wfx + 48, wfy + 94, 'Đài Phun Nước Quảng Trường');
    },
  });
}

function collectSortedQuarryBuildings(
  queue: DepthRenderable[],
  ctx: CanvasRenderingContext2D,
  state: PlayerFarmState,
  now: number,
  season: SeasonId = 'spring',
  minuteOfDay = 600,
  enableShadows = true
) {
  // Quarry Crafting Bench at (8, 3) (Farm origin 26, 7)
  queue.push({
    sortY: 5 * TILE_SIZE - 4,
    draw: () => {
      ctx.save();
      ctx.translate((8 - 26) * TILE_SIZE, (3 - 7) * TILE_SIZE);
      drawCraftingBenchBuilding(ctx, now, drawSignLabel, season, minuteOfDay, enableShadows);
      ctx.restore();
    },
  });

  // Ore Smelter Furnace at (13, 3)
  const jobs = state.smeltJobs || [];
  const readyCount = jobs.filter((j) => Date.now() >= j.completesAt).length;
  queue.push({
    sortY: 6 * TILE_SIZE - 4,
    draw: () =>
      drawOreSmelterBuilding(
        ctx,
        13,
        3,
        4,
        3,
        jobs.length,
        readyCount,
        now,
        drawSignLabel,
        undefined,
        minuteOfDay,
        enableShadows
      ),
  });

  // Deep Mine Gate at (23, 2) (Farm origin 39, 6)
  queue.push({
    sortY: 5 * TILE_SIZE - 4,
    draw: () => {
      ctx.save();
      ctx.translate((23 - 39) * TILE_SIZE, (2 - 6) * TILE_SIZE);
      drawMineEntranceBuilding(
        ctx,
        now,
        state.deepestMineFloor ?? 1,
        drawSignLabel,
        season,
        minuteOfDay,
        enableShadows
      );
      ctx.restore();
    },
  });

  // Regenerable Quarry Nodes
  for (const node of state.quarryNodes || []) {
    queue.push({
      sortY: (node.row + 0.5) * TILE_SIZE + 12,
      draw: () => drawQuarryNode(ctx, node, now),
    });
  }
}

function collectSortedMineCavernNodes(
  queue: DepthRenderable[],
  ctx: CanvasRenderingContext2D,
  floorState: MineFloorState | null,
  now: number
) {
  // Supply Crate / Field Smelter Sign at (3, 4)
  queue.push({
    sortY: 6 * TILE_SIZE - 4,
    draw: () =>
      drawOreSmelterBuilding(
        ctx,
        3,
        4,
        2,
        2,
        0,
        0,
        now,
        drawSignLabel,
        floorState ? `Rương Mỏ · Tầng ${floorState.floor}` : 'Rương Thợ Mỏ'
      ),
  });

  if (!floorState) return;
  for (const tile of floorState.tiles) {
    if (tile.kind === 'empty') continue;
    const worldCol = 8 + tile.col;
    const worldRow = 6 + tile.row;
    queue.push({
      sortY: (worldRow + 0.5) * TILE_SIZE + 12,
      draw: () => drawMine2DNode(ctx, tile, worldCol, worldRow, now),
    });
  }
}

function drawSingleCampfire(ctx: CanvasRenderingContext2D, col: number, row: number, now: number) {
  const cx = (col + 0.5) * TILE_SIZE;
  const cy = (row + 0.5) * TILE_SIZE;

  const fireGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
  fireGlow.addColorStop(0, 'rgba(255, 195, 96, 0.58)');
  fireGlow.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = fireGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6B421D';
  ctx.fillRect(cx - 12, cy + 4, 24, 6);
  ctx.fillRect(cx - 5, cy - 2, 10, 14);

  const flicker = Math.sin(now * 0.015 + col) * 3;
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, 9, 13 + flicker * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.ellipse(cx + flicker * 0.25, cy - 2, 5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCropPlots(
  ctx: CanvasRenderingContext2D,
  state: PlayerFarmState,
  nowMs: number,
  visitingFarm: PublicFarmSnapshot | null = null
) {
  const realNow = Date.now();
  for (const pt of CROP_PLOT_TILES) {
    const visitPreview = visitingFarm?.plotsPreview?.find((p) => p.index === pt.index);
    const plot = state.plots.find((p) => p.index === pt.index);
    const isUnlocked = visitingFarm ? Boolean(visitPreview || pt.index < 6) : Boolean(plot?.unlocked);
    const isWatered = visitingFarm ? Boolean(visitPreview?.watered) : Boolean(plot?.watered);
    const cropId = visitingFarm ? (visitPreview?.cropId ?? null) : (plot?.cropId ?? null);

    const x = pt.col * TILE_SIZE;
    const y = pt.row * TILE_SIZE;

    if (!isUnlocked) {
      ctx.fillStyle = 'rgba(110, 88, 62, 0.48)';
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, 7);
      ctx.fill();
      ctx.fillStyle = '#FFFDF9';
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Lv.${pt.index - 2}`, x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 3);
      continue;
    }

    // Rich furrowed loam with wet moisture sheen
    const soilGrad = ctx.createLinearGradient(x + 4, y + 4, x + TILE_SIZE - 4, y + TILE_SIZE - 4);
    if (isWatered) {
      soilGrad.addColorStop(0, '#59381C');
      soilGrad.addColorStop(1, '#442A13');
    } else {
      soilGrad.addColorStop(0, '#966A41');
      soilGrad.addColorStop(1, '#7D5430');
    }
    ctx.fillStyle = soilGrad;
    ctx.strokeStyle = '#4B2E16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8, 7);
    ctx.fill();
    ctx.stroke();

    // Furrow ridges
    ctx.strokeStyle = isWatered ? '#341F0D' : '#6A4624';
    ctx.lineWidth = 2;
    for (let r = 13; r <= 35; r += 11) {
      ctx.beginPath();
      ctx.moveTo(x + 9, y + r);
      ctx.lineTo(x + TILE_SIZE - 9, y + r);
      ctx.stroke();
    }

    if (isWatered) {
      ctx.fillStyle = 'rgba(147, 217, 252, 0.5)';
      ctx.beginPath();
      ctx.arc(x + 12, y + 12, 1.5, 0, Math.PI * 2);
      ctx.arc(x + 34, y + 32, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!cropId) continue;
    let pct = 1;
    let isReady = true;
    if (!visitingFarm && plot?.plantedAt && plot?.readyAt) {
      const total = Math.max(1000, plot.readyAt - plot.plantedAt);
      const elapsed = Math.max(0, realNow - plot.plantedAt);
      pct = Math.min(1, elapsed / total);
      isReady = realNow >= plot.readyAt;
    } else if (visitingFarm && visitPreview) {
      isReady = visitPreview.ready;
      pct = isReady ? 1 : 0.65;
    }

    const sway = Math.sin(nowMs * 0.004 + pt.index) * (isReady ? 2.6 : 0.9);
    const cx = x + 24;
    const cy = y + 25;

    // Subtle droplet reminder above unwatered growing crop
    if (!isWatered && !isReady) {
      drawVectorEmotionBubble(ctx, x + 36, y + 6, 'droplet', nowMs, pt.index);
    }

    if (pct < 0.18) {
      // Stage 1: Planted seeds in tiny soil mounds
      ctx.fillStyle = '#5D3C1F';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 8, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E6CC8C';
      ctx.beginPath();
      ctx.arc(cx - 3, cy + 2, 1.7, 0, Math.PI * 2);
      ctx.arc(cx + 2.5, cy + 3, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (pct < 0.45) {
      // Stage 2: Twin green sprouts
      ctx.fillStyle = '#5D3C1F';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 5, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#538D41';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 4);
      ctx.lineTo(cx, cy - 2);
      ctx.stroke();
      ctx.fillStyle = '#8ED673';
      ctx.beginPath();
      ctx.ellipse(cx - 4, cy - 2, 4.8, 2.6, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + 4, cy - 2, 4.8, 2.6, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (pct < 0.78) {
      // Stage 3: Growing leafy rosette + slender progress bar
      ctx.fillStyle = '#4B8E3E';
      ctx.beginPath();
      ctx.ellipse(cx - 6 + sway * 0.5, cy + 1, 6, 4, -0.4, 0, Math.PI * 2);
      ctx.ellipse(cx + 6 + sway * 0.5, cy + 1, 6, 4, 0.4, 0, Math.PI * 2);
      ctx.ellipse(cx + sway, cy - 4, 5.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7DC466';
      ctx.beginPath();
      ctx.arc(cx + sway, cy - 3, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(20, 14, 8, 0.65)';
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 37, 32, 4, 2);
      ctx.fill();
      ctx.fillStyle = '#A3E683';
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 37, Math.max(4, 32 * pct), 4, 2);
      ctx.fill();
    } else if (!isReady) {
      // Stage 4: Lush budding / pre-ripe blossom stage
      ctx.fillStyle = '#3F7D36';
      ctx.beginPath();
      ctx.ellipse(cx - 7 + sway * 0.5, cy + 2, 7.5, 4.8, -0.35, 0, Math.PI * 2);
      ctx.ellipse(cx + 7 + sway * 0.5, cy + 2, 7.5, 4.8, 0.35, 0, Math.PI * 2);
      ctx.ellipse(cx + sway, cy - 5, 7, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(cx - 3 + sway, cy - 6, 2.4, 0, Math.PI * 2);
      ctx.arc(cx + 4 + sway, cy - 3, 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(20, 14, 8, 0.65)';
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 37, 32, 4, 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 37, Math.max(4, 32 * pct), 4, 2);
      ctx.fill();
    } else {
      // Stage 5: Ripe Botanical Masterpiece Crops
      const topX = cx + sway;
      if (cropId === 'wheat') {
        for (const ox of [-9, -3, 3, 9]) {
          ctx.strokeStyle = '#A67C2E';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx + ox * 0.7, y + 38);
          ctx.quadraticCurveTo(cx + ox * 0.85, y + 25, topX + ox, y + 12);
          ctx.stroke();

          // Braided golden wheat kernels
          const kx = topX + ox;
          const ky = y + 14;
          ctx.fillStyle = '#F5CC5B';
          ctx.strokeStyle = '#9C7021';
          ctx.lineWidth = 1;
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.ellipse(kx, ky + k * 4.2, 3.2, 2.4, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      } else if (cropId === 'strawberry') {
        // Serrated emerald bush leaves
        ctx.fillStyle = '#3D7E34';
        for (const [lx, ly] of [
          [-8, 3],
          [8, 3],
          [0, -4],
          [-4, -1],
          [5, -2],
        ]) {
          ctx.beginPath();
          ctx.arc(topX + lx, cy + ly, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        // White 5-petal berry blossoms
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(topX - 8, cy - 5, 2.5, 0, Math.PI * 2);
        ctx.arc(topX + 8, cy - 4, 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Glossy ruby strawberries with tiny gold seeds
        for (const [bx, by] of [
          [topX - 5.5, cy + 4],
          [topX + 5.5, cy + 5],
          [topX + 0.5, cy - 2],
        ]) {
          const bGrad = ctx.createRadialGradient(bx - 1.5, by - 1.5, 1, bx, by, 6);
          bGrad.addColorStop(0, '#FF8095');
          bGrad.addColorStop(0.5, '#E33B57');
          bGrad.addColorStop(1, '#9E1F34');
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.moveTo(bx - 4.5, by - 2);
          ctx.quadraticCurveTo(bx, by - 5, bx + 4.5, by - 2);
          ctx.quadraticCurveTo(bx + 3.5, by + 5, bx, by + 6);
          ctx.quadraticCurveTo(bx - 3.5, by + 5, bx - 4.5, by - 2);
          ctx.fill();
          ctx.fillStyle = '#FDE047';
          ctx.fillRect(bx - 1.5, by, 1, 1);
          ctx.fillRect(bx + 1.2, by + 1.5, 1, 1);
        }
      } else if (cropId === 'sun_carrot') {
        // Feathery swaying fern fronds
        ctx.strokeStyle = '#4B9440';
        ctx.lineWidth = 2.4;
        for (const ang of [-0.5, 0, 0.5]) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(cx + ang * 10, cy - 10, topX + ang * 14, cy - 16);
          ctx.stroke();
        }
        ctx.fillStyle = '#6CC25B';
        ctx.beginPath();
        ctx.ellipse(topX - 5, cy - 11, 3.8, 7, -0.35, 0, Math.PI * 2);
        ctx.ellipse(topX + 5, cy - 11, 3.8, 7, 0.35, 0, Math.PI * 2);
        ctx.fill();
        // Ribbed bright tangerine carrot emerging from soil
        const carG = ctx.createLinearGradient(cx - 7, cy, cx + 7, cy + 12);
        carG.addColorStop(0, '#FFB35C');
        carG.addColorStop(1, '#D9641E');
        ctx.fillStyle = carG;
        ctx.strokeStyle = '#8C3B0C';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - 7.5, cy);
        ctx.quadraticCurveTo(cx, cy - 3, cx + 7.5, cy);
        ctx.lineTo(cx + 2, cy + 12);
        ctx.lineTo(cx - 2, cy + 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (cropId === 'golden_pumpkin') {
        // Broad emerald leaves under pumpkin
        ctx.fillStyle = '#3F7D36';
        ctx.beginPath();
        ctx.arc(cx - 10, cy + 4, 6.5, 0, Math.PI * 2);
        ctx.arc(cx + 10, cy + 4, 6.5, 0, Math.PI * 2);
        ctx.fill();
        // Curly woody stem
        ctx.strokeStyle = '#537D3B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 7);
        ctx.quadraticCurveTo(cx + 3, cy - 15, cx + 6, cy - 13);
        ctx.stroke();
        // 3D Ribbed golden pumpkin
        const pGrad = ctx.createRadialGradient(cx - 4, cy - 2, 2, cx, cy + 2, 15);
        pGrad.addColorStop(0, '#FFD470');
        pGrad.addColorStop(0.55, '#EB9926');
        pGrad.addColorStop(1, '#B3630F');
        ctx.fillStyle = pGrad;
        ctx.strokeStyle = '#733D09';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 3, 14, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pumpkin ribs
        ctx.strokeStyle = 'rgba(115, 61, 9, 0.45)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 3, 6.5, 10.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Bioluminescent Starlight Melon / Starfruit
        const glow = ctx.createRadialGradient(topX, cy, 2, topX, cy, 18);
        glow.addColorStop(0, 'rgba(167, 243, 208, 0.85)');
        glow.addColorStop(1, 'rgba(167, 243, 208, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(topX, cy, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#387A6D';
        ctx.beginPath();
        ctx.ellipse(cx - 8, cy + 5, 7, 4.5, -0.3, 0, Math.PI * 2);
        ctx.ellipse(cx + 8, cy + 5, 7, 4.5, 0.3, 0, Math.PI * 2);
        ctx.fill();

        const starG = ctx.createRadialGradient(topX - 2, cy - 3, 2, topX, cy, 12);
        starG.addColorStop(0, '#FEF9C3');
        starG.addColorStop(0.5, '#7DE0CC');
        starG.addColorStop(1, '#399684');
        ctx.fillStyle = starG;
        ctx.strokeStyle = '#245E52';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 12 : 5.6;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const px = topX + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Gentle harvest readiness sparkle
      const spPulse = 0.6 + 0.4 * Math.sin(nowMs * 0.008 + pt.index);
      ctx.fillStyle = `rgba(255, 250, 195, ${spPulse})`;
      ctx.beginPath();
      ctx.arc(x + 37, y + 10, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawIncubatorNests(
  ctx: CanvasRenderingContext2D,
  state: PlayerFarmState,
  nowMs: number
) {
  const realNow = Date.now();
  for (const nt of INCUBATOR_NEST_TILES) {
    const slot = state.incubators.find((s) => s.slotIndex === nt.slotIndex);
    if (!slot) continue;
    const cx = (nt.col + 0.5) * TILE_SIZE;
    const cy = (nt.row + 0.5) * TILE_SIZE;

    ctx.fillStyle = 'rgba(28, 22, 14, 0.26)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 12, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Woven twig & straw nest ring
    const nestG = ctx.createRadialGradient(cx, cy + 6, 4, cx, cy + 8, 24);
    nestG.addColorStop(0, slot.unlocked ? '#F2D28B' : '#CBC2B0');
    nestG.addColorStop(1, slot.unlocked ? '#B88743' : '#968D7C');
    ctx.fillStyle = nestG;
    ctx.strokeStyle = '#6E4E21';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 23, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!slot.unlocked) {
      ctx.fillStyle = '#FFFDF9';
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Khóa', cx, cy + 11);
      continue;
    }

    if (slot.eggType && slot.startedAt && slot.completesAt) {
      const cfg = EGG_CONFIGS[slot.eggType];
      const totalMs = Math.max(1000, slot.completesAt - slot.startedAt);
      const pct = Math.max(0, Math.min(1, (realNow - slot.startedAt) / totalMs));
      const isReady = realNow >= slot.completesAt;
      const crackStage = isReady ? 3 : pct >= 0.7 ? 2 : pct >= 0.35 ? 1 : 0;
      const wobble = isReady
        ? Math.sin(nowMs * 0.017 + nt.slotIndex) * 0.18
        : crackStage >= 2
          ? Math.sin(nowMs * 0.011 + nt.slotIndex) * 0.06
          : 0;

      if (isReady || crackStage >= 2) {
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, isReady ? 36 : 26);
        g.addColorStop(0, cfg.glowColor);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, isReady ? 36 : 26, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(wobble);
      const eggGrad = ctx.createRadialGradient(-4, -10, 2, 0, -4, 18);
      eggGrad.addColorStop(0, '#FFFFFF');
      eggGrad.addColorStop(0.45, cfg.primaryColor);
      eggGrad.addColorStop(1, cfg.secondaryColor);
      ctx.fillStyle = eggGrad;
      ctx.strokeStyle = '#403022';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(0, -4, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Progressive Egg Cracking Lines (Stages 1 -> 3)
      if (crackStage >= 1) {
        ctx.strokeStyle = isReady ? '#FEF08A' : '#4B3624';
        ctx.lineWidth = isReady ? 2.2 : 1.7;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, -14);
        ctx.lineTo(-5, -8);
        ctx.lineTo(1, -4);
        if (crackStage >= 2) {
          ctx.lineTo(-4, 2);
          ctx.lineTo(2, 6);
          ctx.moveTo(1, -4);
          ctx.lineTo(7, -8);
        }
        if (crackStage >= 3) {
          ctx.moveTo(-5, -8);
          ctx.lineTo(-10, -5);
          ctx.moveTo(-4, 2);
          ctx.lineTo(-9, 5);
        }
        ctx.stroke();
      }
      ctx.restore();

      if (isReady) {
        // Hatching sparkle flecks
        const spAlpha = 0.5 + 0.5 * Math.sin(nowMs * 0.01);
        ctx.fillStyle = `rgba(254, 240, 138, ${spAlpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(cx - 16, cy - 16, 2.3, 0, Math.PI * 2);
        ctx.arc(cx + 16, cy - 14, 2.1, 0, Math.PI * 2);
        ctx.fill();
        drawSignLabel(ctx, cx, cy - 28, 'NỞ NGAY!', true);
      } else {
        const rem = Math.ceil((slot.completesAt - realNow) / 1000);
        drawSignLabel(ctx, cx, cy - 28, `${rem}s`);
      }
    }
  }
}

function drawSingleEventNode(
  ctx: CanvasRenderingContext2D,
  ev: RandomEvent,
  col: number,
  row: number,
  idx: number,
  nowMs: number
) {
  const cx = (col + 0.5) * TILE_SIZE;
  const cy = (row + 0.5) * TILE_SIZE;
  const bob = Math.sin(nowMs * 0.006 + idx) * 4;

  const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 30);
  aura.addColorStop(
    0,
    ev.status === 'completed' ? 'rgba(245, 196, 66, 0.72)' : 'rgba(167, 112, 239, 0.62)'
  );
  aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fill();

  const chestG = ctx.createLinearGradient(cx - 15, cy - 11 + bob, cx + 15, cy + 11 + bob);
  chestG.addColorStop(0, ev.status === 'completed' ? '#FBBF24' : '#A855F7');
  chestG.addColorStop(1, ev.status === 'completed' ? '#B45309' : '#6B21A8');
  ctx.fillStyle = chestG;
  ctx.strokeStyle = '#362111';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.roundRect(cx - 15, cy - 11 + bob, 30, 22, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(cx - 15, cy - 2 + bob, 30, 3);
  ctx.fillRect(cx - 3, cy - 5 + bob, 6, 8);

  drawSignLabel(
    ctx,
    cx,
    cy - 25 + bob,
    ev.status === 'completed' ? 'Mở Rương!' : ev.title,
    true
  );
}

function drawSingleTree(
  ctx: CanvasRenderingContext2D,
  t: { col: number; row: number; blossom?: boolean; fruit?: boolean },
  nowMs: number,
  season: SeasonId
) {
  const cx = (t.col + 0.5) * TILE_SIZE;
  const cy = (t.row + 0.5) * TILE_SIZE;
  const sway = Math.sin(nowMs * 0.0018 + t.col * 0.7) * 1.6;
  const isPine = !t.blossom && !t.fruit && (t.col + t.row) % 3 === 0;

  // Soft dappled ground cast shadow
  const shG = ctx.createRadialGradient(cx + 6, cy + 25, 4, cx + 6, cy + 25, 30);
  shG.addColorStop(0, 'rgba(18, 24, 12, 0.34)');
  shG.addColorStop(1, 'rgba(18, 24, 12, 0)');
  ctx.fillStyle = shG;
  ctx.beginPath();
  ctx.ellipse(cx + 6, cy + 25, 30, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  const trunkG = ctx.createLinearGradient(cx - 9, cy, cx + 9, cy);
  trunkG.addColorStop(0, '#966030');
  trunkG.addColorStop(0.55, '#6E421D');
  trunkG.addColorStop(1, '#48280F');
  ctx.fillStyle = trunkG;
  ctx.strokeStyle = '#361E0A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy + 26);
  ctx.quadraticCurveTo(cx - 6, cy + 16, cx - 6.5, cy - 3);
  ctx.lineTo(cx + 6.5, cy - 3);
  ctx.quadraticCurveTo(cx + 6, cy + 16, cx + 11, cy + 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#593315';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 2, cy + 1);
  ctx.lineTo(cx - 10 + sway * 0.3, cy - 8);
  ctx.moveTo(cx + 2, cy + 1);
  ctx.lineTo(cx + 10 + sway * 0.3, cy - 7);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(40, 22, 10, 0.42)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx - 1, cy + 4);
  ctx.lineTo(cx - 2.5, cy + 19);
  ctx.stroke();
  ctx.fillStyle = season === 'winter' ? '#E0F2FE' : season === 'autumn' ? '#B46927' : '#598D46';
  ctx.beginPath();
  ctx.arc(cx - 9, cy + 25, 3.5, 0, Math.PI * 2);
  ctx.arc(cx - 5, cy + 26, 2.5, 0, Math.PI * 2);
  ctx.arc(cx + 9, cy + 25, 3.2, 0, Math.PI * 2);
  ctx.fill();

  if (isPine) {
    const tiers: [number, number, number][] = [
      [cy + 5, 25, 19],
      [cy - 9, 21, 17],
      [cy - 22, 15, 16],
    ];
    tiers.forEach(([ty, halfW, h], ti) => {
      const sw = sway * (0.65 + ti * 0.2);
      const pineG = ctx.createLinearGradient(cx - halfW, ty - h, cx + halfW, ty + 4);
      if (season === 'winter') {
        pineG.addColorStop(0, '#F0F9FF');
        pineG.addColorStop(0.45, '#5C8A78');
        pineG.addColorStop(1, '#2B4C3E');
      } else {
        pineG.addColorStop(0, '#72B063');
        pineG.addColorStop(0.55, '#467D3F');
        pineG.addColorStop(1, '#275325');
      }
      ctx.fillStyle = pineG;
      ctx.strokeStyle = '#1E3E1B';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(cx + sw, ty - h);
      ctx.quadraticCurveTo(cx + halfW * 0.55 + sw, ty - 2, cx + halfW + sw, ty + 2);
      ctx.quadraticCurveTo(cx + halfW * 0.4 + sw, ty + 6, cx + sw, ty + 3);
      ctx.quadraticCurveTo(cx - halfW * 0.4 + sw, ty + 6, cx - halfW + sw, ty + 2);
      ctx.quadraticCurveTo(cx - halfW * 0.55 + sw, ty - 2, cx + sw, ty - h);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = season === 'winter' ? 'rgba(255, 255, 255, 0.72)' : 'rgba(182, 232, 148, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx - halfW * 0.25 + sw, ty - h * 0.42, halfW * 0.22, h * 0.28, 0.35, 0, Math.PI * 2);
      ctx.fill();
    });
    return;
  }

  let pal: { light: string; mid: string; dark: string; outline: string; speck: string };
  if (season === 'winter') {
    pal = {
      light: '#FFFFFF',
      mid: '#D7E6EE',
      dark: '#96B0BE',
      outline: '#566E7C',
      speck: '#FFFFFF',
    };
  } else if (season === 'autumn') {
    pal = t.blossom
      ? {
          light: '#FFD494',
          mid: '#E76F3C',
          dark: '#A4331A',
          outline: '#5E1B0C',
          speck: '#FEF08A',
        }
      : {
          light: '#FCE38A',
          mid: '#D9822B',
          dark: '#8F4716',
          outline: '#572A0B',
          speck: '#FEF9C3',
        };
  } else if (season === 'summer') {
    pal = t.blossom
      ? {
          light: '#FFE4F0',
          mid: '#F48FB1',
          dark: '#AD486E',
          outline: '#702A44',
          speck: '#FFFFFF',
        }
      : {
          light: '#B6EB7A',
          mid: '#4C9640',
          dark: '#2B5E24',
          outline: '#1B4016',
          speck: '#E5F9B2',
        };
  } else {
    pal = t.blossom
      ? {
          light: '#FFF3F7',
          mid: '#F5B5CA',
          dark: '#C96D8D',
          outline: '#8C445D',
          speck: '#FFFFFF',
        }
      : {
          light: '#AEE084',
          mid: '#649F50',
          dark: '#38692D',
          outline: '#24461B',
          speck: '#D6F5A8',
        };
  }

  const clusters: { dx: number; dy: number; r: number; swMul: number }[] = [
    { dx: -16, dy: -6, r: 12.5, swMul: 0.7 },
    { dx: 16, dy: -5, r: 12.5, swMul: 0.7 },
    { dx: -9, dy: -16, r: 14, swMul: 0.9 },
    { dx: 10, dy: -15, r: 13.5, swMul: 0.9 },
    { dx: 0, dy: -22, r: 14, swMul: 1.05 },
    { dx: -4, dy: -4, r: 13, swMul: 0.65 },
    { dx: 6, dy: -4, r: 12.5, swMul: 0.65 },
  ];

  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 3.2;
  for (const cl of clusters) {
    ctx.beginPath();
    ctx.arc(cx + cl.dx + sway * cl.swMul, cy + cl.dy, cl.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = pal.dark;
  for (const cl of clusters) {
    ctx.beginPath();
    ctx.arc(cx + cl.dx + sway * cl.swMul, cy + cl.dy, cl.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const midGrad = ctx.createRadialGradient(cx - 8 + sway, cy - 22, 4, cx + sway, cy - 10, 29);
  midGrad.addColorStop(0, pal.light);
  midGrad.addColorStop(0.55, pal.mid);
  midGrad.addColorStop(1, pal.dark);
  ctx.fillStyle = midGrad;
  for (const cl of clusters) {
    ctx.beginPath();
    ctx.arc(cx + cl.dx + sway * cl.swMul, cy + cl.dy - 1.5, cl.r * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = pal.light;
  ctx.globalAlpha = 0.72;
  for (const [sx, sy, sr] of [
    [-7, -20, 7.5],
    [3, -24, 6.8],
    [-14, -10, 5.5],
    [8, -14, 5.2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx + sx + sway, cy + sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = pal.speck;
  for (const [lx, ly] of [
    [-11, -17],
    [-2, -26],
    [7, -18],
    [-16, -8],
    [13, -9],
  ]) {
    ctx.beginPath();
    ctx.arc(cx + lx + sway, cy + ly, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (t.blossom && season !== 'winter') {
    ctx.fillStyle = season === 'autumn' ? '#FDE047' : '#FFFFFF';
    for (const [bx, by] of [
      [-11, -13],
      [7, -18],
      [12, -5],
      [-4, -4],
    ]) {
      ctx.beginPath();
      ctx.arc(cx + bx + sway, cy + by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (t.fruit && season !== 'winter') {
    for (const [ax, ay] of [
      [-11, -5],
      [8, -14],
      [10, -2],
      [-3, -17],
    ]) {
      const fx = cx + ax + sway;
      const fy = cy + ay;
      const appG = ctx.createRadialGradient(fx - 1.5, fy - 1.5, 0.8, fx, fy, 4.5);
      appG.addColorStop(0, '#FF8A80');
      appG.addColorStop(0.55, '#E53935');
      appG.addColorStop(1, '#9E1C1C');
      ctx.fillStyle = appG;
      ctx.beginPath();
      ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(fx - 1.3, fy - 1.3, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#84CC16';
      ctx.beginPath();
      ctx.ellipse(fx + 1.5, fy - 4, 2.2, 1, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawAmbientAndWeather(
  ctx: CanvasRenderingContext2D,
  state: PlayerFarmState,
  motes: AmbientMote[],
  season: SeasonId,
  weather: WeatherType,
  minuteOfDay: number,
  now: number,
  maxMotes = 48,
  rainDrops = 85,
  snowFlakes = 65
) {
  const isNightOrDusk = minuteOfDay >= 1020 || weather === 'meteor_night';
  const isRainy =
    weather === 'rainy' ||
    state.events.some((e) => e.status === 'active' && e.type === 'lucky_rain');
  const isSnowy = weather === 'snowy' || season === 'winter';
  const hasMeteor =
    (weather === 'meteor_night' && minuteOfDay >= 1020) ||
    state.events.some((e) => e.status === 'active' && e.type === 'meteor_shower');

  const moteLimit = Math.min(motes.length, maxMotes);
  for (let mi = 0; mi < moteLimit; mi++) {
    const m = motes[mi];
    ctx.save();
    if (m.kind === 'firefly') {
      if (isNightOrDusk) {
        const pulse = 0.45 + 0.55 * Math.abs(Math.sin(now * 0.005 + m.phase));
        const glow = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 16);
        glow.addColorStop(0, `rgba(232, 255, 140, ${(0.85 * pulse).toFixed(2)})`);
        glow.addColorStop(0.45, `rgba(190, 242, 100, ${(0.32 * pulse).toFixed(2)})`);
        glow.addColorStop(1, 'rgba(190, 242, 100, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(254, 252, 200, ${pulse})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (m.kind === 'butterfly') {
      if (!isNightOrDusk && !isRainy && !isSnowy) {
        const flap = Math.abs(Math.sin(now * 0.015 + m.phase)) * 4 + 1;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.ellipse(m.x - 2, m.y, flap, 3, -0.4, 0, Math.PI * 2);
        ctx.ellipse(m.x + 2, m.y, flap, 3, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      if (isSnowy) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle =
          season === 'autumn'
            ? 'rgba(234, 88, 12, 0.78)'
            : 'rgba(248, 187, 208, 0.82)';
        ctx.beginPath();
        ctx.ellipse(m.x, m.y, 3.8, 2.1, now * 0.003 + m.phase, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  if (isRainy) {
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.56)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < rainDrops; i++) {
      const rx = (i * 83 + now * 0.14) % WORLD_WIDTH;
      const ry = (i * 59 + now * 0.38) % WORLD_HEIGHT;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 15);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
    ctx.lineWidth = 1.1;
    for (let s = 0; s < Math.min(18, rainDrops / 3); s++) {
      const age = ((now * 0.04 + s * 17) % 14);
      const sx = (s * 119) % WORLD_WIDTH;
      const sy = (s * 79) % WORLD_HEIGHT;
      ctx.beginPath();
      ctx.ellipse(sx, sy, age * 0.9, age * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (weather === 'snowy') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    for (let i = 0; i < snowFlakes; i++) {
      const sx = (i * 97 + Math.sin(now * 0.002 + i) * 18 + now * 0.03) % WORLD_WIDTH;
      const sy = (i * 67 + now * 0.09) % WORLD_HEIGHT;
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (hasMeteor) {
    ctx.save();
    for (let k = 0; k < 3; k++) {
      const cycle = ((now * 0.00045 + k * 0.33) % 1);
      if (cycle < 0.25) {
        const p = cycle / 0.25;
        const sx = ((k * 613) % (WORLD_WIDTH - 300)) + p * 260;
        const sy = 60 + k * 140 + p * 180;
        const grad = ctx.createLinearGradient(sx - 55, sy - 38, sx, sy);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(1, 'rgba(254, 249, 195, 0.95)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(sx - 55, sy - 38);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawFloatingPopups(
  ctx: CanvasRenderingContext2D,
  items: FloatingWorldText[],
  now: number
) {
  ctx.save();
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  for (const item of items) {
    const age = now - item.createdAt;
    if (age > 1500) continue;
    const progress = age / 1500;
    const alpha = Math.max(0, 1 - progress);
    const y = item.y - progress * 34;

    ctx.globalAlpha = alpha;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#2B1D12';
    ctx.strokeText(item.text, item.x, y);
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.x, y);
  }
  ctx.restore();
}
