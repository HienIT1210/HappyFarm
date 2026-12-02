import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { PET_SPECIES } from '../../shared/economy';
import { computePetBonuses, xpForNextFarmLevel } from '../../shared/petHelpers';
import { OfflineRewardPreview, PlayerFarmState } from '../../shared/types';
import { PetAvatar } from './ArtAssets';

export type NavTab = 'farm' | 'eggs' | 'pets' | 'events' | 'market';

interface TopNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  state: PlayerFarmState;
  offlinePreview: OfflineRewardPreview | null;
  onOpenIdlePopup: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'farm', label: 'Farm' },
  { id: 'eggs', label: 'Egg Garden' },
  { id: 'pets', label: 'Pets' },
  { id: 'events', label: 'Events' },
  { id: 'market', label: 'Shop & Quests' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  state,
  offlinePreview,
  onOpenIdlePopup,
  soundEnabled,
  onToggleSound,
}) => {
  const bonuses = computePetBonuses(state);
  const xpNeeded = xpForNextFarmLevel(state.level);
  const xpPct = Math.min(100, Math.round((state.xp / xpNeeded) * 100));
  const readyEggsCount = state.incubators.filter(
    (s) => s.eggType && s.completesAt && Date.now() >= s.completesAt
  ).length;
  const activeEventsCount = state.events.filter(
    (e) => e.status === 'active' || (e.status === 'completed' && !e.rewardClaimed)
  ).length;

  return (
    <div className="sticky top-0 z-30 bg-[#FAF6EE]/95 backdrop-blur-sm border-b border-[#E5DCCB]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('farm')}
          className="font-display text-2xl font-bold tracking-tight text-[#2B2620] whitespace-nowrap shrink-0 hover:text-[#4C7A49] transition-colors cursor-pointer"
        >
          Happy Farm
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#6B5F52]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const suffix =
              item.id === 'eggs' && readyEggsCount > 0
                ? ` (${readyEggsCount})`
                : item.id === 'events' && activeEventsCount > 0
                  ? ` (${activeEventsCount})`
                  : '';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-[#5C8D58] text-[#2B2620] font-semibold'
                    : 'border-transparent hover:text-[#2B2620] hover:border-[#D5C9B4]'
                }`}
              >
                {item.label}
                {suffix && (
                  <span className="ml-1 text-[#C26A3E] tabular-nums font-semibold">
                    {suffix}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenIdlePopup}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-[0.98] cursor-pointer ${
              offlinePreview?.eligible
                ? 'bg-[#5C8D58] text-white hover:bg-[#4C7848] shadow-sm'
                : 'bg-[#EFE8D8] text-[#2B2620] hover:bg-[#E5DCCB]'
            }`}
          >
            {offlinePreview?.eligible
              ? `Collect Idle (+${offlinePreview.totalCoins}g)`
              : 'Idle Rewards'}
          </button>
        </div>
      </header>

      {/* Mobile Nav Row */}
      <div className="md:hidden border-t border-[#ECE4D5] px-3 py-1.5 flex items-center gap-2 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#5C8D58] text-white'
                  : 'text-[#6B5F52] hover:bg-[#EFE8D8]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Homestead Ledger Strip (Unboxed clean tabular metrics + Active Pets) */}
      <div className="border-t border-[#ECE4D5] bg-[#FFFDF9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#5A5045] tabular-nums">
            <span className="font-semibold text-[#925B0A]">
              Coins {state.coins.toLocaleString()}
            </span>
            <span aria-hidden="true" className="text-[#D2C6B2]">·</span>
            <span>
              Sun Drops <strong className="text-[#2B2620]">{state.resources.sunDrops}</strong>
            </span>
            <span aria-hidden="true" className="text-[#D2C6B2]">·</span>
            <span>
              Pet Treats <strong className="text-[#2B2620]">{state.resources.petTreats}</strong>
            </span>
            <span aria-hidden="true" className="text-[#D2C6B2]">·</span>
            <span>
              Essence <strong className="text-[#2B2620]">{state.resources.evolutionEssence}</strong>
            </span>
            <span aria-hidden="true" className="text-[#D2C6B2]">·</span>
            <span className="inline-flex items-center gap-2">
              <span>
                Farm Lv. <strong className="text-[#2B2620]">{state.level}</strong>
              </span>
              <span className="w-16 h-1.5 bg-[#EAE2D3] rounded-full overflow-hidden inline-block">
                <span
                  className="block h-full bg-[#5C8D58] transition-all"
                  style={{ width: `${xpPct}%` }}
                />
              </span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Equipped Companion Mini Strip */}
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#6B5F52]">
              <span>Companions:</span>
              {state.equippedPetUids.length === 0 ? (
                <span>None equipped</span>
              ) : (
                <div className="flex items-center gap-1.5">
                  {state.equippedPetUids.map((uid) => {
                    const pet = state.pets.find((p) => p.uid === uid);
                    if (!pet) return null;
                    const sp = PET_SPECIES[pet.speciesId];
                    return (
                      <button
                        key={uid}
                        type="button"
                        onClick={() => onSelectTab('pets')}
                        title={`${sp?.name} (Lv.${pet.level})`}
                        className="inline-flex items-center gap-1 pr-1.5 rounded-md hover:bg-[#F3ECE0] transition-colors cursor-pointer"
                      >
                        <PetAvatar
                          speciesId={pet.speciesId}
                          evolutionStage={pet.evolutionStage}
                          size="xs"
                        />
                        <span className="text-[#2B2620] font-medium">
                          {sp?.evolutions[pet.evolutionStage - 1]?.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              {(bonuses.cropSpeedPct > 0 || bonuses.coinBoostPct > 0) && (
                <span className="text-[#4C7A49] font-medium tabular-nums">
                  +{bonuses.cropSpeedPct}% Grow · +{bonuses.coinBoostPct}% Gold
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="p-1.5 rounded-md text-[#6B5F52] hover:bg-[#EFE8D8] hover:text-[#2B2620] transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
