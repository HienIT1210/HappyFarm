import React, { useState } from 'react';
import { ANIMALS, EGG_CONFIGS, PET_SPECIES } from '../../shared/economy';
import { AnimalId, CropId, EggType } from '../../shared/types';
import { AI_ARTWORK_URLS } from '../game/spriteLoader';

interface EggArtworkProps {
  eggType: EggType;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  crackLevel?: 0 | 1 | 2;
  preferSvg?: boolean;
  className?: string;
}

const EGG_SIZES = {
  sm: 'w-12 h-12',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
  xl: 'w-44 h-44',
};

export const EggArtwork: React.FC<EggArtworkProps> = ({
  eggType,
  size = 'md',
  crackLevel = 0,
  preferSvg = false,
  className = '',
}) => {
  const cfg = EGG_CONFIGS[eggType];
  const [imgFailed, setImgFailed] = useState(false);

  const showGeneratedImg = Boolean(cfg.imageUrl && !imgFailed && !preferSvg && crackLevel === 0);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${EGG_SIZES[size]} ${className}`}
    >
      {showGeneratedImg ? (
        <img
          src={cfg.imageUrl}
          alt={cfg.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover rounded-2xl border border-[#E5DCCB] shadow-sm"
        />
      ) : (
        <svg viewBox="0 0 120 130" className="w-full h-full drop-shadow-sm">
          <defs>
            <linearGradient id={`eggGrad_${eggType}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
              <stop offset="30%" stopColor={cfg.primaryColor} />
              <stop offset="100%" stopColor={cfg.secondaryColor} />
            </linearGradient>
          </defs>

          {/* Cozy straw nest base */}
          <ellipse cx="60" cy="112" rx="40" ry="11" fill="#DFC285" stroke="#B68F4D" strokeWidth="2.5" />
          <path
            d="M25 111 Q42 120 60 116 Q78 120 95 111"
            fill="none"
            stroke="#9C7537"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Egg body */}
          <path
            d="M60 14 C84 14 96 52 96 76 C96 100 81 114 60 114 C39 114 24 100 24 76 C24 52 36 14 60 14 Z"
            fill={`url(#eggGrad_${eggType})`}
            stroke="#514338"
            strokeWidth="3"
          />

          {/* Rarity surface patterns */}
          {eggType === 'common' && (
            <g fill={cfg.secondaryColor} opacity="0.65">
              <circle cx="44" cy="54" r="5" />
              <circle cx="72" cy="46" r="4" />
              <circle cx="64" cy="78" r="6" />
              <circle cx="42" cy="86" r="3.5" />
            </g>
          )}
          {eggType === 'uncommon' && (
            <g fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.7" strokeLinecap="round">
              <path d="M36 62 Q48 52 60 62 T84 62" />
              <path d="M32 82 Q46 72 60 82 T88 82" />
            </g>
          )}
          {eggType === 'rare' && (
            <g fill="#FFFFFF" opacity="0.72">
              <path d="M27 68 Q44 58 60 68 T93 68 L91 78 Q76 68 60 78 T29 78 Z" />
              <circle cx="60" cy="42" r="5" />
            </g>
          )}
          {eggType === 'epic' && (
            <g fill="#FDF7FF" opacity="0.82">
              <path d="M60 36 L64 46 L74 50 L64 54 L60 64 L56 54 L46 50 L56 46 Z" />
              <circle cx="42" cy="80" r="3.5" />
              <circle cx="78" cy="80" r="3.5" />
            </g>
          )}
          {eggType === 'legendary' && (
            <g fill="none" stroke="#8F5A0B" strokeWidth="2.5" opacity="0.85">
              <circle cx="60" cy="64" r="14" fill="#FFF7D6" />
              <path d="M60 44 L60 36 M60 84 L60 92 M40 64 L32 64 M80 64 L88 64" strokeLinecap="round" />
            </g>
          )}
          {eggType === 'mythical' && (
            <g fill="#FFF7D6" opacity="0.9">
              <path d="M64 42 A14 14 0 1 0 64 70 A10 10 0 1 1 64 42 Z" />
              <circle cx="45" cy="44" r="2.5" />
              <circle cx="78" cy="78" r="3" />
              <circle cx="44" cy="82" r="2.5" />
            </g>
          )}
          {eggType === 'event' && (
            <g>
              <path d="M25 72 Q60 84 95 72 L94 82 Q60 94 26 82 Z" fill="#E86F82" opacity="0.85" />
              <circle cx="60" cy="80" r="7" fill="#FFF1D0" stroke="#514338" strokeWidth="2" />
            </g>
          )}

          {/* Soft highlight */}
          <ellipse cx="45" cy="42" rx="6" ry="12" transform="rotate(-18 45 42)" fill="#FFFFFF" opacity="0.55" />

          {/* Shell Crack Overlays */}
          {crackLevel >= 1 && (
            <path
              d="M58 34 L51 48 L63 58 L54 72 L66 84"
              fill="none"
              stroke="#44352B"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {crackLevel >= 2 && (
            <g fill="none" stroke="#FFFBEB" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M58 34 L51 48 L63 58 L54 72 L66 84" />
              <path d="M38 66 L52 60 M79 52 L63 58 M72 90 L66 84" stroke="#44352B" strokeWidth="2.8" />
            </g>
          )}
        </svg>
      )}
    </div>
  );
};

interface PetAvatarProps {
  speciesId: string;
  evolutionStage?: 1 | 2 | 3;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const PET_SIZES = {
  xs: 'w-9 h-9',
  sm: 'w-14 h-14',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
  xl: 'w-40 h-40',
};

export const FarmerPortrait: React.FC<{
  photoUrl?: string | null;
  sizeClass?: string;
  className?: string;
}> = ({ photoUrl, sizeClass = 'w-11 h-11', className = '' }) => {
  const [failed, setFailed] = useState(false);
  const src = photoUrl && !failed ? photoUrl : AI_ARTWORK_URLS.farmer;

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-xl overflow-hidden border-2 border-[#7D4F24] bg-[#FFFDF8] shrink-0 shadow-xs ${sizeClass} ${className}`}
    >
      <img
        src={src}
        alt="Farmer"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
};

export const PetAvatar: React.FC<PetAvatarProps> = ({
  speciesId,
  evolutionStage = 1,
  size = 'md',
  className = '',
}) => {
  const species = PET_SPECIES[speciesId];
  const [aiFailed, setAiFailed] = useState(false);
  if (!species) return null;
  const { body, accent, cheek, aura } = species.palette;
  const motif = species.motif;
  const useMythicAi =
    !aiFailed && (speciesId === 'blossom_dragon' || speciesId === 'starlight_fox');

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${PET_SIZES[size]} ${className}`}
    >
      {useMythicAi ? (
        <div
          className="w-full h-full rounded-2xl overflow-hidden border-2 shadow-sm bg-white p-0.5"
          style={{
            borderColor: evolutionStage === 3 ? '#E5A92A' : accent,
            backgroundColor: aura,
          }}
        >
          <img
            src={AI_ARTWORK_URLS.pet_mythic}
            alt={species.name}
            referrerPolicy="no-referrer"
            onError={() => setAiFailed(true)}
            className="w-full h-full object-contain rounded-xl"
          />
        </div>
      ) : (
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-sm">
        <defs>
          <radialGradient id={`petBody_${speciesId}`} cx="36%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="35%" stopColor={body} />
            <stop offset="100%" stopColor={body} />
          </radialGradient>
        </defs>
        {/* Soft aura circle */}
        <circle cx="60" cy="64" r="46" fill={aura} />
        {evolutionStage >= 2 && (
          <circle
            cx="60"
            cy="64"
            r="49"
            fill="none"
            stroke={accent}
            strokeWidth="2"
            strokeDasharray="5 5"
            opacity="0.7"
          />
        )}

        {/* Evolution Stage 3 Wings / Halo */}
        {evolutionStage === 3 && (
          <g opacity="0.92">
            <path d="M22 60 Q10 42 26 42 Q34 50 32 64 Z" fill="#FFF6D6" stroke="#C59326" strokeWidth="2" />
            <path d="M98 60 Q110 42 94 42 Q86 50 88 64 Z" fill="#FFF6D6" stroke="#C59326" strokeWidth="2" />
            <ellipse cx="60" cy="14" rx="16" ry="4.5" fill="none" stroke="#E5A92A" strokeWidth="2.8" />
          </g>
        )}

        {/* Ears / Wings / Horns per motif */}
        {motif === 'bunny' && (
          <g fill={body} stroke="#4D3F35" strokeWidth="2.8">
            <ellipse cx="44" cy="28" rx="9" ry="20" transform="rotate(-10 44 28)" />
            <ellipse cx="76" cy="28" rx="9" ry="20" transform="rotate(10 76 28)" />
            <ellipse cx="44" cy="29" rx="4.5" ry="12" transform="rotate(-10 44 29)" fill={accent} stroke="none" />
            <ellipse cx="76" cy="29" rx="4.5" ry="12" transform="rotate(10 76 29)" fill={accent} stroke="none" />
          </g>
        )}
        {(motif === 'fox' || motif === 'mooncat') && (
          <g fill={body} stroke="#4D3F35" strokeWidth="2.8" strokeLinejoin="round">
            <polygon points="32,46 38,20 52,38" />
            <polygon points="88,46 82,20 68,38" />
            <polygon points="36,42 39,26 48,38" fill={accent} stroke="none" />
            <polygon points="84,42 81,26 72,38" fill={accent} stroke="none" />
          </g>
        )}
        {(motif === 'calf' || motif === 'lamb') && (
          <g fill={body} stroke="#4D3F35" strokeWidth="2.6">
            <ellipse cx="29" cy="48" rx="10" ry="6" transform="rotate(-22 29 48)" />
            <ellipse cx="91" cy="48" rx="10" ry="6" transform="rotate(22 91 48)" />
          </g>
        )}
        {motif === 'piglet' && (
          <g fill={accent} stroke="#4D3F35" strokeWidth="2.6">
            <ellipse cx="36" cy="36" rx="8" ry="11" transform="rotate(-28 36 36)" />
            <ellipse cx="84" cy="36" rx="8" ry="11" transform="rotate(28 84 36)" />
          </g>
        )}
        {motif === 'deer' && (
          <g stroke="#8E6C4D" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M44 36 L38 18 M40 26 L32 23" />
            <path d="M76 36 L82 18 M80 26 L88 23" />
          </g>
        )}
        {motif === 'dragon' && (
          <g>
            <polygon points="40,38 34,18 50,33" fill="#F4D58D" stroke="#4D3F35" strokeWidth="2.4" />
            <polygon points="80,38 86,18 70,33" fill="#F4D58D" stroke="#4D3F35" strokeWidth="2.4" />
            <path d="M26 68 Q12 52 24 44 L36 60 Z" fill={accent} stroke="#4D3F35" strokeWidth="2.4" />
            <path d="M94 68 Q108 52 96 44 L84 60 Z" fill={accent} stroke="#4D3F35" strokeWidth="2.4" />
          </g>
        )}
        {motif === 'bee' && (
          <g fill="#FFFFFF" stroke="#5A6C7A" strokeWidth="2" opacity="0.88">
            <ellipse cx="34" cy="46" rx="14" ry="9" transform="rotate(-25 34 46)" />
            <ellipse cx="86" cy="46" rx="14" ry="9" transform="rotate(25 86 46)" />
          </g>
        )}
        {(motif === 'chick' || motif === 'duckling' || motif === 'phoenix' || motif === 'owl') && (
          <g fill={accent} stroke="#4D3F35" strokeWidth="2.4">
            <ellipse cx="29" cy="70" rx="8" ry="13" transform="rotate(18 29 70)" />
            <ellipse cx="91" cy="70" rx="8" ry="13" transform="rotate(-18 91 70)" />
          </g>
        )}

        {/* Main shaded plump body */}
        <ellipse
          cx="60"
          cy="68"
          rx="33"
          ry="31"
          fill={`url(#petBody_${speciesId})`}
          stroke="#4D3F35"
          strokeWidth="3"
        />

        {/* Motif markings */}
        {motif === 'bee' && (
          <path d="M30 72 Q60 80 90 72 L89 81 Q60 89 31 81 Z" fill={accent} />
        )}
        {motif === 'calf' && (
          <ellipse cx="44" cy="78" rx="9" ry="7" fill={accent} opacity="0.85" />
        )}
        {motif === 'hedgehog' && (
          <path d="M27 60 Q28 32 60 32 Q92 32 93 60" fill="none" stroke="#6E4B38" strokeWidth="6" strokeDasharray="6 4" strokeLinecap="round" />
        )}
        {motif === 'chick' && (
          <g>
            <path d="M60 37 L60 24" stroke="#5D8D4A" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="67" cy="24" rx="7" ry="4" transform="rotate(-20 67 24)" fill={accent} stroke="#4D3F35" strokeWidth="2" />
          </g>
        )}
        {motif === 'phoenix' && (
          <polygon points="54,37 60,21 66,37" fill="#DE6E4B" stroke="#4D3F35" strokeWidth="2.2" />
        )}

        {/* Expressive glossy eyes & rosy cheeks */}
        <circle cx="47" cy="62" r="4.6" fill="#3B2F27" />
        <circle cx="73" cy="62" r="4.6" fill="#3B2F27" />
        <circle cx="45.4" cy="60.2" r="1.6" fill="#FFFFFF" />
        <circle cx="71.4" cy="60.2" r="1.6" fill="#FFFFFF" />
        <circle cx="48.5" cy="63.5" r="0.8" fill="#FFFFFF" opacity="0.8" />
        <circle cx="74.5" cy="63.5" r="0.8" fill="#FFFFFF" opacity="0.8" />
        <ellipse cx="38" cy="70" rx="5.5" ry="3.2" fill={cheek} opacity="0.75" />
        <ellipse cx="82" cy="70" rx="5.5" ry="3.2" fill={cheek} opacity="0.75" />

        {/* Beak / Snout / Smile */}
        {motif === 'chick' || motif === 'duckling' || motif === 'phoenix' || motif === 'owl' ? (
          <polygon points="55,67 65,67 60,74" fill="#F0983B" stroke="#4D3F35" strokeWidth="2" strokeLinejoin="round" />
        ) : motif === 'piglet' ? (
          <g>
            <ellipse cx="60" cy="71" rx="9" ry="6.5" fill={accent} stroke="#4D3F35" strokeWidth="2" />
            <circle cx="57" cy="71" r="1.5" fill="#4D3F35" />
            <circle cx="63" cy="71" r="1.5" fill="#4D3F35" />
          </g>
        ) : (
          <path
            d="M54 69 Q60 75 66 69"
            fill="none"
            stroke="#4D3F35"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}

        {/* Stage 2+ collar ribbon */}
        {evolutionStage >= 2 && (
          <path
            d="M36 88 Q60 98 84 88"
            fill="none"
            stroke={accent}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        )}
      </svg>
      )}
    </div>
  );
};

export const CropIcon: React.FC<{ cropId: CropId; className?: string }> = ({
  cropId,
  className = 'w-9 h-9',
}) => {
  switch (cropId) {
    case 'wheat':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <path d="M24 42 L24 12" stroke="#9C7A3C" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="19" cy="18" rx="4" ry="7" transform="rotate(-25 19 18)" fill="#E9C46A" stroke="#7A5B23" strokeWidth="1.8" />
          <ellipse cx="29" cy="18" rx="4" ry="7" transform="rotate(25 29 18)" fill="#E9C46A" stroke="#7A5B23" strokeWidth="1.8" />
          <ellipse cx="19" cy="27" rx="4" ry="7" transform="rotate(-25 19 27)" fill="#F2D485" stroke="#7A5B23" strokeWidth="1.8" />
          <ellipse cx="29" cy="27" rx="4" ry="7" transform="rotate(25 29 27)" fill="#F2D485" stroke="#7A5B23" strokeWidth="1.8" />
          <ellipse cx="24" cy="10" rx="3.8" ry="6" fill="#F2D485" stroke="#7A5B23" strokeWidth="1.8" />
        </svg>
      );
    case 'strawberry':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <path d="M16 14 L24 9 L32 14" fill="#6AA85C" stroke="#3F6B35" strokeWidth="2" strokeLinejoin="round" />
          <path d="M14 20 C14 13 34 13 34 20 C34 31 27 40 24 40 C21 40 14 31 14 20 Z" fill="#E77B8B" stroke="#7F323E" strokeWidth="2.2" />
          <circle cx="20" cy="23" r="1.3" fill="#FFF3C4" />
          <circle cx="27" cy="24" r="1.3" fill="#FFF3C4" />
          <circle cx="24" cy="31" r="1.3" fill="#FFF3C4" />
        </svg>
      );
    case 'sun_carrot':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <path d="M24 14 L18 6 M24 14 L24 5 M24 14 L30 6" stroke="#68A357" strokeWidth="3" strokeLinecap="round" />
          <path d="M16 17 C16 13 32 13 32 17 L26 41 C25 43 23 43 22 41 Z" fill="#ED9455" stroke="#85481C" strokeWidth="2.2" />
        </svg>
      );
    case 'golden_pumpkin':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <path d="M24 14 Q26 8 30 9" fill="none" stroke="#5A8746" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="24" cy="28" rx="16" ry="12" fill="#E8A838" stroke="#7A5012" strokeWidth="2.2" />
          <ellipse cx="24" cy="28" rx="8" ry="12" fill="#F2BE5C" stroke="#7A5012" strokeWidth="1.8" />
        </svg>
      );
    case 'starfruit':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <polygon
            points="24,6 29,17 41,19 32,27 34,39 24,33 14,39 16,27 7,19 19,17"
            fill="#83C5B5"
            stroke="#2E6B5E"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="4" fill="#FFF5C4" />
        </svg>
      );
  }
};

export const AnimalIcon: React.FC<{ animalId: AnimalId; className?: string }> = ({
  animalId,
  className = 'w-12 h-12',
}) => {
  const [imgError, setImgError] = useState(false);
  const aiUrl = AI_ARTWORK_URLS[animalId];
  const animalCfg = ANIMALS[animalId];

  if (!imgError && aiUrl) {
    return (
      <div
        className={`relative inline-flex items-center justify-center rounded-xl overflow-hidden bg-white border border-[#E2D3B8] p-0.5 shrink-0 shadow-xs ${className}`}
      >
        <img
          src={aiUrl}
          alt={animalCfg?.name ?? animalId}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  switch (animalId) {
    case 'pastel_hen':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <path d="M21 12 Q24 6 28 12" fill="#E47169" stroke="#593B2C" strokeWidth="1.8" />
          <circle cx="24" cy="26" r="13" fill="#F7DFAD" stroke="#593B2C" strokeWidth="2.2" />
          <circle cx="20" cy="23" r="1.8" fill="#3D2B22" />
          <circle cx="28" cy="23" r="1.8" fill="#3D2B22" />
          <polygon points="22,26 26,26 24,30" fill="#ED953D" />
        </svg>
      );
    case 'woolly_sheep':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <circle cx="24" cy="25" r="14" fill="#F6F1EA" stroke="#6B5C4E" strokeWidth="2.2" />
          <ellipse cx="24" cy="27" rx="8" ry="7" fill="#D5C1AD" stroke="#6B5C4E" strokeWidth="1.8" />
          <circle cx="21" cy="26" r="1.5" fill="#3D2B22" />
          <circle cx="27" cy="26" r="1.5" fill="#3D2B22" />
        </svg>
      );
    case 'spotted_cow':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <ellipse cx="14" cy="18" rx="4" ry="2.5" fill="#E8DFD5" stroke="#59473A" strokeWidth="1.8" />
          <ellipse cx="34" cy="18" rx="4" ry="2.5" fill="#E8DFD5" stroke="#59473A" strokeWidth="1.8" />
          <circle cx="24" cy="26" r="13" fill="#F8F3ED" stroke="#59473A" strokeWidth="2.2" />
          <ellipse cx="24" cy="31" rx="8" ry="5" fill="#F2C3C8" stroke="#59473A" strokeWidth="1.8" />
          <circle cx="19" cy="23" r="1.8" fill="#3D2B22" />
          <circle cx="29" cy="23" r="1.8" fill="#3D2B22" />
        </svg>
      );
    case 'honey_alpaca':
      return (
        <svg viewBox="0 0 48 48" className={className}>
          <ellipse cx="19" cy="13" rx="3" ry="6" fill="#E9BE90" stroke="#59473A" strokeWidth="1.8" />
          <ellipse cx="29" cy="13" rx="3" ry="6" fill="#E9BE90" stroke="#59473A" strokeWidth="1.8" />
          <circle cx="24" cy="27" r="13" fill="#F2D0A4" stroke="#59473A" strokeWidth="2.2" />
          <circle cx="20" cy="25" r="1.8" fill="#3D2B22" />
          <circle cx="28" cy="25" r="1.8" fill="#3D2B22" />
          <path d="M21 30 Q24 33 27 30" fill="none" stroke="#59473A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
};
