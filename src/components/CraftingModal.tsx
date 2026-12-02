import React, { useMemo, useState } from 'react';
import { Hammer, MapPin, Package, Sparkles, X } from 'lucide-react';
import { CROPS } from '../../shared/economy';
import { CRAFTING_RECIPES, MATERIAL_META } from '../../shared/worldActivities';
import { CraftItemId, CropId, MaterialId, PlayerFarmState } from '../../shared/types';
import { gameApi } from '../game/apiClient';
import { cozyAudio } from '../game/sound';

interface CraftingModalProps {
  isOpen: boolean;
  state: PlayerFarmState;
  busy: boolean;
  onClose: () => void;
  onStateUpdate: (nextState: PlayerFarmState, serverNow: number) => void;
  onEnterBuildMode: (itemId: CraftItemId) => void;
  onToast: (msg: string) => void;
}

type CraftFilter = 'all' | 'decor' | 'machine' | 'consumable';

const FILTER_TABS: { id: CraftFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'decor', label: 'Trang trí' },
  { id: 'machine', label: 'Máy móc' },
  { id: 'consumable', label: 'Tiêu hao' },
];

export const CraftingModal: React.FC<CraftingModalProps> = ({
  isOpen,
  state,
  busy,
  onClose,
  onStateUpdate,
  onEnterBuildMode,
  onToast,
}) => {
  const [filter, setFilter] = useState<CraftFilter>('all');
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const visibleRecipes = useMemo(() => {
    if (filter === 'all') return CRAFTING_RECIPES;
    return CRAFTING_RECIPES.filter((r) => r.category === filter);
  }, [filter]);

  if (!isOpen) return null;

  const handleCraft = async (recipeId: string) => {
    if (busy || submittingId) return;
    setSubmittingId(recipeId);
    try {
      const res = await gameApi.craftItem(recipeId);
      cozyAudio.playCraftChime();
      onStateUpdate(res.state, res.serverNow);
      onToast(`Đã chế tạo thành công: ${res.craftedLabel}!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Chưa đủ nguyên liệu chế tạo');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#241A12]/70 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-5xl bg-[#FAF6EE] border-4 border-[#7D4F24] rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#F6E7C8] border-b-2 border-[#C9AA78] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#7D4F24] text-[#FFF7E2] flex items-center justify-center">
              <Hammer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#2D1B0E]">
                Bàn Chế Tạo & Công Trình Sân Vườn
              </h2>
              <p className="text-xs text-[#5B4128]">
                Biến quặng, gỗ sồi và nông sản thành đồ trang trí, vòi tưới tự động và thức ăn hồi lực
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bàn chế tạo"
            className="p-1.5 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Materials Inventory Strip */}
          <div className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-xl p-3">
            <div className="text-xs font-bold text-[#7D4F24] mb-2 flex items-center gap-1.5">
              <Package className="w-4 h-4" />
              <span>Kho Nguyên Liệu Hiện Có</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {(Object.keys(MATERIAL_META) as MaterialId[]).map((matId) => {
                const meta = MATERIAL_META[matId];
                return (
                  <div
                    key={matId}
                    className="rounded-lg bg-[#FAF6EE] border border-[#E2D3B7] px-2.5 py-1.5 text-center"
                  >
                    <div
                      className="text-[11px] font-semibold truncate"
                      style={{ color: meta.color }}
                    >
                      {meta.nameVi}
                    </div>
                    <div className="font-mono text-sm font-bold text-[#2D1B0E] tabular-nums">
                      {state.materials?.[matId] ?? 0}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {FILTER_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border-2 transition-colors cursor-pointer ${
                  filter === t.id
                    ? 'bg-[#7D4F24] border-[#593514] text-[#FFF7E2]'
                    : 'bg-[#F6E7C8] border-[#C9AA78] text-[#4C341D] hover:bg-[#EAD5AC]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Recipe Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleRecipes.map((recipe) => {
              const ownedCount =
                recipe.outputKind === 'decor'
                  ? state.craftedDecor?.[recipe.outputId as CraftItemId] ?? 0
                  : state.materials?.[recipe.outputId as MaterialId] ?? 0;

              let canCraft = true;
              const matEntries = Object.entries(recipe.materials) as [MaterialId, number][];
              for (const [matId, need] of matEntries) {
                if ((state.materials?.[matId] ?? 0) < need) canCraft = false;
              }
              const cropEntries = Object.entries(recipe.crops ?? {}) as [CropId, number][];
              for (const [cropId, need] of cropEntries) {
                if ((state.harvestedCrops?.[cropId] ?? 0) < need) canCraft = false;
              }

              return (
                <div
                  key={recipe.id}
                  className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-base text-[#2D1B0E]">
                        {recipe.nameVi}
                      </h3>
                      <span className="font-mono text-xs font-bold text-[#3D6A39] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-2 py-0.5 tabular-nums shrink-0">
                        Có: {ownedCount}
                      </span>
                    </div>
                    <p className="text-xs text-[#5B4128] leading-relaxed">
                      {recipe.description}
                    </p>

                    {/* Cost Breakdown */}
                    <div className="pt-1 space-y-1">
                      <div className="text-[11px] font-bold text-[#7D4F24]">Nguyên liệu:</div>
                      <div className="flex flex-wrap gap-1.5">
                        {matEntries.map(([matId, need]) => {
                          const have = state.materials?.[matId] ?? 0;
                          const ok = have >= need;
                          return (
                            <span
                              key={matId}
                              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums border ${
                                ok
                                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                              }`}
                            >
                              {MATERIAL_META[matId].nameVi}: {have}/{need}
                            </span>
                          );
                        })}
                        {cropEntries.map(([cropId, need]) => {
                          const have = state.harvestedCrops?.[cropId] ?? 0;
                          const ok = have >= need;
                          return (
                            <span
                              key={cropId}
                              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums border ${
                                ok
                                  ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                                  : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                              }`}
                            >
                              {CROPS[cropId].name}: {have}/{need}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={!canCraft || submittingId !== null}
                      onClick={() => handleCraft(recipe.id)}
                      className="flex-1 py-2 rounded-xl bg-[#5C8D58] hover:bg-[#4B7648] disabled:bg-[#C6BBA9] disabled:text-[#6B5F52] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{submittingId === recipe.id ? 'Đang chế...' : 'Chế tạo'}</span>
                    </button>

                    {recipe.outputKind === 'decor' && ownedCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onEnterBuildMode(recipe.outputId as CraftItemId);
                        }}
                        className="px-3 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Đặt lên sân</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
