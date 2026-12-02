import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, Combine, History, Shield, Sparkles, X } from 'lucide-react';
import {
  ECONOMY_LIMITS,
  EGG_CONFIGS,
  PET_SPECIES,
  RARITY_COLORS,
  RARITY_ORDER,
  getPublishedRarityRates,
} from '../../shared/economy';
import {
  computePetBonuses,
  getPetEffectiveStats,
  getPetLevelUpCost,
  getPetSkillValue,
} from '../../shared/petHelpers';
import { EggType, PetInstance, PetRarity, PlayerFarmState } from '../../shared/types';
import { PetAvatar } from './ArtAssets';

interface PetCenterViewProps {
  state: PlayerFarmState;
  busy: boolean;
  initialTab?: PetSubTab;
  onEquipToggle: (petUid: string, equip: boolean) => Promise<void>;
  onUpgradePet: (petUid: string) => Promise<void>;
  onEvolvePet: (petUid: string) => Promise<void>;
  onFusePets: (petUids: string[]) => Promise<PetInstance | null>;
}

type PetSubTab = 'roster' | 'book' | 'fusion' | 'history';

export const PetCenterView: React.FC<PetCenterViewProps> = ({
  state,
  busy,
  initialTab = 'roster',
  onEquipToggle,
  onUpgradePet,
  onEvolvePet,
  onFusePets,
}) => {
  const [subTab, setSubTab] = useState<PetSubTab>(initialTab);
  const [rarityFilter, setRarityFilter] = useState<PetRarity | 'All'>('All');
  const [selectedPetUid, setSelectedPetUid] = useState<string | null>(null);
  const [fusionUids, setFusionUids] = useState<string[]>([]);
  const [forgedShowcase, setForgedShowcase] = useState<PetInstance | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);

  const bonuses = useMemo(() => computePetBonuses(state), [state]);
  const selectedPet = state.pets.find((p) => p.uid === selectedPetUid) ?? null;

  const filteredPets = useMemo(() => {
    const list = [...state.pets].sort((a, b) => {
      const ra = RARITY_ORDER.indexOf(PET_SPECIES[a.speciesId]?.rarity ?? 'Common');
      const rb = RARITY_ORDER.indexOf(PET_SPECIES[b.speciesId]?.rarity ?? 'Common');
      if (rb !== ra) return rb - ra;
      return b.level - a.level;
    });
    if (rarityFilter === 'All') return list;
    return list.filter((p) => PET_SPECIES[p.speciesId]?.rarity === rarityFilter);
  }, [state.pets, rarityFilter]);

  const fusionBaseRarity: PetRarity | null = useMemo(() => {
    if (fusionUids.length === 0) return null;
    const first = state.pets.find((p) => p.uid === fusionUids[0]);
    return first ? PET_SPECIES[first.speciesId]?.rarity ?? null : null;
  }, [fusionUids, state.pets]);

  const toggleFusionSelection = (uid: string) => {
    if (fusionUids.includes(uid)) {
      setFusionUids((prev) => prev.filter((id) => id !== uid));
      return;
    }
    if (fusionUids.length >= 3) return;
    const pet = state.pets.find((p) => p.uid === uid);
    if (!pet) return;
    const rarity = PET_SPECIES[pet.speciesId]?.rarity;
    if (rarity === 'Mythical') return;
    if (fusionBaseRarity && rarity !== fusionBaseRarity) return;
    setFusionUids((prev) => [...prev, uid]);
  };

  const handleFuse = async () => {
    if (fusionUids.length !== 3) return;
    const forged = await onFusePets(fusionUids);
    setFusionUids([]);
    if (forged) {
      setForgedShowcase(forged);
    }
  };

  const allSpecies = Object.values(PET_SPECIES);
  const discoveredCount = state.discoveredSpeciesIds.length;

  return (
    <div className="space-y-8">
      {/* Header Banner + Active Companion Team */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#E2D6C1] bg-[#FFFDF9] flex flex-col">
          <div className="relative h-44 bg-[#EFE8D8]">
            {!bannerFailed ? (
              <img
                src="/src/assets/images/pet_companion_showcase_1796118361006.jpg"
                alt="Happy Farm Pet Companions"
                referrerPolicy="no-referrer"
                onError={() => setBannerFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#F7ECC8] to-[#F3DBD0]" />
            )}
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#6B5F52]">
                Collection {discoveredCount}/{allSpecies.length} Species · Roster {state.pets.length}/{ECONOMY_LIMITS.MAX_PET_ROSTER}
              </p>
              <h1 className="font-display text-2xl font-bold text-[#2B2620] mt-0.5">
                Pet Sanctuary
              </h1>
              <p className="text-sm text-[#5A5045] mt-1">
                Equip up to 3 farm companions to accelerate crops, boost barn yields, and increase mystery egg discoveries.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#EFE8D8] text-xs tabular-nums">
              <div>
                <span className="text-[#6B5F52] block">Crop Speed</span>
                <strong className="text-[#4C7A49]">+{bonuses.cropSpeedPct}%</strong>
              </div>
              <div>
                <span className="text-[#6B5F52] block">Sale Gold</span>
                <strong className="text-[#925B0A]">+{bonuses.coinBoostPct}%</strong>
              </div>
              <div>
                <span className="text-[#6B5F52] block">Egg Luck</span>
                <strong className="text-[#673196]">+{bonuses.eggLuckPct}%</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Active Companion Slots (3 Slots) */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#2B2620]">
                Active Farm Companions ({state.equippedPetUids.length}/3)
              </h2>
              <p className="text-xs text-[#6B5F52]">
                Equipped companions work on your farm and forage bonus treasures while you are away.
              </p>
            </div>
            <div className="text-xs text-[#5A5045] tabular-nums">
              Barn +{bonuses.animalYieldPct}% · Items +{bonuses.itemLuckPct}% · XP +{bonuses.xpBoostPct}%
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[0, 1, 2].map((slotIdx) => {
              const uid = state.equippedPetUids[slotIdx];
              const pet = state.pets.find((p) => p.uid === uid);
              if (!pet) {
                return (
                  <div
                    key={slotIdx}
                    className="rounded-xl border border-dashed border-[#D3C5AE] bg-[#FAF6EE] p-4 flex flex-col items-center justify-center text-center min-h-[168px]"
                  >
                    <Shield className="w-5 h-5 text-[#A49580]" />
                    <div className="text-xs font-semibold text-[#5A5045] mt-2">
                      Companion Slot #{slotIdx + 1}
                    </div>
                    <div className="text-xs text-[#8A7C6A] mt-0.5">
                      Equip a pet below
                    </div>
                  </div>
                );
              }
              const sp = PET_SPECIES[pet.speciesId];
              const stageInfo = sp.evolutions[pet.evolutionStage - 1];
              const rs = RARITY_COLORS[sp.rarity];
              return (
                <div
                  key={uid}
                  className="rounded-xl border p-4 flex flex-col items-center text-center justify-between min-h-[168px]"
                  style={{ backgroundColor: rs.bg, borderColor: rs.border }}
                >
                  <div className="w-full flex items-center justify-between text-xs">
                    <span className="font-semibold" style={{ color: rs.text }}>
                      {sp.rarity}
                    </span>
                    <span className="font-mono font-semibold text-[#2B2620] tabular-nums">
                      Lv.{pet.level}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPetUid(pet.uid)}
                    className="cursor-pointer hover:scale-105 transition-transform"
                  >
                    <PetAvatar
                      speciesId={pet.speciesId}
                      evolutionStage={pet.evolutionStage}
                      size="md"
                    />
                  </button>
                  <div className="w-full">
                    <div className="font-semibold text-sm text-[#2B2620] truncate">
                      {stageInfo.name}
                    </div>
                    <div className="text-xs text-[#4C7A49] font-medium tabular-nums">
                      +{getPetSkillValue(pet)}% {sp.skillLabel}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onEquipToggle(pet.uid, false)}
                      className="mt-2 w-full py-1.5 rounded-lg text-xs font-semibold bg-[#FFFDF9] text-[#5A5045] border border-[#DFD3BE] hover:bg-[#F3ECE0] transition-colors cursor-pointer"
                    >
                      Unequip
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2D6C1] pb-3">
        <div className="flex items-center gap-1 p-1 bg-[#EFE8D8] rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('roster')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'roster'
                ? 'bg-[#FFFDF9] text-[#2B2620] shadow-xs'
                : 'text-[#6B5F52] hover:text-[#2B2620]'
            }`}
          >
            Pet Inventory ({state.pets.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('book')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              subTab === 'book'
                ? 'bg-[#FFFDF9] text-[#2B2620] shadow-xs'
                : 'text-[#6B5F52] hover:text-[#2B2620]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Collection Book</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('fusion')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              subTab === 'fusion'
                ? 'bg-[#FFFDF9] text-[#2B2620] shadow-xs'
                : 'text-[#6B5F52] hover:text-[#2B2620]'
            }`}
          >
            <Combine className="w-4 h-4" />
            <span>Pet Fusion</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              subTab === 'history'
                ? 'bg-[#FFFDF9] text-[#2B2620] shadow-xs'
                : 'text-[#6B5F52] hover:text-[#2B2620]'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Hatch Log</span>
          </button>
        </div>

        {subTab === 'roster' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...RARITY_ORDER] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRarityFilter(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  rarityFilter === r
                    ? 'bg-[#5C8D58] text-white'
                    : 'bg-[#F3ECE0] text-[#5A5045] hover:bg-[#E7DEC9]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Sub-tab 1: Pet Inventory */}
      {subTab === 'roster' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredPets.map((pet) => {
            const sp = PET_SPECIES[pet.speciesId];
            if (!sp) return null;
            const stageInfo = sp.evolutions[pet.evolutionStage - 1];
            const rs = RARITY_COLORS[sp.rarity];
            const isEquipped = state.equippedPetUids.includes(pet.uid);
            const skillVal = getPetSkillValue(pet);
            const lvlCost = getPetLevelUpCost(pet.level);

            return (
              <div
                key={pet.uid}
                className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium flex items-center gap-1.5">
                      <span className="font-semibold" style={{ color: rs.text }}>
                        {sp.rarity}
                      </span>
                      <span aria-hidden="true" className="text-[#C7B9A1]">·</span>
                      <span className="text-[#6B5F52] tabular-nums">
                        Stage {pet.evolutionStage}/3
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#2B2620]">
                      {stageInfo.name}
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#2B2620] tabular-nums">
                    Lv.{pet.level}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPetUid(pet.uid)}
                  className="mx-auto py-2 rounded-xl w-full flex justify-center transition-colors hover:bg-[#FAF6EE] cursor-pointer"
                  style={{ backgroundColor: `${rs.bg}80` }}
                >
                  <PetAvatar
                    speciesId={pet.speciesId}
                    evolutionStage={pet.evolutionStage}
                    size="md"
                  />
                </button>

                <div className="text-xs text-[#5A5045] space-y-1">
                  <div className="flex items-center justify-between">
                    <span>{sp.skillLabel}</span>
                    <strong className="text-[#4C7A49] tabular-nums">+{skillVal}%</strong>
                  </div>
                  <div className="flex items-center justify-between text-[#6B5F52]">
                    <span>Next Lv Cost</span>
                    <span className="tabular-nums">
                      {pet.level >= 15 ? 'Max Lv' : `${lvlCost.treats} Treats · ${lvlCost.coins}g`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EFE8D8]">
                  <button
                    type="button"
                    onClick={() => setSelectedPetUid(pet.uid)}
                    className="py-2 px-3 rounded-lg text-xs font-semibold bg-[#F3ECE0] text-[#2B2620] hover:bg-[#E7DEC9] transition-colors cursor-pointer"
                  >
                    Details & Upgrade
                  </button>
                  <button
                    type="button"
                    disabled={
                      busy ||
                      (!isEquipped &&
                        state.equippedPetUids.length >= ECONOMY_LIMITS.MAX_EQUIPPED_PETS)
                    }
                    onClick={() => onEquipToggle(pet.uid, !isEquipped)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
                      isEquipped
                        ? 'bg-[#FAF2DC] text-[#8E5C0A] border border-[#EAD49B] hover:bg-[#F3E5BE]'
                        : 'bg-[#5C8D58] text-white hover:bg-[#4B7648]'
                    }`}
                  >
                    {isEquipped ? 'Unequip' : 'Equip'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-tab 2: Pet Collection Book & Published Rarity Rates */}
      {subTab === 'book' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {allSpecies.map((sp) => {
              const discovered = state.discoveredSpeciesIds.includes(sp.id);
              const rs = RARITY_COLORS[sp.rarity];
              return (
                <div
                  key={sp.id}
                  className={`rounded-2xl border p-5 space-y-3 ${
                    discovered
                      ? 'bg-[#FFFDF9] border-[#E2D6C1]'
                      : 'bg-[#F4EFE4] border-[#E5DCCB] opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold" style={{ color: rs.text }}>
                        {sp.rarity} · {sp.skillLabel}
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#2B2620]">
                        {discovered ? sp.name : 'Undiscovered Companion'}
                      </h3>
                    </div>
                    <span className="text-xs font-medium text-[#6B5F52]">
                      {discovered ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className={discovered ? '' : 'grayscale opacity-40'}>
                      <PetAvatar speciesId={sp.id} evolutionStage={1} size="md" />
                    </div>
                    <div className="text-xs text-[#5A5045] space-y-1">
                      <p>{discovered ? sp.description : 'Hatch mystery eggs to unlock this entry.'}</p>
                      <div className="text-[#6B5F52]">
                        Forms: {sp.evolutions.map((e) => (discovered ? e.name : '???')).join(' → ')}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Published Pet Rarity Drop Rate Matrix */}
          <div className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-6 space-y-4">
            <div>
              <h3 className="font-display text-xl font-bold text-[#2B2620]">
                Published Pet Rarity Drop Rates
              </h3>
              <p className="text-xs text-[#6B5F52]">
                Every egg pool sums to 100.0% and is rolled exclusively on the server.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-[#E5DCCB] text-[#6B5F52]">
                    <th className="py-2.5 pr-4 font-semibold">Egg Type</th>
                    {RARITY_ORDER.map((r) => (
                      <th key={r} className="py-2.5 px-3 font-semibold text-right">
                        {r}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8D8]">
                  {(Object.keys(EGG_CONFIGS) as EggType[]).map((et) => {
                    const rates = getPublishedRarityRates(et);
                    return (
                      <tr key={et}>
                        <td className="py-2.5 pr-4 font-semibold text-[#2B2620]">
                          {EGG_CONFIGS[et].name}
                        </td>
                        {RARITY_ORDER.map((r) => (
                          <td key={r} className="py-2.5 px-3 text-right text-[#5A5045]">
                            {rates[r] > 0 ? `${rates[r].toFixed(1)}%` : '—'}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 3: Pet Fusion */}
      {subTab === 'fusion' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-1 max-w-xl">
              <h3 className="font-display text-xl font-bold text-[#2B2620]">
                Pet Fusion Altar
              </h3>
              <p className="text-sm text-[#5A5045]">
                Select 3 pets of the exact same rarity (Common through Legendary) to fuse them into 1 guaranteed companion of the next higher rarity tier.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="text-xs text-[#6B5F52] tabular-nums">
                Selected: <strong className="text-[#2B2620]">{fusionUids.length}/3</strong>
                {fusionBaseRarity && (
                  <span>
                    {' '}
                    · {fusionBaseRarity} →{' '}
                    <strong className="text-[#673196]">
                      {RARITY_ORDER[RARITY_ORDER.indexOf(fusionBaseRarity) + 1]}
                    </strong>{' '}
                    ({120 * (RARITY_ORDER.indexOf(fusionBaseRarity) + 1)}g)
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={busy || fusionUids.length !== 3}
                onClick={handleFuse}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#8E52C9] text-white hover:bg-[#7740B0] disabled:opacity-45 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>Fuse Pets</span>
              </button>
            </div>
          </div>

          {forgedShowcase && (
            <div className="rounded-2xl border border-[#C5A3E6] bg-[#F6EFFC] p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <PetAvatar speciesId={forgedShowcase.speciesId} size="md" />
                <div>
                  <div className="text-xs font-semibold text-[#673196]">
                    Fusion Successful!
                  </div>
                  <div className="font-display text-xl font-bold text-[#2B2620]">
                    {PET_SPECIES[forgedShowcase.speciesId]?.name} ({PET_SPECIES[forgedShowcase.speciesId]?.rarity})
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForgedShowcase(null)}
                className="text-xs font-semibold text-[#673196] underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {state.pets.map((pet) => {
              const sp = PET_SPECIES[pet.speciesId];
              if (!sp) return null;
              const isSelected = fusionUids.includes(pet.uid);
              const isMythical = sp.rarity === 'Mythical';
              const incompatible =
                isMythical || (fusionBaseRarity !== null && sp.rarity !== fusionBaseRarity);

              return (
                <button
                  key={pet.uid}
                  type="button"
                  disabled={incompatible && !isSelected}
                  onClick={() => toggleFusionSelection(pet.uid)}
                  className={`rounded-xl border p-3 text-left transition-all cursor-pointer disabled:opacity-40 ${
                    isSelected
                      ? 'border-[#8E52C9] bg-[#F5EEFC] ring-2 ring-[#8E52C9]/30'
                      : 'border-[#E2D6C1] bg-[#FFFDF9] hover:border-[#C5B49A]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold" style={{ color: RARITY_COLORS[sp.rarity].text }}>
                      {sp.rarity}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-[#8E52C9]" />}
                  </div>
                  <div className="my-2 flex justify-center">
                    <PetAvatar
                      speciesId={pet.speciesId}
                      evolutionStage={pet.evolutionStage}
                      size="sm"
                    />
                  </div>
                  <div className="text-xs font-semibold text-[#2B2620] truncate">
                    {sp.evolutions[pet.evolutionStage - 1].name}
                  </div>
                  <div className="text-xs text-[#6B5F52] tabular-nums">Lv.{pet.level}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-tab 4: Hatch History Log */}
      {subTab === 'history' && (
        <div className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFE8D8] flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#2B2620]">
              Recent Egg Hatch History
            </h3>
            <span className="text-xs text-[#6B5F52] tabular-nums">
              Total Hatched: {state.totalEggsHatched}
            </span>
          </div>
          {state.hatchHistory.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6B5F52]">
              No eggs hatched yet. Visit the Mystery Egg Garden to hatch your first companion!
            </div>
          ) : (
            <div className="divide-y divide-[#EFE8D8]">
              {state.hatchHistory.map((h) => (
                <div
                  key={h.id}
                  className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <span className="font-semibold text-[#2B2620]">{h.resultLabel}</span>
                    <span className="ml-2 text-xs text-[#6B5F52]">
                      from {EGG_CONFIGS[h.eggType]?.name ?? h.eggType} ·{' '}
                      <strong style={{ color: RARITY_COLORS[h.rarity]?.text }}>
                        {h.rarity}
                      </strong>
                    </span>
                  </div>
                  <span className="text-xs text-[#6B5F52] tabular-nums">
                    {new Date(h.hatchedAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Pet Details & Upgrade/Evolution Modal */}
      {selectedPet && (
        <PetDetailsModal
          pet={selectedPet}
          state={state}
          busy={busy}
          onClose={() => setSelectedPetUid(null)}
          onUpgrade={() => onUpgradePet(selectedPet.uid)}
          onEvolve={() => onEvolvePet(selectedPet.uid)}
          onEquipToggle={(equip) => onEquipToggle(selectedPet.uid, equip)}
        />
      )}
    </div>
  );
};

interface PetDetailsModalProps {
  pet: PetInstance;
  state: PlayerFarmState;
  busy: boolean;
  onClose: () => void;
  onUpgrade: () => Promise<void>;
  onEvolve: () => Promise<void>;
  onEquipToggle: (equip: boolean) => Promise<void>;
}

const PetDetailsModal: React.FC<PetDetailsModalProps> = ({
  pet,
  state,
  busy,
  onClose,
  onUpgrade,
  onEvolve,
  onEquipToggle,
}) => {
  const sp = PET_SPECIES[pet.speciesId];
  if (!sp) return null;
  const rs = RARITY_COLORS[sp.rarity];
  const currentStage = sp.evolutions[pet.evolutionStage - 1];
  const nextStage =
    pet.evolutionStage === 1
      ? sp.evolutions[1]
      : pet.evolutionStage === 2
        ? sp.evolutions[2]
        : null;
  const stats = getPetEffectiveStats(pet);
  const skillVal = getPetSkillValue(pet);
  const lvlCost = getPetLevelUpCost(pet.level);
  const isEquipped = state.equippedPetUids.includes(pet.uid);

  const canUpgrade =
    pet.level < 15 &&
    state.resources.petTreats >= lvlCost.treats &&
    state.coins >= lvlCost.coins;

  const canEvolve =
    nextStage !== null &&
    pet.level >= nextStage.minLevel &&
    state.resources.evolutionEssence >= nextStage.essenceCost &&
    state.coins >= nextStage.coinCost;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2620]/55 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl bg-[#FFFDF9] border border-[#E2D6C1] rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div
          className="px-6 py-4 border-b border-[#E5DCCB] flex items-center justify-between"
          style={{ backgroundColor: rs.bg }}
        >
          <div>
            <div className="text-xs font-semibold" style={{ color: rs.text }}>
              {sp.rarity} · {currentStage.title} · Lv.{pet.level}/15
            </div>
            <h3 className="font-display text-2xl font-bold text-[#2B2620]">
              {currentStage.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#5A5045] hover:bg-white/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div
              className="w-36 h-36 rounded-2xl border flex items-center justify-center shrink-0"
              style={{ backgroundColor: rs.bg, borderColor: rs.border }}
            >
              <PetAvatar
                speciesId={pet.speciesId}
                evolutionStage={pet.evolutionStage}
                size="lg"
                className="animate-gentle-bob"
              />
            </div>
            <div className="space-y-3 flex-1">
              <p className="text-sm text-[#5A5045]">{sp.description}</p>
              <div className="grid grid-cols-3 gap-2 bg-[#FAF6EE] border border-[#E5DCCB] rounded-xl p-3 text-center tabular-nums">
                <div>
                  <div className="text-xs text-[#6B5F52]">Vitality</div>
                  <div className="text-base font-bold text-[#2B2620]">{stats.vitality}</div>
                </div>
                <div>
                  <div className="text-xs text-[#6B5F52]">Harvest</div>
                  <div className="text-base font-bold text-[#2B2620]">{stats.harvestPower}</div>
                </div>
                <div>
                  <div className="text-xs text-[#6B5F52]">Luck</div>
                  <div className="text-base font-bold text-[#2B2620]">{stats.luck}</div>
                </div>
              </div>
              <div className="bg-[#F3F8F1] border border-[#CFE0CA] rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between">
                <span className="font-semibold text-[#345B31]">{sp.skillLabel}</span>
                <span className="font-bold text-[#345B31] tabular-nums">+{skillVal}% Active</span>
              </div>
            </div>
          </div>

          {/* Evolution Path */}
          <div className="bg-[#FAF6EE] border border-[#E5DCCB] rounded-xl p-4 space-y-3">
            <div className="text-xs font-semibold text-[#5A5045]">
              Evolution Stages
            </div>
            <div className="grid grid-cols-3 gap-2">
              {sp.evolutions.map((evo) => {
                const active = pet.evolutionStage >= evo.stage;
                return (
                  <div
                    key={evo.stage}
                    className={`p-2.5 rounded-lg border text-center ${
                      active
                        ? 'bg-[#FFFDF9] border-[#5C8D58]'
                        : 'bg-[#F2ECE0] border-[#E2D6C1] opacity-65'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#2B2620]">
                      Stage {evo.stage}
                    </div>
                    <div className="text-xs text-[#5A5045] truncate">{evo.name}</div>
                    <div className="text-[11px] text-[#6B5F52] tabular-nums">
                      {evo.stage === 1 ? 'Base Form' : `Lv.${evo.minLevel}+ · ${evo.statMultiplier}x`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upgrade & Evolution Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#E2D6C1] bg-[#FFFDF9] p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#2B2620]">
                  Feed & Level Up
                </div>
                <div className="text-xs text-[#6B5F52] mt-0.5 tabular-nums">
                  {pet.level >= 15
                    ? 'Maximum level reached!'
                    : `Requires ${lvlCost.treats} Pet Treats & ${lvlCost.coins} Coins`}
                </div>
              </div>
              <button
                type="button"
                disabled={busy || !canUpgrade}
                onClick={onUpgrade}
                className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:opacity-45 transition-colors cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{pet.level >= 15 ? 'Max Level' : `Level Up to ${pet.level + 1}`}</span>
              </button>
            </div>

            <div className="rounded-xl border border-[#E2D6C1] bg-[#FFFDF9] p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-[#2B2620]">
                  Evolve Companion
                </div>
                <div className="text-xs text-[#6B5F52] mt-0.5 tabular-nums">
                  {nextStage
                    ? `Lv.${nextStage.minLevel}+ · ${nextStage.essenceCost} Essence · ${nextStage.coinCost}g`
                    : 'Final Evolution Form Unlocked'}
                </div>
              </div>
              <button
                type="button"
                disabled={busy || !canEvolve}
                onClick={onEvolve}
                className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-[#8E52C9] text-white hover:bg-[#7740B0] disabled:opacity-45 transition-colors cursor-pointer inline-flex items-center justify-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{nextStage ? `Evolve to ${nextStage.name}` : 'Max Evolution'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F5EFE2] border-t border-[#E5DCCB] flex items-center justify-between">
          <button
            type="button"
            disabled={
              busy ||
              (!isEquipped && state.equippedPetUids.length >= ECONOMY_LIMITS.MAX_EQUIPPED_PETS)
            }
            onClick={() => onEquipToggle(!isEquipped)}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#EFE8D8] text-[#2B2620] hover:bg-[#E2D6C1] disabled:opacity-45 cursor-pointer"
          >
            {isEquipped ? 'Unequip Companion' : 'Equip Companion'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg text-xs font-semibold bg-[#2B2620] text-white hover:bg-[#413930] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
