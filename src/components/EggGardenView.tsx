import React, { useState } from 'react';
import { Clock, Eye, Lock, Sparkles, Timer, X } from 'lucide-react';
import {
  EGG_CONFIGS,
  INCUBATOR_SLOT_COSTS,
  RARITY_COLORS,
  RARITY_ORDER,
  getPublishedRarityRates,
} from '../../shared/economy';
import {
  formatDurationCompact,
  getSpeedupCostSunDrops,
} from '../../shared/petHelpers';
import { EggType, PlayerFarmState } from '../../shared/types';
import { EggArtwork } from './ArtAssets';

interface EggGardenViewProps {
  state: PlayerFarmState;
  nowMs: number;
  busy: boolean;
  onIncubate: (eggType: EggType, slotIndex: number) => Promise<void>;
  onSpeedup: (slotIndex: number, mode: 'sunDrops' | 'coins') => Promise<void>;
  onHatch: (slotIndex: number) => Promise<void>;
  onUnlockSlot: (slotIndex: number) => Promise<void>;
  onBuyEgg: (eggType: EggType) => Promise<void>;
}

const ALL_EGG_TYPES: EggType[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythical',
  'event',
];

export const EggGardenView: React.FC<EggGardenViewProps> = ({
  state,
  nowMs,
  busy,
  onIncubate,
  onSpeedup,
  onHatch,
  onUnlockSlot,
  onBuyEgg,
}) => {
  const [inspectEgg, setInspectEgg] = useState<EggType | null>(null);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const firstFreeSlot = state.incubators.find((s) => s.unlocked && s.eggType === null);

  return (
    <div className="space-y-8">
      {/* Mystery Egg Garden Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[#E2D6C1] bg-[#EFE8D8]">
        {!bannerImgFailed ? (
          <img
            src="/src/assets/images/mystery_egg_garden_banner_1796118360463.jpg"
            alt="Mystery Egg Garden"
            referrerPolicy="no-referrer"
            onError={() => setBannerImgFailed(true)}
            className="w-full h-56 sm:h-64 object-cover"
          />
        ) : (
          <div className="w-full h-56 bg-gradient-to-r from-[#DCEAD6] via-[#EFE7D5] to-[#E6DCF2]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#241E18]/80 via-[#241E18]/30 to-transparent flex flex-col justify-end p-6 text-[#FFFDF9]">
          <p className="text-xs font-medium text-[#F3E6CE]">
            Mossy Nests · Transparent Drop Tables · Server RNG
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1 text-balance">
            Mystery Egg Garden
          </h1>
          <p className="text-sm text-[#F5EFE2] max-w-2xl mt-1">
            Nest eggs discovered from idle harvests, quests, and random events. Speed up warmth with Sun Drops and hatch loyal farm companions.
          </p>
        </div>
      </section>

      {/* Egg Incubator Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2B2620]">
              Egg Incubator
            </h2>
            <p className="text-sm text-[#6B5F52]">
              Warm up to 4 eggs simultaneously. Ready nests glow when a shell is about to crack.
            </p>
          </div>
          <span className="text-xs text-[#6B5F52] tabular-nums">
            Sun Drops available: <strong className="text-[#2B2620]">{state.resources.sunDrops}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {state.incubators.map((slot) => {
            if (!slot.unlocked) {
              const unlockCost = INCUBATOR_SLOT_COSTS[slot.slotIndex] ?? 1000;
              return (
                <div
                  key={slot.slotIndex}
                  className="rounded-2xl border border-dashed border-[#D3C5AE] bg-[#F7F1E4] p-5 flex flex-col items-center justify-center text-center min-h-[240px] gap-3"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#EAE0CC] flex items-center justify-center text-[#786A59]">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-[#2B2620]">
                      Nest Slot #{slot.slotIndex + 1}
                    </div>
                    <div className="text-xs text-[#6B5F52] mt-0.5">
                      Expand your cozy incubator
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy || state.coins < unlockCost}
                    onClick={() => onUnlockSlot(slot.slotIndex)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#2B2620] text-[#FFFDF9] hover:bg-[#423A31] disabled:opacity-45 transition-colors cursor-pointer"
                  >
                    Unlock ({unlockCost}g)
                  </button>
                </div>
              );
            }

            if (!slot.eggType || !slot.startedAt || !slot.completesAt) {
              return (
                <div
                  key={slot.slotIndex}
                  className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-5 flex flex-col items-center justify-center text-center min-h-[240px] gap-2"
                >
                  <div className="w-14 h-14 rounded-full bg-[#F5EFE2] border border-[#E5DCCB] flex items-center justify-center text-[#8B7D6B]">
                    <Timer className="w-6 h-6" />
                  </div>
                  <div className="font-semibold text-sm text-[#2B2620] mt-1">
                    Empty Warm Nest #{slot.slotIndex + 1}
                  </div>
                  <p className="text-xs text-[#6B5F52] max-w-[180px]">
                    Select an egg from your basket below to begin incubating.
                  </p>
                </div>
              );
            }

            const cfg = EGG_CONFIGS[slot.eggType];
            const totalMs = Math.max(1000, slot.completesAt - slot.startedAt);
            const remainingMs = Math.max(0, slot.completesAt - nowMs);
            const remainingSec = Math.ceil(remainingMs / 1000);
            const isReady = remainingMs <= 0;
            const pct = isReady
              ? 100
              : Math.min(99, Math.round(((totalMs - remainingMs) / totalMs) * 100));
            const dropsNeeded = getSpeedupCostSunDrops(remainingSec);
            const coinSpeedCost = dropsNeeded * 50;

            return (
              <div
                key={slot.slotIndex}
                className={`rounded-2xl border p-5 flex flex-col justify-between min-h-[240px] transition-colors ${
                  isReady
                    ? 'bg-[#FFF9E8] border-[#DFB958]'
                    : 'bg-[#FFFDF9] border-[#E2D6C1]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#6B5F52]">
                      Nest #{slot.slotIndex + 1} · {cfg.rarity}
                    </div>
                    <h3 className="font-semibold text-base text-[#2B2620]">
                      {cfg.name}
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#4C7A49]">
                    {isReady ? 'READY' : formatDurationCompact(remainingSec)}
                  </span>
                </div>

                <div className="my-3 flex justify-center">
                  <EggArtwork
                    eggType={slot.eggType}
                    size="md"
                    preferSvg
                    className={isReady ? 'animate-egg-wobble' : 'animate-gentle-bob'}
                  />
                </div>

                <div className="space-y-3">
                  <div className="w-full h-2 bg-[#ECE3D2] rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isReady ? '#D99B16' : '#5C8D58',
                      }}
                    />
                  </div>

                  {isReady ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onHatch(slot.slotIndex)}
                      className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#D99B16] text-white hover:bg-[#BE8510] shadow-sm transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Hatch Egg</span>
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busy || state.resources.sunDrops < dropsNeeded}
                        onClick={() => onSpeedup(slot.slotIndex, 'sunDrops')}
                        className="py-2 px-2 rounded-lg text-xs font-semibold bg-[#FAF2DC] text-[#8E5C0A] border border-[#EAD49B] hover:bg-[#F5E8C3] disabled:opacity-45 transition-colors cursor-pointer"
                      >
                        {dropsNeeded} Sun Drops
                      </button>
                      <button
                        type="button"
                        disabled={busy || state.coins < coinSpeedCost}
                        onClick={() => onSpeedup(slot.slotIndex, 'coins')}
                        className="py-2 px-2 rounded-lg text-xs font-semibold bg-[#F3ECE0] text-[#4A4137] border border-[#E2D6C1] hover:bg-[#E7DEC9] disabled:opacity-45 transition-colors cursor-pointer"
                      >
                        {coinSpeedCost}g Rush
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mystery Egg Basket (All 7 Egg Types) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2B2620]">
              Mystery Egg Basket
            </h2>
            <p className="text-sm text-[#6B5F52]">
              All 7 egg varieties with clear incubation timers and 100% disclosed drop tables.
            </p>
          </div>
          <span className="text-xs text-[#6B5F52]">
            {firstFreeSlot
              ? `Ready to place in Nest #${firstFreeSlot.slotIndex + 1}`
              : 'All unlocked nests are currently busy'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ALL_EGG_TYPES.map((eggType) => {
            const cfg = EGG_CONFIGS[eggType];
            const owned = state.eggs[eggType] ?? 0;
            const rarityStyle = RARITY_COLORS[cfg.rarity];
            const canBuy =
              cfg.shopPrice !== null &&
              state.level >= cfg.unlockLevel &&
              state.coins >= cfg.shopPrice;

            return (
              <div
                key={eggType}
                className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <EggArtwork eggType={eggType} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-[#6B5F52] flex items-center gap-1.5">
                      <span style={{ color: rarityStyle.text }} className="font-semibold">
                        {cfg.rarity}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {formatDurationCompact(cfg.incubationSeconds)}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#2B2620] truncate">
                      {cfg.name}
                    </h3>
                    <p className="text-xs text-[#6B5F52] mt-1 line-clamp-2">
                      {cfg.description}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFE8D8] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#2B2620] tabular-nums">
                    Owned: {owned}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectEgg(eggType)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5A5045] bg-[#F3ECE0] hover:bg-[#E7DEC9] transition-colors inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Rates</span>
                    </button>

                    {cfg.shopPrice !== null && (
                      <button
                        type="button"
                        disabled={busy || !canBuy}
                        onClick={() => onBuyEgg(eggType)}
                        title={
                          state.level < cfg.unlockLevel
                            ? `Unlocks at Farm Lv. ${cfg.unlockLevel}`
                            : undefined
                        }
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FAF2DC] text-[#8E5C0A] border border-[#EAD49B] hover:bg-[#F4E6BE] disabled:opacity-45 transition-colors cursor-pointer"
                      >
                        {state.level < cfg.unlockLevel
                          ? `Lv.${cfg.unlockLevel}`
                          : `Buy ${cfg.shopPrice}g`}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy || owned < 1 || !firstFreeSlot}
                      onClick={() =>
                        firstFreeSlot && onIncubate(eggType, firstFreeSlot.slotIndex)
                      }
                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:opacity-45 transition-colors cursor-pointer"
                    >
                      Incubate
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Drop Rate Transparency Modal */}
      {inspectEgg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2620]/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[#FFFDF9] border border-[#E2D6C1] rounded-2xl shadow-xl overflow-hidden max-h-[88vh] flex flex-col">
            <div className="px-6 py-4 bg-[#F5EFE2] border-b border-[#E5DCCB] flex items-center justify-between">
              <div>
                <div className="text-xs text-[#6B5F52]">
                  Disclosed Egg Odds · Verified 100.0% Pool
                </div>
                <h3 className="font-display text-xl font-bold text-[#2B2620]">
                  {EGG_CONFIGS[inspectEgg].name} Drop Table
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectEgg(null)}
                className="p-1.5 rounded-lg text-[#6B5F52] hover:bg-[#E7DEC9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {/* Published Rarity Summary */}
              <div>
                <h4 className="text-xs font-semibold text-[#5A5045] mb-2">
                  Chance by Rarity Tier
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {RARITY_ORDER.map((r) => {
                    const rate = getPublishedRarityRates(inspectEgg)[r];
                    if (rate <= 0) return null;
                    const rs = RARITY_COLORS[r];
                    return (
                      <div
                        key={r}
                        className="p-2.5 rounded-xl border text-center tabular-nums"
                        style={{ backgroundColor: rs.bg, borderColor: rs.border }}
                      >
                        <div className="text-xs font-semibold" style={{ color: rs.text }}>
                          {r}
                        </div>
                        <div className="text-sm font-bold text-[#2B2620]">
                          {rate.toFixed(1)}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Exact Entry List */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#5A5045]">
                  Possible Pets & Treasures
                </h4>
                <div className="divide-y divide-[#EFE8D8] border border-[#E5DCCB] rounded-xl overflow-hidden bg-[#FAF6EE]">
                  {EGG_CONFIGS[inspectEgg].dropPool.map((entry) => {
                    const rs = RARITY_COLORS[entry.rarity];
                    return (
                      <div
                        key={entry.id}
                        className="px-4 py-2.5 flex items-center justify-between text-sm"
                      >
                        <div>
                          <span className="font-medium text-[#2B2620]">
                            {entry.label}
                          </span>
                          <span className="ml-2 text-xs" style={{ color: rs.text }}>
                            {entry.rarity} · {entry.kind === 'pet' ? 'Pet' : 'Resource'}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#2B2620] tabular-nums">
                          {(entry.weightBp / 100).toFixed(1)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
