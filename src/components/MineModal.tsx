import React, { useState } from 'react';
import { ArrowDownCircle, Flame, Gem, Hammer, Pickaxe, Sparkles, X, Zap } from 'lucide-react';
import { MATERIAL_META, MINE_COLS, MINE_ROWS } from '../../shared/worldActivities';
import { MaterialId, MineFloorState, MineTile, PlayerFarmState } from '../../shared/types';
import { gameApi } from '../game/apiClient';
import { cozyAudio } from '../game/sound';

interface MineModalProps {
  isOpen: boolean;
  state: PlayerFarmState;
  floorState: MineFloorState | null;
  busy: boolean;
  onClose: () => void;
  onFloorUpdate: (nextState: PlayerFarmState, nextFloor: MineFloorState, serverNow: number) => void;
  onStateUpdate: (nextState: PlayerFarmState, serverNow: number) => void;
  onToast: (msg: string) => void;
}

const TILE_VISUAL: Record<
  MineTile['kind'],
  { label: string; bg: string; border: string; accent: string }
> = {
  empty: { label: '', bg: '#2A252B', border: '#3A333C', accent: '#3A333C' },
  stone: { label: 'Đá', bg: '#57534E', border: '#78716C', accent: '#A8A29E' },
  copper: { label: 'Đồng', bg: '#78350F', border: '#D97706', accent: '#F59E0B' },
  iron: { label: 'Sắt', bg: '#334155', border: '#94A3B8', accent: '#CBD5E1' },
  gold: { label: 'Vàng', bg: '#854D0E', border: '#EAB308', accent: '#FDE047' },
  crystal: { label: 'Pha Lê', bg: '#0C4A6E', border: '#38BDF8', accent: '#7DD3FC' },
  geode: { label: 'Ngọc', bg: '#4C1D95', border: '#A78BFA', accent: '#DDD6FE' },
  ladder: { label: 'Thang', bg: '#3F2A16', border: '#F59E0B', accent: '#FDE68A' },
};

const ORE_IDS: MaterialId[] = [
  'stone',
  'hardwood',
  'copperOre',
  'ironOre',
  'goldOre',
  'crystalShard',
];

export const MineModal: React.FC<MineModalProps> = ({
  isOpen,
  state,
  floorState,
  busy,
  onClose,
  onFloorUpdate,
  onStateUpdate,
  onToast,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [recentDrops, setRecentDrops] = useState<{ label: string; color: string }[]>([]);

  if (!isOpen || !floorState) return null;

  const staminaPct = Math.max(
    0,
    Math.min(100, Math.round((state.stamina / Math.max(1, state.maxStamina)) * 100))
  );

  const handleEnterFloor = async (floorNum: number) => {
    if (submitting || busy) return;
    setSubmitting(true);
    try {
      const res = await gameApi.enterMine(floorNum);
      onFloorUpdate(res.state, res.floorState, res.serverNow);
      setRecentDrops([]);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể chuyển tầng mỏ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDescend = async () => {
    if (submitting || busy || !floorState.ladderFound) return;
    setSubmitting(true);
    try {
      const res = await gameApi.descendMine();
      cozyAudio.playPop();
      onFloorUpdate(res.state, res.floorState, res.serverNow);
      setRecentDrops([{ label: `Đã xuống Tầng ${res.floorState.floor}`, color: '#FDE68A' }]);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Chưa thể xuống tầng kế tiếp');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTileClick = async (tile: MineTile) => {
    if (submitting || busy) return;
    if (tile.kind === 'ladder') {
      await handleDescend();
      return;
    }
    if (tile.kind === 'empty') return;

    setSubmitting(true);
    try {
      const res = await gameApi.hitMineTile(tile.index);
      const isOre = tile.kind !== 'stone';
      cozyAudio.playPickaxeHit(isOre);
      onFloorUpdate(res.state, res.floorState, res.serverNow);

      const newDrops = [...res.drops];
      if (res.ladderRevealed) {
        newDrops.push({ label: 'Phát hiện Cầu Thang xuống tầng!', color: '#FDE047' });
      }
      if (res.foundEgg) {
        newDrops.push({ label: `Nhặt được Trứng ${res.foundEgg}!`, color: '#F9A8D4' });
      }
      if (newDrops.length > 0) {
        setRecentDrops(newDrops);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('NOT_ENOUGH_STAMINA')) {
        onToast('Hết Thể lực! Hãy ăn Bánh Dâu, Dâu Tươi hoặc ngủ qua ngày.');
      } else {
        onToast(msg || 'Không thể đào ô đá này');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleEatSnack = async (snackType: 'berryTart' | 'strawberry') => {
    if (submitting || busy) return;
    setSubmitting(true);
    try {
      const res = await gameApi.eatSnack(snackType);
      cozyAudio.playPop();
      onStateUpdate(res.state, res.serverNow);
      onToast(`Đã hồi +${res.restored} Thể lực!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể ăn món này lúc này');
    } finally {
      setSubmitting(false);
    }
  };

  const maxFloorsToShow = Math.min(20, Math.max(1, state.deepestMineFloor ?? 1));
  const floorOptions = Array.from({ length: maxFloorsToShow }, (_, i) => i + 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141118]/78 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl bg-[#201C24] border-4 border-[#7D4F24] rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col text-[#F5EFE2]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#2D2433] border-b-2 border-[#5D4B66] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#38BDF8]/20 border border-[#38BDF8]/50 flex items-center justify-center text-[#7DD3FC]">
              <Pickaxe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#FFF7E2]">
                Hang Mỏ Pha Lê · Tầng {floorState.floor}
              </h2>
              <p className="text-xs text-[#CBD5E1]">
                Kỷ lục sâu nhất: Tầng {state.deepestMineFloor} · Đập đá tìm Quặng & Cầu thang
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-[#CBD5E1] flex items-center gap-1.5">
              <span>Chọn tầng:</span>
              <select
                value={floorState.floor}
                onChange={(e) => handleEnterFloor(Number(e.target.value))}
                disabled={submitting}
                className="bg-[#18141C] border border-[#64748B] rounded-lg px-2 py-1 text-xs font-bold text-[#FFF7E2]"
              >
                {floorOptions.map((f) => (
                  <option key={f} value={f}>
                    Tầng {f}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={onClose}
              aria-label="Thoát hang mỏ"
              className="p-1.5 rounded-lg bg-[#3A3042] hover:bg-[#4D4057] text-[#FFF7E2] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Stamina & Snacks Bar */}
          <div className="bg-[#2B2531] border border-[#493E54] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-[210px] flex-1">
              <Zap className="w-5 h-5 text-[#FACC15] shrink-0" />
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Thể Lực Khai Khoáng</span>
                  <span className="font-mono tabular-nums text-[#FDE047]">
                    {state.stamina}/{state.maxStamina}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#16121A] overflow-hidden">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${staminaPct}%`,
                      backgroundColor:
                        staminaPct > 40 ? '#22C55E' : staminaPct > 18 ? '#F59E0B' : '#EF4444',
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={submitting || (state.materials?.berryTart ?? 0) <= 0 || state.stamina >= state.maxStamina}
                onClick={() => handleEatSnack('berryTart')}
                className="px-3 py-1.5 rounded-lg bg-[#BE123C] hover:bg-[#9F1239] disabled:opacity-40 text-xs font-bold text-white cursor-pointer tabular-nums"
              >
                Ăn Bánh Dâu (+45) [{state.materials?.berryTart ?? 0}]
              </button>
              <button
                type="button"
                disabled={submitting || (state.harvestedCrops?.strawberry ?? 0) <= 0 || state.stamina >= state.maxStamina}
                onClick={() => handleEatSnack('strawberry')}
                className="px-3 py-1.5 rounded-lg bg-[#5C8D58] hover:bg-[#4B7648] disabled:opacity-40 text-xs font-bold text-white cursor-pointer tabular-nums"
              >
                Ăn Dâu Tươi (+18) [{state.harvestedCrops?.strawberry ?? 0}]
              </button>
            </div>
          </div>

          {/* 9x6 Mine Grid */}
          <div className="bg-[#18141B] border-2 border-[#4B4154] rounded-2xl p-3">
            <div
              className="grid gap-1.5 mx-auto max-w-2xl"
              style={{
                gridTemplateColumns: `repeat(${MINE_COLS}, minmax(0, 1fr))`,
              }}
            >
              {floorState.tiles.map((tile) => {
                const vis = TILE_VISUAL[tile.kind];
                const isInteractive = tile.kind !== 'empty';
                const hpPct =
                  tile.maxHp > 0 ? Math.round((tile.hp / tile.maxHp) * 100) : 100;

                return (
                  <button
                    key={tile.index}
                    type="button"
                    disabled={!isInteractive || submitting}
                    onClick={() => handleTileClick(tile)}
                    className={`relative aspect-square rounded-lg border-2 flex flex-col items-center justify-center transition-transform ${
                      isInteractive
                        ? 'hover:scale-105 active:scale-95 cursor-pointer'
                        : 'cursor-default'
                    }`}
                    style={{
                      backgroundColor: vis.bg,
                      borderColor: vis.border,
                    }}
                    title={
                      tile.kind === 'ladder'
                        ? 'Nhấn để xuống tầng tiếp theo'
                        : tile.kind === 'empty'
                        ? 'Nền hang'
                        : `${vis.label} (${tile.hp}/${tile.maxHp})`
                    }
                  >
                    {tile.kind === 'stone' && (
                      <div className="w-5 h-4 rounded-md bg-[#A8A29E] border border-[#44403C]" />
                    )}
                    {(tile.kind === 'copper' ||
                      tile.kind === 'iron' ||
                      tile.kind === 'gold') && (
                      <Hammer className="w-4 h-4" style={{ color: vis.accent }} />
                    )}
                    {tile.kind === 'crystal' && (
                      <Gem className="w-4 h-4 text-[#7DD3FC]" />
                    )}
                    {tile.kind === 'geode' && (
                      <Sparkles className="w-4 h-4 text-[#DDD6FE]" />
                    )}
                    {tile.kind === 'ladder' && (
                      <ArrowDownCircle className="w-5 h-5 text-[#FDE047] animate-bounce" />
                    )}
                    {tile.kind === 'empty' && tile.row === 0 && tile.col === 4 && (
                      <Flame className="w-4 h-4 text-[#F97316]/80" />
                    )}

                    {tile.maxHp > 1 && tile.hp > 0 && tile.hp < tile.maxHp && (
                      <div className="absolute bottom-1 left-1 right-1 h-1 rounded bg-black/60 overflow-hidden">
                        <div
                          className="h-full bg-[#FDE047]"
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-[#94A3B8] text-center mt-2">
              {MINE_COLS}×{MINE_ROWS} Hang Đá · Mất 4 Thể lực mỗi nhát cuốc
            </div>
          </div>

          {/* Ladder Banner & Recent Drops */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-h-[28px]">
              {recentDrops.length > 0 ? (
                recentDrops.map((d, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-[#2E2636] border border-[#544663] text-xs font-bold"
                    style={{ color: d.color }}
                  >
                    {d.label}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[#94A3B8]">
                  Click vào đá hoặc quặng để khai thác tài nguyên chế tạo.
                </span>
              )}
            </div>

            {floorState.ladderFound && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleDescend}
                className="px-4 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow cursor-pointer"
              >
                <ArrowDownCircle className="w-4 h-4" />
                <span>Xuống Tầng {floorState.floor + 1}</span>
              </button>
            )}
          </div>

          {/* Ore Pouch Summary */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2 border-t border-[#3E3447]">
            {ORE_IDS.map((matId) => {
              const meta = MATERIAL_META[matId];
              return (
                <div
                  key={matId}
                  className="bg-[#292330] border border-[#463B52] rounded-xl px-2.5 py-2 text-center"
                >
                  <div
                    className="text-[11px] font-semibold truncate"
                    style={{ color: meta.color }}
                  >
                    {meta.nameVi}
                  </div>
                  <div className="font-mono text-sm font-bold text-[#FFF7E2] tabular-nums">
                    {state.materials?.[matId] ?? 0}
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
