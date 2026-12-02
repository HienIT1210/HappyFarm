import React, { useState } from 'react';
import { Award, History, ShoppingBag } from 'lucide-react';
import {
  CROPS,
  EGG_CONFIGS,
  RESOURCE_META,
} from '../../shared/economy';
import {
  ALL_CROP_IDS,
  getNextOfflineUpgrade,
} from '../../shared/petHelpers';
import { EggType, PlayerFarmState, ResourceId } from '../../shared/types';
import { CropIcon, EggArtwork } from './ArtAssets';

interface ShopAndQuestsViewProps {
  state: PlayerFarmState;
  busy: boolean;
  initialTab?: 'shop' | 'quests' | 'history';
  onPurchase: (
    category: 'seed' | 'egg' | 'resource' | 'offline_cap',
    itemId: string,
    quantity?: number
  ) => Promise<void>;
  onClaimQuest: (questId: string) => Promise<void>;
}

const SHOP_EGGS: EggType[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const RESOURCE_IDS: ResourceId[] = [
  'sunDrops',
  'petTreats',
  'evolutionEssence',
  'fertilizer',
];

export const ShopAndQuestsView: React.FC<ShopAndQuestsViewProps> = ({
  state,
  busy,
  initialTab = 'shop',
  onPurchase,
  onClaimQuest,
}) => {
  const [subTab, setSubTab] = useState<'shop' | 'quests' | 'history'>(initialTab);
  const nextOffline = getNextOfflineUpgrade(state.offlineCapTier);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2D6C1] pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#2B2620]">
            Village Market & Homestead Quests
          </h1>
          <p className="text-sm text-[#6B5F52]">
            Purchase seeds, unlockable mystery eggs, pet treats, and complete quests for bonus eggs.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFE8D8] rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('shop')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              subTab === 'shop'
                ? 'bg-[#FFFDF9] text-[#2B2620] shadow-xs'
                : 'text-[#6B5F52] hover:text-[#2B2620]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Farm Shop</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('quests')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              subTab === 'quests'
                ? 'bg-[#FFFDF9] text-[#2B2620] shadow-xs'
                : 'text-[#6B5F52] hover:text-[#2B2620]'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Quests</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              subTab === 'history'
                ? 'bg-[#FFFDF9] text-[#2B2620] shadow-xs'
                : 'text-[#6B5F52] hover:text-[#2B2620]'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Reward Log</span>
          </button>
        </div>
      </div>

      {subTab === 'shop' && (
        <div className="space-y-8">
          {/* Offline Storage Upgrade */}
          <section className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#5C8D58]">
                Homestead Idle Capacity
              </div>
              <h2 className="font-display text-xl font-bold text-[#2B2620]">
                {nextOffline
                  ? `Upgrade Offline Harvest Storage to ${nextOffline.label}`
                  : 'Maximum 24-Hour Homestead Storage Unlocked'}
              </h2>
              <p className="text-xs text-[#6B5F52] mt-0.5">
                Collect passive crops, animal goods, resources, and mystery eggs across longer away sessions.
              </p>
            </div>
            {nextOffline && (
              <button
                type="button"
                disabled={busy || state.coins < nextOffline.upgradeCost}
                onClick={() => onPurchase('offline_cap', String(nextOffline.tier), 1)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:opacity-45 transition-colors cursor-pointer tabular-nums"
              >
                Upgrade ({nextOffline.upgradeCost}g)
              </button>
            )}
          </section>

          {/* Crop Seeds */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#2B2620]">
              Crop Seeds
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ALL_CROP_IDS.map((cid) => {
                const crop = CROPS[cid];
                const locked = state.level < crop.unlockLevel;
                return (
                  <div
                    key={cid}
                    className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <CropIcon cropId={cid} className="w-11 h-11" />
                      <div>
                        <div className="font-semibold text-sm text-[#2B2620]">
                          {crop.name}
                        </div>
                        <div className="text-xs text-[#6B5F52] tabular-nums">
                          {crop.growSeconds}s grow · Sells {crop.sellPrice}g
                        </div>
                        <div className="text-xs text-[#4C7A49] tabular-nums">
                          In pouch: {state.seeds[cid] ?? 0}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        disabled={busy || locked || state.coins < crop.seedCost}
                        onClick={() => onPurchase('seed', cid, 1)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:opacity-45 cursor-pointer tabular-nums"
                      >
                        {locked ? `Lv.${crop.unlockLevel}` : `Buy 1 (${crop.seedCost}g)`}
                      </button>
                      <button
                        type="button"
                        disabled={busy || locked || state.coins < crop.seedCost * 5}
                        onClick={() => onPurchase('seed', cid, 5)}
                        className="px-3 py-1 rounded-lg text-xs font-medium bg-[#EFE8D8] text-[#2B2620] hover:bg-[#E4DAC4] disabled:opacity-45 cursor-pointer tabular-nums"
                      >
                        x5 ({crop.seedCost * 5}g)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Mystery Eggs in Shop */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#2B2620]">
              Mystery Eggs
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SHOP_EGGS.map((et) => {
                const cfg = EGG_CONFIGS[et];
                const price = cfg.shopPrice ?? 0;
                const locked = state.level < cfg.unlockLevel;
                return (
                  <div
                    key={et}
                    className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <EggArtwork eggType={et} size="sm" />
                      <div>
                        <div className="font-semibold text-sm text-[#2B2620]">
                          {cfg.name}
                        </div>
                        <div className="text-xs text-[#6B5F52]">
                          {cfg.rarity} · Unlocks Lv.{cfg.unlockLevel}
                        </div>
                        <div className="text-xs text-[#4C7A49] tabular-nums">
                          Owned: {state.eggs[et] ?? 0}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busy || locked || state.coins < price}
                      onClick={() => onPurchase('egg', et, 1)}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#D99B16] text-white hover:bg-[#BE8510] disabled:opacity-45 cursor-pointer tabular-nums whitespace-nowrap"
                    >
                      {locked ? `Lv.${cfg.unlockLevel}` : `Buy ${price}g`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Resources */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#2B2620]">
              Supplies & Care Resources
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {RESOURCE_IDS.map((rid) => {
                const meta = RESOURCE_META[rid];
                return (
                  <div
                    key={rid}
                    className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-semibold text-sm text-[#2B2620]">
                        {meta.name}{' '}
                        <span className="text-xs font-normal text-[#6B5F52] tabular-nums">
                          (Owned: {state.resources[rid]})
                        </span>
                      </div>
                      <p className="text-xs text-[#6B5F52] mt-0.5">
                        {meta.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy || state.coins < meta.unitPrice}
                        onClick={() => onPurchase('resource', rid, 1)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:opacity-45 cursor-pointer tabular-nums"
                      >
                        +1 ({meta.unitPrice}g)
                      </button>
                      <button
                        type="button"
                        disabled={busy || state.coins < meta.unitPrice * 5}
                        onClick={() => onPurchase('resource', rid, 5)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#EFE8D8] text-[#2B2620] hover:bg-[#E4DAC4] disabled:opacity-45 cursor-pointer tabular-nums"
                      >
                        +5 ({meta.unitPrice * 5}g)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {subTab === 'quests' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.quests.map((q) => {
            const complete = q.progress >= q.target;
            const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
            return (
              <div
                key={q.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                  complete && !q.claimed
                    ? 'bg-[#FFF9E8] border-[#DFB958]'
                    : 'bg-[#FFFDF9] border-[#E2D6C1]'
                }`}
              >
                <div>
                  <div className="text-xs font-semibold text-[#5C8D58] capitalize">
                    {q.category} Quest
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#2B2620] mt-0.5">
                    {q.title}
                  </h3>
                  <p className="text-sm text-[#5A5045] mt-1">{q.description}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-[#2B2620] tabular-nums">
                    <span>Progress</span>
                    <span>
                      {q.progress}/{q.target}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#EAE1CE] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#5C8D58] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFE8D8] flex items-center justify-between gap-3">
                  <div className="text-xs font-medium text-[#5A5045] tabular-nums">
                    +{q.rewardCoins}g · +{q.rewardXp} XP
                    {q.rewardEgg &&
                      ` · ${q.rewardEgg.count}x ${EGG_CONFIGS[q.rewardEgg.type].name}`}
                    {q.rewardResource &&
                      ` · ${q.rewardResource.amount}x ${RESOURCE_META[q.rewardResource.id].name}`}
                  </div>

                  {q.claimed ? (
                    <span className="text-xs font-semibold text-[#4C7A49]">
                      Claimed
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || !complete}
                      onClick={() => onClaimQuest(q.id)}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#D99B16] text-white hover:bg-[#BE8510] disabled:opacity-45 cursor-pointer"
                    >
                      Claim Reward
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'history' && (
        <div className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFE8D8]">
            <h2 className="font-display text-lg font-bold text-[#2B2620]">
              Claim & Transaction History
            </h2>
          </div>
          <div className="divide-y divide-[#EFE8D8]">
            {state.claimHistory.map((entry) => (
              <div
                key={entry.id}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <div>
                  <span className="font-semibold text-[#2B2620]">{entry.summary}</span>
                  <span className="ml-2 text-xs text-[#925B0A] tabular-nums">
                    +{entry.coinsEarned}g
                  </span>
                </div>
                <span className="text-xs text-[#6B5F52] tabular-nums">
                  {new Date(entry.claimedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
