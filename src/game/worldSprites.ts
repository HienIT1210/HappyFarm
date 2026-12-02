import { ANIMALS, PET_SPECIES } from '../../shared/economy';
import { NpcConfig } from '../../shared/npcs';
import {
  AnimalId,
  CraftItemId,
  CropId,
  EggType,
  PlacedStructure,
  SeasonId,
} from '../../shared/types';
import {
  drawDiagonalCastShadow,
  drawSeasonRoofTrim,
  drawSoftEllipticalShadow,
  drawVectorEmotionBubble,
  PASTEL_WORLD_PALETTE,
} from './spriteAtlas';
import { TILE_SIZE } from './worldMap';
import type { RemoteFarmPlayer } from './wsClient';

export type WorldTool =
  | { kind: 'watering_can'; label: string }
  | { kind: 'harvest_basket'; label: string }
  | { kind: 'seed'; cropId: CropId; label: string }
  | { kind: 'compost'; label: string }
  | { kind: 'egg_pouch'; eggType: EggType; label: string }
  | { kind: 'pet_treats'; label: string };

export interface AnimatedFarmerState {
  x: number;
  y: number;
  dir: 'up' | 'down' | 'left' | 'right';
  walkPhase: number;
  isMoving: boolean;
  swingUntil: number;
}

const INK_DARK = '#3B2314';
const INK_WARM = '#523420';

function isEyeBlinking(nowMs: number, offset = 0): boolean {
  const cycle = (nowMs + offset) % 3800;
  return cycle > 3650;
}

function drawGlossyEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  blink: boolean,
  irisColor = '#2E1B10',
  lookX = 0
) {
  if (blink) {
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = Math.max(1.4, radius * 0.85);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y + 0.5, radius * 0.95, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    return;
  }
  // Subtle sclera rim
  ctx.fillStyle = '#FFFDF9';
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Deep expressive iris
  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.arc(x + lookX * 0.35, y, radius * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // Primary bright catchlight + secondary sparkle
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x - radius * 0.32 + lookX * 0.2, y - radius * 0.34, radius * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + radius * 0.28, y + radius * 0.3, radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

export function drawAnimatedFarmer(
  ctx: CanvasRenderingContext2D,
  f: AnimatedFarmerState,
  tool: WorldTool,
  nowMs: number,
  season: SeasonId = 'spring',
  minuteOfDay = 600,
  enableShadows = true
): void {
  const stride = f.isMoving ? Math.sin(f.walkPhase) : 0;
  const liftL = f.isMoving ? Math.max(0, Math.cos(f.walkPhase)) * 3.8 : 0;
  const liftR = f.isMoving ? Math.max(0, -Math.cos(f.walkPhase)) * 3.8 : 0;
  const walkBob = f.isMoving ? Math.abs(Math.sin(f.walkPhase)) * 3.0 : 0;
  const breathe = Math.sin(nowMs * 0.0036) * 0.85;
  const swinging = nowMs < f.swingUntil;
  const swingProg = swinging ? 1 - (f.swingUntil - nowMs) / 260 : 0;
  const swingAngle = swinging ? Math.sin(swingProg * Math.PI) * 1.05 : 0;
  const squashWave = swinging ? Math.sin(swingProg * Math.PI) : 0;
  const scaleX = 1 + squashWave * 0.1;
  const scaleY = 1 - squashWave * 0.08;
  const blink = isEyeBlinking(nowMs, 420);

  // Soft multi-layered ground contact shadow + subtle directional sun cast
  if (enableShadows) {
    const sunShift = Math.max(-4, Math.min(8, ((minuteOfDay - 720) / 360) * 5 + 3));
    ctx.fillStyle = 'rgba(20, 16, 10, 0.14)';
    ctx.beginPath();
    ctx.ellipse(f.x + sunShift, f.y + 17.5, 16, 6.4, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  const shGrad = ctx.createRadialGradient(f.x, f.y + 16, 2, f.x, f.y + 16, 16);
  shGrad.addColorStop(0, 'rgba(20, 16, 10, 0.34)');
  shGrad.addColorStop(1, 'rgba(20, 16, 10, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(f.x, f.y + 16, 16, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const isSide = f.dir === 'left' || f.dir === 'right';
  const facingSign = f.dir === 'left' ? -1 : 1;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(scaleX, scaleY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Articulated Legs & Stitched Leather Boots
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = INK_DARK;
  if (isSide) {
    // Back leg
    ctx.save();
    ctx.translate(-stride * 4.8, 5.5 - liftL);
    ctx.fillStyle = '#365B84';
    ctx.beginPath();
    ctx.roundRect(-3.5, 0, 7, 7.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6A3E20';
    ctx.beginPath();
    ctx.roundRect(facingSign > 0 ? -3.5 : -5.5, 5.5, 9, 5.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Front leg
    ctx.save();
    ctx.translate(stride * 5.6, 5.5 - liftR);
    ctx.fillStyle = '#4B78A8';
    ctx.beginPath();
    ctx.roundRect(-3.5, 0, 7, 7.5, 2);
    ctx.fill();
    ctx.stroke();
    const bootGrad = ctx.createLinearGradient(-4, 5, 6, 11);
    bootGrad.addColorStop(0, '#8E562F');
    bootGrad.addColorStop(1, '#5D351A');
    ctx.fillStyle = bootGrad;
    ctx.beginPath();
    ctx.roundRect(facingSign > 0 ? -3.5 : -6.5, 5.5, 10, 5.4, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    for (const [lx, lift] of [
      [-5, liftL],
      [5, liftR],
    ]) {
      ctx.fillStyle = '#46709E';
      ctx.beginPath();
      ctx.roundRect(lx - 3.6, 5.5 - walkBob * 0.35 - lift, 7.2, 6.5, 2);
      ctx.fill();
      ctx.stroke();

      const bootG = ctx.createLinearGradient(lx - 4, 10, lx + 4, 16);
      bootG.addColorStop(0, '#8B542E');
      bootG.addColorStop(1, '#593218');
      ctx.fillStyle = bootG;
      ctx.beginPath();
      ctx.roundRect(lx - 4.2, 10 - walkBob * 0.35 - lift, 8.4, 6.2, 2.8);
      ctx.fill();
      ctx.stroke();
    }
  }

  const by = -walkBob - breathe;

  // 2. Back Arm
  if (!isSide) {
    ctx.save();
    ctx.translate(-11.5, by - 5.5);
    ctx.rotate(-stride * 0.45);
    ctx.fillStyle = '#F8EFE0';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-3, 0, 6, 11, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F9C9A5';
    ctx.beginPath();
    ctx.arc(0, 11.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(facingSign * 2, by - 5.5);
    ctx.rotate(-stride * 0.55);
    ctx.fillStyle = '#EAE0CC';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-2.6, 0, 5.2, 11, 2.6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 3. Torso: Shaded Linen Shirt & Indigo Overalls
  const shirtGrad = ctx.createLinearGradient(-10, by - 8, 10, by + 6);
  shirtGrad.addColorStop(0, '#FFF7EA');
  shirtGrad.addColorStop(1, '#E5D3B8');
  ctx.fillStyle = shirtGrad;
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(isSide ? -8.5 : -10.5, by - 8, isSide ? 17 : 21, 16, 5.5);
  ctx.fill();
  ctx.stroke();

  const denimGrad = ctx.createLinearGradient(-10, by - 2, 10, by + 10);
  denimGrad.addColorStop(0, '#5888BA');
  denimGrad.addColorStop(1, '#375B82');
  ctx.fillStyle = denimGrad;
  ctx.beginPath();
  ctx.roundRect(isSide ? -8.5 : -10.5, by - 1, isSide ? 17 : 21, 10.5, 4.5);
  ctx.fill();
  ctx.stroke();

  if (f.dir === 'up') {
    const packGrad = ctx.createLinearGradient(-8, by - 6, 8, by + 8);
    packGrad.addColorStop(0, '#AC7140');
    packGrad.addColorStop(1, '#754723');
    ctx.fillStyle = packGrad;
    ctx.beginPath();
    ctx.roundRect(-8.5, by - 6.5, 17, 13.5, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C98C56';
    ctx.beginPath();
    ctx.roundRect(-7, by - 5.5, 14, 4.5, 2);
    ctx.fill();
    ctx.stroke();
    // Brass buckle
    ctx.fillStyle = '#F6CF5D';
    ctx.fillRect(-1.8, by - 2, 3.6, 2.5);
  } else if (!isSide) {
    ctx.fillStyle = '#4B78A6';
    ctx.fillRect(-7.2, by - 7.5, 3.5, 7);
    ctx.fillRect(3.7, by - 7.5, 3.5, 7);
    // Front bib pocket
    ctx.strokeStyle = '#2E4E70';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-4, by + 1.5, 8, 5);
    // Brass buttons
    ctx.fillStyle = '#F7D260';
    ctx.beginPath();
    ctx.arc(-5.4, by - 0.5, 1.4, 0, Math.PI * 2);
    ctx.arc(5.4, by - 0.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#4B78A6';
    ctx.fillRect(facingSign * 1.2 - 1.5, by - 7.5, 3.2, 7);
  }

  // Seasonal Winter Cozy Knitted Scarf
  if (season === 'winter') {
    const scarfWave = Math.sin(nowMs * 0.007 + f.walkPhase) * 2;
    ctx.fillStyle = '#D95B5B';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-8.5, by - 9.2, 17, 4.4, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, by - 6.5);
    ctx.lineTo(9 + scarfWave * 0.6, by + 1.5);
    ctx.lineTo(4.5 + scarfWave * 0.4, by + 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 4. Head + Hair + Painterly Expressive Face
  ctx.save();
  ctx.translate(0, by - 16.5);

  const skinGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, 12);
  skinGrad.addColorStop(0, '#FFE2C7');
  skinGrad.addColorStop(0.7, '#F8C7A0');
  skinGrad.addColorStop(1, '#E6A77D');
  ctx.fillStyle = skinGrad;
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(0, 0, 10.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm chestnut hair with sheen
  const hairGrad = ctx.createLinearGradient(-10, -10, 10, 4);
  hairGrad.addColorStop(0, '#8D5432');
  hairGrad.addColorStop(1, '#58311B');
  ctx.fillStyle = hairGrad;

  if (f.dir === 'up') {
    ctx.beginPath();
    ctx.arc(0, 0, 10.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(isSide ? -facingSign * 3.2 : 0, -2, 10.8, Math.PI * 0.88, Math.PI * 2.12);
    ctx.fill();

    if (isSide) {
      const ex = facingSign * 5.2;
      ctx.fillStyle = 'rgba(244, 134, 144, 0.55)';
      ctx.beginPath();
      ctx.ellipse(ex - facingSign * 1.6, 3.3, 2.5, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGlossyEye(ctx, ex, 0, 1.9, blink, '#2E1B10', facingSign);
    } else {
      ctx.fillStyle = 'rgba(244, 134, 144, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-6.2, 3.2, 2.5, 1.5, 0, 0, Math.PI * 2);
      ctx.ellipse(6.2, 3.2, 2.5, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGlossyEye(ctx, -4, 0, 1.9, blink);
      drawGlossyEye(ctx, 4, 0, 1.9, blink);
      ctx.strokeStyle = '#733E26';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 3.1, 2.4, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  }

  // 5. Woven Straw Sunhat with Textured Brim & Fluttering Sage Ribbon
  const ribbonFlutter = Math.sin(nowMs * 0.008 + f.walkPhase) * 2.2;
  const brimGrad = ctx.createRadialGradient(-4, -10, 3, 0, -8, 17);
  brimGrad.addColorStop(0, '#FCE59B');
  brimGrad.addColorStop(0.65, '#E7BB5B');
  brimGrad.addColorStop(1, '#C59337');
  ctx.fillStyle = brimGrad;
  ctx.strokeStyle = '#533517';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(0, -8, 16.5, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const crownGrad = ctx.createLinearGradient(-9, -16, 9, -8);
  crownGrad.addColorStop(0, '#FBE294');
  crownGrad.addColorStop(1, '#DCA944');
  ctx.fillStyle = crownGrad;
  ctx.beginPath();
  ctx.roundRect(-9.5, -16.2, 19, 9.2, 4.8);
  ctx.fill();
  ctx.stroke();

  // Woven straw ribs
  ctx.strokeStyle = 'rgba(130, 86, 26, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-6, -15);
  ctx.lineTo(-7, -11);
  ctx.moveTo(0, -15.5);
  ctx.lineTo(0, -11);
  ctx.moveTo(6, -15);
  ctx.lineTo(7, -11);
  ctx.stroke();

  // Sage ribbon & fluttering tails
  ctx.fillStyle = '#60935A';
  ctx.fillRect(-9.5, -11.2, 19, 3.3);
  ctx.beginPath();
  ctx.moveTo(isSide ? -facingSign * 8 : 7.5, -10);
  ctx.lineTo(isSide ? -facingSign * 15 : 14, -5.5 + ribbonFlutter);
  ctx.lineTo(isSide ? -facingSign * 11 : 10, -3.5 + ribbonFlutter);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 6. Front Arm + Detailed Held Tool
  ctx.save();
  const armAnchorX = isSide ? -facingSign * 1 : 11.2;
  ctx.translate(armAnchorX, by - 5.5);
  const armRot = swinging
    ? isSide
      ? facingSign * (-0.9 + swingAngle * 1.4)
      : -0.7 + swingAngle * 1.3
    : stride * 0.48;
  ctx.rotate(armRot);

  ctx.fillStyle = '#F9F1E2';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.roundRect(-3, 0, 6, 11, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F9C9A5';
  ctx.beginPath();
  ctx.arc(0, 11.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.translate(0, 12);
  if (tool.kind === 'watering_can') {
    const brassG = ctx.createLinearGradient(-4, 0, 5, 7);
    brassG.addColorStop(0, '#F5CB5C');
    brassG.addColorStop(1, '#C48A25');
    ctx.fillStyle = brassG;
    ctx.strokeStyle = '#4A3110';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-4.5, 0, 9.5, 7.5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5, 4);
    ctx.lineTo(10.5, 0.5);
    ctx.stroke();
    // Sprinkler rose tip
    ctx.fillStyle = '#E5B24C';
    ctx.beginPath();
    ctx.arc(11, 0.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    if (swinging) {
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.arc(12.5, 3.5, 2.2, 0, Math.PI * 2);
      ctx.arc(15, 7.5, 1.8, 0, Math.PI * 2);
      ctx.arc(11.5, 8.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool.kind === 'harvest_basket') {
    // Curved harvest sickle + woven basket
    ctx.strokeStyle = '#6B421D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(4, -3);
    ctx.stroke();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(5.5, -5.5, 4.8, -Math.PI * 0.7, Math.PI * 0.25);
    ctx.stroke();

    ctx.fillStyle = '#C98E4B';
    ctx.strokeStyle = '#54381A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-4.5, 2.5, 9, 6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 2.5, 3.5, Math.PI, 0);
    ctx.stroke();
  } else if (tool.kind === 'seed') {
    ctx.fillStyle = '#E6C898';
    ctx.strokeStyle = '#54381A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-3.8, 0, 7.6, 7.5, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5EA34B';
    ctx.beginPath();
    ctx.arc(0, 4, 2, 0, Math.PI * 2);
    ctx.fill();
    if (swinging) {
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(6, 6, 1.3, 0, Math.PI * 2);
      ctx.arc(9, 8.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool.kind === 'compost') {
    // Earthy sage compost pouch with golden granules
    ctx.fillStyle = '#7AA866';
    ctx.strokeStyle = '#36582B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-4.2, 0, 8.4, 8.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 4.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    if (swinging) {
      ctx.fillStyle = '#A3E635';
      ctx.beginPath();
      ctx.arc(7, 5, 1.6, 0, Math.PI * 2);
      ctx.arc(10, 8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool.kind === 'egg_pouch') {
    const eg = ctx.createRadialGradient(-1, 2, 1, 0, 3.5, 5);
    eg.addColorStop(0, '#FFFDF2');
    eg.addColorStop(1, '#E8C568');
    ctx.fillStyle = eg;
    ctx.strokeStyle = '#54381A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 3.5, 4.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tool.kind === 'pet_treats') {
    // Ribboned golden pet biscuit
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-4.5, 1.5, 9, 4.8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(0, 3.9, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (swinging) {
    ctx.strokeStyle =
      tool.kind === 'watering_can'
        ? 'rgba(125, 211, 252, 0.88)'
        : tool.kind === 'compost'
          ? 'rgba(163, 230, 53, 0.85)'
          : tool.kind === 'pet_treats'
            ? 'rgba(249, 168, 212, 0.88)'
            : 'rgba(253, 224, 71, 0.88)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -4, 25, -0.7, 1.25);
    ctx.stroke();
  }

  ctx.restore();
}

export interface BarnAnimalMotion {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  walkPhase: number;
  grazing: boolean;
}

export function drawAnimatedBarnAnimal(
  ctx: CanvasRenderingContext2D,
  animalId: AnimalId,
  m: BarnAnimalMotion,
  readyQty: number,
  nowMs: number,
  drawSignFn: (ctx: CanvasRenderingContext2D, x: number, y: number, text: string, highlight?: boolean) => void,
  minuteOfDay = 600,
  bounceAmt = 0
): void {
  const isSleeping = minuteOfDay >= 1230 || minuteOfDay < 330;
  const blink = isSleeping || isEyeBlinking(nowMs, Math.round(m.x * 7));
  const stepA = m.grazing || isSleeping ? 0 : Math.sin(m.walkPhase);
  const stepB = m.grazing || isSleeping ? 0 : Math.sin(m.walkPhase + Math.PI);
  const bob = m.grazing || isSleeping ? 0 : Math.abs(Math.sin(m.walkPhase)) * 2.2;
  const grazeNod = m.grazing && !isSleeping ? Math.max(0, Math.sin(nowMs * 0.0065 + m.x)) * 5 : 0;
  const bounceLift = bounceAmt * 6;
  const scaleX = 1 + bounceAmt * 0.14;
  const scaleY = 1 - bounceAmt * 0.1;

  // Soft dappled shadow beneath animal
  const shadowR = animalId === 'pastel_hen' ? 15 : 22;
  const shGrad = ctx.createRadialGradient(m.x, m.y + 15, 2, m.x, m.y + 15, shadowR);
  shGrad.addColorStop(0, 'rgba(20, 18, 12, 0.30)');
  shGrad.addColorStop(1, 'rgba(20, 18, 12, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(m.x, m.y + 15, shadowR, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(m.x, m.y - bounceLift);
  ctx.scale(m.facing * scaleX, scaleY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (animalId === 'pastel_hen') {
    const wingFlap = m.grazing ? Math.sin(nowMs * 0.004) * 0.08 : Math.sin(nowMs * 0.022) * 0.32;

    // 3-toed golden legs
    ctx.strokeStyle = '#D97B29';
    ctx.lineWidth = 2.2;
    for (const [lx, off] of [
      [-4, stepA],
      [4, stepB],
    ]) {
      ctx.beginPath();
      ctx.moveTo(lx + off * 3, 6);
      ctx.lineTo(lx + off * 3, 13);
      ctx.lineTo(lx + off * 3 + 3, 14);
      ctx.moveTo(lx + off * 3, 13);
      ctx.lineTo(lx + off * 3 - 2, 14);
      ctx.stroke();
    }

    ctx.translate(0, -bob + grazeNod * 0.35);

    // Layered fan tail plumage
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.5;
    for (const [tx, ty, ang, col] of [
      [-14, -8, -1.0, '#E8BA88'],
      [-15, -3, -0.55, '#F5CFA6'],
      [-13, 1, -0.2, '#DFAC78'],
    ] as [number, number, number, string][]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 7, 3.8, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Plump shaded hen body with sunlit top highlight
    const henBodyGrad = ctx.createRadialGradient(-3, -4, 2, 0, 1.5, 15);
    henBodyGrad.addColorStop(0, '#FFFDF7');
    henBodyGrad.addColorStop(0.62, '#FCE5C2');
    henBodyGrad.addColorStop(1, '#DFB17B');
    ctx.fillStyle = henBodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 13.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sculpted neck & nodding head
    ctx.save();
    ctx.translate(8, -5.5 + grazeNod);
    // Scalloped coral comb
    ctx.fillStyle = '#E9645A';
    ctx.beginPath();
    ctx.arc(-2, -8.2, 2.8, 0, Math.PI * 2);
    ctx.arc(1.2, -9, 3.1, 0, Math.PI * 2);
    ctx.arc(4.2, -7.2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const headG = ctx.createRadialGradient(-1, -2, 1, 0, 0, 8);
    headG.addColorStop(0, '#FFFDF6');
    headG.addColorStop(1, '#F5D5AC');
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden beak + wattle
    ctx.fillStyle = '#F49D37';
    ctx.beginPath();
    ctx.moveTo(6.2, -1.2);
    ctx.lineTo(12.2, 1.2);
    ctx.lineTo(6.2, 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E9645A';
    ctx.beginPath();
    ctx.arc(6.5, 4.8, 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(247, 145, 155, 0.6)';
    ctx.beginPath();
    ctx.ellipse(1.5, 2.8, 2.2, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    drawGlossyEye(ctx, 2.8, -1.5, 1.7, blink, '#2B1B10', 1);
    ctx.restore();

    // Layered feathered wing
    ctx.save();
    ctx.translate(-1, 0.5);
    ctx.rotate(wingFlap);
    const wingG = ctx.createLinearGradient(-6, -3, 6, 5);
    wingG.addColorStop(0, '#FCE4C4');
    wingG.addColorStop(1, '#DFAD7A');
    ctx.fillStyle = wingG;
    ctx.beginPath();
    ctx.ellipse(0, 2, 8.2, 5.2, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Feather scallops
    ctx.strokeStyle = 'rgba(130, 84, 46, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-2, 2, 3.5, -0.5, 1.2);
    ctx.arc(2, 2, 3.5, -0.5, 1.2);
    ctx.stroke();
    ctx.restore();
  } else if (animalId === 'woolly_sheep') {
    const bellSwing = Math.sin(nowMs * 0.008 + m.walkPhase) * 0.25;

    // 4 articulated dark-velvet legs
    ctx.fillStyle = '#4B3A2E';
    ctx.strokeStyle = '#2B1D14';
    ctx.lineWidth = 1.6;
    for (const [lx, off] of [
      [-10.5, stepA],
      [-4, stepB],
      [5, stepB],
      [11, stepA],
    ]) {
      ctx.beginPath();
      ctx.roundRect(lx - 2.2 + off * 3.2, 5, 4.4, 10.5, 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.translate(0, -bob);

    // 3D volumetric cloud fleece: stroke outer puffs first, then fill seamless creamy wool!
    const woolGrad = ctx.createRadialGradient(-5, -8, 4, 0, 0, 20);
    woolGrad.addColorStop(0, '#FFFFFF');
    woolGrad.addColorStop(0.58, '#FAF3E7');
    woolGrad.addColorStop(1, '#D8CAB6');
    ctx.strokeStyle = '#6D5C4B';
    ctx.lineWidth = 3.2;

    const puffs: [number, number, number][] = [
      [-11, -1.5, 7.8],
      [-5, -7.8, 8.8],
      [5, -7.2, 8.8],
      [11.5, -1, 7.6],
      [-6.5, 3.5, 8.2],
      [4.5, 3.8, 8.2],
    ];
    for (const [px, py, r] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = woolGrad;
    ctx.beginPath();
    ctx.ellipse(0, -1.5, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [px, py, r] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate inner fleece curl highlights
    ctx.strokeStyle = 'rgba(130, 112, 92, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-4.5, -3.5, 3.5, 0.2, Math.PI * 1.3);
    ctx.arc(4, -2, 3.2, 0.4, Math.PI * 1.4);
    ctx.stroke();

    // Head & Ears
    ctx.save();
    ctx.translate(13.5, -3 + grazeNod * 0.75);
    ctx.fillStyle = '#4B3A2E';
    ctx.strokeStyle = '#2B1D14';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-4.5, -3.2, 5.4, 2.8, -0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const faceG = ctx.createRadialGradient(0, -2, 1, 2, 0, 8);
    faceG.addColorStop(0, '#6B5647');
    faceG.addColorStop(1, '#463529');
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.ellipse(2, 0, 7.4, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy crown tuft
    ctx.fillStyle = '#FAF5EC';
    ctx.strokeStyle = '#6D5C4B';
    ctx.beginPath();
    ctx.arc(-1, -5.8, 4.2, 0, Math.PI * 2);
    ctx.arc(2.8, -5.4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy cheek & gentle eye
    ctx.fillStyle = 'rgba(244, 150, 160, 0.48)';
    ctx.beginPath();
    ctx.ellipse(2, 2.6, 2.2, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    drawGlossyEye(ctx, 4.6, -1.1, 1.7, blink, '#1F1510', 1);
    ctx.restore();

    // Brass collar bell
    ctx.save();
    ctx.translate(11.5, 5.2);
    ctx.rotate(bellSwing);
    const bellG = ctx.createLinearGradient(-3, 0, 3, 5);
    bellG.addColorStop(0, '#F7D065');
    bellG.addColorStop(1, '#C4841B');
    ctx.fillStyle = bellG;
    ctx.strokeStyle = '#6E4C14';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-2.6, 0);
    ctx.lineTo(2.6, 0);
    ctx.lineTo(3.8, 5.2);
    ctx.lineTo(-3.8, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (animalId === 'spotted_cow') {
    const tailWag = Math.sin(nowMs * 0.006 + m.x) * 0.35;

    // 4 articulated sturdy legs with dark hooves
    ctx.strokeStyle = '#4B392B';
    ctx.lineWidth = 1.7;
    for (const [lx, off] of [
      [-12.5, stepA],
      [-5, stepB],
      [6, stepB],
      [12.5, stepA],
    ]) {
      ctx.fillStyle = '#F7EFE4';
      ctx.beginPath();
      ctx.roundRect(lx - 2.6 + off * 3.2, 5, 5.2, 10.5, 1.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4B392B';
      ctx.fillRect(lx - 2.6 + off * 3.2, 12.2, 5.2, 3.2);
    }

    ctx.translate(0, -bob);

    // Swishing tufted tail
    ctx.save();
    ctx.translate(-17.5, -4);
    ctx.rotate(tailWag);
    ctx.strokeStyle = '#4B392B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-5, 6, -3, 12.5);
    ctx.stroke();
    ctx.fillStyle = '#8F6042';
    ctx.beginPath();
    ctx.ellipse(-3, 13.5, 3.4, 2.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Sculpted rounded cow body
    const cowGrad = ctx.createRadialGradient(-4, -6, 3, 0, -1, 22);
    cowGrad.addColorStop(0, '#FFFDF9');
    cowGrad.addColorStop(0.65, '#F5EBDC');
    cowGrad.addColorStop(1, '#DFCEBA');
    ctx.fillStyle = cowGrad;
    ctx.strokeStyle = '#4B392B';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-18.5, -13.5, 37, 23.5, 11.5);
    ctx.fill();
    ctx.stroke();

    // Organic cocoa-brown patches
    ctx.fillStyle = '#8E5E40';
    ctx.beginPath();
    ctx.ellipse(-7, -7, 6.8, 4.4, 0.22, 0, Math.PI * 2);
    ctx.ellipse(5, 1.5, 5.8, 4.2, -0.25, 0, Math.PI * 2);
    ctx.ellipse(-12, 3, 4.2, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Head, drooping ear, golden horns & broad pink muzzle
    ctx.save();
    ctx.translate(15.5, -5.5 + grazeNod * 0.75);
    // Ear
    ctx.fillStyle = '#8E5E40';
    ctx.beginPath();
    ctx.ellipse(-5.5, -2.5, 5.5, 2.6, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Curved golden horns
    ctx.fillStyle = '#F5C95A';
    ctx.strokeStyle = '#6A4C16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3.5, -7);
    ctx.quadraticCurveTo(-5, -13, 0, -11);
    ctx.lineTo(-1, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Face
    ctx.fillStyle = '#FAF2E6';
    ctx.strokeStyle = '#4B392B';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(1.5, 0, 8.2, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cocoa forehead patch
    ctx.fillStyle = '#8E5E40';
    ctx.beginPath();
    ctx.arc(-2.5, -4, 4, 0, Math.PI * 2);
    ctx.fill();

    // Soft blush-pink snout with nostrils
    const snoutG = ctx.createLinearGradient(0, 0, 11, 7);
    snoutG.addColorStop(0, '#FCCFD7');
    snoutG.addColorStop(1, '#EB9AA8');
    ctx.fillStyle = snoutG;
    ctx.beginPath();
    ctx.ellipse(5.5, 3.2, 6.4, 4.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9E4D5D';
    ctx.beginPath();
    ctx.arc(4.2, 2.6, 0.9, 0, Math.PI * 2);
    ctx.arc(7.8, 2.6, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Cowbell with leather strap
    ctx.fillStyle = '#B84D42';
    ctx.fillRect(-5, 6.5, 6, 2.5);
    ctx.fillStyle = '#F0BA3E';
    ctx.beginPath();
    ctx.arc(-2, 9.2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawGlossyEye(ctx, 3.2, -2.2, 1.8, blink, '#2B2018', 1);
    ctx.restore();
  } else {
    // Honey Alpaca
    const scarfFlutter = Math.sin(nowMs * 0.007 + m.walkPhase) * 2.5;

    ctx.fillStyle = '#DDA666';
    ctx.strokeStyle = '#52361D';
    ctx.lineWidth = 1.7;
    for (const [lx, off] of [
      [-10.5, stepA],
      [-4, stepB],
      [5, stepB],
      [10.5, stepA],
    ]) {
      ctx.beginPath();
      ctx.roundRect(lx - 2.2 + off * 3, 5, 4.4, 10.5, 1.8);
      ctx.fill();
      ctx.stroke();
    }

    ctx.translate(0, -bob);

    // Cloud-soft caramel fleece
    const alpGrad = ctx.createRadialGradient(-3, -5, 3, -1, 0, 19);
    alpGrad.addColorStop(0, '#FCE0B2');
    alpGrad.addColorStop(0.65, '#EEC080');
    alpGrad.addColorStop(1, '#D39B56');
    ctx.fillStyle = alpGrad;
    ctx.beginPath();
    ctx.ellipse(-2, -1, 15.5, 10.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy pom-pom tail
    ctx.beginPath();
    ctx.arc(-16.5, -4, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Neck & plush head
    ctx.save();
    ctx.translate(10, -4 + grazeNod * 0.6);
    ctx.fillStyle = alpGrad;
    ctx.beginPath();
    ctx.roundRect(-4.6, -16.5, 9.2, 19.5, 4.6);
    ctx.fill();
    ctx.stroke();

    // Knitted sage & gold striped scarf
    ctx.fillStyle = '#5F9459';
    ctx.strokeStyle = '#33522F';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-5.6, -4.5, 11.2, 5.4, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F3C760';
    ctx.fillRect(-1.5, -4.2, 3, 4.8);
    ctx.fillStyle = '#5F9459';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-11, 6.5 + scarfFlutter);
    ctx.lineTo(-6.5, 8.5 + scarfFlutter);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Upright pointed ears with pink inner
    ctx.fillStyle = '#E6B26E';
    ctx.strokeStyle = '#52361D';
    ctx.lineWidth = 1.6;
    for (const [ex, rot] of [
      [-2.2, -0.2],
      [3.2, 0.2],
    ]) {
      ctx.beginPath();
      ctx.ellipse(ex, -22.5, 2.4, 5.2, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Alpaca head & cream muzzle
    ctx.fillStyle = '#F7D7A5';
    ctx.beginPath();
    ctx.ellipse(2, -15, 7.2, 6.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fluffy fleece bang tuft
    ctx.fillStyle = '#FCE6C2';
    ctx.beginPath();
    ctx.arc(0.5, -20, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Cream muzzle
    ctx.fillStyle = '#FFF6E8';
    ctx.beginPath();
    ctx.ellipse(5.5, -13.5, 3.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(244, 140, 150, 0.5)';
    ctx.beginPath();
    ctx.ellipse(2, -12.5, 2, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    drawGlossyEye(ctx, 4.4, -16, 1.8, blink, '#2B1D12', 1);
    ctx.restore();
  }

  ctx.restore();

  if (readyQty > 0) {
    const cfg = ANIMALS[animalId];
    const labelY = animalId === 'honey_alpaca' ? m.y - 44 : m.y - 32;
    drawSignFn(ctx, m.x, labelY, `${readyQty}x ${cfg.productName.split(' ')[0]}`, true);
  } else if (isSleeping) {
    const mbY = animalId === 'honey_alpaca' ? m.y - 38 : m.y - 26;
    drawVectorEmotionBubble(ctx, m.x + 14, mbY, 'zzz', nowMs, m.x);
  } else {
    // Cozy vector mood bubble (grazing leaf, music note, or happy heart)
    const cycle = (Math.floor(nowMs / 3200) + Math.round(m.x)) % 3;
    if (cycle === 0 || bounceAmt > 0.1) {
      const mbY = animalId === 'honey_alpaca' ? m.y - 40 : m.y - 28;
      const bubbleKind = bounceAmt > 0.1 ? 'heart' : m.grazing ? 'leaf' : 'heart';
      drawVectorEmotionBubble(ctx, m.x + 14, mbY, bubbleKind, nowMs, m.x);
    }
  }
}

export function drawAnimatedWorldPet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  speciesId: string,
  stage: 1 | 2 | 3,
  facing: 1 | -1,
  moving: boolean,
  nowMs: number,
  minuteOfDay = 600,
  bounceAmt = 0
): void {
  const sp = PET_SPECIES[speciesId];
  if (!sp) return;
  const isSleeping = !moving && (minuteOfDay >= 1230 || minuteOfDay < 330);
  const hop = moving
    ? Math.abs(Math.sin(nowMs * 0.013 + x * 0.04)) * 5.2
    : isSleeping
      ? Math.sin(nowMs * 0.002 + x * 0.03) * 0.7
      : Math.abs(Math.sin(nowMs * 0.004 + x * 0.03)) * 1.8;
  const bounceLift = bounceAmt * 7;
  const scaleX = 1 + bounceAmt * 0.16;
  const scaleY = 1 - bounceAmt * 0.1;
  const wingFlap = Math.sin(nowMs * 0.02 + x * 0.02) * 0.48;
  const earTwitch = Math.sin(nowMs * 0.0075 + y * 0.02) * 0.14;
  const tailWag = Math.sin(nowMs * 0.015) * 0.42;
  const blink = isSleeping || isEyeBlinking(nowMs, Math.round(x * 13));

  // Soft ground shadow
  const shGrad = ctx.createRadialGradient(x, y + 12, 1, x, y + 12, 14);
  shGrad.addColorStop(0, 'rgba(20, 16, 10, 0.28)');
  shGrad.addColorStop(1, 'rgba(20, 16, 10, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 13.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y - hop - bounceLift);
  ctx.scale(facing * scaleX, scaleY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Stage 3 Radiant Aura + Angel Wings + Halo
  if (stage === 3) {
    const auraG = ctx.createRadialGradient(0, 0, 6, 0, 0, 22);
    auraG.addColorStop(0, sp.palette.aura);
    auraG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = auraG;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.fillStyle = '#FFF9E0';
    ctx.strokeStyle = '#C99626';
    ctx.lineWidth = 1.5;
    ctx.save();
    ctx.translate(-9, -2);
    ctx.rotate(-wingFlap);
    ctx.beginPath();
    ctx.ellipse(-6, 0, 8, 4.2, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(0, -19.5, 9.5, 2.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Animated Motif Tail (behind body)
  const motif = sp.motif;
  if (motif === 'fox' || motif === 'mooncat' || motif === 'dragon' || motif === 'phoenix') {
    ctx.save();
    ctx.translate(-10, 2);
    ctx.rotate(tailWag);
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.6;
    if (motif === 'fox') {
      const tailG = ctx.createLinearGradient(-12, -4, 0, 2);
      tailG.addColorStop(0, '#FFF6E8');
      tailG.addColorStop(0.45, sp.palette.body);
      tailG.addColorStop(1, sp.palette.accent);
      ctx.fillStyle = tailG;
      ctx.beginPath();
      ctx.ellipse(-6.5, -2, 8.8, 4.8, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (stage >= 2) {
        ctx.beginPath();
        ctx.ellipse(-5, -6.5, 7, 3.6, -0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (motif === 'mooncat') {
      ctx.strokeStyle = sp.palette.body;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.bezierCurveTo(-10, 1, -13, -10, -7, -12);
      ctx.stroke();
      ctx.strokeStyle = INK_WARM;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(-7, -12, 2.2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (motif === 'phoenix') {
      for (const [ang, col] of [
        [-0.35, '#DE6E4B'],
        [-0.7, '#F7C95C'],
      ] as [number, string][]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(-7, -2, 8.5, 3, ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = sp.palette.body;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.quadraticCurveTo(-12, 0, -14, -6);
      ctx.quadraticCurveTo(-8, 4, 0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  } else if (motif === 'piglet') {
    ctx.save();
    ctx.translate(-11, 1);
    ctx.strokeStyle = '#C96A7A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-2, -1, 3, 0.2, Math.PI * 1.7);
    ctx.stroke();
    ctx.restore();
  } else if (motif === 'bunny' || motif === 'lamb' || motif === 'deer') {
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-11, 2, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Wings (Dragon, Phoenix, Bee, Owl, Duckling)
  if (
    motif === 'dragon' ||
    motif === 'phoenix' ||
    motif === 'bee' ||
    motif === 'owl' ||
    motif === 'duckling'
  ) {
    ctx.save();
    ctx.translate(-2, -2);
    ctx.rotate(motif === 'bee' ? Math.sin(nowMs * 0.05) * 0.4 : wingFlap);
    ctx.fillStyle = motif === 'bee' ? 'rgba(240, 250, 255, 0.88)' : sp.palette.accent;
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-6.5, -4, 7.5, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Stepping paws/feet
  const pawSwing = moving ? Math.sin(nowMs * 0.02 + x) * 3.2 : 0;
  ctx.fillStyle =
    motif === 'chick' || motif === 'duckling' ? '#F29A38' : sp.palette.accent;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(-5 + pawSwing, 10.2, 3.2, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(5 - pawSwing, 10.2, 3.2, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Main Sculpted Pet Body with Radial Depth Shading
  const bodyGrad = ctx.createRadialGradient(-3.5, -4.5, 2, 0, 0, 14);
  bodyGrad.addColorStop(0, '#FFFFFF');
  bodyGrad.addColorStop(0.28, sp.palette.body);
  bodyGrad.addColorStop(1, sp.palette.body);
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.9;

  if (motif === 'hedgehog') {
    // Spiky berry-studded back mantle behind round face
    ctx.fillStyle = '#7D543D';
    for (let a = -2.6; a <= -0.5; a += 0.42) {
      const sx = Math.cos(a) * 14.5;
      const sy = Math.sin(a) * 13.5 - 1;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Glossy red berries tucked in spines
    ctx.fillStyle = '#E6536C';
    ctx.beginPath();
    ctx.arc(-7, -9, 2.5, 0, Math.PI * 2);
    ctx.arc(2, -12, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body silhouette
  ctx.fillStyle = bodyGrad;
  if (motif === 'lamb') {
    const lambPuffs: [number, number, number][] = [
      [-8, -4, 6.2],
      [0, -8, 6.6],
      [8, -4, 6.2],
      [-7, 4, 6.2],
      [7, 4, 6.2],
    ];
    ctx.lineWidth = 3.2;
    for (const [px, py, r] of lambPuffs) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const [px, py, r] of lambPuffs) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 11.8, 10.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Motif-specific Body Markings (Stripes, Belly Patch, Spots)
  if (motif === 'bee') {
    ctx.fillStyle = '#4B3424';
    ctx.beginPath();
    ctx.roundRect(-10.5, -2.5, 21, 3.2, 1.5);
    ctx.roundRect(-8.5, 3, 17, 2.8, 1.4);
    ctx.fill();
  } else if (motif === 'calf') {
    ctx.fillStyle = '#6CA27C';
    ctx.beginPath();
    ctx.ellipse(-6, -4, 4, 3, 0.4, 0, Math.PI * 2);
    ctx.ellipse(6, 4, 3.5, 2.6, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'dragon' || motif === 'fox' || motif === 'owl') {
    ctx.fillStyle = 'rgba(255, 250, 238, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 6.5, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Headgear / Ears / Antlers / Sprout / Horns
  ctx.strokeStyle = INK_WARM;
  ctx.lineWidth = 1.6;
  if (motif === 'bunny') {
    ctx.save();
    ctx.rotate(earTwitch);
    for (const [ex, rot] of [
      [-4.2, -0.22],
      [4.2, 0.22],
    ]) {
      ctx.fillStyle = sp.palette.body;
      ctx.beginPath();
      ctx.ellipse(ex, -13.5, 3.2, 7.2, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = sp.palette.accent;
      ctx.beginPath();
      ctx.ellipse(ex, -13.5, 1.5, 4.6, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (motif === 'fox' || motif === 'mooncat') {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = sp.palette.body;
      ctx.beginPath();
      ctx.moveTo(dir * 8.5, -6.5);
      ctx.lineTo(dir * 6.5, -16.5);
      ctx.lineTo(dir * 1.5, -9.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = sp.palette.accent;
      ctx.beginPath();
      ctx.moveTo(dir * 7, -8);
      ctx.lineTo(dir * 6, -13.5);
      ctx.lineTo(dir * 3, -9.5);
      ctx.closePath();
      ctx.fill();
    }
    if (motif === 'mooncat') {
      // Golden crescent moon on forehead
      ctx.fillStyle = '#8E6CB8';
      ctx.beginPath();
      ctx.arc(0, -5.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (motif === 'piglet') {
    ctx.fillStyle = sp.palette.accent;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * 7.5, -7.5, 3.8, 2.5, dir * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (motif === 'chick') {
    ctx.strokeStyle = '#538641';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -16);
    ctx.stroke();
    ctx.fillStyle = sp.palette.accent;
    ctx.beginPath();
    ctx.ellipse(-3.5, -16, 3.8, 2.1, -0.4, 0, Math.PI * 2);
    ctx.ellipse(3.5, -16, 3.8, 2.1, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'bee') {
    ctx.strokeStyle = '#4B3424';
    ctx.lineWidth = 1.6;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 3, -9.5);
      ctx.quadraticCurveTo(dir * 5, -15, dir * 7.5, -14.5);
      ctx.stroke();
      ctx.fillStyle = '#F6CE62';
      ctx.beginPath();
      ctx.arc(dir * 7.5, -14.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (motif === 'dragon' || motif === 'deer' || motif === 'calf') {
    ctx.fillStyle = motif === 'deer' ? '#9C734B' : '#F6DA92';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 6, -8.5);
      ctx.lineTo(dir * 8.5, -17.5);
      ctx.lineTo(dir * 2.5, -10.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (motif === 'deer' && stage >= 2) {
      ctx.fillStyle = '#8CC4A8';
      ctx.beginPath();
      ctx.arc(-8.5, -17.5, 2.2, 0, Math.PI * 2);
      ctx.arc(8.5, -17.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (motif === 'owl') {
    ctx.fillStyle = sp.palette.accent;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 8, -7);
      ctx.lineTo(dir * 10, -14);
      ctx.lineTo(dir * 3, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (motif === 'phoenix') {
    ctx.fillStyle = '#DE6E4B';
    ctx.beginPath();
    ctx.ellipse(0, -13, 3, 5.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Stage 2+ collar ribbon & jewel
  if (stage >= 2) {
    ctx.strokeStyle = sp.palette.accent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 2.5, 10, 0.35, Math.PI - 0.35);
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 11.2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheeks + Glossy Eyes + Motif Snout/Beak
  ctx.fillStyle = sp.palette.cheek;
  ctx.beginPath();
  ctx.ellipse(-6, 2.2, 2.4, 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(6, 2.2, 2.4, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  drawGlossyEye(ctx, -3.6, -1.2, 1.95, blink);
  drawGlossyEye(ctx, 3.6, -1.2, 1.95, blink);

  if (motif === 'chick' || motif === 'duckling' || motif === 'phoenix' || motif === 'owl') {
    ctx.fillStyle = '#F39B38';
    ctx.beginPath();
    ctx.ellipse(0, 2.5, motif === 'duckling' ? 4.2 : 2.6, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else if (motif === 'piglet') {
    ctx.fillStyle = '#E88494';
    ctx.strokeStyle = INK_WARM;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 2.4, 4.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6E2B37';
    ctx.beginPath();
    ctx.arc(-1.4, 2.4, 0.8, 0, Math.PI * 2);
    ctx.arc(1.4, 2.4, 0.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'calf' || motif === 'lamb') {
    ctx.fillStyle = motif === 'calf' ? '#F6B7C2' : '#574538';
    ctx.beginPath();
    ctx.ellipse(0, 2.8, 4.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-1.4, 2.6, 1.5, 0.1, Math.PI);
    ctx.arc(1.4, 2.6, 1.5, 0, Math.PI - 0.1);
    ctx.stroke();
  }

  ctx.restore();

  // Pet emotion bubble (Zzz at night, Heart when petted, or periodic Music/Sparkle)
  if (bounceAmt > 0.08) {
    drawVectorEmotionBubble(ctx, x + 12, y - 24 - bounceLift, 'heart', nowMs, x);
  } else if (isSleeping) {
    drawVectorEmotionBubble(ctx, x + 11, y - 22, 'zzz', nowMs, x);
  } else {
    const cycle = (Math.floor(nowMs / 4600) + Math.round(x)) % 4;
    if (cycle === 0) {
      drawVectorEmotionBubble(ctx, x + 12, y - 24, stage === 3 ? 'sparkle' : 'music', nowMs, x);
    }
  }
}

export interface NpcMotionState {
  x: number;
  y: number;
  dir: 'up' | 'down' | 'left' | 'right';
  walkPhase: number;
  isMoving: boolean;
  targetX: number;
  targetY: number;
  pauseUntil: number;
}

export function drawAnimatedNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcConfig,
  m: NpcMotionState,
  talkedToday: boolean,
  giftedToday: boolean,
  hearts: number,
  nowMs: number,
  drawSignFn: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    highlight?: boolean
  ) => void,
  season: SeasonId = 'spring',
  minuteOfDay = 600,
  enableShadows = true
): void {
  const stride = m.isMoving ? Math.sin(m.walkPhase) : 0;
  const liftL = m.isMoving ? Math.max(0, Math.cos(m.walkPhase)) * 3.2 : 0;
  const liftR = m.isMoving ? Math.max(0, -Math.cos(m.walkPhase)) * 3.2 : 0;
  const walkBob = m.isMoving ? Math.abs(Math.sin(m.walkPhase)) * 2.5 : 0;
  const breathe = Math.sin(nowMs * 0.0033 + m.x * 0.05) * 0.75;
  const blink = isEyeBlinking(nowMs, Math.round(m.x * 9));
  const idleWave = !m.isMoving ? Math.sin(nowMs * 0.004 + m.x * 0.03) : 0;

  // Soft ground shadow + subtle sun direction
  if (enableShadows) {
    const sunShift = Math.max(-4, Math.min(8, ((minuteOfDay - 720) / 360) * 5 + 3));
    ctx.fillStyle = 'rgba(20, 16, 10, 0.14)';
    ctx.beginPath();
    ctx.ellipse(m.x + sunShift, m.y + 17, 15, 6, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  const shGrad = ctx.createRadialGradient(m.x, m.y + 16, 2, m.x, m.y + 16, 15);
  shGrad.addColorStop(0, 'rgba(20, 16, 10, 0.32)');
  shGrad.addColorStop(1, 'rgba(20, 16, 10, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(m.x, m.y + 16, 15, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const isSide = m.dir === 'left' || m.dir === 'right';
  const facingSign = m.dir === 'left' ? -1 : 1;
  const { palette } = npc;

  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Boots & Trousers
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = INK_DARK;
  if (isSide) {
    for (const [offset, lift] of [
      [-stride * 4.4, liftL],
      [stride * 4.8, liftR],
    ]) {
      ctx.save();
      ctx.translate(offset, 5.5 - lift);
      ctx.fillStyle = '#4A3F35';
      ctx.beginPath();
      ctx.roundRect(-3.2, 0, 6.4, 6.8, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6A4024';
      ctx.beginPath();
      ctx.roundRect(facingSign > 0 ? -3.2 : -5.2, 5, 8.8, 4.8, 2.2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    for (const [lx, lift] of [
      [-4.6, liftL],
      [4.6, liftR],
    ]) {
      ctx.fillStyle = '#4A3F35';
      ctx.beginPath();
      ctx.roundRect(lx - 3.3, 5.5 - walkBob * 0.3 - lift, 6.6, 6, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6A4024';
      ctx.beginPath();
      ctx.roundRect(lx - 3.8, 9.6 - walkBob * 0.3 - lift, 7.6, 5.6, 2.5);
      ctx.fill();
      ctx.stroke();
    }
  }

  const by = -walkBob - breathe;

  // 2. Arms + Personality-matched Idle Animations/Props
  if (!isSide) {
    const leftRot = !m.isMoving && npc.id === 'barnaby' ? -0.95 + idleWave * 0.28 : -stride * 0.4;
    const rightRot = !m.isMoving
      ? npc.id === 'bo_chef'
        ? -0.45 + Math.sin(nowMs * 0.008) * 0.3
        : npc.id === 'iris'
          ? -0.4 + idleWave * 0.22
          : -0.25 + idleWave * 0.14
      : stride * 0.4;
    for (const [ax, rot, isRightArm] of [
      [-11, leftRot, false],
      [11, rightRot, true],
    ] as [number, number, boolean][]) {
      ctx.save();
      ctx.translate(ax, by - 5.5);
      ctx.rotate(rot);
      ctx.fillStyle = palette.outfitPrimary;
      ctx.beginPath();
      ctx.roundRect(-2.8, 0, 5.6, 10, 2.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.skin;
      ctx.beginPath();
      ctx.arc(0, 10.6, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Held idle prop on right arm
      if (isRightArm && !m.isMoving) {
        ctx.translate(0, 11);
        if (npc.id === 'iris') {
          // Wildflower sprig
          ctx.strokeStyle = '#4D8B43';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(2, -7);
          ctx.stroke();
          ctx.fillStyle = '#F472B6';
          ctx.beginPath();
          ctx.arc(2.5, -8, 2.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (npc.id === 'bo_chef') {
          // Wooden stirring ladle
          ctx.strokeStyle = '#7D4E24';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(3, -8);
          ctx.stroke();
          ctx.fillStyle = '#B97C44';
          ctx.beginPath();
          ctx.arc(3.5, -9, 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (npc.id === 'lyra') {
          // Starlight notebook & quill
          ctx.fillStyle = '#3B4D7A';
          ctx.fillRect(-3, -3, 6, 5);
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(0, -1, 1.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (npc.id === 'kael_miner') {
          // Brass ore lantern
          ctx.fillStyle = '#FDE047';
          ctx.strokeStyle = '#4A3110';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(-2.5, 0, 5, 6, 1.5);
          ctx.fill();
          ctx.stroke();
        } else if (npc.id === 'finn') {
          // Gleaming gold coin
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(0, -2 + Math.abs(Math.sin(nowMs * 0.006)) * -4, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  } else {
    ctx.save();
    ctx.translate(facingSign * 1.5, by - 5.5);
    ctx.rotate(m.isMoving ? stride * 0.48 : idleWave * 0.16);
    ctx.fillStyle = palette.outfitPrimary;
    ctx.beginPath();
    ctx.roundRect(-2.8, 0, 5.6, 10.5, 2.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.skin;
    ctx.beginPath();
    ctx.arc(0, 11, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 3. Tunic / Coat / Apron Torso
  ctx.fillStyle = palette.outfitPrimary;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.roundRect(isSide ? -8.2 : -10.2, by - 8, isSide ? 16.4 : 20.4, 16.2, 5.2);
  ctx.fill();
  ctx.stroke();

  // Accent scarf / vest / apron
  ctx.fillStyle = palette.outfitAccent;
  if (!isSide && m.dir !== 'up') {
    ctx.beginPath();
    ctx.roundRect(-6.2, by - 2.5, 12.4, 9.8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(0, by - 5.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(isSide ? -7.5 : -9, by - 6.5, isSide ? 15 : 18, 3.6);
  }

  if (season === 'winter') {
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-7.8, by - 8.5, 15.6, 3.6, 1.8);
    ctx.fill();
    ctx.stroke();
  }

  // 4. Head + Hair + Face
  ctx.save();
  ctx.translate(0, by - 16.2);

  ctx.fillStyle = palette.skin;
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.arc(0, 0, 10.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.hair;
  if (m.dir === 'up') {
    ctx.beginPath();
    ctx.arc(0, 0, 10.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(isSide ? -facingSign * 3.1 : 0, -2, 10.4, Math.PI * 0.88, Math.PI * 2.12);
    ctx.fill();
    // Long hair framing for Iris / Lyra / Willow
    if (palette.accessory === 'flower_hat' || palette.accessory === 'astro_beret' || palette.accessory === 'forest_hood') {
      ctx.beginPath();
      ctx.roundRect(isSide ? -facingSign * 6 : -10, -2, isSide ? 6 : 3.5, 11, 2);
      if (!isSide) ctx.roundRect(6.5, -2, 3.5, 11, 2);
      ctx.fill();
    }

    if (isSide) {
      const ex = facingSign * 5;
      ctx.fillStyle = 'rgba(244, 134, 144, 0.52)';
      ctx.beginPath();
      ctx.ellipse(ex - facingSign * 1.5, 3.1, 2.3, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGlossyEye(ctx, ex, 0, 1.8, blink, '#2B1B10', facingSign);
    } else {
      ctx.fillStyle = 'rgba(244, 134, 144, 0.52)';
      ctx.beginPath();
      ctx.ellipse(-6, 3.1, 2.3, 1.4, 0, 0, Math.PI * 2);
      ctx.ellipse(6, 3.1, 2.3, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGlossyEye(ctx, -3.8, 0, 1.8, blink);
      drawGlossyEye(ctx, 3.8, 0, 1.8, blink);
      ctx.strokeStyle = '#733E26';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 3, 2.2, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  }

  // 5. Distinct NPC Headgear / Accessory
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.6;
  if (palette.accessory === 'farmer_cap') {
    ctx.fillStyle = palette.hatColor;
    ctx.beginPath();
    ctx.ellipse(0, -7.5, 11.5, 4.8, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(isSide ? facingSign * 4 : 0, -6.8, 12.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (palette.accessory === 'flower_hat') {
    ctx.fillStyle = palette.hatColor;
    ctx.beginPath();
    ctx.ellipse(0, -7.8, 15, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-8.5, -14.8, 17, 7.6, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(6.5, -10.5, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(6.5, -10.5, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (palette.accessory === 'astro_beret') {
    ctx.fillStyle = palette.hatColor;
    ctx.beginPath();
    ctx.ellipse(-1.5, -9.5, 11.5, 5.2, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(4.5, -11, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (palette.accessory === 'merchant_feather') {
    ctx.fillStyle = palette.hatColor;
    ctx.beginPath();
    ctx.roundRect(-9, -15, 18, 8.2, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -7.5, 13.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.ellipse(7.5, -16, 2.2, 6.2, 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (palette.accessory === 'chef_toque') {
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.roundRect(-9, -10.5, 18, 4, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-8.5, -18, 17, 9, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-4.5, -18.5, 5, 0, Math.PI * 2);
    ctx.arc(0, -20.5, 5.5, 0, Math.PI * 2);
    ctx.arc(4.5, -18.5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (palette.accessory === 'miner_helmet') {
    ctx.fillStyle = palette.hatColor;
    ctx.beginPath();
    ctx.arc(0, -6.5, 11, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(isSide ? facingSign * 3 : 0, -6.5, 12.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(isSide ? facingSign * 8 : 0, -10.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // forest_hood
    ctx.fillStyle = palette.hatColor;
    ctx.beginPath();
    ctx.arc(0, -2.5, 11.8, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(10, -14);
    ctx.lineTo(0, -17.5);
    ctx.lineTo(-10, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();

  // Floating Speech / Vector Heart Status Bubble
  const bubbleBob = Math.sin(nowMs * 0.005 + m.x * 0.02) * 2.2;
  if (!talkedToday) {
    ctx.save();
    ctx.translate(m.x + 12, m.y - 42 + bubbleBob);
    ctx.fillStyle = '#FFFDF4';
    ctx.strokeStyle = '#5B3A1D';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-10, -9, 20, 15, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('...', 0, 1);
    ctx.restore();
  } else if (!giftedToday) {
    drawVectorEmotionBubble(ctx, m.x + 12, m.y - 42, 'heart', nowMs, m.x);
  }

  const label = hearts > 0 ? `${npc.name} ♥${hearts}` : npc.name;
  drawSignFn(ctx, m.x, m.y - 44, label, !talkedToday);
}

export function drawPlacedStructure(
  ctx: CanvasRenderingContext2D,
  s: PlacedStructure,
  neighborMask: number,
  season: SeasonId,
  nowMs: number,
  previewAlpha = 1
): void {
  const x = s.col * TILE_SIZE;
  const y = s.row * TILE_SIZE;
  const cx = x + TILE_SIZE / 2;
  const cy = y + TILE_SIZE / 2;

  ctx.save();
  ctx.globalAlpha = previewAlpha;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const hasN = (neighborMask & 1) !== 0;
  const hasE = (neighborMask & 2) !== 0;
  const hasS = (neighborMask & 4) !== 0;
  const hasW = (neighborMask & 8) !== 0;

  if (s.itemId === 'stone_path') {
    const rTL = !hasN && !hasW ? 10 : 3;
    const rTR = !hasN && !hasE ? 10 : 3;
    const rBR = !hasS && !hasE ? 10 : 3;
    const rBL = !hasS && !hasW ? 10 : 3;
    ctx.fillStyle = '#B7A282';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4, [rTL, rTR, rBR, rBL]);
    ctx.fill();

    const stones: [number, number, number, number, string][] = [
      [14, 14, 9, 6.5, '#EBE0CA'],
      [32, 16, 8.5, 6, '#DFCFAF'],
      [16, 33, 9.5, 6.5, '#E4D6B8'],
      [34, 34, 8, 5.8, '#EFE5D1'],
    ];
    for (const [sx, sy, rx, ry, col] of stones) {
      ctx.fillStyle = 'rgba(72, 54, 36, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x + sx + 1, y + sy + 1.8, rx, ry, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.strokeStyle = '#7A6750';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(x + sx, y + sy, rx, ry, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (s.itemId === 'wood_fence') {
    drawSoftEllipticalShadow(ctx, cx, cy + 14, 14, 6, 0.24);
    ctx.fillStyle = '#A46F3D';
    ctx.strokeStyle = '#4B2D12';
    ctx.lineWidth = 1.8;

    // Horizontal rails connecting E / W
    if (hasW) {
      ctx.fillRect(x, cy - 6, TILE_SIZE / 2, 5);
      ctx.strokeRect(x, cy - 6, TILE_SIZE / 2, 5);
      ctx.fillRect(x, cy + 3, TILE_SIZE / 2, 5);
      ctx.strokeRect(x, cy + 3, TILE_SIZE / 2, 5);
    }
    if (hasE) {
      ctx.fillRect(cx, cy - 6, TILE_SIZE / 2, 5);
      ctx.strokeRect(cx, cy - 6, TILE_SIZE / 2, 5);
      ctx.fillRect(cx, cy + 3, TILE_SIZE / 2, 5);
      ctx.strokeRect(cx, cy + 3, TILE_SIZE / 2, 5);
    }
    // Vertical rails connecting N / S
    if (hasN) {
      ctx.fillRect(cx - 3.5, y, 7, TILE_SIZE / 2);
      ctx.strokeRect(cx - 3.5, y, 7, TILE_SIZE / 2);
    }
    if (hasS) {
      ctx.fillRect(cx - 3.5, cy, 7, TILE_SIZE / 2);
      ctx.strokeRect(cx - 3.5, cy, 7, TILE_SIZE / 2);
    }

    // Center Fence Post
    const postG = ctx.createLinearGradient(cx - 6, cy - 16, cx + 6, cy + 14);
    postG.addColorStop(0, '#C78E54');
    postG.addColorStop(1, '#7D4D24');
    ctx.fillStyle = postG;
    ctx.beginPath();
    ctx.roundRect(cx - 6, cy - 15, 12, 28, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DFAA6E';
    ctx.beginPath();
    ctx.roundRect(cx - 7, cy - 16, 14, 5, 2);
    ctx.fill();
    ctx.stroke();
    if (season === 'winter') {
      ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 15.5, 6.5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (s.itemId === 'glow_lantern') {
    drawSoftEllipticalShadow(ctx, cx, cy + 16, 12, 5.5, 0.28);
    ctx.strokeStyle = '#3B2818';
    ctx.lineWidth = 2;
    // Cedar post
    ctx.fillStyle = '#6E4523';
    ctx.beginPath();
    ctx.roundRect(cx - 3.5, cy - 12, 7, 29, 2);
    ctx.fill();
    ctx.stroke();
    // Cross arm
    ctx.fillStyle = '#533318';
    ctx.beginPath();
    ctx.roundRect(cx - 4, cy - 16, 16, 4.5, 2);
    ctx.fill();
    ctx.stroke();
    // Hanging warm amber lantern
    const swing = Math.sin(nowMs * 0.003 + s.col) * 1.2;
    const lx = cx + 9 + swing;
    const ly = cy - 6;
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 15);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    glow.addColorStop(0.6, 'rgba(251, 191, 36, 0.4)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#4B3218';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(lx - 4.5, ly - 5.5, 9, 11, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4B3218';
    ctx.fillRect(lx - 5.5, ly - 6.5, 11, 2.5);
    ctx.restore();
    return;
  }

  if (s.itemId === 'flower_planter') {
    drawSoftEllipticalShadow(ctx, cx, cy + 14, 18, 7, 0.26);
    // Wooden planter box
    ctx.fillStyle = '#9C6638';
    ctx.strokeStyle = '#4B2D12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(cx - 16, cy, 32, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5A3A1E';
    ctx.fillRect(cx - 13, cy + 2, 26, 4);

    // Foliage base
    ctx.fillStyle = season === 'winter' ? '#4B7B68' : '#4E8F43';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 2, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const petalCol =
      season === 'spring'
        ? '#F472B6'
        : season === 'summer'
          ? '#FACC15'
          : season === 'autumn'
            ? '#EA580C'
            : '#E0F2FE';
    const centerCol = season === 'winter' ? '#38BDF8' : '#FEF08A';
    for (const [fx, fy] of [
      [cx - 8, cy - 5],
      [cx, cy - 8],
      [cx + 8, cy - 5],
    ]) {
      ctx.fillStyle = petalCol;
      ctx.beginPath();
      ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = centerCol;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (s.itemId === 'sprinkler_basic') {
    drawSoftEllipticalShadow(ctx, cx, cy + 12, 13, 5.5, 0.28);
    // Stone base
    ctx.fillStyle = '#78716C';
    ctx.strokeStyle = '#3B342E';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Copper body & rotating head
    const bodyG = ctx.createLinearGradient(cx - 5, cy - 8, cx + 5, cy + 8);
    bodyG.addColorStop(0, '#F59E0B');
    bodyG.addColorStop(1, '#B45309');
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.roundRect(cx - 4.5, cy - 6, 9, 14, 3);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy - 6);
    ctx.rotate(nowMs * 0.0028);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();
    // Tiny water mist droplets
    ctx.fillStyle = 'rgba(125, 211, 252, 0.8)';
    ctx.beginPath();
    ctx.arc(12, 0, 1.7, 0, Math.PI * 2);
    ctx.arc(-12, 0, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (s.itemId === 'cheese_press') {
    const chug = Math.abs(Math.sin(nowMs * 0.004 + s.col)) * 2.2;
    drawSoftEllipticalShadow(ctx, cx, cy + 15, 16, 6.5, 0.28);
    ctx.fillStyle = '#8F5A2E';
    ctx.strokeStyle = '#4B2D12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(cx - 12, cy - 8 + chug * 0.3, 24, 23 - chug * 0.3, 4);
    ctx.fill();
    ctx.stroke();
    // Brass hoop & handle
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(cx - 12, cy + 2, 24, 3.5);
    ctx.strokeStyle = '#52341A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx, cy - 16 + chug);
    ctx.moveTo(cx - 7, cy - 16 + chug);
    ctx.lineTo(cx + 7, cy - 16 + chug);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // pet_statue
  drawSoftEllipticalShadow(ctx, cx, cy + 16, 17, 7, 0.3);
  ctx.fillStyle = '#D6D3CD';
  ctx.strokeStyle = '#4A433D';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(cx - 14, cy + 4, 28, 13, 3);
  ctx.fill();
  ctx.stroke();

  const statG = ctx.createLinearGradient(cx - 9, cy - 22, cx + 9, cy + 6);
  statG.addColorStop(0, '#FEF08A');
  statG.addColorStop(0.5, '#F59E0B');
  statG.addColorStop(1, '#B45309');
  ctx.fillStyle = statG;
  ctx.strokeStyle = '#78350F';
  ctx.beginPath();
  ctx.ellipse(cx - 4, cy - 17, 2.8, 6.5, -0.2, 0, Math.PI * 2);
  ctx.ellipse(cx + 4, cy - 17, 2.8, 6.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy - 5, 9.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const gleam = 0.55 + 0.45 * Math.sin(nowMs * 0.006);
  ctx.fillStyle = `rgba(186, 230, 253, ${gleam})`;
  ctx.beginPath();
  ctx.arc(cx, cy - 24, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawMineEntranceBuilding(
  ctx: CanvasRenderingContext2D,
  nowMs: number,
  deepestFloor: number,
  drawSignFn: (ctx: CanvasRenderingContext2D, x: number, y: number, text: string, highlight?: boolean) => void,
  season: SeasonId = 'spring',
  minuteOfDay = 600,
  enableShadows = true
): void {
  const mx = 39 * TILE_SIZE;
  const my = 6 * TILE_SIZE;
  const w = 4 * TILE_SIZE;
  const h = 3 * TILE_SIZE;

  drawDiagonalCastShadow(ctx, mx + 10, my + h - 8, w - 20, 26, minuteOfDay, enableShadows);
  drawSoftEllipticalShadow(ctx, mx + w / 2, my + h - 8, 86, 24, 0.3);

  // Granite Cliff Mound
  const cliffG = ctx.createLinearGradient(mx, my, mx, my + h);
  cliffG.addColorStop(0, '#8D847B');
  cliffG.addColorStop(0.6, '#6E665E');
  cliffG.addColorStop(1, '#524B45');
  ctx.fillStyle = cliffG;
  ctx.strokeStyle = '#36302B';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(mx + 6, my + h - 12);
  ctx.quadraticCurveTo(mx + 14, my + 12, mx + w / 2, my + 4);
  ctx.quadraticCurveTo(mx + w - 14, my + 12, mx + w - 6, my + h - 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (season === 'winter') {
    ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
    ctx.beginPath();
    ctx.ellipse(mx + w / 2, my + 14, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark Cavern Archway
  ctx.fillStyle = '#1E1A22';
  ctx.beginPath();
  ctx.arc(mx + w / 2, my + h - 14, 42, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Timber Support Frame
  ctx.fillStyle = '#7D4E24';
  ctx.strokeStyle = '#40240E';
  ctx.lineWidth = 2.2;
  ctx.fillRect(mx + w / 2 - 46, my + h - 58, 12, 46);
  ctx.strokeRect(mx + w / 2 - 46, my + h - 58, 12, 46);
  ctx.fillRect(mx + w / 2 + 34, my + h - 58, 12, 46);
  ctx.strokeRect(mx + w / 2 + 34, my + h - 58, 12, 46);
  ctx.fillRect(mx + w / 2 - 52, my + h - 66, 104, 12);
  ctx.strokeRect(mx + w / 2 - 52, my + h - 66, 104, 12);

  // Glowing Cyan Crystal Clusters on Rock Face
  const pulse = 0.7 + 0.3 * Math.sin(nowMs * 0.005);
  ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
  for (const [cxOff, cyOff] of [
    [32, 54],
    [152, 48],
    [142, 74],
  ]) {
    ctx.beginPath();
    ctx.moveTo(mx + cxOff, my + cyOff);
    ctx.lineTo(mx + cxOff + 6, my + cyOff - 14);
    ctx.lineTo(mx + cxOff + 12, my + cyOff);
    ctx.closePath();
    ctx.fill();
  }

  // Minecart with Gold Ore on Tracks
  ctx.fillStyle = '#57534E';
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(mx + w / 2 - 22, my + h - 34, 44, 22, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(mx + w / 2 - 6, my + h - 35, 5, 0, Math.PI * 2);
  ctx.arc(mx + w / 2 + 6, my + h - 35, 5, 0, Math.PI * 2);
  ctx.fill();

  drawSignFn(ctx, mx + w / 2, my + h + 8, `Hang Mỏ Pha Lê (T.${deepestFloor})`, false);
}

export function drawCraftingBenchBuilding(
  ctx: CanvasRenderingContext2D,
  nowMs: number,
  drawSignFn: (ctx: CanvasRenderingContext2D, x: number, y: number, text: string, highlight?: boolean) => void,
  season: SeasonId = 'spring',
  minuteOfDay = 600,
  enableShadows = true
): void {
  const bx = 26 * TILE_SIZE;
  const by = 7 * TILE_SIZE;
  const w = 2 * TILE_SIZE;
  const h = 2 * TILE_SIZE;

  drawDiagonalCastShadow(ctx, bx + 8, by + h - 8, w - 16, 18, minuteOfDay, enableShadows);
  drawSoftEllipticalShadow(ctx, bx + w / 2, by + h - 6, 44, 15, 0.28);

  // Wooden Gazebo Canopy Posts & Roof
  ctx.fillStyle = '#7B4C24';
  ctx.strokeStyle = '#40240E';
  ctx.lineWidth = 2;
  ctx.fillRect(bx + 12, by + 26, 8, 52);
  ctx.strokeRect(bx + 12, by + 26, 8, 52);
  ctx.fillRect(bx + w - 20, by + 26, 8, 52);
  ctx.strokeRect(bx + w - 20, by + 26, 8, 52);

  // Workbench Table Top with Blueprint & Hammer
  ctx.fillStyle = '#C98E51';
  ctx.beginPath();
  ctx.roundRect(bx + 8, by + 50, w - 16, 24, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(bx + 18, by + 54, 24, 14);
  ctx.strokeStyle = '#0369A1';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 18, by + 54, 24, 14);

  // Small Anvil
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(bx + 54, by + 52, 20, 11, 2);
  ctx.fill();
  ctx.stroke();

  // Warm Shingled Roof
  const roofG = ctx.createLinearGradient(bx, by, bx, by + 30);
  roofG.addColorStop(0, '#5FA86B');
  roofG.addColorStop(1, '#3B7846');
  ctx.fillStyle = roofG;
  ctx.strokeStyle = '#254C2C';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(bx + 2, by + 30);
  ctx.lineTo(bx + w / 2, by + 4);
  ctx.lineTo(bx + w - 2, by + 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawSeasonRoofTrim(ctx, bx + 2, bx + w / 2, bx + w - 2, by + 30, by + 4, season, 3);

  // Hanging lantern gleam
  const bob = Math.sin(nowMs * 0.004) * 1.5;
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(bx + w / 2, by + 36 + bob, 3.5, 0, Math.PI * 2);
  ctx.fill();

  drawSignFn(ctx, bx + w / 2, by + h + 10, 'Bàn Chế Tạo', false);
}

export function drawRemoteFarmer(
  ctx: CanvasRenderingContext2D,
  remote: RemoteFarmPlayer,
  nowMs: number
): void {
  const stepPhase = remote.isMoving ? nowMs * 0.014 : 0;
  const walkBob = remote.isMoving ? Math.abs(Math.sin(stepPhase)) * 3 : 0;
  const stride = remote.isMoving ? Math.sin(stepPhase) : 0;

  drawSoftEllipticalShadow(ctx, remote.x, remote.y + 16, 15, 6.2, 0.3);

  ctx.save();
  ctx.translate(remote.x, remote.y - walkBob);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Legs
  ctx.fillStyle = '#2D6A73';
  ctx.strokeStyle = INK_DARK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.roundRect(-7 + stride * 2.5, 6, 5.5, 9, 2);
  ctx.roundRect(1.5 - stride * 2.5, 6, 5.5, 9, 2);
  ctx.fill();
  ctx.stroke();

  // Teal Overalls + Cream Shirt
  ctx.fillStyle = '#FFF5E1';
  ctx.beginPath();
  ctx.roundRect(-9.5, -8, 19, 15, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2C8A94';
  ctx.beginPath();
  ctx.roundRect(-9.5, -1, 19, 9.5, 4);
  ctx.fill();
  ctx.stroke();

  // Head + Beret
  ctx.fillStyle = '#F8C7A0';
  ctx.beginPath();
  ctx.arc(0, -16, 9.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#D95B6B';
  ctx.beginPath();
  ctx.ellipse(0, -24, 11.5, 4.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (remote.dir !== 'up') {
    ctx.fillStyle = INK_DARK;
    ctx.beginPath();
    ctx.arc(-3.5, -16, 1.5, 0, Math.PI * 2);
    ctx.arc(3.5, -16, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Nameplate
  ctx.save();
  ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
  const name = remote.displayName.slice(0, 16);
  const nw = ctx.measureText(name).width + 12;
  ctx.fillStyle = 'rgba(20, 48, 56, 0.85)';
  ctx.beginPath();
  ctx.roundRect(remote.x - nw / 2, remote.y - 44, nw, 17, 6);
  ctx.fill();
  ctx.fillStyle = '#E0F7FA';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, remote.x, remote.y - 35.5);

  // Active Speech Chat Bubble
  if (remote.chatText && (!remote.chatExpiresAt || nowMs < remote.chatExpiresAt)) {
    const msg = remote.chatText.slice(0, 42);
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    const mw = Math.max(44, ctx.measureText(msg).width + 16);
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(remote.x - mw / 2, remote.y - 72, mw, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2D1B0E';
    ctx.fillText(msg, remote.x, remote.y - 61);
  }
  ctx.restore();
}

export function drawZonePortalSign(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  wCols: number,
  hRows: number,
  shortLabel: string,
  nowMs: number,
  drawSignFn: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    highlight?: boolean
  ) => void
): void {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  const w = wCols * TILE_SIZE;
  const h = hRows * TILE_SIZE;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.005);

  ctx.save();
  // Ground shimmer pad
  const padG = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(w, h) * 0.65);
  padG.addColorStop(0, `rgba(253, 224, 71, ${(0.28 + pulse * 0.22).toFixed(2)})`);
  padG.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = padG;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.55, h * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden archway pillars
  ctx.fillStyle = '#7D4E24';
  ctx.strokeStyle = '#3E220C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 6, 10, h - 12, 3);
  ctx.roundRect(x + w - 18, y + 6, 10, h - 12, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#A46F3D';
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 2, w - 8, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Floating directional chevron
  ctx.fillStyle = '#FEF08A';
  const bob = Math.sin(nowMs * 0.006) * 3;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#78350F';
  ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('➔', cx, cy + bob + 0.5);
  ctx.restore();

  drawSignFn(ctx, cx, y - 6, `Cổng: ${shortLabel}`, true);
}

export function drawMarketStallBuilding(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  bonusPct: number,
  nowMs: number,
  drawSignFn: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    highlight?: boolean
  ) => void,
  season: SeasonId = 'spring',
  minuteOfDay = 600,
  enableShadows = true
): void {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  const w = 5 * TILE_SIZE;
  const h = 3 * TILE_SIZE;

  drawDiagonalCastShadow(ctx, x + 12, y + h - 10, w - 24, 24, minuteOfDay, enableShadows);
  drawSoftEllipticalShadow(ctx, x + w / 2, y + h - 8, 112, 24, 0.28);

  // Wooden booth counter
  ctx.fillStyle = '#9C6231';
  ctx.strokeStyle = '#4A2C12';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 68, w - 24, 58, 6);
  ctx.fill();
  ctx.stroke();

  // Support posts
  ctx.fillStyle = '#6E421F';
  ctx.fillRect(x + 16, y + 28, 10, 44);
  ctx.strokeRect(x + 16, y + 28, 10, 44);
  ctx.fillRect(x + w - 26, y + 28, 10, 44);
  ctx.strokeRect(x + w - 26, y + 28, 10, 44);

  // Produce baskets on counter
  const basketColors = ['#EF4444', '#F59E0B', '#22C55E', '#38BDF8'];
  basketColors.forEach((bc, idx) => {
    const bx = x + 36 + idx * 46;
    ctx.fillStyle = '#C9965B';
    ctx.beginPath();
    ctx.roundRect(bx, y + 72, 34, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bc;
    ctx.beginPath();
    ctx.arc(bx + 11, y + 72, 6, 0, Math.PI * 2);
    ctx.arc(bx + 23, y + 72, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Striped Market Canopy
  const stripeW = (w - 8) / 6;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#E11D48' : '#FFF7ED';
    ctx.beginPath();
    ctx.roundRect(x + 4 + i * stripeW, y + 12, stripeW + 1, 34, 4);
    ctx.fill();
    ctx.stroke();
  }
  if (season === 'winter') {
    ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 9, w - 8, 8, 4);
    ctx.fill();
  }

  const shimmer = Math.sin(nowMs * 0.005) * 2;
  drawSignFn(ctx, x + w / 2, y + h + 6 + shimmer * 0.25, `Quầy Chợ (+${bonusPct}% Giá)`, true);
}

export function drawCookingStoveBuilding(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  nowMs: number,
  drawSignFn: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    highlight?: boolean
  ) => void,
  season: SeasonId = 'spring',
  minuteOfDay = 600,
  enableShadows = true
): void {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  const w = 3 * TILE_SIZE;
  const h = 3 * TILE_SIZE;

  drawDiagonalCastShadow(ctx, x + 14, y + h - 10, w - 28, 22, minuteOfDay, enableShadows);
  drawSoftEllipticalShadow(ctx, x + w / 2, y + h - 8, 64, 20, 0.28);

  // Brick Kitchen Hearth
  ctx.fillStyle = '#B4533C';
  ctx.strokeStyle = '#4A241A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x + 14, y + 40, w - 28, 86, 8);
  ctx.fill();
  ctx.stroke();

  // Brick Chimney
  ctx.fillStyle = '#9A402C';
  ctx.fillRect(x + w / 2 - 18, y + 6, 36, 36);
  ctx.strokeRect(x + w / 2 - 18, y + 6, 36, 36);
  if (season === 'winter') {
    ctx.fillStyle = PASTEL_WORLD_PALETTE.snowBase;
    ctx.fillRect(x + 16, y + 38, w - 32, 6);
  }

  // Firebox glow
  const flicker = 0.75 + 0.25 * Math.sin(nowMs * 0.015);
  ctx.fillStyle = '#29150E';
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - 22, y + 84, 44, 34, 10);
  ctx.fill();
  ctx.fillStyle = `rgba(251, 146, 60, ${flicker})`;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 106, 14, Math.PI, 0);
  ctx.fill();

  // Simmering Copper Pot on top
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - 20, y + 52, 40, 20, 6);
  ctx.fill();
  ctx.stroke();

  // Rising steam wisps
  for (let s = 0; s < 3; s++) {
    const p = ((nowMs * 0.025 + s * 13) % 34);
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, 0.65 - p / 42)})`;
    ctx.beginPath();
    ctx.arc(x + w / 2 + Math.sin(nowMs * 0.004 + s) * 8, y + 46 - p, 5 + p * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSignFn(ctx, x + w / 2, y + h + 8, 'Bếp Lửa Quảng Trường', false);
}

export function drawOreSmelterBuilding(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  wCols: number,
  hRows: number,
  activeJobsCount: number,
  readyJobsCount: number,
  nowMs: number,
  drawSignFn: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    highlight?: boolean
  ) => void,
  labelOverride?: string,
  minuteOfDay = 600,
  enableShadows = true
): void {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  const w = wCols * TILE_SIZE;
  const h = hRows * TILE_SIZE;

  drawDiagonalCastShadow(ctx, x + 12, y + h - 8, w - 24, 22, minuteOfDay, enableShadows);
  drawSoftEllipticalShadow(ctx, x + w / 2, y + h - 8, w * 0.42, 20, 0.32);

  // Stone Furnace Body
  const stoneG = ctx.createLinearGradient(x, y, x, y + h);
  stoneG.addColorStop(0, '#78716C');
  stoneG.addColorStop(1, '#44403C');
  ctx.fillStyle = stoneG;
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 26, w - 24, h - 36, 10);
  ctx.fill();
  ctx.stroke();

  // Chimney
  ctx.fillRect(x + w / 2 - 16, y + 4, 32, 26);
  ctx.strokeRect(x + w / 2 - 16, y + 4, 32, 26);

  // Molten Core
  const glow = activeJobsCount > 0 ? 0.8 + 0.2 * Math.sin(nowMs * 0.014) : 0.45;
  ctx.fillStyle = '#1C1917';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h - 22, Math.min(28, w * 0.22), Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(249, 115, 22, ${glow})`;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h - 22, Math.min(20, w * 0.16), Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  if (activeJobsCount > 0) {
    for (let s = 0; s < 4; s++) {
      const p = (nowMs * 0.03 + s * 11) % 36;
      ctx.fillStyle = s % 2 === 0 ? '#FDBA74' : 'rgba(226, 232, 240, 0.7)';
      ctx.beginPath();
      ctx.arc(x + w / 2 + Math.sin(nowMs * 0.005 + s) * 10, y - p, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const label =
    labelOverride ||
    (readyJobsCount > 0
      ? `Lò Luyện Kim (${readyJobsCount} thỏi xong!)`
      : activeJobsCount > 0
      ? `Lò Luyện Kim (Đang nung ${activeJobsCount})`
      : 'Lò Luyện Kim');
  drawSignFn(ctx, x + w / 2, y + h + 8, label, readyJobsCount > 0);
}

export function drawQuarryNode(
  ctx: CanvasRenderingContext2D,
  node: { id: string; kind: string; col: number; row: number; hp: number; maxHp: number },
  nowMs: number
): void {
  const cx = (node.col + 0.5) * TILE_SIZE;
  const cy = (node.row + 0.5) * TILE_SIZE;

  ctx.save();
  if (node.hp <= 0) {
    // Depleted rubble / stump indicator
    ctx.fillStyle = 'rgba(41, 37, 36, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78716C';
    ctx.beginPath();
    ctx.arc(cx - 5, cy + 7, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy + 9, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  drawSoftEllipticalShadow(ctx, cx, cy + 16, 19, 8, 0.3);
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 2;

  if (node.kind === 'pine_tree') {
    ctx.fillStyle = '#6B4223';
    ctx.fillRect(cx - 5, cy, 10, 18);
    ctx.strokeRect(cx - 5, cy, 10, 18);
    for (let t = 0; t < 3; t++) {
      const ty = cy - t * 11;
      const hw = 18 - t * 3.5;
      ctx.fillStyle = t === 2 ? '#4D8B55' : '#3A6F42';
      ctx.beginPath();
      ctx.moveTo(cx, ty - 18);
      ctx.lineTo(cx + hw, ty + 4);
      ctx.lineTo(cx - hw, ty + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    const rockColors: Record<string, { base: string; vein: string }> = {
      boulder: { base: '#94A3B8', vein: '#E2E8F0' },
      copper_vein: { base: '#78716C', vein: '#F59E0B' },
      iron_vein: { base: '#57534E', vein: '#93C5FD' },
      coal_seam: { base: '#44403C', vein: '#1E293B' },
    };
    const pal = rockColors[node.kind] || rockColors.boulder;
    ctx.fillStyle = pal.base;
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 12);
    ctx.lineTo(cx - 14, cy - 10);
    ctx.lineTo(cx + 2, cy - 16);
    ctx.lineTo(cx + 18, cy - 5);
    ctx.lineTo(cx + 16, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const gleam = 0.75 + 0.25 * Math.sin(nowMs * 0.005 + node.col);
    ctx.fillStyle = pal.vein;
    ctx.globalAlpha = gleam;
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 4, 4, 0, Math.PI * 2);
    ctx.arc(cx + 7, cy + 1, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 1, cy - 9, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Mini HP pips when partially chipped
  if (node.hp < node.maxHp) {
    for (let i = 0; i < node.maxHp; i++) {
      ctx.fillStyle = i < node.hp ? '#FBBF24' : '#334155';
      ctx.fillRect(cx - (node.maxHp * 6) / 2 + i * 6, cy - 26, 4.5, 4);
    }
  }
  ctx.restore();
}

export function drawMine2DNode(
  ctx: CanvasRenderingContext2D,
  tile: { kind: string; hp: number; maxHp: number },
  worldCol: number,
  worldRow: number,
  nowMs: number
): void {
  if (tile.kind === 'empty') return;
  const cx = (worldCol + 0.5) * TILE_SIZE;
  const cy = (worldRow + 0.5) * TILE_SIZE;

  ctx.save();
  if (tile.kind === 'ladder') {
    const pulse = 0.6 + 0.4 * Math.sin(nowMs * 0.006);
    ctx.fillStyle = `rgba(250, 204, 21, ${(0.25 + pulse * 0.25).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.roundRect(cx - 12, cy - 14, 24, 28, 4);
    ctx.fill();

    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy - 12);
    ctx.lineTo(cx - 7, cy + 12);
    ctx.moveTo(cx + 7, cy - 12);
    ctx.lineTo(cx + 7, cy + 12);
    for (const ry of [-7, 0, 7]) {
      ctx.moveTo(cx - 7, cy + ry);
      ctx.lineTo(cx + 7, cy + ry);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  const palette: Record<string, { rock: string; ore: string }> = {
    stone: { rock: '#78716C', ore: '#A8A29E' },
    copper: { rock: '#6B5E53', ore: '#F59E0B' },
    iron: { rock: '#57534E', ore: '#94A3B8' },
    gold: { rock: '#6B5E4B', ore: '#FACC15' },
    crystal: { rock: '#3B4A6B', ore: '#38BDF8' },
    geode: { rock: '#4C3D6B', ore: '#C084FC' },
  };
  const pal = palette[tile.kind] || palette.stone;

  drawSoftEllipticalShadow(ctx, cx, cy + 13, 16, 6.5, 0.35);
  ctx.fillStyle = pal.rock;
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy + 10);
  ctx.lineTo(cx - 12, cy - 9);
  ctx.lineTo(cx + 1, cy - 14);
  ctx.lineTo(cx + 16, cy - 6);
  ctx.lineTo(cx + 14, cy + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.ore;
  ctx.beginPath();
  ctx.arc(cx - 5, cy - 3, 3.6, 0, Math.PI * 2);
  ctx.arc(cx + 6, cy + 1, 3.2, 0, Math.PI * 2);
  ctx.fill();

  if (tile.hp < tile.maxHp) {
    for (let i = 0; i < tile.maxHp; i++) {
      ctx.fillStyle = i < tile.hp ? '#FBBF24' : '#334155';
      ctx.fillRect(cx - (tile.maxHp * 6) / 2 + i * 6, cy - 22, 4.5, 3.5);
    }
  }
  ctx.restore();
}



