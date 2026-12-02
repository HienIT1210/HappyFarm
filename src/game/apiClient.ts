import {
  AnimalId,
  CookedDishId,
  CraftItemId,
  CropId,
  EggType,
  FishId,
  FishingSession,
  MineFloorState,
  NpcId,
  OfflineRewardPreview,
  PetInstance,
  PlayerFarmState,
  RandomEvent,
  RelicId,
  SmeltJob,
  WorldZoneId,
} from '../../shared/types';
import { NpcMilestoneReward } from '../../shared/npcs';
import { StoryChoiceDef } from '../../shared/storyChapters';
import { HatchResult } from '../../server/gameEngine';

const STORAGE_PREFIX = 'happy_farm_state_v1_';
const PLAYER_ID_KEY = 'happy_farm_player_id_v1';

let overridePlayerId: string | null = null;

export function setActivePlayerId(uid: string | null): void {
  overridePlayerId = uid;
}

export function getOrCreatePlayerId(): string {
  if (overridePlayerId) return overridePlayerId;
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing && existing.length >= 4) return existing;
    const generated = `farmer_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(PLAYER_ID_KEY, generated);
    return generated;
  } catch {
    return 'demo_farmer_1';
  }
}

function storageKey(): string {
  return `${STORAGE_PREFIX}${getOrCreatePlayerId()}`;
}

export function loadLocalSnapshot(): PlayerFarmState | undefined {
  try {
    const raw = localStorage.getItem(storageKey());
    if (!raw) return undefined;
    return JSON.parse(raw) as PlayerFarmState;
  } catch {
    return undefined;
  }
}

export function saveLocalSnapshot(state: PlayerFarmState): void {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(state));
  } catch {
    // Ignore quota failures
  }
}

export function clearLocalSnapshot(): void {
  try {
    localStorage.removeItem(storageKey());
  } catch {
    // Ignore
  }
}

function makeActionId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `act_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      playerId: getOrCreatePlayerId(),
      snapshot: loadLocalSnapshot(),
      actionId: makeActionId(),
      ...body,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  if (data.state) {
    saveLocalSnapshot(data.state as PlayerFarmState);
  }
  return data as T;
}

export interface SyncResponse {
  state: PlayerFarmState;
  offlinePreview: OfflineRewardPreview;
  serverNow: number;
}

export interface ClaimIdleResponse {
  state: PlayerFarmState;
  claimed: OfflineRewardPreview;
  bonusRareEgg?: EggType;
  offlinePreview: OfflineRewardPreview;
  serverNow: number;
}

export const gameApi = {
  sync(): Promise<SyncResponse> {
    return postJson<SyncResponse>('/api/game/sync', {});
  },
  claimIdle(): Promise<ClaimIdleResponse> {
    return postJson<ClaimIdleResponse>('/api/idle/claim', {});
  },
  simulateAway(hours: number): Promise<SyncResponse> {
    return postJson<SyncResponse>('/api/idle/simulate-away', { hours });
  },
  incubateEgg(eggType: EggType, slotIndex: number) {
    return postJson<{ state: PlayerFarmState; serverNow: number }>(
      '/api/eggs/incubate',
      { eggType, slotIndex }
    );
  },
  speedupIncubation(slotIndex: number, paymentMode: 'sunDrops' | 'coins') {
    return postJson<{ state: PlayerFarmState; serverNow: number }>(
      '/api/eggs/speedup',
      { slotIndex, paymentMode }
    );
  },
  hatchEgg(slotIndex: number) {
    return postJson<{
      state: PlayerFarmState;
      hatch: HatchResult;
      serverNow: number;
    }>('/api/eggs/hatch', { slotIndex });
  },
  equipPet(petUid: string, equip: boolean) {
    return postJson<{ state: PlayerFarmState; serverNow: number }>(
      '/api/pets/equip',
      { petUid, equip }
    );
  },
  upgradePet(petUid: string) {
    return postJson<{ state: PlayerFarmState; serverNow: number }>(
      '/api/pets/upgrade',
      { petUid }
    );
  },
  evolvePet(petUid: string) {
    return postJson<{ state: PlayerFarmState; serverNow: number }>(
      '/api/pets/evolve',
      { petUid }
    );
  },
  fusePets(petUids: string[]) {
    return postJson<{
      state: PlayerFarmState;
      forgedPet: PetInstance;
      isNewSpecies: boolean;
      serverNow: number;
    }>('/api/pets/fuse', { petUids });
  },
  farmAction(payload: {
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
  }) {
    return postJson<{ state: PlayerFarmState; serverNow: number }>(
      '/api/farm/action',
      payload
    );
  },
  shopPurchase(payload: {
    category: 'seed' | 'egg' | 'resource' | 'incubator_slot' | 'offline_cap';
    itemId: string;
    quantity?: number;
  }) {
    return postJson<{ state: PlayerFarmState; serverNow: number }>(
      '/api/shop/purchase',
      payload
    );
  },
  claimQuest(questId: string) {
    return postJson<{ state: PlayerFarmState; serverNow: number }>(
      '/api/quests/claim',
      { questId }
    );
  },
  eventAction(
    eventId: string,
    action: 'progress' | 'claim' | 'spawn_new'
  ) {
    return postJson<{ state: PlayerFarmState; serverNow: number }>(
      '/api/events/action',
      { eventId, action }
    );
  },
  generateEventLore(eventId: string) {
    return postJson<{
      state: PlayerFarmState;
      event: RandomEvent;
      serverNow: number;
    }>('/api/events/generate-lore', { eventId });
  },
  sleepNextDay() {
    return postJson<{
      state: PlayerFarmState;
      wateredCount: number;
      serverNow: number;
    }>('/api/world/sleep', {});
  },
  talkToNpc(npcId: NpcId) {
    return postJson<{
      state: PlayerFarmState;
      pointsGained: number;
      unlockedMilestones: NpcMilestoneReward[];
      serverNow: number;
    }>('/api/npc/talk', { npcId });
  },
  giftNpc(npcId: NpcId, giftCategory: 'crop' | 'animal_good' | 'dish', itemId: string) {
    return postJson<{
      state: PlayerFarmState;
      tier: 'love' | 'like' | 'neutral';
      pointsGained: number;
      reactionLine: string;
      unlockedMilestones: NpcMilestoneReward[];
      serverNow: number;
    }>('/api/npc/gift', { npcId, giftCategory, itemId });
  },
  travelToZone(targetZone: WorldZoneId) {
    return postJson<{
      state: PlayerFarmState;
      floorState?: MineFloorState;
      serverNow: number;
    }>('/api/world/zone', { targetZone });
  },
  makeStoryChoice(npcId: NpcId, chapterNumber: number, choiceId: string) {
    return postJson<{
      state: PlayerFarmState;
      choice: StoryChoiceDef;
      unlockedMilestones: NpcMilestoneReward[];
      completedImmediately: boolean;
      serverNow: number;
    }>('/api/story/choice', { npcId, chapterNumber, choiceId });
  },
  claimStoryTask(npcId: NpcId, chapterNumber: number) {
    return postJson<{
      state: PlayerFarmState;
      chapterTitle: string;
      unlockedRelic?: RelicId;
      unlockedRecipeId?: string;
      serverNow: number;
    }>('/api/story/claim', { npcId, chapterNumber });
  },
  hitQuarryNode(nodeId: string) {
    return postJson<{
      state: PlayerFarmState;
      drops: { label: string; color: string }[];
      broken: boolean;
      serverNow: number;
    }>('/api/quarry/hit', { nodeId });
  },
  startSmelt(barId: 'copperBar' | 'ironBar' | 'goldBar') {
    return postJson<{
      state: PlayerFarmState;
      job: SmeltJob;
      serverNow: number;
    }>('/api/quarry/smelt', { barId });
  },
  collectSmelt(jobUid: string) {
    return postJson<{
      state: PlayerFarmState;
      barId: 'copperBar' | 'ironBar' | 'goldBar';
      serverNow: number;
    }>('/api/quarry/collect', { jobUid });
  },
  cookDish(dishId: CookedDishId) {
    return postJson<{
      state: PlayerFarmState;
      dishName: string;
      serverNow: number;
    }>('/api/market/cook', { dishId });
  },
  eatCookedDish(dishId: CookedDishId) {
    return postJson<{
      state: PlayerFarmState;
      restored: number;
      dishName: string;
      serverNow: number;
    }>('/api/market/eat', { dishId });
  },
  sellAtMarket(
    category: 'crop' | 'fish' | 'dish' | 'material',
    itemId: string,
    quantity: number
  ) {
    return postJson<{
      state: PlayerFarmState;
      earned: number;
      bonusApplied: boolean;
      itemName: string;
      serverNow: number;
    }>('/api/market/sell', { category, itemId, quantity });
  },
  startFishing(useBait: boolean) {
    return postJson<{
      state: PlayerFarmState;
      session: FishingSession;
      serverNow: number;
    }>('/api/fishing/start', { useBait });
  },
  completeFishing(sessionId: string, success: boolean, caughtTreasure: boolean) {
    return postJson<{
      state: PlayerFarmState;
      fishId: FishId;
      caught: boolean;
      treasureReward?: { coins: number; sunDrops: number; eggType?: EggType };
      serverNow: number;
    }>('/api/fishing/complete', { sessionId, success, caughtTreasure });
  },
  sellFish() {
    return postJson<{
      state: PlayerFarmState;
      earned: number;
      count: number;
      serverNow: number;
    }>('/api/fishing/sell', {});
  },
  enterMine(floor?: number) {
    return postJson<{
      state: PlayerFarmState;
      floorState: MineFloorState;
      serverNow: number;
    }>('/api/mine/enter', floor !== undefined ? { floor } : {});
  },
  hitMineTile(tileIndex: number) {
    return postJson<{
      state: PlayerFarmState;
      floorState: MineFloorState;
      drops: { label: string; color: string }[];
      foundEgg?: EggType;
      ladderRevealed?: boolean;
      serverNow: number;
    }>('/api/mine/hit', { tileIndex });
  },
  descendMine() {
    return postJson<{
      state: PlayerFarmState;
      floorState: MineFloorState;
      serverNow: number;
    }>('/api/mine/descend', {});
  },
  eatSnack(snackType: 'berryTart' | 'strawberry') {
    return postJson<{
      state: PlayerFarmState;
      restored: number;
      serverNow: number;
    }>('/api/stamina/eat', { snackType });
  },
  craftItem(recipeId: string) {
    return postJson<{
      state: PlayerFarmState;
      craftedLabel: string;
      serverNow: number;
    }>('/api/craft/make', { recipeId });
  },
  placeStructure(itemId: CraftItemId, col: number, row: number) {
    return postJson<{
      state: PlayerFarmState;
      serverNow: number;
    }>('/api/structures/place', { itemId, col, row });
  },
  removeStructure(structureUid: string) {
    return postJson<{
      state: PlayerFarmState;
      serverNow: number;
    }>('/api/structures/remove', { structureUid });
  },
  async listLiveRooms(): Promise<{
    rooms: { roomId: string; playerCount: number; hostName: string }[];
  }> {
    const res = await fetch('/api/social/rooms');
    if (!res.ok) return { rooms: [] };
    return res.json();
  },
};
