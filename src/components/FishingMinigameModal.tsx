import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Anchor, Coins, Fish, Sparkles, Trophy, X } from 'lucide-react';
import { SEASON_META, WEATHER_META } from '../../shared/economy';
import { FISH_CATALOG } from '../../shared/worldActivities';
import { FishId, FishingSession, PlayerFarmState } from '../../shared/types';
import { gameApi } from '../game/apiClient';
import { cozyAudio } from '../game/sound';

interface FishingMinigameModalProps {
  isOpen: boolean;
  state: PlayerFarmState;
  busy: boolean;
  onClose: () => void;
  onStateUpdate: (nextState: PlayerFarmState, serverNow: number) => void;
  onToast: (msg: string) => void;
}

type FishingPhase = 'idle' | 'waiting' | 'bite' | 'reel' | 'result';

interface CatchResultSummary {
  caught: boolean;
  fishId: FishId;
  treasureReward?: { coins: number; sunDrops: number; eggType?: string };
}

export const FishingMinigameModal: React.FC<FishingMinigameModalProps> = ({
  isOpen,
  state,
  busy,
  onClose,
  onStateUpdate,
  onToast,
}) => {
  const [phase, setPhase] = useState<FishingPhase>('idle');
  const [useBait, setUseBait] = useState(true);
  const [session, setSession] = useState<FishingSession | null>(null);
  const [result, setResult] = useState<CatchResultSummary | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Live physics state for HUD bars
  const [barPos, setBarPos] = useState(20); // bottom % (0 .. 100 - barSize)
  const [fishPos, setFishPos] = useState(45); // % (5 .. 95)
  const [treasurePos, setTreasurePos] = useState(72); // %
  const [progress, setProgress] = useState(28); // 0 .. 100
  const [treasureProgress, setTreasureProgress] = useState(0); // 0 .. 100

  const holdingRef = useRef(false);
  const physRef = useRef({
    barY: 20,
    barVel: 0,
    fishY: 45,
    fishTarget: 55,
    fishTimer: 0,
    treasureY: 72,
    progress: 28,
    treasureProgress: 0,
    finished: false,
  });
  const waitTimerRef = useRef<number | null>(null);

  const resetToIdle = useCallback(() => {
    holdingRef.current = false;
    if (waitTimerRef.current !== null) {
      window.clearTimeout(waitTimerRef.current);
      waitTimerRef.current = null;
    }
    setPhase('idle');
    setSession(null);
    setResult(null);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetToIdle();
    }
    return () => {
      if (waitTimerRef.current !== null) {
        window.clearTimeout(waitTimerRef.current);
      }
    };
  }, [isOpen, resetToIdle]);

  const finishMinigame = useCallback(
    async (activeSession: FishingSession, success: boolean, caughtTreasure: boolean) => {
      setSubmitting(true);
      holdingRef.current = false;
      try {
        const res = await gameApi.completeFishing(
          activeSession.sessionId,
          success,
          caughtTreasure
        );
        onStateUpdate(res.state, res.serverNow);
        if (res.caught) {
          cozyAudio.playFishCatch();
        }
        setResult({
          caught: res.caught,
          fishId: res.fishId,
          treasureReward: res.treasureReward,
        });
        setPhase('result');
      } catch (err) {
        onToast(err instanceof Error ? err.message : 'Không thể hoàn tất lượt câu');
        resetToIdle();
      } finally {
        setSubmitting(false);
      }
    },
    [onStateUpdate, onToast, resetToIdle]
  );

  // Reel animation loop
  useEffect(() => {
    if (!isOpen || phase !== 'reel' || !session) return;

    const barSize = session.barSize;
    const maxBarY = 100 - barSize;
    const p = physRef.current;
    p.barY = 20;
    p.barVel = 0;
    p.fishY = 45;
    p.fishTarget = 40 + Math.random() * 35;
    p.fishTimer = 0.6;
    p.treasureY = 25 + Math.random() * 55;
    p.progress = 30;
    p.treasureProgress = 0;
    p.finished = false;

    setBarPos(p.barY);
    setFishPos(p.fishY);
    setTreasurePos(p.treasureY);
    setProgress(p.progress);
    setTreasureProgress(0);

    let lastTs = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (p.finished) return;

      // Player green bar acceleration + gravity
      const accel = holdingRef.current ? 195 : -165;
      p.barVel += accel * dt;
      p.barVel *= Math.pow(0.88, dt * 60);
      p.barY += p.barVel * dt;
      if (p.barY <= 0) {
        p.barY = 0;
        p.barVel = Math.max(0, -p.barVel * 0.35);
      } else if (p.barY >= maxBarY) {
        p.barY = maxBarY;
        p.barVel = Math.min(0, -p.barVel * 0.2);
      }

      // Fish target AI
      p.fishTimer -= dt;
      if (p.fishTimer <= 0) {
        const jumpSpan = 18 + session.erratic * 58;
        const delta = (Math.random() * 2 - 1) * jumpSpan;
        p.fishTarget = Math.max(8, Math.min(92, p.fishY + delta));
        p.fishTimer = Math.max(0.32, 1.35 - session.erratic * 0.85 + Math.random() * 0.45);
      }
      const fishSpeed = 16 + session.difficulty * 12;
      const diff = p.fishTarget - p.fishY;
      p.fishY += Math.sign(diff) * Math.min(Math.abs(diff), fishSpeed * dt);

      // Overlap checks
      const barTop = p.barY + barSize;
      const fishInside = p.fishY >= p.barY - 2 && p.fishY <= barTop + 2;
      if (fishInside) {
        p.progress = Math.min(100, p.progress + 29 * dt);
      } else {
        p.progress = Math.max(0, p.progress - 17 * dt);
      }

      if (session.hasTreasure) {
        const treasureInside = p.treasureY >= p.barY - 2 && p.treasureY <= barTop + 2;
        if (treasureInside) {
          p.treasureProgress = Math.min(100, p.treasureProgress + 48 * dt);
        } else {
          p.treasureProgress = Math.max(0, p.treasureProgress - 8 * dt);
        }
      }

      setBarPos(p.barY);
      setFishPos(p.fishY);
      setProgress(p.progress);
      setTreasureProgress(p.treasureProgress);

      if (p.progress >= 100) {
        p.finished = true;
        finishMinigame(session, true, session.hasTreasure && p.treasureProgress >= 95);
        return;
      }
      if (p.progress <= 0) {
        p.finished = true;
        finishMinigame(session, false, false);
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [finishMinigame, isOpen, phase, session]);

  // Spacebar control during bite & reel
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      if (phase === 'bite') {
        setPhase('reel');
      } else if (phase === 'reel') {
        holdingRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        holdingRef.current = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isOpen, phase]);

  const handleCast = async () => {
    if (busy || submitting) return;
    const baitUsed = useBait && (state.materials?.bait ?? 0) > 0;
    setSubmitting(true);
    try {
      const res = await gameApi.startFishing(baitUsed);
      onStateUpdate(res.state, res.serverNow);
      setSession(res.session);
      setResult(null);
      setPhase('waiting');
      cozyAudio.playWaterSplash();

      const delayMs = 950 + Math.floor(Math.random() * 900);
      waitTimerRef.current = window.setTimeout(() => {
        cozyAudio.playFishBite();
        setPhase('bite');
      }, delayMs);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không thể thả cần câu');
      setPhase('idle');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSellAllFish = async () => {
    if (busy || submitting) return;
    setSubmitting(true);
    try {
      const res = await gameApi.sellFish();
      onStateUpdate(res.state, res.serverNow);
      cozyAudio.playCoin();
      onToast(`Đã bán ${res.count} con cá thu về +${res.earned}g!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Không có cá để bán');
    } finally {
      setSubmitting(false);
    }
  };

  const fishBagSummary = useMemo(() => {
    let totalCount = 0;
    let totalValue = 0;
    for (const [id, qty] of Object.entries(state.fishInventory ?? {})) {
      const cfg = FISH_CATALOG[id as FishId];
      if (cfg && qty > 0) {
        totalCount += qty;
        totalValue += qty * cfg.sellPrice;
      }
    }
    return { totalCount, totalValue };
  }, [state.fishInventory]);

  if (!isOpen) return null;

  const cal = state.worldCalendar;
  const seasonName = SEASON_META[cal?.season ?? 'spring'].nameVi;
  const weatherName = WEATHER_META[cal?.weather ?? 'sunny'].nameVi;
  const fishEntries = Object.values(FISH_CATALOG);
  const caughtFishCfg = result ? FISH_CATALOG[result.fishId] : null;
  const activeFishCfg = session ? FISH_CATALOG[session.fishId] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#191512]/72 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl bg-[#FAF6EE] border-4 border-[#7D4F24] rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#F6E7C8] border-b-2 border-[#C9AA78] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#3E88B5] text-white flex items-center justify-center shadow-inner">
              <Anchor className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#2D1B0E]">
                Bến Câu Cá Bờ Hồ
              </h2>
              <p className="text-xs text-[#5B4128]">
                {seasonName} · {weatherName} — giữ thanh xanh khớp vị trí cá để kéo lên bờ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bến câu"
            className="p-1.5 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left: Interactive Minigame Column */}
          <div className="md:col-span-5 bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4 flex flex-col justify-between gap-4">
            {/* Bait Option */}
            <div className="flex items-center justify-between gap-2 bg-[#F6E7C8]/70 border border-[#DFC89F] rounded-xl px-3 py-2 text-xs">
              <label className="flex items-center gap-2 font-semibold text-[#2D1B0E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useBait && (state.materials?.bait ?? 0) > 0}
                  disabled={(state.materials?.bait ?? 0) <= 0 || phase !== 'idle'}
                  onChange={(e) => setUseBait(e.target.checked)}
                  className="accent-[#5C8D58] w-4 h-4"
                />
                <span>Dùng Mồi Câu Thơm</span>
              </label>
              <span className="font-mono font-bold text-[#7D4F24] tabular-nums">
                Còn {state.materials?.bait ?? 0}
              </span>
            </div>

            {/* Fishing Stage */}
            {phase === 'idle' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-4">
                <div className="w-24 h-24 rounded-full bg-gradient-to-b from-[#BAE6FD] to-[#60A5FA] border-4 border-[#3E88B5] flex items-center justify-center shadow-inner">
                  <Fish className="w-11 h-11 text-[#0C4A6E]" />
                </div>
                <div className="space-y-1">
                  <div className="font-display font-bold text-base text-[#2D1B0E]">
                    Mặt hồ đang yên ả
                  </div>
                  <p className="text-xs text-[#5B4128] max-w-xs">
                    Thả cần để câu cá theo mùa. Mưa rào hoặc Đêm Sao Băng có cá hiếm đặc biệt!
                  </p>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCast}
                  className="w-full py-3 rounded-xl bg-[#3E88B5] hover:bg-[#2F7099] text-white font-bold text-sm shadow cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Đang thả cần...' : 'Thả Cần Câu Ngay'}
                </button>
              </div>
            )}

            {phase === 'waiting' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 gap-4">
                <div className="relative w-24 h-24 rounded-full bg-[#BAE6FD] border-4 border-[#3E88B5] flex items-center justify-center">
                  <div className="w-5 h-5 rounded-full bg-[#EF4444] border-2 border-white animate-bounce" />
                  <div className="absolute inset-2 rounded-full border-2 border-white/70 animate-ping" />
                </div>
                <div className="font-display font-bold text-base text-[#0C4A6E]">
                  Đang chờ cá cắn câu...
                </div>
                <p className="text-xs text-[#5B4128]">Lắng nghe tiếng phao rung nhé.</p>
              </div>
            )}

            {phase === 'bite' && (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 gap-4">
                <div className="w-24 h-24 rounded-full bg-[#FEF08A] border-4 border-[#D97706] flex items-center justify-center animate-pulse">
                  <span className="font-display text-3xl font-extrabold text-[#B45309]">!</span>
                </div>
                <div className="font-display font-bold text-xl text-[#B45309]">
                  CẮN CÂU RỒI!
                </div>
                <button
                  type="button"
                  onClick={() => setPhase('reel')}
                  className="w-full py-3 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm shadow cursor-pointer"
                >
                  Giật Cần Ngay (hoặc nhấn Space)
                </button>
              </div>
            )}

            {phase === 'reel' && session && activeFishCfg && (
              <div className="flex flex-col items-center gap-3">
                <div className="w-full flex items-center justify-between text-xs font-bold text-[#2D1B0E]">
                  <span>Đang kéo: {activeFishCfg.rarity}</span>
                  <span className="tabular-nums text-[#3D6A39]">
                    {Math.round(progress)}%
                  </span>
                </div>

                {/* Vertical Tension Bar + Catch Progress Meter */}
                <div className="flex items-stretch justify-center gap-4 py-1">
                  {/* Water Column */}
                  <div
                    onPointerDown={() => {
                      holdingRef.current = true;
                    }}
                    onPointerUp={() => {
                      holdingRef.current = false;
                    }}
                    onPointerLeave={() => {
                      holdingRef.current = false;
                    }}
                    className="relative w-16 h-64 rounded-2xl border-4 border-[#4A2E16] bg-gradient-to-b from-[#38BDF8] via-[#0284C7] to-[#075985] overflow-hidden select-none touch-none cursor-pointer shadow-inner"
                  >
                    {/* Player Green Catch Bar */}
                    <div
                      className="absolute left-1 right-1 rounded-xl bg-[#86EFAC]/85 border-2 border-[#166534] shadow"
                      style={{
                        bottom: `${barPos}%`,
                        height: `${session.barSize}%`,
                      }}
                    />

                    {/* Optional Golden Treasure Chest */}
                    {session.hasTreasure && treasureProgress < 100 && (
                      <div
                        className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-5 rounded bg-[#F59E0B] border-2 border-[#78350F] flex items-center justify-center text-[10px] font-bold text-[#FFFBEB] shadow"
                        style={{ bottom: `${treasurePos}%` }}
                        title="Rương báu"
                      >
                        ★
                      </div>
                    )}

                    {/* Target Fish */}
                    <div
                      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-6 rounded-full border-2 border-[#1E293B] flex items-center justify-center shadow-md"
                      style={{
                        bottom: `${fishPos}%`,
                        backgroundColor: activeFishCfg.color,
                      }}
                    >
                      <Fish className="w-4 h-4 text-white" />
                    </div>
                  </div>

                  {/* Catch Progress Column */}
                  <div className="w-5 h-64 rounded-full border-2 border-[#4A2E16] bg-[#E5D7BF] overflow-hidden flex flex-col justify-end">
                    <div
                      className="w-full transition-all duration-75"
                      style={{
                        height: `${progress}%`,
                        backgroundColor: progress > 65 ? '#22C55E' : '#F59E0B',
                      }}
                    />
                  </div>
                </div>

                {session.hasTreasure && (
                  <div className="w-full text-[11px] font-semibold text-[#92400E] flex items-center justify-between px-2 tabular-nums">
                    <span>Rương báu bonus:</span>
                    <span>
                      {treasureProgress >= 95
                        ? 'Đã lấy được!'
                        : `${Math.round(treasureProgress)}%`}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onPointerDown={() => {
                    holdingRef.current = true;
                  }}
                  onPointerUp={() => {
                    holdingRef.current = false;
                  }}
                  onPointerLeave={() => {
                    holdingRef.current = false;
                  }}
                  className="w-full py-3 rounded-xl bg-[#5C8D58] active:bg-[#446D41] text-white font-bold text-sm shadow select-none touch-none cursor-pointer"
                >
                  NHẤN GIỮ ĐỂ NÂNG THANH XANH (hoặc Space)
                </button>
              </div>
            )}

            {phase === 'result' && result && caughtFishCfg && (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-5 gap-3">
                {result.caught ? (
                  <>
                    <div
                      className="w-20 h-20 rounded-2xl border-4 border-[#7D4F24] flex items-center justify-center shadow"
                      style={{ backgroundColor: caughtFishCfg.accent }}
                    >
                      <Fish className="w-10 h-10" style={{ color: caughtFishCfg.color }} />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide text-[#3D6A39]">
                        Câu thành công! ({caughtFishCfg.rarity})
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#2D1B0E]">
                        {caughtFishCfg.nameVi}
                      </h3>
                      <p className="text-xs text-[#5B4128] mt-1">
                        Giá bán: <strong>{caughtFishCfg.sellPrice}g</strong> · +{caughtFishCfg.xpReward} XP
                      </p>
                    </div>
                    {result.treasureReward && (
                      <div className="w-full rounded-xl bg-[#FEF3C7] border border-[#D97706] px-3 py-2 text-xs font-bold text-[#92400E] flex items-center justify-center gap-1.5">
                        <Trophy className="w-4 h-4" />
                        <span>
                          Rương báu: +{result.treasureReward.coins}g · +{result.treasureReward.sunDrops} Sun Drops
                          {result.treasureReward.eggType ? ` · +1 Trứng ${result.treasureReward.eggType}` : ''}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-full bg-[#FEE2E2] border-2 border-[#EF4444] flex items-center justify-center text-2xl font-bold text-[#B91C1C]">
                      ×
                    </div>
                    <div className="font-display font-bold text-lg text-[#991B1B]">
                      Cá đã vùng thoát mất!
                    </div>
                    <p className="text-xs text-[#5B4128]">
                      Giữ nhịp nhấn thả nhẹ nhàng hơn ở lần kéo sau nhé.
                    </p>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleCast}
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-[#3E88B5] hover:bg-[#2F7099] text-white font-bold text-sm cursor-pointer"
                >
                  Thả Cần Tiếp
                </button>
              </div>
            )}
          </div>

          {/* Right: Fish Bag & Seasonal Catalog */}
          <div className="md:col-span-7 flex flex-col justify-between gap-4">
            <div className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-base text-[#2D1B0E]">
                    Giỏ Cá & Bách Khoa Thủy Sản
                  </h3>
                  <p className="text-xs text-[#5B4128] tabular-nums">
                    Đang giữ: <strong>{fishBagSummary.totalCount}</strong> con (Ước tính{' '}
                    <strong>{fishBagSummary.totalValue.toLocaleString()}g</strong>)
                  </p>
                </div>

                <button
                  type="button"
                  disabled={fishBagSummary.totalCount === 0 || submitting}
                  onClick={handleSellAllFish}
                  className="px-3.5 py-2 rounded-xl bg-[#D99B16] hover:bg-[#B8800E] disabled:bg-[#C6BBA9] text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Coins className="w-4 h-4" />
                  <span>
                    {fishBagSummary.totalCount > 0
                      ? `Bán toàn bộ (+${fishBagSummary.totalValue}g)`
                      : 'Giỏ trống'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {fishEntries.map((fish) => {
                  const owned = state.fishInventory?.[fish.id] ?? 0;
                  const seasonMatch = fish.seasons.includes(cal?.season ?? 'spring');
                  const weatherMatch =
                    !fish.weatherOnly || fish.weatherOnly.includes(cal?.weather ?? 'sunny');
                  const activeNow = seasonMatch && weatherMatch;

                  return (
                    <div
                      key={fish.id}
                      className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${
                        activeNow
                          ? 'bg-[#FAF6EE] border-[#C9AA78]'
                          : 'bg-[#F5EFE2]/60 border-[#DFD2BC] opacity-75'
                      }`}
                    >
                      <div
                        className="w-10 h-10 rounded-xl border border-[#7D4F24]/40 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: fish.accent }}
                      >
                        <Fish className="w-5 h-5" style={{ color: fish.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-xs text-[#2D1B0E] truncate">
                            {fish.nameVi}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#8E5306] tabular-nums">
                            ×{owned}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#5B4128] flex items-center gap-1.5 tabular-nums">
                          <span>{fish.sellPrice}g</span>
                          <span>·</span>
                          <span className="text-[#3D6A39] font-semibold">
                            {activeNow ? 'Có thể câu lúc này' : 'Trái mùa/thời tiết'}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#6B5F52] mt-0.5 line-clamp-2">
                          {fish.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-[#EEF6FB] border border-[#93C5FD] px-3.5 py-2.5 text-xs text-[#1E3A8A] flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0 text-[#0284C7]" />
              <span>
                Mẹo: Chế tạo thêm <strong>Mồi Câu Thơm</strong> tại Bàn Chế Tạo để tăng mạnh tỷ lệ gặp cá hiếm và rương báu.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
