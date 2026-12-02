import {
  CROPS,
  DAY_END_MINUTE,
  DAY_START_MINUTE,
  EGG_CONFIGS,
  GAME_MINUTES_PER_REAL_SECOND,
  OFFLINE_CAP_TIERS,
  PET_SPECIES,
} from './economy';
import {
  AnimalId,
  CropId,
  PetBonusSummary,
  PetInstance,
  PlayerFarmState,
  SeasonId,
  WorldCalendarState,
} from './types';

export function xpForNextFarmLevel(level: number): number {
  return Math.round(120 * Math.pow(level, 1.35));
}

export function xpForNextPetLevel(level: number): number {
  return Math.round(35 + level * 22);
}

export function getPetLevelUpCost(level: number): { treats: number; coins: number } {
  return {
    treats: 1 + Math.floor(level / 2),
    coins: 25 + level * 18,
  };
}

export function getPetSkillValue(pet: PetInstance): number {
  const species = PET_SPECIES[pet.speciesId];
  if (!species) return 0;
  const stageInfo = species.evolutions[pet.evolutionStage - 1];
  const raw =
    species.baseSkillPercent + (pet.level - 1) * species.perLevelPercent;
  return Math.round(raw * (stageInfo?.statMultiplier ?? 1) * 10) / 10;
}

export function getPetEffectiveStats(pet: PetInstance): {
  vitality: number;
  harvestPower: number;
  luck: number;
} {
  const species = PET_SPECIES[pet.speciesId];
  if (!species) return { vitality: 0, harvestPower: 0, luck: 0 };
  const stageInfo = species.evolutions[pet.evolutionStage - 1];
  const mult = (1 + (pet.level - 1) * 0.12) * (stageInfo?.statMultiplier ?? 1);
  return {
    vitality: Math.round(species.baseStats.vitality * mult),
    harvestPower: Math.round(species.baseStats.harvestPower * mult),
    luck: Math.round(species.baseStats.luck * mult),
  };
}

export function computePetBonuses(state: Pick<PlayerFarmState, 'pets' | 'equippedPetUids'>): PetBonusSummary {
  const summary: PetBonusSummary = {
    cropSpeedPct: 0,
    coinBoostPct: 0,
    animalYieldPct: 0,
    itemLuckPct: 0,
    eggLuckPct: 0,
    xpBoostPct: 0,
  };

  for (const uid of state.equippedPetUids) {
    const pet = state.pets.find((p) => p.uid === uid);
    if (!pet) continue;
    const species = PET_SPECIES[pet.speciesId];
    if (!species) continue;
    const val = getPetSkillValue(pet);
    switch (species.skillType) {
      case 'crop_speed':
        summary.cropSpeedPct += val;
        break;
      case 'coin_boost':
        summary.coinBoostPct += val;
        break;
      case 'animal_yield':
        summary.animalYieldPct += val;
        break;
      case 'item_luck':
        summary.itemLuckPct += val;
        break;
      case 'egg_luck':
        summary.eggLuckPct += val;
        break;
      case 'xp_boost':
        summary.xpBoostPct += val;
        break;
    }
  }

  // Balanced caps to preserve farm economy
  summary.cropSpeedPct = Math.min(75, Math.round(summary.cropSpeedPct * 10) / 10);
  summary.coinBoostPct = Math.min(120, Math.round(summary.coinBoostPct * 10) / 10);
  summary.animalYieldPct = Math.min(100, Math.round(summary.animalYieldPct * 10) / 10);
  summary.itemLuckPct = Math.min(90, Math.round(summary.itemLuckPct * 10) / 10);
  summary.eggLuckPct = Math.min(90, Math.round(summary.eggLuckPct * 10) / 10);
  summary.xpBoostPct = Math.min(100, Math.round(summary.xpBoostPct * 10) / 10);

  return summary;
}

export function getOfflineCapHours(tier: number): number {
  const entry = OFFLINE_CAP_TIERS[tier];
  return entry ? entry.hours : 8;
}

export function getNextOfflineUpgrade(tier: number) {
  return OFFLINE_CAP_TIERS[tier + 1] ?? null;
}

export function formatDurationCompact(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${sec.toString().padStart(2, '0')}s`;
  return `${sec}s`;
}

export function getCropGrowSecondsWithBonuses(
  cropId: CropId,
  bonuses: PetBonusSummary,
  season?: SeasonId
): number {
  const crop = CROPS[cropId];
  const base = crop.growSeconds;
  const seasonBonus = season && crop.favoriteSeasons.includes(season) ? 0.25 : 0;
  const speedMultiplier = 1 + bonuses.cropSpeedPct / 100 + seasonBonus;
  return Math.max(5, Math.round(base / speedMultiplier));
}

export function getInterpolatedMinuteOfDay(
  calendar: WorldCalendarState,
  nowMs: number
): number {
  const elapsedSec = Math.max(0, Math.min(1200, (nowMs - calendar.lastTickAt) / 1000));
  const raw = calendar.minuteOfDay + elapsedSec * GAME_MINUTES_PER_REAL_SECOND;
  if (raw >= DAY_END_MINUTE) {
    return DAY_START_MINUTE + ((raw - DAY_END_MINUTE) % (DAY_END_MINUTE - DAY_START_MINUTE));
  }
  return Math.max(DAY_START_MINUTE, raw);
}

export function formatGameClock(minuteOfDay: number): string {
  const totalMin = Math.floor(minuteOfDay) % 1440;
  const snapped = Math.floor(totalMin / 10) * 10;
  const hh = Math.floor(snapped / 60);
  const mm = snapped % 60;
  return `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`;
}

export function getDayPhaseLabelVi(minuteOfDay: number): string {
  if (minuteOfDay < 510) return 'Bình minh';
  if (minuteOfDay < 990) return 'Ban ngày';
  if (minuteOfDay < 1140) return 'Hoàng hôn';
  return 'Ban đêm';
}

export function getSpeedupCostSunDrops(remainingSeconds: number): number {
  if (remainingSeconds <= 0) return 0;
  return Math.max(1, Math.ceil(remainingSeconds / 60));
}

export function getEggDisplayInfo(type: keyof typeof EGG_CONFIGS) {
  return EGG_CONFIGS[type];
}

export function getAnimalHourlyCoinsEstimate(
  pens: PlayerFarmState['pens'],
  bonuses: PetBonusSummary
): number {
  const activeCount = pens.filter((p) => p.unlocked && p.animalId).length;
  const base = activeCount * 48;
  return Math.round(base * (1 + bonuses.animalYieldPct / 100));
}

export const ALL_CROP_IDS: CropId[] = [
  'wheat',
  'strawberry',
  'sun_carrot',
  'golden_pumpkin',
  'starfruit',
];

export const ALL_ANIMAL_IDS: AnimalId[] = [
  'pastel_hen',
  'woolly_sheep',
  'spotted_cow',
  'honey_alpaca',
];
