import React, { useState } from 'react';
import { Clock, Coins, Egg, Leaf, Sparkles, Sprout, X } from 'lucide-react';
import { ANIMALS, CROPS, EGG_CONFIGS } from '../../shared/economy';
import {
  formatDurationCompact,
  getNextOfflineUpgrade,
} from '../../shared/petHelpers';
import { AnimalId, CropId, EggType, OfflineRewardPreview, PlayerFarmState } from '../../shared/types';
import { EggArtwork } from './ArtAssets';

interface IdleRewardPopupProps {
  isOpen: boolean;
  onClose: () => void;
  state: PlayerFarmState;
  preview: OfflineRewardPreview | null;
  onClaimAll: () => Promise<void>;
  onUpgradeCap: () => Promise<void>;
  onSimulateAway: (hours: number) => Promise<void>;
  busy: boolean;
}

export const IdleRewardPopup: React.FC<IdleRewardPopupProps> = ({
  isOpen,
  onClose,
  state,
  preview,
  onClaimAll,
  onUpgradeCap,
  onSimulateAway,
  busy,
}) => {
  const [justClaimedSummary, setJustClaimedSummary] = useState<{
    coins: number;
    xp: number;
  } | null>(null);

  if (!isOpen || !preview) return null;

  const nextUpgrade = getNextOfflineUpgrade(state.offlineCapTier);
  const progressPct = Math.min(
    100,
    Math.round((preview.cappedSeconds / (preview.capHours * 3600)) * 100)
  );

  const handleClaim = async () => {
    const coins = preview.totalCoins;
    const xp = preview.totalXp;
    await onClaimAll();
    setJustClaimedSummary({ coins, xp });
    setTimeout(() => {
      setJustClaimedSummary(null);
    }, 1800);
  };

  const eggEntries = Object.entries(preview.breakdown.mysteryEggGarden.eggs) as [
    EggType,
    number,
  ][];
  const cropEntries = Object.entries(preview.breakdown.cropProduction.items) as [
    CropId,
    number,
  ][];
  const animalEntries = Object.entries(preview.breakdown.animalProduction.goods) as [
    AnimalId,
    number,
  ][];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2620]/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="idle-modal-title"
    >
      <div className="relative w-full max-w-2xl bg-[#FFFDF9] border border-[#E2D6C1] rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-[#F5EFE2] border-b border-[#E5DCCB] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#6B5F52]">
              Welcome back to {state.farmName}
            </p>
            <h2
              id="idle-modal-title"
              className="font-display text-2xl font-bold text-[#2B2620] mt-0.5"
            >
              Offline Harvest Summary
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="p-2 rounded-lg text-[#6B5F52] hover:bg-[#EAE1CE] hover:text-[#2B2620] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Floating celebration banner after claiming */}
        {justClaimedSummary && (
          <div className="pointer-events-none absolute inset-x-0 top-20 flex justify-center z-20">
            <div className="animate-reward-float bg-[#5C8D58] text-white px-5 py-2.5 rounded-xl shadow-lg font-semibold text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>
                Claimed +{justClaimedSummary.coins} Coins & +{justClaimedSummary.xp} XP!
              </span>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Away Duration & Cap Bar */}
          <div className="bg-[#FAF6EE] border border-[#E5DCCB] rounded-xl p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2 text-[#2B2620] font-semibold">
                <Clock className="w-4 h-4 text-[#5C8D58]" />
                <span>
                  Away Time: {formatDurationCompact(preview.cappedSeconds)}
                </span>
                <span className="text-[#6B5F52] font-normal">
                  / {preview.capHours}h Cap
                </span>
              </div>
              <span className="text-xs text-[#6B5F52] tabular-nums">
                {preview.wasCapped
                  ? 'Storage cap reached · Upgrade for longer harvests'
                  : `${progressPct}% of offline storage filled`}
              </span>
            </div>

            <div className="w-full h-2.5 bg-[#EAE1CE] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#5C8D58] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-[#6B5F52]">
                Server-verified timestamp · Protected against duplicate claims
              </span>
              {nextUpgrade ? (
                <button
                  type="button"
                  disabled={busy || state.coins < nextUpgrade.upgradeCost}
                  onClick={onUpgradeCap}
                  className="px-3 py-1.5 rounded-md font-semibold bg-[#EFE8D8] text-[#2B2620] hover:bg-[#E4DAC4] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Upgrade to {nextUpgrade.hours}h ({nextUpgrade.upgradeCost}g)
                </button>
              ) : (
                <span className="font-medium text-[#4C7A49]">
                  Maximum 24h Homestead Cap Unlocked
                </span>
              )}
            </div>
          </div>

          {/* 5 Passive Income Sources Breakdown */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#5A5045]">
              Passive Income Sources
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* 1. Automatic Crop Production */}
              <div className="p-3.5 rounded-xl bg-[#F8F4EA] border border-[#E6DEC9]">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#2B2620]">
                  <Sprout className="w-4 h-4 text-[#5C8D58]" />
                  <span>1. Automatic Crop Production</span>
                </div>
                <p className="text-xs text-[#6B5F52] mt-1">
                  {preview.breakdown.cropProduction.summary}
                </p>
                <div className="mt-2 text-xs font-medium text-[#2B2620] tabular-nums">
                  +{preview.breakdown.cropProduction.coins} Coins
                  {cropEntries.length > 0 &&
                    ` · ${cropEntries
                      .map(([id, qty]) => `${qty}x ${CROPS[id].name}`)
                      .join(', ')}`}
                </div>
              </div>

              {/* 2. Animal Production */}
              <div className="p-3.5 rounded-xl bg-[#F8F4EA] border border-[#E6DEC9]">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#2B2620]">
                  <Leaf className="w-4 h-4 text-[#C27848]" />
                  <span>2. Animal Production</span>
                </div>
                <p className="text-xs text-[#6B5F52] mt-1">
                  {preview.breakdown.animalProduction.summary}
                </p>
                <div className="mt-2 text-xs font-medium text-[#2B2620] tabular-nums">
                  +{preview.breakdown.animalProduction.coins} Coins
                  {animalEntries.length > 0 &&
                    ` · ${animalEntries
                      .map(([id, qty]) => `${qty}x ${ANIMALS[id].productName}`)
                      .join(', ')}`}
                </div>
              </div>

              {/* 3. Automatic Resource Generator */}
              <div className="p-3.5 rounded-xl bg-[#F8F4EA] border border-[#E6DEC9]">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#2B2620]">
                  <Sparkles className="w-4 h-4 text-[#D99B16]" />
                  <span>3. Automatic Resource Generator</span>
                </div>
                <p className="text-xs text-[#6B5F52] mt-1">
                  {preview.breakdown.resourceGenerator.summary}
                </p>
                <div className="mt-2 text-xs font-medium text-[#2B2620] tabular-nums">
                  +{preview.breakdown.resourceGenerator.sunDrops} Sun Drops · +
                  {preview.breakdown.resourceGenerator.petTreats} Treats · +
                  {preview.breakdown.resourceGenerator.fertilizer} Compost
                </div>
              </div>

              {/* 4. Pet Item Discovery */}
              <div className="p-3.5 rounded-xl bg-[#F8F4EA] border border-[#E6DEC9]">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#2B2620]">
                  <Coins className="w-4 h-4 text-[#8E52C9]" />
                  <span>4. Pet Item Discovery</span>
                </div>
                <p className="text-xs text-[#6B5F52] mt-1">
                  {preview.breakdown.petItemDiscovery.summary}
                </p>
                <div className="mt-2 text-xs font-medium text-[#2B2620] tabular-nums">
                  +{preview.breakdown.petItemDiscovery.coins} Coins · +
                  {preview.breakdown.petItemDiscovery.evolutionEssence} Essence · +
                  {preview.breakdown.petItemDiscovery.petTreats} Treats
                </div>
              </div>
            </div>

            {/* 5. Mystery Egg Garden */}
            <div className="p-4 rounded-xl bg-[#F4EFE4] border border-[#E2D6C1] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#2B2620]">
                  <Egg className="w-4 h-4 text-[#5C8D58]" />
                  <span>5. Mystery Egg Garden Discoveries</span>
                </div>
                <p className="text-xs text-[#6B5F52] mt-1">
                  {preview.breakdown.mysteryEggGarden.summary}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {eggEntries.length === 0 ? (
                  <span className="text-xs text-[#6B5F52]">
                    Stay away longer (40m+) to discover eggs
                  </span>
                ) : (
                  eggEntries.map(([eggType, qty]) => (
                    <div
                      key={eggType}
                      className="flex items-center gap-2 bg-[#FFFDF9] px-3 py-1.5 rounded-lg border border-[#E2D6C1]"
                    >
                      <EggArtwork eggType={eggType} size="sm" preferSvg />
                      <div className="text-xs">
                        <div className="font-semibold text-[#2B2620]">
                          {qty}x {EGG_CONFIGS[eggType].name}
                        </div>
                        <div className="text-[#6B5F52]">
                          {EGG_CONFIGS[eggType].rarity}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#F5EFE2] border-t border-[#E5DCCB] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onSimulateAway(2)}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[#EAE1CE] text-[#4A4137] hover:bg-[#DFD3BA] transition-colors cursor-pointer disabled:opacity-50"
            >
              Demo: +2h Away
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onSimulateAway(8)}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[#EAE1CE] text-[#4A4137] hover:bg-[#DFD3BA] transition-colors cursor-pointer disabled:opacity-50"
            >
              Demo: +8h Cap
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right text-xs text-[#6B5F52] tabular-nums">
              Total: <strong className="text-sm text-[#925B0A]">{preview.totalCoins} Coins</strong> ·{' '}
              <strong className="text-[#2B2620]">+{preview.totalXp} XP</strong>
            </div>
            <button
              type="button"
              disabled={busy || !preview.eligible}
              onClick={handleClaim}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:opacity-50 shadow-sm transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              {preview.eligible ? 'Claim All' : 'Nothing Ready Yet'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
