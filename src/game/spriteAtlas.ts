import { CraftItemId, GraphicsQuality, PlacedStructure, SeasonId } from '../../shared/types';
import { TileKind } from './worldMap';

const QUALITY_KEY = 'happy_farm_graphics_quality_v1';

export function getStoredGraphicsQuality(): GraphicsQuality {
  try {
    const val = localStorage.getItem(QUALITY_KEY);
    if (val === 'low' || val === 'medium' || val === 'high') return val;
  } catch {
    // ignore
  }
  return 'high';
}

export function setStoredGraphicsQuality(q: GraphicsQuality): void {
  try {
    localStorage.setItem(QUALITY_KEY, q);
  } catch {
    // ignore
  }
}

export const GRAPHICS_QUALITY_SETTINGS: Record<
  GraphicsQuality,
  {
    labelVi: string;
    maxDpr: number;
    maxMotes: number;
    maxActionParticles: number;
    rainDrops: number;
    snowFlakes: number;
    enableSunbeams: boolean;
    enableAdditiveGlow: boolean;
    enableShadows: boolean;
  }
> = {
  low: {
    labelVi: 'Thấp',
    maxDpr: 1,
    maxMotes: 14,
    maxActionParticles: 18,
    rainDrops: 30,
    snowFlakes: 24,
    enableSunbeams: false,
    enableAdditiveGlow: false,
    enableShadows: false,
  },
  medium: {
    labelVi: 'Vừa',
    maxDpr: 1.5,
    maxMotes: 28,
    maxActionParticles: 42,
    rainDrops: 55,
    snowFlakes: 42,
    enableSunbeams: true,
    enableAdditiveGlow: true,
    enableShadows: true,
  },
  high: {
    labelVi: 'Cao',
    maxDpr: 2,
    maxMotes: 48,
    maxActionParticles: 80,
    rainDrops: 85,
    snowFlakes: 65,
    enableSunbeams: true,
    enableAdditiveGlow: true,
    enableShadows: true,
  },
};

export const PASTEL_WORLD_PALETTE = {
  inkDark: '#3B2314',
  inkWarm: '#523420',
  snowBase: '#F4FAFD',
  snowShade: '#CFE5F2',
  snowStroke: '#89A8BC',
  autumnLeaves: ['#EA580C', '#F59E0B', '#D97706'],
  springPetals: ['#FBCFE8', '#F9A8D4', '#FFFDF5'],
};

/**
 * Casts a soft directional ground shadow from upper-left sunlight toward lower-right,
 * gently stretching with time of day (minuteOfDay) and respecting graphics quality.
 */
export function drawDiagonalCastShadow(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  width: number,
  depth: number,
  minuteOfDay: number,
  enabled: boolean,
  baseOpacity = 0.24
): void {
  if (!enabled) return;
  // Day factor: 06:00 (360) -> 18:00 (1080). Noon ~ 720 has compact shadow; morning/dusk stretch further
  const clamped = Math.max(360, Math.min(1260, minuteOfDay));
  const noonDist = Math.abs(clamped - 720) / 360; // 0 at noon, ~1 at dawn/dusk
  const isNight = minuteOfDay >= 1140 || minuteOfDay < 340;
  const opacity = isNight ? baseOpacity * 0.55 : baseOpacity * (0.85 + (1 - noonDist) * 0.2);
  const skewX = 12 + noonDist * 16;
  const stretchY = depth * (0.85 + noonDist * 0.45);

  ctx.save();
  ctx.fillStyle = `rgba(24, 18, 12, ${opacity.toFixed(2)})`;
  ctx.beginPath();
  ctx.moveTo(baseX + 6, baseY - depth * 0.35);
  ctx.lineTo(baseX + width + 4, baseY - depth * 0.35);
  ctx.lineTo(baseX + width + skewX, baseY + stretchY);
  ctx.lineTo(baseX + skewX * 0.65, baseY + stretchY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawSeasonRoofTrim(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  peakX: number,
  rightX: number,
  eaveY: number,
  peakY: number,
  season: SeasonId,
  seed = 0
): void {
  if (season === 'winter') {
    ctx.save();
    // Crisp sunlit snow blanket along gable eaves
    ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
    ctx.strokeStyle = PASTEL_WORLD_PALETTE.snowStroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(leftX - 2, eaveY + 2);
    ctx.lineTo(peakX, peakY - 2);
    ctx.lineTo(rightX + 2, eaveY + 2);
    ctx.quadraticCurveTo(rightX - 10, eaveY + 8, rightX - 22, eaveY + 3);
    ctx.lineTo(peakX, peakY + 10);
    ctx.lineTo(leftX + 22, eaveY + 3);
    ctx.quadraticCurveTo(leftX + 10, eaveY + 8, leftX - 2, eaveY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle icicle scallops on eaves
    ctx.fillStyle = PASTEL_WORLD_PALETTE.snowShade;
    const span = rightX - leftX;
    const count = Math.max(3, Math.floor(span / 28));
    for (let i = 1; i < count; i++) {
      const ix = leftX + (span * i) / count;
      const drop = 4 + ((i + seed) % 3) * 2.2;
      ctx.beginPath();
      ctx.moveTo(ix - 3, eaveY + 2);
      ctx.lineTo(ix, eaveY + 2 + drop);
      ctx.lineTo(ix + 3, eaveY + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (season === 'autumn' || season === 'spring') {
    const palette =
      season === 'autumn'
        ? PASTEL_WORLD_PALETTE.autumnLeaves
        : PASTEL_WORLD_PALETTE.springPetals;
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const t = 0.18 + i * 0.16;
      const onLeft = i % 2 === 0;
      const lx = onLeft
        ? leftX + (peakX - leftX) * t
        : peakX + (rightX - peakX) * t;
      const ly = onLeft
        ? eaveY + (peakY - eaveY) * t + 4
        : peakY + (eaveY - peakY) * t + 4;
      ctx.fillStyle = palette[(i + seed) % palette.length];
      ctx.beginPath();
      ctx.ellipse(lx, ly, 3.2, 2, (i * 0.7) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export type EmotionBubbleKind = 'heart' | 'zzz' | 'leaf' | 'droplet' | 'music' | 'sparkle';

export function drawVectorEmotionBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: EmotionBubbleKind,
  nowMs: number,
  bobSeed = 0
): void {
  const bob = Math.sin(nowMs * 0.0045 + bobSeed) * 2.2;
  ctx.save();
  ctx.translate(x, y + bob);

  // Pastel rounded bubble with tiny pointer
  ctx.fillStyle = kind === 'heart' ? '#FFF1F4' : kind === 'zzz' ? '#EEF2FF' : kind === 'droplet' ? '#ECFEFF' : '#FFFDF5';
  ctx.strokeStyle = kind === 'heart' ? '#BE185D' : kind === 'zzz' ? '#4338CA' : kind === 'droplet' ? '#0284C7' : '#6B421D';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-9, -8, 18, 14, 5.5);
  ctx.fill();
  ctx.stroke();

  if (kind === 'heart') {
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.moveTo(0, 3.2);
    ctx.bezierCurveTo(-4.8, 0.2, -4.8, -4.4, 0, -2);
    ctx.bezierCurveTo(4.8, -4.4, 4.8, 0.2, 0, 3.2);
    ctx.fill();
  } else if (kind === 'leaf') {
    ctx.fillStyle = '#5C8D58';
    ctx.beginPath();
    ctx.ellipse(0, -1, 4.2, 2.6, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#365B33';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-2.5, 1.5);
    ctx.lineTo(2.5, -2.8);
    ctx.stroke();
  } else if (kind === 'droplet') {
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.quadraticCurveTo(4, -0.5, 3.5, 2);
    ctx.arc(0, 1.5, 3.5, 0, Math.PI);
    ctx.quadraticCurveTo(-4, -0.5, 0, -5);
    ctx.fill();
  } else if (kind === 'zzz') {
    const floatOff = ((nowMs * 0.008 + bobSeed) % 3) * 0.8;
    ctx.fillStyle = '#4F46E5';
    ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Zzz', 0, -0.5 - floatOff * 0.4);
  } else if (kind === 'music') {
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 2.2, 1.6, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 1.5);
    ctx.lineTo(0, -4.5);
    ctx.lineTo(4, -3.5);
    ctx.stroke();
  } else {
    // sparkle
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(1.5, -1.5);
    ctx.lineTo(5, 0);
    ctx.lineTo(1.5, 1.5);
    ctx.lineTo(0, 5);
    ctx.lineTo(-1.5, 1.5);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-1.5, -1.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 4-bit Cardinal Auto-Tile Bitmask:
 * Bit 0 (1) = North
 * Bit 1 (2) = East
 * Bit 2 (4) = South
 * Bit 3 (8) = West
 */
export function computeGrid4BitMask(
  grid: TileKind[][],
  row: number,
  col: number,
  matchFn: (kind: TileKind) => boolean
): number {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  let mask = 0;
  if (row > 0 && matchFn(grid[row - 1][col])) mask |= 1;
  if (col + 1 < cols && matchFn(grid[row][col + 1])) mask |= 2;
  if (row + 1 < rows && matchFn(grid[row + 1][col])) mask |= 4;
  if (col > 0 && matchFn(grid[row][col - 1])) mask |= 8;
  return mask;
}

export function computeStructure4BitMask(
  structures: PlacedStructure[],
  col: number,
  row: number,
  itemId: CraftItemId
): number {
  let mask = 0;
  for (const s of structures) {
    if (s.itemId !== itemId) continue;
    if (s.col === col && s.row === row - 1) mask |= 1;
    else if (s.col === col + 1 && s.row === row) mask |= 2;
    else if (s.col === col && s.row === row + 1) mask |= 4;
    else if (s.col === col - 1 && s.row === row) mask |= 8;
  }
  return mask;
}

export function drawSoftEllipticalShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  opacity = 0.3
): void {
  const g = ctx.createRadialGradient(x, y, Math.max(1, rx * 0.15), x, y, rx);
  g.addColorStop(0, `rgba(22, 16, 10, ${opacity.toFixed(2)})`);
  g.addColorStop(1, 'rgba(22, 16, 10, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawAutoTiledPathTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tileSize: number,
  mask: number,
  pathBed: string,
  pathInner: string,
  stoneColors: string[]
): void {
  const hasN = (mask & 1) !== 0;
  const hasE = (mask & 2) !== 0;
  const hasS = (mask & 4) !== 0;
  const hasW = (mask & 8) !== 0;

  const rTL = !hasN && !hasW ? 12 : 0;
  const rTR = !hasN && !hasE ? 12 : 0;
  const rBR = !hasS && !hasE ? 12 : 0;
  const rBL = !hasS && !hasW ? 12 : 0;

  ctx.fillStyle = pathBed;
  ctx.beginPath();
  ctx.roundRect(x, y, tileSize, tileSize, [rTL, rTR, rBR, rBL]);
  ctx.fill();

  const inset = 2;
  ctx.fillStyle = pathInner;
  ctx.beginPath();
  ctx.roundRect(
    x + (hasW ? 0 : inset),
    y + (hasN ? 0 : inset),
    tileSize - (hasW ? 0 : inset) - (hasE ? 0 : inset),
    tileSize - (hasN ? 0 : inset) - (hasS ? 0 : inset),
    [rTL ? 9 : 0, rTR ? 9 : 0, rBR ? 9 : 0, rBL ? 9 : 0]
  );
  ctx.fill();

  const stones = [
    { sx: 12, sy: 12, rx: 8.2, ry: 5.8, col: stoneColors[0] },
    { sx: 31, sy: 13, rx: 9.0, ry: 5.5, col: stoneColors[1] },
    { sx: 14, sy: 31, rx: 9.5, ry: 6.2, col: stoneColors[2] },
    { sx: 34, sy: 34, rx: 8.0, ry: 5.8, col: stoneColors[3] },
  ];
  for (const st of stones) {
    ctx.fillStyle = 'rgba(110, 92, 68, 0.36)';
    ctx.beginPath();
    ctx.ellipse(x + st.sx + 1, y + st.sy + 2, st.rx, st.ry, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = st.col;
    ctx.beginPath();
    ctx.ellipse(x + st.sx, y + st.sy, st.rx, st.ry, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 252, 240, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + st.sx - 2, y + st.sy - 1.8, st.rx * 0.45, st.ry * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawAutoTiledDirtTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tileSize: number,
  mask: number,
  season: SeasonId,
  seed: number,
  col: number
): void {
  const hasN = (mask & 1) !== 0;
  const hasE = (mask & 2) !== 0;
  const hasS = (mask & 4) !== 0;
  const hasW = (mask & 8) !== 0;
  const rTL = !hasN && !hasW ? 10 : 0;
  const rTR = !hasN && !hasE ? 10 : 0;
  const rBR = !hasS && !hasE ? 10 : 0;
  const rBL = !hasS && !hasW ? 10 : 0;

  ctx.fillStyle = season === 'winter' ? '#8C6C4F' : '#9D754A';
  ctx.beginPath();
  ctx.roundRect(x, y, tileSize, tileSize, [rTL, rTR, rBR, rBL]);
  ctx.fill();

  ctx.fillStyle = season === 'winter' ? '#9B7A5A' : '#AC8458';
  ctx.beginPath();
  ctx.roundRect(
    x + (hasW ? 0 : 2),
    y + (hasN ? 0 : 2),
    tileSize - (hasW ? 0 : 2) - (hasE ? 0 : 2),
    tileSize - (hasN ? 0 : 2) - (hasS ? 0 : 2),
    [rTL ? 8 : 0, rTR ? 8 : 0, rBR ? 8 : 0, rBL ? 8 : 0]
  );
  ctx.fill();

  ctx.fillStyle = 'rgba(72, 48, 26, 0.25)';
  ctx.beginPath();
  ctx.arc(x + 12 + (seed % 8), y + 14, 1.8, 0, Math.PI * 2);
  ctx.arc(x + 34, y + 32 - (seed % 7), 1.6, 0, Math.PI * 2);
  ctx.fill();

  if (col <= 8) {
    ctx.fillStyle =
      season === 'winter'
        ? 'rgba(226, 240, 248, 0.45)'
        : season === 'autumn'
          ? 'rgba(217, 130, 43, 0.32)'
          : 'rgba(116, 170, 88, 0.36)';
    ctx.beginPath();
    ctx.arc(x + 11, y + 11, 7.5, 0, Math.PI * 2);
    ctx.arc(x + 36, y + 36, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
