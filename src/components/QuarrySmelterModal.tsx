import React, { useEffect, useState } from 'react';
import {
  Award,
  Flame,
  Hammer,
  Lock,
  Package,
  Pickaxe,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import { MaterialId, PlayerFarmState, RelicId } from '../../shared/types';
import { MATERIAL_META, SMELT_RECIPES } from '../../shared/worldActivities';
import { RELIC_META } from '../../shared/storyChapters';
import { NPC_DEFINITIONS } from '../../shared/npcs';

export type QuarrySmelterTab = 'smelter' | 'inventory';

interface QuarrySmelterModalProps {
  isOpen: boolean;
  initialTab?: QuarrySmelterTab;
  state: PlayerFarmState;
  nowMs: number;
  busy: boolean;
  onClose: () => void;
  onStartSmelt: (barId: 'copperBar' | 'ironBar' | 'goldBar') => void;
  onCollectSmelt: (jobUid: string) => void;
  onEatSnack: (snackType: 'berryTart' | 'strawberry') => void;
}

export const QuarrySmelterModal: React.FC<QuarrySmelterModalProps> = ({
  isOpen,
  initialTab = 'smelter',
  state,
  nowMs,
  busy,
  onClose,
  onStartSmelt,
  onCollectSmelt,
  onEatSnack,
}) => {
  const [tab, setTab] = useState<QuarrySmelterTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [initialTab, isOpen]);

  if (!isOpen) return null;

  const jobs = state.smeltJobs ?? [];
  const relics = state.relics ?? [];
  const coalCount = state.materials?.coal ?? 0;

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
              Lò Luyện Kim & Kho Khoáng Sản
            </h2>
            <p className="text-xs text-[#6B4A2B]">
              Xưởng Rèn Ông Kael · Tầng Mỏ sâu nhất: Tầng {state.deepestMineFloor}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#EAD5AC] p-1 rounded-xl border border-[#C9AA78] gap-1">
              <button
                type="button"
                onClick={() => setTab('smelter')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  tab === 'smelter'
                    ? 'bg-[#B45309] text-[#FFF7E2]'
                    : 'text-[#4C341D] hover:bg-[#DFC38D]'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Lò Luyện Kim ({jobs.length}/3)</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('inventory')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  tab === 'inventory'
                    ? 'bg-[#7D4F24] text-[#FFF7E2]'
                    : 'text-[#4C341D] hover:bg-[#DFC38D]'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Kho Quặng & Kỷ Vật</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng lò luyện kim"
              className="p-1.5 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Quick Stamina & Snack Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFDF9] border-2 border-[#D3B686] rounded-xl px-4 py-2.5 text-xs">
            <span className="font-bold text-[#9A5B06] inline-flex items-center gap-1 tabular-nums">
              <Zap className="w-4 h-4 text-[#D97706]" />
              Thể lực: {state.stamina}/{state.maxStamina} · Than Đá: {coalCount}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy || (state.materials?.berryTart ?? 0) < 1 || state.stamina >= state.maxStamina}
                onClick={() => onEatSnack('berryTart')}
                className="px-2.5 py-1 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] disabled:bg-[#C6BBA9] text-white font-bold whitespace-nowrap cursor-pointer tabular-nums"
              >
                Ăn Bánh Dâu ({state.materials?.berryTart ?? 0})
              </button>
              <button
                type="button"
                disabled={busy || (state.harvestedCrops?.strawberry ?? 0) < 1 || state.stamina >= state.maxStamina}
                onClick={() => onEatSnack('strawberry')}
                className="px-2.5 py-1 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] disabled:bg-[#C6BBA9] text-white font-bold whitespace-nowrap cursor-pointer tabular-nums"
              >
                Ăn Dâu Tây ({state.harvestedCrops?.strawberry ?? 0})
              </button>
            </div>
          </div>

          {tab === 'smelter' && (
            <>
              {/* Active Smelting Queue */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#2D1B0E] flex items-center gap-1.5">
                  <Timer className="w-4 h-4 text-[#C2410C]" />
                  Lò Đang Nung ({jobs.length}/3 ô)
                </h3>
                {jobs.length === 0 ? (
                  <div className="bg-[#FFFDF9] border border-[#D3B686] rounded-xl px-4 py-3 text-xs text-[#5B4128]">
                    Chưa có mẻ quặng nào đang nung. Chọn công thức bên dưới để bỏ quặng và Than Đá vào lò nhé!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {jobs.map((job) => {
                      const recipe = SMELT_RECIPES[job.barId];
                      const ready = nowMs >= job.completesAt;
                      const remSec = Math.max(0, Math.ceil((job.completesAt - nowMs) / 1000));
                      const totalMs = Math.max(1000, job.completesAt - job.startedAt);
                      const pct = Math.min(
                        100,
                        Math.max(0, Math.round(((nowMs - job.startedAt) / totalMs) * 100))
                      );

                      return (
                        <div
                          key={job.uid}
                          className={`rounded-xl border-2 p-3 space-y-2 ${
                            ready
                              ? 'bg-[#E7F4E4] border-[#5C8D58]'
                              : 'bg-[#FFFDF9] border-[#D3B686]'
                          }`}
                        >
                          <div className="text-xs font-bold text-[#2D1B0E]">
                            {recipe.nameVi}
                          </div>
                          <div className="w-full h-2 bg-[#E5DCCB] rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                ready ? 'bg-[#5C8D58]' : 'bg-[#EA580C]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {ready ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onCollectSmelt(job.uid)}
                              className="w-full py-1.5 rounded-lg bg-[#5C8D58] hover:bg-[#4B7648] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                            >
                              Thu Thỏi Kim Loại
                            </button>
                          ) : (
                            <div className="text-[11px] font-semibold text-[#9A5B06] tabular-nums">
                              Đang nung... còn {remSec}s
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Smelt Recipes */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#2D1B0E] flex items-center gap-1.5">
                  <Hammer className="w-4 h-4 text-[#7D4F24]" />
                  Công Thức Luyện Kim
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['copperBar', 'ironBar', 'goldBar'] as const).map((barId) => {
                    const recipe = SMELT_RECIPES[barId];
                    const oreHave = state.materials?.[recipe.oreId] ?? 0;
                    const barHave = state.materials?.[barId] ?? 0;
                    const canStart =
                      jobs.length < 3 &&
                      oreHave >= recipe.oreCost &&
                      coalCount >= recipe.coalCost;

                    return (
                      <div
                        key={barId}
                        className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="font-display font-bold text-sm text-[#2D1B0E]">
                            {recipe.nameVi}
                          </div>
                          <div className="text-xs font-semibold text-[#7D4F24] tabular-nums">
                            Đang có: {barHave} · Bán: {recipe.sellPrice}g
                          </div>
                          <div className="text-[11px] text-[#5B4128] space-y-0.5 tabular-nums">
                            <div
                              className={
                                oreHave >= recipe.oreCost ? 'text-[#2F5929]' : 'text-[#B91C1C]'
                              }
                            >
                              {MATERIAL_META[recipe.oreId].nameVi}: {oreHave}/{recipe.oreCost}
                            </div>
                            <div
                              className={
                                coalCount >= recipe.coalCost ? 'text-[#2F5929]' : 'text-[#B91C1C]'
                              }
                            >
                              Than Đá Ấm: {coalCount}/{recipe.coalCost}
                            </div>
                            <div>Thời gian: {recipe.durationSeconds}s</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busy || !canStart}
                          onClick={() => onStartSmelt(barId)}
                          className="w-full py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] disabled:bg-[#C6BBA9] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                        >
                          {jobs.length >= 3 ? 'Lò đang đầy (3/3)' : 'Nung 1 Thỏi'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'inventory' && (
            <div className="space-y-5">
              {/* All 13 Materials */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#2D1B0E] flex items-center gap-1.5">
                  <Pickaxe className="w-4 h-4 text-[#7D4F24]" />
                  Kho Tài Nguyên & Khoáng Sản (13 Loại)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(MATERIAL_META) as MaterialId[]).map((mid) => {
                    const meta = MATERIAL_META[mid];
                    const qty = state.materials?.[mid] ?? 0;
                    return (
                      <div
                        key={mid}
                        className="bg-[#FFFDF9] border border-[#D3B686] rounded-xl px-3 py-2 flex items-center gap-2.5"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-sm shrink-0 border border-[#2D1B0E]/20"
                          style={{ backgroundColor: meta.color }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#2D1B0E] truncate">
                            {meta.nameVi}
                          </div>
                          <div className="text-[11px] text-[#6B4A2B] tabular-nums">
                            SL: <strong>{qty}</strong> · {meta.sellPrice}g
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 7 Relics */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#2D1B0E] flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#D97706]" />
                  Kỷ Vật Dân Làng ({relics.length}/7)
                </h3>
                <p className="text-[11px] text-[#6B5F52]">
                  Hoàn thành Chương 4 (9 ♥) cốt truyện của từng dân làng để sưu tầm trọn bộ 7 Kỷ Vật.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(RELIC_META) as RelicId[]).map((rid) => {
                    const meta = RELIC_META[rid];
                    const owned = relics.includes(rid);
                    const owner = NPC_DEFINITIONS[meta.ownerNpcId]?.name;
                    return (
                      <div
                        key={rid}
                        className={`rounded-xl border px-3 py-2 flex items-center gap-2.5 ${
                          owned
                            ? 'bg-[#FFF9E6] border-[#D99B16]'
                            : 'bg-[#EFE9DC] border-[#D3C4A8] opacity-75'
                        }`}
                      >
                        {owned ? (
                          <Award className="w-4 h-4 shrink-0" style={{ color: meta.color }} />
                        ) : (
                          <Lock className="w-4 h-4 shrink-0 text-[#64748B]" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#2D1B0E] truncate">
                            {meta.nameVi}
                          </div>
                          <div className="text-[10px] text-[#6B4A2B] truncate">
                            {owned ? meta.description : `Chương 4 · ${owner}`}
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
