import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Flame,
  Lock,
  ShoppingBag,
  Sparkles,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { ANIMALS, CROPS } from '../../shared/economy';
import { computePetBonuses } from '../../shared/petHelpers';
import {
  AnimalId,
  CookedDishId,
  CropId,
  FishId,
  PlayerFarmState,
} from '../../shared/types';
import {
  COOKED_DISHES,
  FISH_CATALOG,
  computeDailyMarketBonus,
} from '../../shared/worldActivities';

export type MarketStoveTab = 'stall' | 'stove';

interface MarketStoveModalProps {
  isOpen: boolean;
  initialTab?: MarketStoveTab;
  state: PlayerFarmState;
  busy: boolean;
  onClose: () => void;
  onSellItem: (
    category: 'crop' | 'fish' | 'dish' | 'material',
    itemId: string,
    quantity: number
  ) => void;
  onCookDish: (dishId: CookedDishId) => void;
  onEatDish: (dishId: CookedDishId) => void;
}

export const MarketStoveModal: React.FC<MarketStoveModalProps> = ({
  isOpen,
  initialTab = 'stall',
  state,
  busy,
  onClose,
  onSellItem,
  onCookDish,
  onEatDish,
}) => {
  const [tab, setTab] = useState<MarketStoveTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [initialTab, isOpen]);

  if (!isOpen) return null;

  const dailyBonus =
    state.dailyMarketBonus || computeDailyMarketBonus(state.worldCalendar.totalDays);
  const featuredCrop = CROPS[dailyBonus.featuredCropId];
  const featuredFish = FISH_CATALOG[dailyBonus.featuredFishId];
  const bonuses = computePetBonuses(state);
  const petMult = 1 + bonuses.coinBoostPct / 100;

  const sellRows: {
    category: 'crop' | 'fish' | 'dish' | 'material';
    itemId: string;
    name: string;
    qty: number;
    unitPrice: number;
    isFeatured: boolean;
    kindLabel: string;
  }[] = [];

  (Object.keys(CROPS) as CropId[]).forEach((cid) => {
    const qty = state.harvestedCrops?.[cid] ?? 0;
    if (qty > 0) {
      const isFeatured = dailyBonus.featuredCropId === cid;
      const mult = (isFeatured ? 1 + dailyBonus.bonusPct / 100 : 1) * petMult;
      sellRows.push({
        category: 'crop',
        itemId: cid,
        name: CROPS[cid].name,
        qty,
        unitPrice: Math.round(CROPS[cid].sellPrice * mult),
        isFeatured,
        kindLabel: 'Nông sản',
      });
    }
  });

  (Object.keys(FISH_CATALOG) as FishId[]).forEach((fid) => {
    const qty = state.fishInventory?.[fid] ?? 0;
    if (qty > 0) {
      const isFeatured = dailyBonus.featuredFishId === fid;
      const mult = (isFeatured ? 1 + dailyBonus.bonusPct / 100 : 1) * petMult;
      sellRows.push({
        category: 'fish',
        itemId: fid,
        name: FISH_CATALOG[fid].nameVi,
        qty,
        unitPrice: Math.round(FISH_CATALOG[fid].sellPrice * mult),
        isFeatured,
        kindLabel: 'Cá suối',
      });
    }
  });

  (Object.keys(COOKED_DISHES) as CookedDishId[]).forEach((did) => {
    const qty = state.cookedDishes?.[did] ?? 0;
    if (qty > 0) {
      sellRows.push({
        category: 'dish',
        itemId: did,
        name: COOKED_DISHES[did].nameVi,
        qty,
        unitPrice: Math.round(COOKED_DISHES[did].sellPrice * petMult),
        isFeatured: false,
        kindLabel: 'Món bếp',
      });
    }
  });

  (['copperBar', 'ironBar', 'goldBar'] as const).forEach((barId) => {
    const qty = state.materials?.[barId] ?? 0;
    if (qty > 0) {
      const priceMap = { copperBar: 85, ironBar: 140, goldBar: 260 };
      const nameMap = {
        copperBar: 'Thỏi Đồng Rèn',
        ironBar: 'Thỏi Sắt Tinh',
        goldBar: 'Thỏi Vàng Ròng',
      };
      sellRows.push({
        category: 'material',
        itemId: barId,
        name: nameMap[barId],
        qty,
        unitPrice: Math.round(priceMap[barId] * petMult),
        isFeatured: false,
        kindLabel: 'Thỏi luyện',
      });
    }
  });

  const unlockedRecipes = state.unlockedRecipes ?? [];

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
              Quảng Trường Chợ Làng
            </h2>
            <p className="text-xs text-[#6B4A2B]">
              Quầy giá ưu đãi +{dailyBonus.bonusPct}% · Bếp Lửa Đầu Bếp Bơ
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#EAD5AC] p-1 rounded-xl border border-[#C9AA78] gap-1">
              <button
                type="button"
                onClick={() => setTab('stall')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  tab === 'stall'
                    ? 'bg-[#7D4F24] text-[#FFF7E2]'
                    : 'text-[#4C341D] hover:bg-[#DFC38D]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Quầy Chợ (+{dailyBonus.bonusPct}%)</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('stove')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  tab === 'stove'
                    ? 'bg-[#C2410C] text-[#FFF7E2]'
                    : 'text-[#4C341D] hover:bg-[#DFC38D]'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Bếp Đầu Bếp Bơ</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng chợ"
              className="p-1.5 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {tab === 'stall' && (
            <>
              {/* Featured Daily Bonus Banner */}
              <div className="bg-[#FFF7E2] border-2 border-[#D99B16] rounded-2xl p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-display font-bold text-sm text-[#8E5306] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#D97706]" />
                    Bảng Giá Vàng Hôm Nay (+{dailyBonus.bonusPct}% Thu Mua)
                  </div>
                  <div className="text-xs font-semibold text-[#5B4128] tabular-nums">
                    Thưởng Pet: +{bonuses.coinBoostPct}% · Xu hiện có: {state.coins.toLocaleString()}g
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="bg-[#FFFDF9] border border-[#E5C98B] rounded-xl px-3 py-2 flex items-center justify-between">
                    <span className="font-bold text-[#2D1B0E]">
                      Nông sản nổi bật: {featuredCrop?.name}
                    </span>
                    <span className="font-bold text-[#15803D] tabular-nums">
                      +{dailyBonus.bonusPct}% giá
                    </span>
                  </div>
                  <div className="bg-[#FFFDF9] border border-[#E5C98B] rounded-xl px-3 py-2 flex items-center justify-between">
                    <span className="font-bold text-[#2D1B0E]">
                      Cá suối nổi bật: {featuredFish?.nameVi}
                    </span>
                    <span className="font-bold text-[#15803D] tabular-nums">
                      +{dailyBonus.bonusPct}% giá
                    </span>
                  </div>
                </div>
              </div>

              {/* Sellable Inventory List */}
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#2D1B0E]">
                  Bán Hàng Từ Túi Đồ
                </h3>
                {sellRows.length === 0 ? (
                  <div className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-xl p-4 text-xs text-[#5B4128]">
                    Kho hàng đang trống. Hãy thu hoạch nông sản, câu cá, nấu món ăn hoặc luyện thỏi kim loại để bán tại quầy nhé!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {sellRows.map((row) => (
                      <div
                        key={`${row.category}:${row.itemId}`}
                        className={`rounded-xl border-2 p-3 flex items-center justify-between gap-2 ${
                          row.isFeatured
                            ? 'bg-[#FFF9E6] border-[#D99B16]'
                            : 'bg-[#FFFDF9] border-[#D3B686]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#2D1B0E] truncate">
                            {row.name}{' '}
                            <span className="text-[#7D4F24] tabular-nums">×{row.qty}</span>
                          </div>
                          <div className="text-[11px] text-[#6B4A2B] tabular-nums">
                            {row.kindLabel} · {row.unitPrice}g/món
                            {row.isFeatured && (
                              <span className="text-[#15803D] font-bold"> · Ưu đãi +35%</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onSellItem(row.category, row.itemId, 1)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            Bán 1
                          </button>
                          {row.qty > 1 && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onSellItem(row.category, row.itemId, row.qty)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#5C8D58] hover:bg-[#4B7648] text-white text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              Hết
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'stove' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFDF9] border-2 border-[#D3B686] rounded-xl px-4 py-2.5 text-xs">
                <span className="font-semibold text-[#5B4128]">
                  Nấu món ngon để hồi Thể Lực đào mỏ hoặc tặng Dân Làng tăng Tim nhanh!
                </span>
                <span className="font-bold text-[#9A5B06] inline-flex items-center gap-1 tabular-nums">
                  <Zap className="w-3.5 h-3.5 text-[#D97706]" />
                  Thể lực: {state.stamina}/{state.maxStamina}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {(Object.keys(COOKED_DISHES) as CookedDishId[]).map((dishId) => {
                  const dish = COOKED_DISHES[dishId];
                  const unlocked =
                    dish.unlockedByDefault || unlockedRecipes.includes(dishId);
                  const ownedQty = state.cookedDishes?.[dishId] ?? 0;

                  const ingredients: { label: string; have: number; need: number }[] = [];
                  if (dish.crops) {
                    (Object.entries(dish.crops) as [CropId, number][]).forEach(([cid, need]) => {
                      ingredients.push({
                        label: CROPS[cid]?.name ?? cid,
                        have: state.harvestedCrops?.[cid] ?? 0,
                        need,
                      });
                    });
                  }
                  if (dish.animals) {
                    (Object.entries(dish.animals) as [AnimalId, number][]).forEach(
                      ([aid, need]) => {
                        ingredients.push({
                          label: ANIMALS[aid]?.productName ?? aid,
                          have: state.animalGoods?.[aid] ?? 0,
                          need,
                        });
                      }
                    );
                  }
                  if (dish.fish) {
                    (Object.entries(dish.fish) as [FishId, number][]).forEach(([fid, need]) => {
                      ingredients.push({
                        label: FISH_CATALOG[fid]?.nameVi ?? fid,
                        have: state.fishInventory?.[fid] ?? 0,
                        need,
                      });
                    });
                  }

                  const canCook =
                    unlocked && ingredients.every((ing) => ing.have >= ing.need);

                  return (
                    <div
                      key={dishId}
                      className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        unlocked
                          ? 'bg-[#FFFDF9] border-[#D3B686]'
                          : 'bg-[#F2ECE0] border-[#D7C8AE] opacity-80'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center border border-[#7D4F24]/30 shrink-0"
                          style={{ backgroundColor: dish.color }}
                        >
                          <Utensils className="w-5 h-5 text-white" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display font-bold text-sm text-[#2D1B0E]">
                              {dish.nameVi}
                            </span>
                            <span className="text-xs font-bold text-[#7D4F24] tabular-nums">
                              Túi: {ownedQty}
                            </span>
                          </div>
                          <p className="text-xs text-[#5B4128]">{dish.description}</p>
                          <div className="text-[11px] font-semibold text-[#6B4A2B] tabular-nums">
                            Hồi +{dish.staminaRestore} Thể lực · Giá bán {dish.sellPrice}g
                          </div>
                          {unlocked ? (
                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] pt-0.5 tabular-nums">
                              {ingredients.map((ing) => (
                                <span
                                  key={ing.label}
                                  className={
                                    ing.have >= ing.need
                                      ? 'text-[#2F5929] font-semibold'
                                      : 'text-[#B91C1C] font-semibold'
                                  }
                                >
                                  {ing.label}: {ing.have}/{ing.need}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <div className="text-[11px] font-bold text-[#9A5B06] inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              {dish.unlockHint || 'Mở qua cốt truyện dân làng'}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {ownedQty > 0 && (
                          <button
                            type="button"
                            disabled={busy || state.stamina >= state.maxStamina}
                            onClick={() => onEatDish(dishId)}
                            className="px-3 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:bg-[#C6BBA9] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                          >
                            Ăn (+{dish.staminaRestore}⚡)
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy || !canCook}
                          onClick={() => onCookDish(dishId)}
                          className="px-3.5 py-2 rounded-xl bg-[#5C8D58] hover:bg-[#4B7648] disabled:bg-[#C6BBA9] text-white text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
                        >
                          {unlocked ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Nấu 1 phần</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Chưa mở</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-2.5 bg-[#F5EFE2] border-t border-[#E5DCCB] flex items-center justify-between text-xs text-[#6B4A2B]">
          <span className="inline-flex items-center gap-1 font-bold text-[#8E5306] tabular-nums">
            <Coins className="w-3.5 h-3.5 text-[#D99B16]" />
            Túi Xu: {state.coins.toLocaleString()}g
          </span>
          <span>Mẹo: Đặc sản bảng vàng được thưởng +35% giá thu mua mỗi ngày</span>
        </div>
      </div>
    </div>
  );
};
