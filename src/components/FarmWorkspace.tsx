import React, { useState } from 'react';
import { Clock, Coins, Droplets, Lock, Sparkles, Sprout } from 'lucide-react';
import { ANIMALS, CROPS } from '../../shared/economy';
import {
  ALL_ANIMAL_IDS,
  ALL_CROP_IDS,
  computePetBonuses,
  formatDurationCompact,
  getAnimalHourlyCoinsEstimate,
  getCropGrowSecondsWithBonuses,
} from '../../shared/petHelpers';
import { AnimalId, CropId, OfflineRewardPreview, PlayerFarmState } from '../../shared/types';
import { AnimalIcon, CropIcon } from './ArtAssets';

interface FarmWorkspaceProps {
  state: PlayerFarmState;
  offlinePreview: OfflineRewardPreview | null;
  nowMs: number;
  busy: boolean;
  onOpenIdlePopup: () => void;
  onPlant: (plotIndex: number, cropId: CropId) => Promise<void>;
  onWater: (plotIndex: number) => Promise<void>;
  onFertilize: (plotIndex: number) => Promise<void>;
  onHarvest: (plotIndex: number) => Promise<void>;
  onBuyAnimal: (penIndex: number, animalId: AnimalId) => Promise<void>;
  onCollectAnimal: (penIndex: number) => Promise<void>;
  onSellAllGoods: () => Promise<void>;
}

export const FarmWorkspace: React.FC<FarmWorkspaceProps> = ({
  state,
  offlinePreview,
  nowMs,
  busy,
  onOpenIdlePopup,
  onPlant,
  onWater,
  onFertilize,
  onHarvest,
  onBuyAnimal,
  onCollectAnimal,
  onSellAllGoods,
}) => {
  const [selectedSeed, setSelectedSeed] = useState<CropId>('wheat');
  const [selectedAnimalToBuy, setSelectedAnimalToBuy] = useState<AnimalId>('pastel_hen');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const bonuses = computePetBonuses(state);

  const totalBarnGoodsValue =
    ALL_CROP_IDS.reduce(
      (acc, cid) => acc + (state.harvestedCrops[cid] ?? 0) * CROPS[cid].sellPrice,
      0
    ) +
    ALL_ANIMAL_IDS.reduce(
      (acc, aid) => acc + (state.animalGoods[aid] ?? 0) * ANIMALS[aid].productSellPrice,
      0
    );

  const boostedGoodsValue = Math.round(
    totalBarnGoodsValue * (1 + bonuses.coinBoostPct / 100)
  );

  const totalStoredItems =
    ALL_CROP_IDS.reduce((acc, cid) => acc + (state.harvestedCrops[cid] ?? 0), 0) +
    ALL_ANIMAL_IDS.reduce((acc, aid) => acc + (state.animalGoods[aid] ?? 0), 0);

  return (
    <div className="space-y-8">
      {/* Hero Split: Farm Panorama + Passive Idle Status */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 relative rounded-2xl overflow-hidden border border-[#E2D6C1] bg-[#EFE8D8] min-h-[260px]">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/farm_hero_panorama_1796118359330.jpg"
              alt="Happy Farm Valley Landscape"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full lg:h-full object-cover min-h-[260px]"
            />
          ) : (
            <div className="w-full h-full min-h-[260px] bg-gradient-to-br from-[#DAE9CE] via-[#F6EED9] to-[#DCEBF2]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#241E18]/80 via-[#241E18]/25 to-transparent flex flex-col justify-end p-6 text-[#FFFDF9]">
            <p className="text-xs font-medium text-[#F5E6C8]">
              {state.farmName} · Level {state.level} Homestead
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1 text-balance">
              Cozy Fields, Mystery Eggs & Companions
            </h1>
            <p className="text-sm text-[#F4EDE0] max-w-xl mt-1">
              Tend crops, care for barn animals, incubate Mystery Eggs, and earn passive rewards even while away.
            </p>
          </div>
        </div>

        {/* Passive Income & Barn Stall Card */}
        <div className="lg:col-span-4 rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#2B2620]">
                Idle Homestead Pulse
              </h2>
              <Clock className="w-4 h-4 text-[#5C8D58]" />
            </div>

            <div className="space-y-2 text-xs text-[#5A5045] bg-[#FAF6EE] border border-[#E5DCCB] rounded-xl p-3.5 tabular-nums">
              <div className="flex justify-between">
                <span>Offline Storage Cap</span>
                <strong className="text-[#2B2620]">
                  {offlinePreview?.capHours ?? 8} Hours
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Unclaimed Offline Time</span>
                <strong className="text-[#4C7A49]">
                  {offlinePreview
                    ? formatDurationCompact(offlinePreview.cappedSeconds)
                    : '0s'}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Animal Barn Est.</span>
                <strong className="text-[#925B0A]">
                  ~{getAnimalHourlyCoinsEstimate(state.pens, bonuses)}g / hr
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenIdlePopup}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] transition-colors cursor-pointer"
            >
              {offlinePreview?.eligible
                ? `Claim Offline Rewards (+${offlinePreview.totalCoins}g)`
                : 'Open Idle Rewards Panel'}
            </button>
          </div>

          {/* Market Stall Quick Sell */}
          <div className="pt-4 border-t border-[#EFE8D8] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#2B2620]">
                Barn Harvest Basket ({totalStoredItems} items)
              </span>
              {bonuses.coinBoostPct > 0 && (
                <span className="text-[#925B0A] font-medium tabular-nums">
                  +{bonuses.coinBoostPct}% Pet Bonus
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={busy || totalBarnGoodsValue === 0}
              onClick={onSellAllGoods}
              className="w-full py-2 px-4 rounded-xl text-xs font-semibold bg-[#FAF2DC] text-[#8E5C0A] border border-[#EAD49B] hover:bg-[#F3E5BE] disabled:opacity-45 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 tabular-nums"
            >
              <Coins className="w-4 h-4" />
              <span>
                {totalBarnGoodsValue > 0
                  ? `Sell All Goods for ${boostedGoodsValue}g`
                  : 'Harvest Crops or Barn Goods to Sell'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Crop Fields Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2B2620]">
              Sunlit Crop Fields
            </h2>
            <p className="text-sm text-[#6B5F52]">
              Select a seed pouch below, then click an empty soil bed to plant. Harvesting also has a chance to unearth Common Eggs!
            </p>
          </div>

          <div className="text-xs text-[#6B5F52] tabular-nums">
            Pastel Compost: <strong className="text-[#2B2620]">{state.resources.fertilizer}</strong>
          </div>
        </div>

        {/* Seed Selector Bar */}
        <div className="flex flex-wrap items-center gap-2 p-2 bg-[#EFE8D8] rounded-xl">
          {ALL_CROP_IDS.map((cid) => {
            const crop = CROPS[cid];
            const seedCount = state.seeds[cid] ?? 0;
            const growSec = getCropGrowSecondsWithBonuses(cid, bonuses);
            const active = selectedSeed === cid;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => setSelectedSeed(cid)}
                className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FFFDF9] text-[#2B2620] shadow-xs font-semibold'
                    : 'text-[#5A5045] hover:bg-[#F7F1E4]'
                }`}
              >
                <CropIcon cropId={cid} className="w-5 h-5" />
                <span>{crop.name}</span>
                <span className="text-[#6B5F52] tabular-nums">
                  ({seedCount}) · {growSec}s
                </span>
              </button>
            );
          })}
        </div>

        {/* 8 Farm Plots */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {state.plots.map((plot) => {
            if (!plot.unlocked) {
              const unlockLv = plot.index - 2;
              return (
                <div
                  key={plot.index}
                  className="rounded-2xl border border-dashed border-[#D3C5AE] bg-[#F5EFE2] p-5 flex flex-col items-center justify-center text-center min-h-[185px] gap-2"
                >
                  <Lock className="w-5 h-5 text-[#8A7C6A]" />
                  <div className="text-xs font-semibold text-[#5A5045]">
                    Plot #{plot.index + 1}
                  </div>
                  <div className="text-xs text-[#8A7C6A]">
                    Unlocks at Farm Lv. {unlockLv}
                  </div>
                </div>
              );
            }

            if (!plot.cropId || !plot.plantedAt || !plot.readyAt) {
              const hasSeed = (state.seeds[selectedSeed] ?? 0) > 0;
              return (
                <div
                  key={plot.index}
                  className="rounded-2xl border border-[#DFD2BC] bg-[#F7F0E2] p-5 flex flex-col items-center justify-between text-center min-h-[185px]"
                >
                  <div className="text-xs font-medium text-[#7B6D5B]">
                    Soil Bed #{plot.index + 1} · Ready to Sow
                  </div>
                  <div className="w-12 h-12 rounded-full bg-[#EAE0CC] flex items-center justify-center text-[#8B7D6B]">
                    <Sprout className="w-6 h-6" />
                  </div>
                  <button
                    type="button"
                    disabled={busy || !hasSeed}
                    onClick={() => onPlant(plot.index, selectedSeed)}
                    className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:opacity-45 transition-colors cursor-pointer"
                  >
                    {hasSeed
                      ? `Plant ${CROPS[selectedSeed].name}`
                      : `Buy ${CROPS[selectedSeed].name} Seeds`}
                  </button>
                </div>
              );
            }

            const crop = CROPS[plot.cropId];
            const totalMs = Math.max(1000, plot.readyAt - plot.plantedAt);
            const remMs = Math.max(0, plot.readyAt - nowMs);
            const remSec = Math.ceil(remMs / 1000);
            const isReady = remMs <= 0;
            const pct = isReady
              ? 100
              : Math.min(99, Math.round(((totalMs - remMs) / totalMs) * 100));

            return (
              <div
                key={plot.index}
                className={`rounded-2xl border p-5 flex flex-col justify-between min-h-[185px] transition-colors ${
                  isReady
                    ? 'bg-[#F5FAEE] border-[#8FBF82]'
                    : 'bg-[#FFFDF9] border-[#E2D6C1]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#6B5F52]">Bed #{plot.index + 1}</div>
                    <h3 className="font-semibold text-sm text-[#2B2620]">
                      {crop.name}
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#4C7A49]">
                    {isReady ? 'RIPE' : `${remSec}s`}
                  </span>
                </div>

                <div className="my-2 flex justify-center">
                  <CropIcon
                    cropId={plot.cropId}
                    className={`w-12 h-12 ${isReady ? 'animate-gentle-bob' : ''}`}
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="w-full h-1.5 bg-[#EAE1CE] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#5C8D58] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {isReady ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onHarvest(plot.index)}
                      className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] transition-colors cursor-pointer"
                    >
                      Harvest (+{crop.sellPrice}g value)
                    </button>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        disabled={busy || plot.watered}
                        onClick={() => onWater(plot.index)}
                        className="py-1.5 px-2 rounded-lg text-xs font-medium bg-[#E9F3FA] text-[#285E8A] hover:bg-[#D8EBF7] disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <Droplets className="w-3 h-3" />
                        <span>{plot.watered ? 'Watered' : 'Water'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy || state.resources.fertilizer < 1}
                        onClick={() => onFertilize(plot.index)}
                        className="py-1.5 px-2 rounded-lg text-xs font-medium bg-[#F3ECE0] text-[#4A4137] hover:bg-[#E7DEC9] disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Compost</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Animal Barn Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2B2620]">
              Cozy Animal Barn
            </h2>
            <p className="text-sm text-[#6B5F52]">
              Barn animals produce artisan goods continuously and contribute to offline idle harvests.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#6B5F52]">Adopt choice:</span>
            <select
              value={selectedAnimalToBuy}
              onChange={(e) => setSelectedAnimalToBuy(e.target.value as AnimalId)}
              aria-label="Select animal to adopt"
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#FFFDF9] border border-[#D8CBB4] text-[#2B2620]"
            >
              {ALL_ANIMAL_IDS.map((aid) => {
                const a = ANIMALS[aid];
                return (
                  <option key={aid} value={aid}>
                    {a.name} ({a.buyCost}g · Lv.{a.unlockLevel}+)
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {state.pens.map((pen) => {
            if (!pen.unlocked) {
              return (
                <div
                  key={pen.index}
                  className="rounded-2xl border border-dashed border-[#D3C5AE] bg-[#F5EFE2] p-5 flex flex-col items-center justify-center text-center min-h-[175px] gap-2"
                >
                  <Lock className="w-5 h-5 text-[#8A7C6A]" />
                  <div className="text-xs font-semibold text-[#5A5045]">
                    Barn Pen #{pen.index + 1}
                  </div>
                  <div className="text-xs text-[#8A7C6A]">
                    Unlocks at Farm Lv. {pen.index}
                  </div>
                </div>
              );
            }

            if (!pen.animalId) {
              const cfg = ANIMALS[selectedAnimalToBuy];
              const canBuy =
                state.level >= cfg.unlockLevel && state.coins >= cfg.buyCost;
              return (
                <div
                  key={pen.index}
                  className="rounded-2xl border border-[#DFD2BC] bg-[#FFFDF9] p-5 flex flex-col items-center justify-between text-center min-h-[175px]"
                >
                  <div className="text-xs font-medium text-[#7B6D5B]">
                    Empty Pen #{pen.index + 1}
                  </div>
                  <AnimalIcon animalId={selectedAnimalToBuy} className="w-12 h-12 opacity-65" />
                  <button
                    type="button"
                    disabled={busy || !canBuy}
                    onClick={() => onBuyAnimal(pen.index, selectedAnimalToBuy)}
                    className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-[#C27848] text-white hover:bg-[#A96438] disabled:opacity-45 transition-colors cursor-pointer"
                  >
                    Adopt {cfg.name} ({cfg.buyCost}g)
                  </button>
                </div>
              );
            }

            const cfg = ANIMALS[pen.animalId];
            const elapsedSec = pen.lastCollectedAt
              ? Math.floor((nowMs - pen.lastCollectedAt) / 1000)
              : cfg.cycleSeconds;
            const readyQty = Math.min(
              5,
              pen.readyCount + Math.floor(elapsedSec / cfg.cycleSeconds)
            );
            const nextCycleIn =
              readyQty >= 5
                ? 0
                : Math.max(0, cfg.cycleSeconds - (elapsedSec % cfg.cycleSeconds));

            return (
              <div
                key={pen.index}
                className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-5 flex flex-col justify-between min-h-[175px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#6B5F52]">Pen #{pen.index + 1}</div>
                    <h3 className="font-semibold text-sm text-[#2B2620]">
                      {cfg.name}
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#925B0A]">
                    {readyQty > 0 ? `${readyQty} Ready` : `${nextCycleIn}s`}
                  </span>
                </div>

                <div className="my-2 flex justify-center">
                  <AnimalIcon animalId={pen.animalId} className="w-14 h-14 animate-gentle-bob" />
                </div>

                <button
                  type="button"
                  disabled={busy || readyQty < 1}
                  onClick={() => onCollectAnimal(pen.index)}
                  className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:opacity-45 transition-colors cursor-pointer"
                >
                  {readyQty > 0
                    ? `Collect ${readyQty}x ${cfg.productName}`
                    : `Producing (${nextCycleIn}s)`}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
