import 'dotenv/config';
import express, { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { GoogleGenAI, Type } from '@google/genai';
import { verifyEconomyPools } from './shared/economy';
import {
  advanceOrClaimEvent,
  applyFriendWaterHelp,
  claimNpcStoryTask,
  claimOfflineRewards,
  claimQuestReward,
  collectSmeltOre,
  completeFishingCatch,
  computeOfflineRewardPreview,
  cookMarketDish,
  craftRecipeItem,
  descendMineLadder,
  eatCookedDish,
  eatSnackForStamina,
  enterMineFloor,
  equipOrUnequipPet,
  evolvePet,
  fusePets,
  getOrHydratePlayer,
  giftToNpc,
  hatchIncubatorEgg,
  hitMineTile,
  hitQuarryNode,
  interactWithNpc,
  makeNpcStoryChoice,
  performFarmAction,
  performShopPurchase,
  placeFarmStructure,
  removeFarmStructure,
  sellAllFish,
  sellAtDailyMarketStall,
  simulateAwayTimeForDemo,
  sleepToNextDay,
  speedupIncubation,
  startEggIncubation,
  startFishingCast,
  startSmeltOre,
  travelToZone,
  upgradePetLevel,
} from './server/gameEngine';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const poolCheck = verifyEconomyPools();
if (!poolCheck.valid) {
  console.error('Economy pool validation failed:', poolCheck.errors);
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: '1mb' }));

function getPlayerId(req: Request): string {
  const raw = req.body?.playerId;
  if (typeof raw === 'string' && raw.trim().length >= 3 && raw.length <= 64) {
    return raw.trim();
  }
  return 'demo_farmer_1';
}

function handleError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'UNKNOWN_ERROR';
  const status = message === 'DUPLICATE_ACTION' ? 409 : 400;
  res.status(status).json({ error: message });
}

app.post('/api/game/sync', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const snapshot = req.body?.snapshot;
    const state = getOrHydratePlayer(playerId, snapshot);
    const offlinePreview = computeOfflineRewardPreview(state, Date.now());
    res.json({ state, offlinePreview, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/idle/claim', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = claimOfflineRewards(state, req.body?.actionId);
    const offlinePreview = computeOfflineRewardPreview(result.state, Date.now());
    res.json({
      state: result.state,
      claimed: result.claimed,
      bonusRareEgg: result.bonusRareEgg,
      offlinePreview,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/idle/simulate-away', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const hours = Number(req.body?.hours ?? 2);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = simulateAwayTimeForDemo(state, Number.isFinite(hours) ? hours : 2);
    const offlinePreview = computeOfflineRewardPreview(updated, Date.now());
    res.json({ state: updated, offlinePreview, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/eggs/incubate', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = startEggIncubation(
      state,
      req.body?.eggType,
      Number(req.body?.slotIndex),
      req.body?.actionId
    );
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/eggs/speedup', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = speedupIncubation(
      state,
      Number(req.body?.slotIndex),
      req.body?.paymentMode === 'coins' ? 'coins' : 'sunDrops',
      req.body?.actionId
    );
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/eggs/hatch', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = hatchIncubatorEgg(
      state,
      Number(req.body?.slotIndex),
      req.body?.actionId
    );
    res.json({ state: result.state, hatch: result.hatch, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/pets/equip', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = equipOrUnequipPet(
      state,
      String(req.body?.petUid ?? ''),
      Boolean(req.body?.equip)
    );
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/pets/upgrade', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = upgradePetLevel(
      state,
      String(req.body?.petUid ?? ''),
      req.body?.actionId
    );
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/pets/evolve', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = evolvePet(
      state,
      String(req.body?.petUid ?? ''),
      req.body?.actionId
    );
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/pets/fuse', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const petUids = Array.isArray(req.body?.petUids)
      ? req.body.petUids.map(String)
      : [];
    const result = fusePets(state, petUids, req.body?.actionId);
    res.json({
      state: result.state,
      forgedPet: result.forgedPet,
      isNewSpecies: result.isNewSpecies,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/farm/action', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = performFarmAction(state, req.body);
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/shop/purchase', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = performShopPurchase(state, req.body);
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/quests/claim', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = claimQuestReward(
      state,
      String(req.body?.questId ?? ''),
      req.body?.actionId
    );
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/events/action', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = advanceOrClaimEvent(
      state,
      String(req.body?.eventId ?? ''),
      req.body?.action,
      req.body?.actionId
    );
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/world/sleep', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = sleepToNextDay(state, req.body?.actionId);
    res.json({
      state: result.state,
      wateredCount: result.wateredCount,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/npc/talk', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = interactWithNpc(state, req.body?.npcId, req.body?.actionId);
    res.json({
      state: result.state,
      pointsGained: result.pointsGained,
      unlockedMilestones: result.unlockedMilestones,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/npc/gift', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const giftCategory =
      req.body?.giftCategory === 'animal_good'
        ? 'animal_good'
        : req.body?.giftCategory === 'dish'
        ? 'dish'
        : 'crop';
    const result = giftToNpc(
      state,
      req.body?.npcId,
      giftCategory,
      String(req.body?.itemId ?? ''),
      req.body?.actionId
    );
    res.json({
      state: result.state,
      tier: result.tier,
      pointsGained: result.pointsGained,
      reactionLine: result.reactionLine,
      unlockedMilestones: result.unlockedMilestones,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --- Phase 4: Multi-Zone Travel, Story Chapters, Quarry, Smelter & Market Cooking ---
app.post('/api/world/zone', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = travelToZone(state, req.body?.targetZone);
    res.json({
      state: result.state,
      floorState: result.floorState,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/story/choice', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = makeNpcStoryChoice(
      state,
      req.body?.npcId,
      Number(req.body?.chapterNumber),
      String(req.body?.choiceId ?? ''),
      req.body?.actionId
    );
    res.json({
      state: result.state,
      choice: result.choice,
      unlockedMilestones: result.unlockedMilestones,
      completedImmediately: result.completedImmediately,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/story/claim', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = claimNpcStoryTask(
      state,
      req.body?.npcId,
      Number(req.body?.chapterNumber),
      req.body?.actionId
    );
    res.json({
      state: result.state,
      chapterTitle: result.chapterTitle,
      unlockedRelic: result.unlockedRelic,
      unlockedRecipeId: result.unlockedRecipeId,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/quarry/hit', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = hitQuarryNode(
      state,
      String(req.body?.nodeId ?? ''),
      req.body?.actionId
    );
    res.json({
      state: result.state,
      drops: result.drops,
      broken: result.broken,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/quarry/smelt', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = startSmeltOre(state, req.body?.barId, req.body?.actionId);
    res.json({
      state: result.state,
      job: result.job,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/quarry/collect', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = collectSmeltOre(
      state,
      String(req.body?.jobUid ?? ''),
      req.body?.actionId
    );
    res.json({
      state: result.state,
      barId: result.barId,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/market/cook', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = cookMarketDish(state, req.body?.dishId, req.body?.actionId);
    res.json({
      state: result.state,
      dishName: result.dishName,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/market/eat', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = eatCookedDish(state, req.body?.dishId, req.body?.actionId);
    res.json({
      state: result.state,
      restored: result.restored,
      dishName: result.dishName,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/market/sell', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = sellAtDailyMarketStall(
      state,
      req.body?.category,
      String(req.body?.itemId ?? ''),
      Number(req.body?.quantity ?? 1),
      req.body?.actionId
    );
    res.json({
      state: result.state,
      earned: result.earned,
      bonusApplied: result.bonusApplied,
      itemName: result.itemName,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --- Fishing Minigame Endpoints ---
app.post('/api/fishing/start', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = startFishingCast(state, Boolean(req.body?.useBait));
    res.json({ state: result.state, session: result.session, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/fishing/complete', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = completeFishingCatch(
      state,
      String(req.body?.sessionId ?? ''),
      Boolean(req.body?.success),
      Boolean(req.body?.caughtTreasure),
      req.body?.actionId
    );
    res.json({
      state: result.state,
      fishId: result.fishId,
      caught: result.caught,
      treasureReward: result.treasureReward,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/fishing/sell', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = sellAllFish(state, req.body?.actionId);
    res.json({
      state: result.state,
      earned: result.earned,
      count: result.count,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

// --- Mining Cavern & Stamina Endpoints ---
app.post('/api/mine/enter', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const requestedFloor =
      req.body?.floor !== undefined ? Number(req.body.floor) : undefined;
    const result = enterMineFloor(state, requestedFloor);
    res.json({ state: result.state, floorState: result.floorState, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/mine/hit', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = hitMineTile(state, Number(req.body?.tileIndex), req.body?.actionId);
    res.json({
      state: result.state,
      floorState: result.floorState,
      drops: result.drops,
      foundEgg: result.foundEgg,
      ladderRevealed: result.ladderRevealed,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/mine/descend', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = descendMineLadder(state, req.body?.actionId);
    res.json({ state: result.state, floorState: result.floorState, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/stamina/eat', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const snackType = req.body?.snackType === 'strawberry' ? 'strawberry' : 'berryTart';
    const result = eatSnackForStamina(state, snackType, req.body?.actionId);
    res.json({ state: result.state, restored: result.restored, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

// --- Crafting & Farm Structure Placement ---
app.post('/api/craft/make', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const result = craftRecipeItem(state, String(req.body?.recipeId ?? ''), req.body?.actionId);
    res.json({
      state: result.state,
      craftedLabel: result.craftedLabel,
      serverNow: Date.now(),
    });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/structures/place', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = placeFarmStructure(
      state,
      req.body?.itemId,
      Number(req.body?.col),
      Number(req.body?.row),
      req.body?.actionId
    );
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/structures/remove', (req, res) => {
  try {
    const playerId = getPlayerId(req);
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const updated = removeFarmStructure(
      state,
      String(req.body?.structureUid ?? ''),
      req.body?.actionId
    );
    res.json({ state: updated, serverNow: Date.now() });
  } catch (err) {
    handleError(res, err);
  }
});

app.post('/api/events/generate-lore', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(400).json({
        error:
          'GEMINI_API_KEY is not configured in Settings > Secrets. Curated cozy lore remains active.',
      });
    }

    const playerId = getPlayerId(req);
    const eventId = String(req.body?.eventId ?? '');
    const state = getOrHydratePlayer(playerId, req.body?.snapshot);
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) {
      return res.status(404).json({ error: 'EVENT_NOT_FOUND' });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Write a charming, cozy storybook event chronicle for the farm game "Happy Farm".
Event Type: ${ev.type}
Current Title: ${ev.title}
Farm Level: ${state.level}
Objective: ${ev.objectiveLabel} (${ev.targetProgress} steps)
Keep it warm, pastel, whimsical, and concise (title <= 6 words, storyLore 2 sentences, objectiveLabel <= 5 words).`,
      config: {
        systemInstruction:
          'You are the cozy village chronicler of Happy Farm. Write warm, family-friendly farming folklore.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            storyLore: { type: Type.STRING },
            objectiveLabel: { type: Type.STRING },
          },
          required: ['title', 'storyLore', 'objectiveLabel'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    if (typeof parsed.title === 'string' && parsed.title.trim()) {
      ev.title = parsed.title.trim().slice(0, 60);
    }
    if (typeof parsed.storyLore === 'string' && parsed.storyLore.trim()) {
      ev.storyLore = parsed.storyLore.trim().slice(0, 260);
    }
    if (typeof parsed.objectiveLabel === 'string' && parsed.objectiveLabel.trim()) {
      ev.objectiveLabel = parsed.objectiveLabel.trim().slice(0, 48);
    }
    ev.aiGenerated = true;

    return res.json({ state, event: ev, serverNow: Date.now() });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI_GENERATION_FAILED';
    return res.status(502).json({ error: message });
  }
});

// =============================================================================
// REAL-TIME WEBSOCKET FARM ROOM HUB (Visiting & Co-op)
// =============================================================================

interface ConnectedFarmClient {
  clientId: string;
  playerId: string;
  displayName: string;
  roomId: string;
  x: number;
  y: number;
  dir: 'up' | 'down' | 'left' | 'right';
  isMoving: boolean;
  ws: WebSocket;
}

const farmRooms = new Map<string, Map<string, ConnectedFarmClient>>();

function broadcastToRoom(
  roomId: string,
  payload: unknown,
  excludeClientId?: string
): void {
  const room = farmRooms.get(roomId);
  if (!room) return;
  const serialized = JSON.stringify(payload);
  for (const client of room.values()) {
    if (excludeClientId && client.clientId === excludeClientId) continue;
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}

app.get('/api/social/rooms', (_req, res) => {
  const activeRooms: {
    roomId: string;
    playerCount: number;
    hostName: string;
  }[] = [];
  for (const [roomId, members] of farmRooms.entries()) {
    if (members.size === 0) continue;
    const first = Array.from(members.values())[0];
    activeRooms.push({
      roomId,
      playerCount: members.size,
      hostName: first?.displayName || 'Nông dân Happy Farm',
    });
  }
  res.json({ rooms: activeRooms, serverNow: Date.now() });
});

async function startServer() {
  const PORT = 3000;
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/farm' });

  wss.on('connection', (ws) => {
    let activeClient: ConnectedFarmClient | null = null;

    ws.on('message', (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString());
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'room:join') {
          const roomId = String(msg.roomId || '').trim().slice(0, 128);
          const playerId = String(msg.playerId || '').trim().slice(0, 128);
          const displayName =
            String(msg.displayName || 'Nông dân').trim().slice(0, 40) || 'Nông dân';
          if (!roomId || !playerId) return;

          // Remove from any previous room cleanly
          if (activeClient) {
            const oldRoom = farmRooms.get(activeClient.roomId);
            if (oldRoom) {
              oldRoom.delete(activeClient.clientId);
              broadcastToRoom(activeClient.roomId, {
                type: 'player:left',
                clientId: activeClient.clientId,
              });
              if (oldRoom.size === 0) farmRooms.delete(activeClient.roomId);
            }
          }

          const clientId = `${playerId}_${Math.random().toString(36).slice(2, 7)}`;
          activeClient = {
            clientId,
            playerId,
            displayName,
            roomId,
            x: Number(msg.x) || 16 * 48,
            y: Number(msg.y) || 6 * 48,
            dir: 'down',
            isMoving: false,
            ws,
          };

          let room = farmRooms.get(roomId);
          if (!room) {
            room = new Map();
            farmRooms.set(roomId, room);
          }
          room.set(clientId, activeClient);

          const roster = Array.from(room.values()).map((c) => ({
            clientId: c.clientId,
            playerId: c.playerId,
            displayName: c.displayName,
            x: c.x,
            y: c.y,
            dir: c.dir,
            isMoving: c.isMoving,
          }));

          ws.send(
            JSON.stringify({
              type: 'room:state',
              roomId,
              selfClientId: clientId,
              players: roster,
            })
          );

          broadcastToRoom(
            roomId,
            {
              type: 'player:joined',
              player: {
                clientId: activeClient.clientId,
                playerId: activeClient.playerId,
                displayName: activeClient.displayName,
                x: activeClient.x,
                y: activeClient.y,
                dir: activeClient.dir,
                isMoving: false,
              },
            },
            clientId
          );
          return;
        }

        if (!activeClient) return;

        if (msg.type === 'player:move') {
          activeClient.x = Math.max(24, Math.min(2080, Number(msg.x) || activeClient.x));
          activeClient.y = Math.max(24, Math.min(1320, Number(msg.y) || activeClient.y));
          activeClient.dir =
            msg.dir === 'up' || msg.dir === 'down' || msg.dir === 'left' || msg.dir === 'right'
              ? msg.dir
              : 'down';
          activeClient.isMoving = Boolean(msg.isMoving);

          broadcastToRoom(
            activeClient.roomId,
            {
              type: 'player:moved',
              clientId: activeClient.clientId,
              x: activeClient.x,
              y: activeClient.y,
              dir: activeClient.dir,
              isMoving: activeClient.isMoving,
            },
            activeClient.clientId
          );
          return;
        }

        if (msg.type === 'chat:bubble') {
          const text = String(msg.text || '').trim().slice(0, 80);
          if (!text) return;
          broadcastToRoom(activeClient.roomId, {
            type: 'chat:bubble',
            clientId: activeClient.clientId,
            displayName: activeClient.displayName,
            text,
            sentAt: Date.now(),
          });
          return;
        }

        if (msg.type === 'action:water_help') {
          const plotIndex = Math.floor(Number(msg.plotIndex));
          if (plotIndex < 0 || plotIndex > 15) return;
          // If host state is currently hydrated in memory, apply directly on server
          const hostState = getOrHydratePlayer(activeClient.roomId);
          applyFriendWaterHelp(hostState, plotIndex);
          broadcastToRoom(activeClient.roomId, {
            type: 'action:water_help',
            helperName: activeClient.displayName,
            plotIndex,
            at: Date.now(),
          });
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', () => {
      if (!activeClient) return;
      const room = farmRooms.get(activeClient.roomId);
      if (room) {
        room.delete(activeClient.clientId);
        broadcastToRoom(activeClient.roomId, {
          type: 'player:left',
          clientId: activeClient.clientId,
        });
        if (room.size === 0) {
          farmRooms.delete(activeClient.roomId);
        }
      }
      activeClient = null;
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Happy Farm server + WebSocket hub running at http://localhost:${PORT}`);
  });
}

startServer();

