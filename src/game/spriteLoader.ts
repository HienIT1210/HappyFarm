// Loads AI-generated character & animal artworks and keys out their pure white
// backgrounds via edge-connected flood fill so they render seamlessly onto the
// 2D Stardew farm canvas without rectangular borders.

export const AI_ARTWORK_URLS = {
  farmer: '/src/assets/images/farmer_character_art_1796119734961.jpg',
  pastel_hen: '/src/assets/images/animal_hen_art_1796119734514.jpg',
  woolly_sheep: '/src/assets/images/animal_sheep_art_1796119734634.jpg',
  spotted_cow: '/src/assets/images/animal_cow_art_1796119735336.jpg',
  honey_alpaca: '/src/assets/images/animal_alpaca_art_1796119734705.jpg',
  pet_mythic: '/src/assets/images/pet_mythic_art_1796119736235.jpg',
  pet_showcase: '/src/assets/images/pet_companion_showcase_1796118361006.jpg',
} as const;

export type SpriteKey = keyof typeof AI_ARTWORK_URLS;

const spriteCache: Partial<Record<SpriteKey, HTMLCanvasElement>> = {};
const loadingStarted: Partial<Record<SpriteKey, boolean>> = {};

function keyOutWhiteBackground(img: HTMLImageElement): HTMLCanvasElement {
  const size = 192;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.drawImage(img, 0, 0, size, size);
  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  const visited = new Uint8Array(size * size);

  const isBgPixel = (idx: number) => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return min >= 224 && max - min <= 26;
  };

  const queue = new Int32Array(size * size);
  let head = 0;
  let tail = 0;

  const enqueue = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const idx = y * size + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isBgPixel(idx)) {
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < size; x++) {
    enqueue(x, 0);
    enqueue(x, size - 1);
  }
  for (let y = 1; y < size - 1; y++) {
    enqueue(0, y);
    enqueue(size - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % size;
    const y = (idx - x) / size;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Soft 1px feathering on boundary pixels adjacent to erased background
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const idx = y * size + x;
      const p = idx * 4;
      if (data[p + 3] === 0) continue;
      const adjTransparent =
        data[(idx - 1) * 4 + 3] === 0 ||
        data[(idx + 1) * 4 + 3] === 0 ||
        data[(idx - size) * 4 + 3] === 0 ||
        data[(idx + size) * 4 + 3] === 0;
      if (adjTransparent && data[p] > 205 && data[p + 1] > 205 && data[p + 2] > 205) {
        data[p + 3] = 95;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Auto-crop to tight bounding box of opaque pixels for crisp scaling
  let minX = size;
  let minY = size;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return off;

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const cropped = document.createElement('canvas');
  cropped.width = cropW;
  cropped.height = cropH;
  const cctx = cropped.getContext('2d');
  if (cctx) {
    cctx.drawImage(off, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
  }
  return cropped;
}

export function getWorldSprite(key: SpriteKey): HTMLCanvasElement | null {
  if (spriteCache[key]) return spriteCache[key] ?? null;

  if (!loadingStarted[key] && typeof Image !== 'undefined') {
    loadingStarted[key] = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        spriteCache[key] = keyOutWhiteBackground(img);
      } catch {
        // Fallback to vector canvas sprite
      }
    };
    img.src = AI_ARTWORK_URLS[key];
  }
  return null;
}

export function preloadAllWorldSprites(): void {
  (Object.keys(AI_ARTWORK_URLS) as SpriteKey[]).forEach((k) => {
    getWorldSprite(k);
  });
}
