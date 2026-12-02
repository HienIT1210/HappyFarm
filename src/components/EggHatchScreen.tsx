import React, { useEffect, useState } from 'react';
import { Sparkles, Star } from 'lucide-react';
import { EGG_CONFIGS, PET_SPECIES, RARITY_COLORS } from '../../shared/economy';
import { getPetEffectiveStats, getPetSkillValue } from '../../shared/petHelpers';
import { HatchResult } from '../../server/gameEngine';
import { cozyAudio } from '../game/sound';
import { EggArtwork, PetAvatar } from './ArtAssets';

interface EggHatchScreenProps {
  hatchResult: HatchResult | null;
  onClose: () => void;
  onInspectPets: () => void;
}

type HatchPhase = 'approaching' | 'shaking' | 'cracking' | 'bursting' | 'revealed';

export const EggHatchScreen: React.FC<EggHatchScreenProps> = ({
  hatchResult,
  onClose,
  onInspectPets,
}) => {
  const [phase, setPhase] = useState<HatchPhase>('approaching');

  useEffect(() => {
    if (!hatchResult) return;
    setPhase('approaching');

    const rarity = hatchResult.entry.rarity;
    const isHigh = rarity === 'Epic' || rarity === 'Legendary' || rarity === 'Mythical';
    const extraDelay = isHigh ? 280 : 0;

    const t1 = setTimeout(() => {
      setPhase('shaking');
      cozyAudio.playEggWobble();
    }, 320);

    const t2 = setTimeout(() => {
      setPhase('cracking');
      cozyAudio.playEggCrack();
    }, 1250 + extraDelay);

    const t3 = setTimeout(() => {
      setPhase('bursting');
    }, 2150 + extraDelay * 1.4);

    const t4 = setTimeout(() => {
      setPhase('revealed');
      cozyAudio.playHatchFanfare(isHigh);
    }, 2680 + extraDelay * 1.4);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [hatchResult]);

  if (!hatchResult) return null;

  const eggCfg = EGG_CONFIGS[hatchResult.eggType];
  const rarityStyle = RARITY_COLORS[hatchResult.entry.rarity];
  const species = hatchResult.newPet ? PET_SPECIES[hatchResult.newPet.speciesId] : null;
  const stats = hatchResult.newPet ? getPetEffectiveStats(hatchResult.newPet) : null;
  const skillVal = hatchResult.newPet ? getPetSkillValue(hatchResult.newPet) : 0;

  const isIntense =
    eggCfg.rarity === 'Rare' ||
    eggCfg.rarity === 'Epic' ||
    eggCfg.rarity === 'Legendary' ||
    eggCfg.rarity === 'Mythical';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/90 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Egg Hatching Stage"
    >
      {/* Ambient Rarity Spotlight */}
      <div
        className="pointer-events-none absolute w-[480px] h-[480px] rounded-full blur-3xl opacity-55 transition-opacity duration-500"
        style={{ background: eggCfg.glowColor }}
      />

      {/* Rotating Sunbeams for Epic / Legendary / Mythical or Revealed */}
      {(phase === 'bursting' || phase === 'revealed' || isIntense) && (
        <div className="pointer-events-none absolute w-[540px] h-[540px] opacity-25 animate-ray-spin">
          <svg viewBox="0 0 200 200" className="w-full h-full">
            {Array.from({ length: 12 }).map((_, i) => (
              <polygon
                key={i}
                points="100,100 92,0 108,0"
                fill={rarityStyle.bar}
                transform={`rotate(${i * 30} 100 100)`}
              />
            ))}
          </svg>
        </div>
      )}

      {/* Light Flash Burst */}
      {phase === 'bursting' && (
        <div
          className="pointer-events-none absolute w-72 h-72 rounded-full animate-burst-flash"
          style={{ background: '#FFFDF2' }}
        />
      )}

      <div className="relative z-10 w-full max-w-md flex flex-col items-center text-center">
        {phase !== 'revealed' ? (
          <div className="py-12 flex flex-col items-center">
            <div
              className={`transition-transform duration-500 ${
                phase === 'approaching'
                  ? 'scale-75 opacity-70 translate-y-6'
                  : phase === 'shaking'
                    ? isIntense
                      ? 'animate-egg-shake-intense'
                      : 'animate-egg-wobble'
                    : phase === 'cracking'
                      ? 'animate-egg-shake-intense'
                      : 'scale-125 opacity-0'
              }`}
            >
              <EggArtwork
                eggType={hatchResult.eggType}
                size="xl"
                preferSvg
                crackLevel={phase === 'cracking' ? 2 : phase === 'shaking' ? 1 : 0}
              />
            </div>

            <div className="mt-8 space-y-1">
              <p className="text-xs font-medium text-[#E5DCCB]">
                {eggCfg.name} · {eggCfg.rarity} Rarity
              </p>
              <h2 className="font-display text-2xl font-bold text-[#FFFDF9]">
                {phase === 'approaching' && 'Placing egg onto the warm nest...'}
                {phase === 'shaking' && 'Something is stirring inside!'}
                {phase === 'cracking' && 'Shell cracks are glowing!'}
                {phase === 'bursting' && 'Hatching now!'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setPhase('revealed')}
              className="mt-6 text-xs text-[#D5C9B4] hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Skip animation
            </button>
          </div>
        ) : (
          <div className="w-full bg-[#FFFDF9] border border-[#E2D6C1] rounded-2xl p-6 shadow-2xl space-y-5">
            {/* Rarity & Discovery Header */}
            <div className="space-y-1">
              <div className="flex items-center justify-center gap-2 text-xs font-semibold">
                <span style={{ color: rarityStyle.text }}>
                  {hatchResult.entry.rarity} Discovery
                </span>
                {hatchResult.isNewSpecies && (
                  <>
                    <span aria-hidden="true" className="text-[#C7B9A1]">·</span>
                    <span className="text-[#C26A3E] inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      New Species!
                    </span>
                  </>
                )}
              </div>
              <h2 className="font-display text-3xl font-bold text-[#2B2620]">
                {species ? species.name : hatchResult.entry.label}
              </h2>
            </div>

            {/* Revealed Visual */}
            <div
              className="mx-auto w-44 h-44 rounded-2xl flex items-center justify-center border"
              style={{
                backgroundColor: rarityStyle.bg,
                borderColor: rarityStyle.border,
              }}
            >
              {hatchResult.newPet ? (
                <PetAvatar
                  speciesId={hatchResult.newPet.speciesId}
                  evolutionStage={hatchResult.newPet.evolutionStage}
                  size="xl"
                  className="animate-gentle-bob"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 p-4">
                  <Sparkles className="w-12 h-12" style={{ color: rarityStyle.bar }} />
                  <span className="font-semibold text-sm text-[#2B2620]">
                    {hatchResult.entry.label}
                  </span>
                </div>
              )}
            </div>

            {/* Pet Stats & Skill */}
            {species && stats ? (
              <div className="space-y-3 text-left">
                <p className="text-sm text-[#5A5045] text-center">
                  {species.description}
                </p>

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

                <div className="bg-[#F3F8F1] border border-[#CFE0CA] rounded-xl p-3 text-xs text-[#345B31] flex items-center justify-between">
                  <span className="font-semibold">{species.skillLabel}</span>
                  <span className="font-bold tabular-nums">+{skillVal}% Bonus</span>
                </div>

                <p className="text-xs text-center text-[#6B5F52]">
                  Added to your Pet Collection Book
                </p>
              </div>
            ) : (
              <p className="text-sm text-[#5A5045]">
                Bonus farm resources added straight to your Homestead storage!
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 pt-1">
              {hatchResult.newPet && (
                <button
                  type="button"
                  onClick={onInspectPets}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#EFE8D8] text-[#2B2620] hover:bg-[#E4DAC4] transition-colors cursor-pointer"
                >
                  View Pets
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] transition-colors cursor-pointer"
              >
                Continue
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
