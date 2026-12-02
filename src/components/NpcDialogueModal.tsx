import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Gift,
  Heart,
  Lock,
  MessageSquare,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { ANIMALS, CROPS, EGG_CONFIGS } from '../../shared/economy';
import {
  ALL_NPC_IDS,
  getNpcHearts,
  GiftItemKey,
  NPC_DEFINITIONS,
} from '../../shared/npcs';
import { NPC_STORY_CHAPTERS, RELIC_META } from '../../shared/storyChapters';
import {
  AnimalId,
  CookedDishId,
  CropId,
  NpcId,
  PlayerFarmState,
  RelicId,
} from '../../shared/types';
import { COOKED_DISHES, FISH_CATALOG, MATERIAL_META } from '../../shared/worldActivities';
import { ZONE_CONFIGS } from '../game/worldMap';
import { AnimalIcon, CropIcon } from './ArtAssets';

export type NpcModalTab = 'talk' | 'story' | 'journal';

interface NpcDialogueModalProps {
  npcId: NpcId | null;
  state: PlayerFarmState;
  dialogueLine: string;
  lastReaction?: {
    tier: 'love' | 'like' | 'neutral';
    reactionLine: string;
  } | null;
  initialTab?: NpcModalTab;
  busy: boolean;
  onClose: () => void;
  onSelectNpc?: (npcId: NpcId) => void;
  onGift: (npcId: NpcId, giftKey: GiftItemKey) => void;
  onMakeStoryChoice: (npcId: NpcId, chapterNumber: number, choiceId: string) => void;
  onClaimStoryTask: (npcId: NpcId, chapterNumber: number) => void;
}

export const NpcPortrait: React.FC<{ npcId: NpcId; className?: string }> = ({
  npcId,
  className = 'w-24 h-24',
}) => {
  const npc = NPC_DEFINITIONS[npcId];
  const { palette } = npc;
  return (
    <div
      className={`rounded-2xl border-2 border-[#7D4F24] bg-gradient-to-b from-[#FFFDF7] to-[#EFE1C3] overflow-hidden shadow-inner flex items-center justify-center shrink-0 ${className}`}
    >
      <svg viewBox="0 0 96 96" className="w-full h-full">
        <circle cx="48" cy="44" r="36" fill="rgba(255, 232, 179, 0.45)" />

        {/* Shoulders & outfit */}
        <path
          d="M18 94 C18 70 30 62 48 62 C66 62 78 70 78 94 Z"
          fill={palette.outfitPrimary}
          stroke="#3B2314"
          strokeWidth="2.5"
        />
        <path
          d="M34 64 L48 82 L62 64 L54 94 L42 94 Z"
          fill={palette.outfitAccent}
          stroke="#3B2314"
          strokeWidth="2"
        />

        {/* Chef red/orange neckerchief */}
        {palette.accessory === 'chef_toque' && (
          <path
            d="M36 63 Q48 74 60 63 L55 77 L48 73 L41 77 Z"
            fill="#EA580C"
            stroke="#3B2314"
            strokeWidth="1.8"
          />
        )}

        {/* Hair back for long-haired villagers */}
        {(palette.accessory === 'flower_hat' ||
          palette.accessory === 'astro_beret' ||
          palette.accessory === 'forest_hood') && (
          <rect
            x="24"
            y="26"
            width="48"
            height="42"
            rx="16"
            fill={palette.hair}
            stroke="#3B2314"
            strokeWidth="2.2"
          />
        )}

        {/* Face */}
        <circle
          cx="48"
          cy="43"
          r="20"
          fill={palette.skin}
          stroke="#3B2314"
          strokeWidth="2.5"
        />

        {/* Hair bangs */}
        <path
          d="M28 40 C29 22 67 22 68 40 C60 32 36 32 28 40 Z"
          fill={palette.hair}
        />

        {/* Miner beard trim */}
        {palette.accessory === 'miner_helmet' && (
          <path
            d="M33 48 Q48 64 63 48 Q59 61 48 62 Q37 61 33 48 Z"
            fill={palette.hair}
            stroke="#3B2314"
            strokeWidth="1.5"
          />
        )}

        {/* Expressive eyes & rosy cheeks */}
        <ellipse cx="36" cy="49" rx="4" ry="2.2" fill="rgba(244, 134, 144, 0.55)" />
        <ellipse cx="60" cy="49" rx="4" ry="2.2" fill="rgba(244, 134, 144, 0.55)" />
        <circle cx="40" cy="44" r="3" fill="#2E1B10" />
        <circle cx="56" cy="44" r="3" fill="#2E1B10" />
        <circle cx="39" cy="43" r="1.1" fill="#FFFFFF" />
        <circle cx="55" cy="43" r="1.1" fill="#FFFFFF" />
        <path
          d="M43 51 Q48 56 53 51"
          fill="none"
          stroke="#733E26"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Signature Headgear */}
        {palette.accessory === 'farmer_cap' && (
          <g>
            <path
              d="M27 31 C27 17 69 17 69 31 Z"
              fill={palette.hatColor}
              stroke="#3B2314"
              strokeWidth="2.2"
            />
            <ellipse
              cx="50"
              cy="31"
              rx="23"
              ry="5"
              fill={palette.hatColor}
              stroke="#3B2314"
              strokeWidth="2.2"
            />
          </g>
        )}
        {palette.accessory === 'flower_hat' && (
          <g>
            <ellipse
              cx="48"
              cy="28"
              rx="28"
              ry="7"
              fill={palette.hatColor}
              stroke="#3B2314"
              strokeWidth="2.2"
            />
            <rect
              x="31"
              y="14"
              width="34"
              height="14"
              rx="6"
              fill={palette.hatColor}
              stroke="#3B2314"
              strokeWidth="2.2"
            />
            <circle cx="60" cy="22" r="5" fill="#F472B6" />
            <circle cx="60" cy="22" r="2" fill="#FDE047" />
          </g>
        )}
        {palette.accessory === 'astro_beret' && (
          <g>
            <ellipse
              cx="46"
              cy="24"
              rx="22"
              ry="9"
              transform="rotate(-8 46 24)"
              fill={palette.hatColor}
              stroke="#3B2314"
              strokeWidth="2.2"
            />
            <circle cx="58" cy="21" r="3.5" fill="#FDE047" />
          </g>
        )}
        {palette.accessory === 'merchant_feather' && (
          <g>
            <rect
              x="31"
              y="13"
              width="34"
              height="16"
              rx="6"
              fill={palette.hatColor}
              stroke="#3B2314"
              strokeWidth="2.2"
            />
            <ellipse
              cx="48"
              cy="29"
              rx="25"
              ry="5"
              fill={palette.hatColor}
              stroke="#3B2314"
              strokeWidth="2.2"
            />
            <ellipse
              cx="63"
              cy="13"
              rx="4"
              ry="11"
              transform="rotate(24 63 13)"
              fill="#E11D48"
            />
          </g>
        )}
        {palette.accessory === 'forest_hood' && (
          <path
            d="M25 36 C25 14 48 8 48 8 C48 8 71 14 71 36 C63 24 33 24 25 36 Z"
            fill={palette.hatColor}
            stroke="#3B2314"
            strokeWidth="2.2"
          />
        )}
        {palette.accessory === 'chef_toque' && (
          <g>
            <path
              d="M31 28 C25 16 34 8 48 10 C62 8 71 16 65 28 Z"
              fill="#FFFFFF"
              stroke="#3B2314"
              strokeWidth="2.2"
            />
            <rect
              x="31"
              y="26"
              width="34"
              height="7"
              rx="2"
              fill="#F8FAFC"
              stroke="#3B2314"
              strokeWidth="2.1"
            />
            <line x1="41" y1="14" x2="41" y2="25" stroke="#CBD5E1" strokeWidth="1.6" />
            <line x1="48" y1="13" x2="48" y2="25" stroke="#CBD5E1" strokeWidth="1.6" />
            <line x1="55" y1="14" x2="55" y2="25" stroke="#CBD5E1" strokeWidth="1.6" />
          </g>
        )}
        {palette.accessory === 'miner_helmet' && (
          <g>
            <path
              d="M27 31 C27 15 69 15 69 31 Z"
              fill={palette.hatColor}
              stroke="#3B2314"
              strokeWidth="2.2"
            />
            <rect
              x="24"
              y="29"
              width="48"
              height="5"
              rx="2.5"
              fill="#B45309"
              stroke="#3B2314"
              strokeWidth="2"
            />
            <circle cx="48" cy="21" r="6" fill="#FEF08A" stroke="#3B2314" strokeWidth="2" />
            <circle cx="48" cy="21" r="3" fill="#FFFBEB" />
          </g>
        )}
      </svg>
    </div>
  );
};

function getTaskProgressText(
  state: PlayerFarmState,
  task: NonNullable<(typeof NPC_STORY_CHAPTERS)['barnaby'][number]['task']>
): { ready: boolean; current: number; itemLabel: string } {
  if (task.type === 'visit_zone') {
    const visited =
      state.currentZone === task.targetId ||
      (state.unlockedRecipes || []).includes(`visited:${task.targetId}`);
    const zoneName =
      ZONE_CONFIGS[task.targetId as keyof typeof ZONE_CONFIGS]?.nameVi ?? task.targetId;
    return { ready: visited, current: visited ? 1 : 0, itemLabel: zoneName };
  }
  if (task.type === 'deliver_crop') {
    const cur = state.harvestedCrops[task.targetId as CropId] ?? 0;
    return {
      ready: cur >= task.targetCount,
      current: cur,
      itemLabel: CROPS[task.targetId as CropId]?.name ?? task.targetId,
    };
  }
  if (task.type === 'deliver_material') {
    const cur = state.materials[task.targetId as keyof typeof state.materials] ?? 0;
    return {
      ready: cur >= task.targetCount,
      current: cur,
      itemLabel:
        MATERIAL_META[task.targetId as keyof typeof MATERIAL_META]?.nameVi ?? task.targetId,
    };
  }
  if (task.type === 'deliver_fish') {
    const cur = state.fishInventory?.[task.targetId] ?? 0;
    return {
      ready: cur >= task.targetCount,
      current: cur,
      itemLabel:
        FISH_CATALOG[task.targetId as keyof typeof FISH_CATALOG]?.nameVi ?? task.targetId,
    };
  }
  const cur = state.cookedDishes?.[task.targetId as CookedDishId] ?? 0;
  return {
    ready: cur >= task.targetCount,
    current: cur,
    itemLabel: COOKED_DISHES[task.targetId as CookedDishId]?.nameVi ?? task.targetId,
  };
}

export const NpcDialogueModal: React.FC<NpcDialogueModalProps> = ({
  npcId,
  state,
  dialogueLine,
  lastReaction,
  initialTab = 'talk',
  busy,
  onClose,
  onSelectNpc,
  onGift,
  onMakeStoryChoice,
  onClaimStoryTask,
}) => {
  const [activeTab, setActiveTab] = useState<NpcModalTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, npcId]);

  if (!npcId) return null;

  const npc = NPC_DEFINITIONS[npcId];
  const rel = state.npcRelations?.[npcId] ?? {
    points: 0,
    talkedToday: false,
    giftedToday: false,
    claimedMilestones: [],
  };
  const hearts = getNpcHearts(rel.points);
  const storyState = state.npcStories?.[npcId] ?? {
    completedChapters: [],
    choicesMade: {},
    claimedTaskChapters: [],
  };
  const chapters = NPC_STORY_CHAPTERS[npcId] ?? [];

  const giftOptions: {
    key: GiftItemKey;
    kind: 'crop' | 'animal' | 'dish';
    id: CropId | AnimalId | CookedDishId;
    name: string;
    qty: number;
    dishColor?: string;
  }[] = [];

  (Object.keys(CROPS) as CropId[]).forEach((cropId) => {
    const qty = state.harvestedCrops[cropId] ?? 0;
    if (qty > 0) {
      giftOptions.push({
        key: `crop:${cropId}`,
        kind: 'crop',
        id: cropId,
        name: CROPS[cropId].name,
        qty,
      });
    }
  });

  (Object.keys(ANIMALS) as AnimalId[]).forEach((animalId) => {
    const qty = state.animalGoods[animalId] ?? 0;
    if (qty > 0) {
      giftOptions.push({
        key: `animal:${animalId}`,
        kind: 'animal',
        id: animalId,
        name: ANIMALS[animalId].productName,
        qty,
      });
    }
  });

  (Object.keys(COOKED_DISHES) as CookedDishId[]).forEach((dishId) => {
    const qty = state.cookedDishes?.[dishId] ?? 0;
    if (qty > 0) {
      giftOptions.push({
        key: `dish:${dishId}`,
        kind: 'dish',
        id: dishId,
        name: COOKED_DISHES[dishId].nameVi,
        qty,
        dishColor: COOKED_DISHES[dishId].color,
      });
    }
  });

  const unlockedRelics = state.relics ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F160E]/65 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-3xl bg-[#FAF6EE] border-4 border-[#7D4F24] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-3 bg-[#F6E7C8] border-b-2 border-[#C9AA78] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#2D1B0E]">
              {npc.name} · {npc.role}
            </h2>
            <p className="text-xs text-[#6B4A2B]">
              {npc.district} · {ZONE_CONFIGS[npc.homeZone].nameVi}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#EAD5AC] p-1 rounded-xl border border-[#C9AA78] gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('talk')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  activeTab === 'talk'
                    ? 'bg-[#7D4F24] text-[#FFF7E2]'
                    : 'text-[#4C341D] hover:bg-[#DFC38D]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Hội Thoại & Quà</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('story')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  activeTab === 'story'
                    ? 'bg-[#7D4F24] text-[#FFF7E2]'
                    : 'text-[#4C341D] hover:bg-[#DFC38D]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Cốt Truyện ({storyState.completedChapters.length}/4)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('journal')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  activeTab === 'journal'
                    ? 'bg-[#7D4F24] text-[#FFF7E2]'
                    : 'text-[#4C341D] hover:bg-[#DFC38D]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Sổ Kỷ Niệm</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hội thoại"
              className="p-1.5 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Portrait + Speech Box + 10 Hearts (shown on Talk & Story tabs) */}
          {activeTab !== 'journal' && (
            <div className="flex flex-col sm:flex-row gap-4 items-start bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4">
              <NpcPortrait npcId={npcId} className="w-24 h-24 mx-auto sm:mx-0" />
              <div className="flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-0.5"
                    title={`${rel.points}/1000 điểm hảo cảm`}
                  >
                    {Array.from({ length: 10 }, (_, idx) => (
                      <Heart
                        key={idx}
                        className={`w-4 h-4 ${
                          idx < hearts
                            ? 'text-[#E11D48] fill-[#E11D48]'
                            : 'text-[#D6C7B2]'
                        }`}
                      />
                    ))}
                    <span className="ml-1.5 text-xs font-bold text-[#6B421D] tabular-nums">
                      {hearts}/10 ({rel.points} điểm)
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[#5B4128]">
                    {rel.giftedToday ? 'Đã tặng quà hôm nay' : 'Chưa tặng quà hôm nay'}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-[#2D1B0E] bg-[#FBF6EB] border border-[#E6D6B8] rounded-xl px-3.5 py-2.5">
                  “{lastReaction ? lastReaction.reactionLine : dialogueLine}”
                </p>
                <p className="text-xs text-[#6B5F52]">{npc.bio}</p>
              </div>
            </div>
          )}

          {activeTab === 'talk' && (
            <>
              {/* Gift Section */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#2D1B0E] flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-[#C2410C]" />
                    Tặng quà hảo cảm (1 món / ngày)
                  </h3>
                  <span className="text-xs text-[#6B5F52]">
                    Khoái khẩu +120 ♥ · Hợp gu +75 ♥ · Món nấu từ Bếp được yêu thích!
                  </span>
                </div>

                {rel.giftedToday ? (
                  <div className="bg-[#EFE9DC] border border-[#D3C4A8] rounded-xl px-4 py-3 text-xs text-[#5B4128]">
                    Hôm nay bạn đã gửi quà cho {npc.name} rồi. Hãy ngủ qua ngày mới để tặng tiếp nhé!
                  </div>
                ) : giftOptions.length === 0 ? (
                  <div className="bg-[#FFFDF9] border border-[#D3B686] rounded-xl px-4 py-3 text-xs text-[#5B4128]">
                    Trong kho chưa có nông sản, sản phẩm chuồng trại hay món ăn nào để tặng. Hãy thu hoạch hoặc nấu ăn tại Quảng Trường Chợ nhé!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {giftOptions.map((item) => {
                      const isLoved = npc.lovedGifts.includes(item.key);
                      const isLiked = npc.likedGifts.includes(item.key);
                      return (
                        <button
                          key={item.key}
                          type="button"
                          disabled={busy}
                          onClick={() => onGift(npcId, item.key)}
                          className="flex items-center justify-between gap-3 bg-[#FFFDF9] hover:bg-[#FFF5DC] border-2 border-[#D3B686] hover:border-[#9E6A2A] rounded-xl px-3 py-2 text-left transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <div className="flex items-center gap-2.5">
                            {item.kind === 'crop' ? (
                              <CropIcon cropId={item.id as CropId} className="w-8 h-8" />
                            ) : item.kind === 'animal' ? (
                              <AnimalIcon animalId={item.id as AnimalId} className="w-8 h-8" />
                            ) : (
                              <div
                                className="w-8 h-8 rounded-lg flex items-center justify-center border border-[#7D4F24]/30 shrink-0"
                                style={{ backgroundColor: item.dishColor || '#FDE68A' }}
                              >
                                <Utensils className="w-4 h-4 text-white" />
                              </div>
                            )}
                            <div>
                              <div className="text-xs font-bold text-[#2D1B0E]">
                                {item.name}{' '}
                                <span className="text-[#7D4F24] tabular-nums">×{item.qty}</span>
                              </div>
                              <div className="text-[11px] text-[#6B5F52]">
                                {isLoved
                                  ? '♥ Món khoái khẩu (+120 điểm)'
                                  : isLiked
                                    ? '★ Hợp sở thích (+75 điểm)'
                                    : 'Quà chân thành (+40 điểm)'}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-[#5C8D58] shrink-0 whitespace-nowrap">
                            Tặng
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Heart Milestone Rewards */}
              <div className="space-y-2">
                <h3 className="font-display text-sm font-bold text-[#2D1B0E] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#D97706]" />
                  Mốc Quà Thân Thiết
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {npc.milestones.map((m) => {
                    const claimed = rel.claimedMilestones.includes(m.hearts);
                    return (
                      <div
                        key={m.hearts}
                        className={`rounded-xl border px-3 py-2 text-xs space-y-1 ${
                          claimed
                            ? 'bg-[#E7F4E4] border-[#86B87F] text-[#2F5929]'
                            : 'bg-[#FFFDF9] border-[#DEC8A1] text-[#5B4128]'
                        }`}
                      >
                        <div className="font-bold flex items-center justify-between tabular-nums">
                          <span>♥ {m.hearts} Tim</span>
                          {claimed && <CheckCircle2 className="w-3.5 h-3.5 text-[#3D6A39]" />}
                        </div>
                        <div className="text-[11px] font-medium truncate">{m.title}</div>
                        <div className="text-[10px] opacity-90 tabular-nums">
                          +{m.coins}g
                          {m.eggType ? ` · ${EGG_CONFIGS[m.eggType].name}` : ''}
                          {m.sunDrops ? ` · ${m.sunDrops}☀` : ''}
                          {m.petTreats ? ` · ${m.petTreats}🦴` : ''}
                          {m.evolutionEssence ? ` · ${m.evolutionEssence}✦` : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'story' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#2D1B0E] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#D97706]" />
                  Chuỗi Cốt Truyện 4 Chương — {npc.name}
                </h3>
                <span className="text-xs text-[#6B5F52]">
                  Tăng Tim để mở từng chương · Chương 4 trao Kỷ Vật hiếm!
                </span>
              </div>

              {chapters.map((ch) => {
                const unlockedByHearts = hearts >= ch.requiredHearts;
                const chosenId = storyState.choicesMade?.[String(ch.chapter)];
                const chosenObj = chosenId
                  ? ch.choices.find((c) => c.id === chosenId)
                  : undefined;
                const isCompleted = storyState.completedChapters.includes(ch.chapter);
                const taskStatus = ch.task ? getTaskProgressText(state, ch.task) : null;

                return (
                  <div
                    key={ch.chapter}
                    className={`rounded-2xl border-2 p-4 space-y-3 ${
                      isCompleted
                        ? 'bg-[#EEF7EB] border-[#86B87F]'
                        : unlockedByHearts
                          ? 'bg-[#FFFDF9] border-[#D3B686]'
                          : 'bg-[#F3EDE0] border-[#D7C8AE] opacity-85'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-display font-bold text-sm text-[#2D1B0E]">
                        Chương {ch.chapter}: {ch.title}
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                        <span className="text-[#9A5B06]">Yêu cầu {ch.requiredHearts} ♥</span>
                        {isCompleted ? (
                          <span className="text-[#2F5929] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" />
                            Hoàn thành
                          </span>
                        ) : !unlockedByHearts ? (
                          <span className="text-[#78716C] inline-flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5" />
                            Chưa mở
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {!unlockedByHearts ? (
                      <p className="text-xs text-[#6B5F52]">
                        Trò chuyện và tặng quà để đạt {ch.requiredHearts} Tim với {npc.name} nhằm mở khóa chương truyện này.
                      </p>
                    ) : (
                      <>
                        <p className="text-xs sm:text-sm leading-relaxed text-[#2D1B0E] bg-[#FBF6EB] border border-[#E6D6B8] rounded-xl px-3.5 py-2.5">
                          “{ch.promptText}”
                        </p>

                        {/* Branching Dialogue Choices */}
                        {!chosenObj ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {ch.choices.map((choice) => (
                              <button
                                key={choice.id}
                                type="button"
                                disabled={busy}
                                onClick={() => onMakeStoryChoice(npcId, ch.chapter, choice.id)}
                                className="p-3 rounded-xl border-2 border-[#C9AA78] bg-[#FAF0D7] hover:bg-[#F5E0B5] text-left text-xs font-semibold text-[#2D1B0E] transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <div className="font-bold text-[#7D4F24] mb-0.5">
                                  Chọn lời đáp (+{choice.pointsDelta} ♥)
                                </div>
                                <div>{choice.label}</div>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="bg-[#FAF0D7]/70 border border-[#D9BF90] rounded-xl p-3 space-y-1.5 text-xs">
                            <div className="font-bold text-[#7D4F24]">
                              Bạn đã chọn: “{chosenObj.label}”
                            </div>
                            <div className="text-[#2D1B0E]">
                              {npc.name}: “{chosenObj.replyText}”
                            </div>
                            <div className="text-[11px] italic text-[#6B5F52]">
                              Nhật ký: {chosenObj.journalSummary}
                            </div>
                          </div>
                        )}

                        {/* Optional Delivery / Exploration Task */}
                        {chosenObj && ch.task && !isCompleted && taskStatus && (
                          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFF7E2] border border-[#D99B16] rounded-xl px-3.5 py-2.5">
                            <div className="space-y-0.5 text-xs">
                              <div className="font-bold text-[#8E5306]">
                                Nhiệm vụ chương: {ch.task.description}
                              </div>
                              <div className="text-[#5B4128] tabular-nums">
                                Tiến độ {taskStatus.itemLabel}: {Math.min(taskStatus.current, ch.task.targetCount)}/{ch.task.targetCount}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={busy || !taskStatus.ready}
                              onClick={() => onClaimStoryTask(npcId, ch.chapter)}
                              className="px-3.5 py-2 rounded-xl bg-[#5C8D58] hover:bg-[#4B7648] disabled:bg-[#C6BBA9] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                            >
                              {taskStatus.ready ? 'Hoàn thành & Nhận thưởng' : 'Chưa đủ điều kiện'}
                            </button>
                          </div>
                        )}

                        {/* Chapter Reward Preview */}
                        <div className="text-[11px] font-semibold text-[#5B4128] flex flex-wrap items-center gap-2 tabular-nums">
                          <span>Phần thưởng: +{ch.reward.coins}g</span>
                          {ch.reward.sunDrops ? <span>· +{ch.reward.sunDrops}☀</span> : null}
                          {ch.reward.petTreats ? <span>· +{ch.reward.petTreats}🦴</span> : null}
                          {ch.reward.unlockRecipeId && COOKED_DISHES[ch.reward.unlockRecipeId as CookedDishId] ? (
                            <span className="text-[#C2410C]">
                              · Mở công thức: {COOKED_DISHES[ch.reward.unlockRecipeId as CookedDishId].nameVi}
                            </span>
                          ) : null}
                          {ch.reward.relicId && RELIC_META[ch.reward.relicId] ? (
                            <span className="text-[#7A49B8] font-bold">
                              · Kỷ vật: {RELIC_META[ch.reward.relicId].nameVi}
                            </span>
                          ) : null}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'journal' && (
            <div className="space-y-5">
              {/* All 7 Villagers Overview */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#2D1B0E] flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-[#7D4F24]" />
                    Sổ Dân Làng Thung Lũng ({ALL_NPC_IDS.length} Nhân Vật)
                  </h3>
                  <span className="text-xs text-[#6B5F52]">
                    Chọn dân làng để xem nhanh cốt truyện của họ
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ALL_NPC_IDS.map((vid) => {
                    const v = NPC_DEFINITIONS[vid];
                    const vRel = state.npcRelations?.[vid] ?? {
                      points: 0,
                      talkedToday: false,
                      giftedToday: false,
                      claimedMilestones: [],
                    };
                    const vHearts = getNpcHearts(vRel.points);
                    const vCompleted = state.npcStories?.[vid]?.completedChapters?.length ?? 0;
                    const isCurrent = vid === npcId;
                    return (
                      <button
                        key={vid}
                        type="button"
                        onClick={() => {
                          onSelectNpc?.(vid);
                          setActiveTab('story');
                        }}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#FFF5D6] border-[#D97706]'
                            : 'bg-[#FFFDF9] border-[#D3B686] hover:bg-[#FAF0D7]'
                        }`}
                      >
                        <NpcPortrait npcId={vid} className="w-14 h-14" />
                        <div className="flex-1 min-w-0">
                          <div className="font-display font-bold text-sm text-[#2D1B0E] truncate">
                            {v.name} · {v.role}
                          </div>
                          <div className="text-[11px] text-[#6B4A2B] truncate">
                            Khu vực: {ZONE_CONFIGS[v.homeZone].nameVi}
                          </div>
                          <div className="text-xs font-bold text-[#9A5B06] mt-1 tabular-nums">
                            {vHearts}/10 ♥ · Cốt truyện {vCompleted}/4 chương
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 7 Relics Shelf */}
              <div className="space-y-2.5">
                <h3 className="font-display text-base font-bold text-[#2D1B0E] flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#D97706]" />
                  Tủ Kỷ Vật Thung Lũng ({unlockedRelics.length}/7)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Object.keys(RELIC_META) as RelicId[]).map((rid) => {
                    const relic = RELIC_META[rid];
                    const owned = unlockedRelics.includes(rid);
                    const ownerName = NPC_DEFINITIONS[relic.ownerNpcId]?.name;
                    return (
                      <div
                        key={rid}
                        className={`p-3 rounded-xl border-2 flex items-start gap-3 ${
                          owned
                            ? 'bg-[#FFFDF9] border-[#D99B16]'
                            : 'bg-[#EFE9DC] border-[#D3C4A8] opacity-75'
                        }`}
                      >
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-[#7D4F24]/30"
                          style={{
                            backgroundColor: owned ? relic.color : '#CBD5E1',
                          }}
                        >
                          {owned ? (
                            <Award className="w-5 h-5 text-white" />
                          ) : (
                            <Lock className="w-4 h-4 text-[#475569]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#2D1B0E]">
                            {relic.nameVi}
                          </div>
                          <div className="text-[11px] text-[#6B4A2B]">
                            {owned
                              ? relic.description
                              : `Hoàn thành Chương 4 (9 ♥) của ${ownerName}`}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
