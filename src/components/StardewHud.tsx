import React from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CloudRain,
  Coins,
  Compass,
  Droplets,
  Egg,
  Eye,
  EyeOff,
  Hammer,
  Heart,
  Home,
  Info,
  LogIn,
  LogOut,
  Map as MapIcon,
  MessageCircle,
  Moon,
  Music,
  PackageOpen,
  Paintbrush,
  Send,
  ShoppingBag,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sprout,
  Sun,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  CROPS,
  DAYS_PER_SEASON,
  EGG_CONFIGS,
  PET_SPECIES,
  SEASON_META,
  WEATHER_META,
} from '../../shared/economy';
import { ALL_NPC_IDS, getNpcCurrentPlacement } from '../../shared/npcs';
import {
  computePetBonuses,
  formatGameClock,
  getDayPhaseLabelVi,
  getInterpolatedMinuteOfDay,
  xpForNextFarmLevel,
} from '../../shared/petHelpers';
import { PLACEABLE_META } from '../../shared/worldActivities';
import {
  CraftItemId,
  CropId,
  EggType,
  GraphicsQuality,
  OfflineRewardPreview,
  PlayerFarmState,
  PublicFarmSnapshot,
  WorldZoneId,
} from '../../shared/types';
import { GRAPHICS_QUALITY_SETTINGS } from '../game/spriteAtlas';
import { ZONE_CONFIGS } from '../game/worldMap';
import { CropIcon, EggArtwork, FarmerPortrait, PetAvatar } from './ArtAssets';
import { HotbarTool } from './StardewFarmCanvas';

export type ModalScreen =
  | null
  | 'idle'
  | 'eggs'
  | 'pets'
  | 'events'
  | 'market'
  | 'craft'
  | 'friends'
  | 'credits';

export interface HudAuthUser {
  uid: string;
  displayName: string | null;
  photoURL: string | null;
}

const BUILD_ITEMS_ORDER: CraftItemId[] = [
  'wood_fence',
  'stone_path',
  'flower_planter',
  'glow_lantern',
  'sprinkler_basic',
  'cheese_press',
  'pet_statue',
];

interface StardewHudProps {
  state: PlayerFarmState;
  offlinePreview: OfflineRewardPreview | null;
  nowMs: number;
  selectedToolIndex: number;
  hotbarTools: HotbarTool[];
  nearestHint: string | null;
  soundEnabled: boolean;
  bgmEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  buildModeItem: CraftItemId | 'remove' | null;
  visitingFarm: PublicFarmSnapshot | null;
  onlinePlayerCount: number;
  authUser: HudAuthUser | null;
  hudCollapsed: boolean;
  minimapVisible: boolean;
  playerTile: { col: number; row: number };
  onToggleHud: () => void;
  onToggleMinimap: () => void;
  onOpenJournal: () => void;
  onOpenAuthModal: () => void;
  onSignOut: () => void;
  onSelectToolIndex: (idx: number) => void;
  onCycleEggType: () => void;
  onOpenModal: (modal: ModalScreen) => void;
  onToggleSound: () => void;
  onToggleBgm: () => void;
  onCycleGraphicsQuality: () => void;
  onSelectBuildItem: (item: CraftItemId | 'remove' | null) => void;
  onReturnHome: () => void;
  onSendChatBubble: (text: string) => void;
  onSleepNextDay: () => void;
  onQuickSellGoods: () => void;
  onMobileMove: (dx: number, dy: number) => void;
}

export const StardewHud: React.FC<StardewHudProps> = ({
  state,
  offlinePreview,
  nowMs,
  selectedToolIndex,
  hotbarTools,
  nearestHint,
  soundEnabled,
  bgmEnabled,
  graphicsQuality,
  buildModeItem,
  visitingFarm,
  onlinePlayerCount,
  authUser,
  hudCollapsed,
  minimapVisible,
  playerTile,
  onToggleHud,
  onToggleMinimap,
  onOpenJournal,
  onOpenAuthModal,
  onSignOut,
  onSelectToolIndex,
  onCycleEggType,
  onOpenModal,
  onToggleSound,
  onToggleBgm,
  onCycleGraphicsQuality,
  onSelectBuildItem,
  onReturnHome,
  onSendChatBubble,
  onSleepNextDay,
  onQuickSellGoods,
  onMobileMove,
}) => {
  const [chatText, setChatText] = React.useState('');
  const bonuses = computePetBonuses(state);
  const xpNeeded = xpForNextFarmLevel(state.level);
  const xpPct = Math.min(100, Math.round((state.xp / xpNeeded) * 100));

  const totalEggs = (Object.values(state.eggs) as number[]).reduce((a, b) => a + b, 0);
  const readyIncubators = state.incubators.filter(
    (s) => s.eggType && s.completesAt && Date.now() >= s.completesAt
  ).length;
  const activeEvents = state.events.filter(
    (e) => e.status === 'active' || (e.status === 'completed' && !e.rewardClaimed)
  );

  const cal = state.worldCalendar;
  const season = cal?.season ?? 'spring';
  const weather = cal?.weather ?? 'sunny';
  const tomorrowWeather = cal?.tomorrowWeather ?? 'sunny';
  const minuteOfDay = getInterpolatedMinuteOfDay(cal, nowMs);
  const timeStr = formatGameClock(minuteOfDay);
  const dayPhaseStr = getDayPhaseLabelVi(minuteOfDay);
  const seasonInfo = SEASON_META[season];
  const weatherInfo = WEATHER_META[weather];
  const tomorrowInfo = WEATHER_META[tomorrowWeather];

  const activeZone: WorldZoneId = visitingFarm ? 'farm' : state.currentZone || 'farm';
  const zoneCfg = ZONE_CONFIGS[activeZone];
  const zoneNpcs = ALL_NPC_IDS.map((id) => ({
    id,
    placement: getNpcCurrentPlacement(id, minuteOfDay),
  })).filter((entry) => entry.placement.zone === activeZone);

  const farmerInfoCard = (
    <div className="pointer-events-auto bg-gradient-to-b from-[#FAF0D7]/95 to-[#EED9B1]/95 border-2 border-[#6B421D] rounded-xl shadow-[0_4px_12px_rgba(32,20,10,0.22),inset_0_1px_0_rgba(255,255,255,0.55)] px-3 py-1.5 inline-flex flex-wrap items-center gap-2.5 self-start text-xs text-[#2D1B0E]">
      <FarmerPortrait photoUrl={authUser?.photoURL} sizeClass="w-9 h-9" />
      <div className="flex flex-col leading-tight">
        <span className="font-bold text-[#2D1B0E] max-w-[130px] truncate">
          {authUser?.displayName || 'Nông dân Khách'}
        </span>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="font-semibold text-[11px] tabular-nums">Lv.{state.level}</span>
          <span className="w-14 h-1.5 bg-[#DFC89F] rounded-full overflow-hidden">
            <span
              className="block h-full bg-[#5C8D58]"
              style={{ width: `${xpPct}%` }}
            />
          </span>
        </div>
      </div>

      {authUser ? (
        <button
          type="button"
          onClick={onSignOut}
          title="Đăng xuất Google"
          className="px-2 py-1 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#4C341D] font-semibold text-[11px] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          <LogOut className="w-3 h-3" />
          <span>Đăng xuất</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onOpenAuthModal}
          className="px-2.5 py-1 rounded-lg bg-[#5C8D58] hover:bg-[#4B7648] text-white font-semibold text-[11px] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          <LogIn className="w-3 h-3" />
          <span>Đăng nhập Google</span>
        </button>
      )}

      <span aria-hidden="true" className="text-[#9E7C4F]">|</span>
      <div className="flex items-center gap-1.5">
        {state.equippedPetUids.map((uid) => {
          const pet = state.pets.find((p) => p.uid === uid);
          if (!pet) return null;
          return (
            <button
              key={uid}
              type="button"
              onClick={() => onOpenModal('pets')}
              title={PET_SPECIES[pet.speciesId]?.name}
              className="cursor-pointer hover:scale-110 transition-transform"
            >
              <PetAvatar
                speciesId={pet.speciesId}
                evolutionStage={pet.evolutionStage}
                size="xs"
              />
            </button>
          );
        })}
        {bonuses.cropSpeedPct > 0 && (
          <span className="font-medium text-[#3D6A39] tabular-nums">
            +{bonuses.cropSpeedPct}% Grow · +{bonuses.coinBoostPct}% Gold
          </span>
        )}
      </div>
    </div>
  );

  const minimapWidget = minimapVisible ? (
    <div
      className="pointer-events-auto bg-[#24180E]/90 border-2 border-[#C9AA78] rounded-xl p-1.5 shadow-lg flex flex-col gap-1"
      title={`Bản đồ nhỏ: ${zoneCfg.nameVi} (Nhấn M để ẩn/hiện)`}
    >
      <div className="flex items-center justify-between gap-2 px-0.5 text-[10px] font-bold text-[#F6E7C8]">
        <span className="truncate max-w-[96px]">{zoneCfg.nameVi}</span>
        <button
          type="button"
          onClick={onToggleMinimap}
          className="px-1 rounded bg-[#4A321D] hover:bg-[#664628] text-[#FDE68A] cursor-pointer"
          title="Ẩn bản đồ (M)"
        >
          M ×
        </button>
      </div>
      <svg
        viewBox={`0 0 ${zoneCfg.cols} ${zoneCfg.rows}`}
        className="w-28 h-[72px] sm:w-32 sm:h-20 rounded-md overflow-hidden block"
        style={{
          backgroundColor:
            activeZone === 'mine_cavern'
              ? '#1D1827'
              : activeZone === 'quarry'
                ? '#6B6760'
                : activeZone === 'market_plaza'
                  ? '#89AE6B'
                  : '#6D9F55',
        }}
      >
        {/* Interactables */}
        {zoneCfg.interactables.map((obj) => (
          <rect
            key={obj.id}
            x={obj.col}
            y={obj.row}
            width={Math.max(1.2, obj.widthCols)}
            height={Math.max(1.2, obj.heightRows)}
            rx={0.4}
            fill="#D9B37C"
            opacity={0.82}
          />
        ))}

        {/* Walkable Zone Portals */}
        {zoneCfg.portals.map((p) => (
          <rect
            key={p.id}
            x={p.col}
            y={p.row}
            width={Math.max(1.5, p.widthCols)}
            height={Math.max(1.5, p.heightRows)}
            rx={0.5}
            fill="#F59E0B"
          />
        ))}

        {/* Active Villagers in this Zone */}
        {zoneNpcs.map((entry) => (
          <circle
            key={entry.id}
            cx={entry.placement.col}
            cy={entry.placement.row}
            r={0.85}
            fill="#F472B6"
          />
        ))}

        {/* Player Dot */}
        <circle
          cx={Math.max(0.8, Math.min(zoneCfg.cols - 0.8, playerTile.col))}
          cy={Math.max(0.8, Math.min(zoneCfg.rows - 0.8, playerTile.row))}
          r={1.1}
          fill="#FEF08A"
          stroke="#FFFFFF"
          strokeWidth={0.45}
        />
      </svg>
    </div>
  ) : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 transition-opacity duration-150">
      {/* Top Row: Left Quick Panels & Companions | Right Stardew Clock & Gold */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Homestead Quick Menus & Active Pets */}
        <div className="pointer-events-auto flex flex-col gap-2">
          {!hudCollapsed && (
            <div className="bg-gradient-to-b from-[#FAF0D7] to-[#EED9B1] border-2 border-[#6B421D] rounded-xl shadow-[0_6px_16px_rgba(32,20,10,0.28),inset_0_2px_0_rgba(255,255,255,0.6)] px-3 py-2 flex flex-wrap items-center gap-1.5">
            <span className="font-display font-bold text-base text-[#2D1B0E] pr-2 border-r border-[#C9AA78] whitespace-nowrap">
              Happy Farm
            </span>

            <button
              type="button"
              onClick={() => onOpenModal('eggs')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Egg className="w-3.5 h-3.5 text-[#5C8D58]" />
              <span className="tabular-nums">Trứng ({totalEggs})</span>
              {readyIncubators > 0 && (
                <span className="text-[#B84A24] font-bold tabular-nums">· {readyIncubators}!</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('pets')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Heart className="w-3.5 h-3.5 text-[#B84A5B]" />
              <span className="tabular-nums">Thú cưng ({state.pets.length})</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('events')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5 text-[#7A49B8]" />
              <span className="tabular-nums">Sự kiện ({activeEvents.length})</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('market')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#925B0A]" />
              <span>Chợ & NV</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('craft')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Hammer className="w-3.5 h-3.5 text-[#7D4F24]" />
              <span>Chế tạo</span>
            </button>

            <button
              type="button"
              onClick={onOpenJournal}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#8E5306]" />
              <span>Sổ Kỷ Niệm</span>
            </button>

            {!visitingFarm && activeZone === 'farm' && (
              <button
                type="button"
                onClick={() =>
                  onSelectBuildItem(buildModeItem ? null : 'wood_fence')
                }
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap ${
                  buildModeItem
                    ? 'bg-[#D97706] text-white'
                    : 'bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E]'
                }`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                <span>Xây dựng</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenModal('friends')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 text-[#3D6A39]" />
              <span>Bạn bè</span>
              {onlinePlayerCount > 0 && (
                <span className="text-[#15803D] font-bold tabular-nums">
                  ({onlinePlayerCount})
                </span>
              )}
            </button>
          </div>
          )}

          {/* Equipped Companions & Farmer Portrait Strip */}
          {farmerInfoCard}
        </div>

        {/* Top-Right: Stardew Clock, Zone, Weather, Gold & Hide HUD / Sleep Actions */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {!hudCollapsed && (
          <div className="bg-gradient-to-b from-[#FAF0D7] to-[#EED9B1] border-2 border-[#6B421D] rounded-xl shadow-[0_6px_16px_rgba(32,20,10,0.28),inset_0_2px_0_rgba(255,255,255,0.6)] px-3.5 py-2.5 min-w-[248px] space-y-1.5 text-[#2D1B0E]">
            {/* Zone Name */}
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#6B421D] border-b border-[#D3B686] pb-1">
              <span className="inline-flex items-center gap-1 truncate">
                <Compass className="w-3.5 h-3.5 text-[#5C8D58] shrink-0" />
                <span>{zoneCfg.nameVi}</span>
              </span>
              <span className="tabular-nums shrink-0 text-[#8B6A44]">
                ({playerTile.col}, {playerTile.row})
              </span>
            </div>

            {/* Season + Day + Live Clock */}
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span
                className="px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums"
                style={{
                  backgroundColor: seasonInfo.badgeColor,
                  color: seasonInfo.textColor,
                }}
              >
                {seasonInfo.nameVi} · Ngày {cal?.day ?? 1}/{DAYS_PER_SEASON}
              </span>
              <span className="font-mono tabular-nums text-[#3E2712]">
                {timeStr} · <span className="font-sans font-semibold text-[11px]">{dayPhaseStr}</span>
              </span>
            </div>

            {/* Weather & Tomorrow Forecast */}
            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                {weather === 'rainy' ? (
                  <CloudRain className="w-4 h-4 text-[#2B6CB0]" />
                ) : weather === 'snowy' ? (
                  <Snowflake className="w-4 h-4 text-[#0284C7]" />
                ) : weather === 'meteor_night' ? (
                  <Moon className="w-4 h-4 text-[#6D28D9]" />
                ) : weather === 'breeze' ? (
                  <Wind className="w-4 h-4 text-[#3D6A39]" />
                ) : (
                  <Sun className="w-4 h-4 text-[#D99B16]" />
                )}
                <span>{weatherInfo.nameVi}</span>
              </span>
              <span className="text-[11px] text-[#6B4A2B]">
                Mai: {tomorrowInfo.shortVi}
              </span>
            </div>

            {/* Gold + Graphics Quality + Independent BGM & SFX Toggles */}
            <div className="flex items-center justify-between pt-1 border-t border-[#D3B686]">
              <span className="text-base font-bold text-[#8E5306] tabular-nums flex items-center gap-1">
                <Coins className="w-4 h-4 text-[#D99B16]" />
                {state.coins.toLocaleString()}g
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onCycleGraphicsQuality}
                  title="Đổi chất lượng đồ họa Canvas (Thấp / Vừa / Cao)"
                  className="px-1.5 py-0.5 rounded bg-[#EAD5AC] hover:bg-[#DFC38D] text-[10px] font-bold text-[#4C341D] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Đồ họa: {GRAPHICS_QUALITY_SETTINGS[graphicsQuality].labelVi}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleBgm}
                  title={bgmEnabled ? 'Tắt nhạc nền Cozy' : 'Bật nhạc nền Cozy'}
                  aria-label="Toggle BGM"
                  className={`p-1 rounded hover:bg-[#E5CFA4] cursor-pointer ${
                    bgmEnabled ? 'text-[#3D6A39]' : 'text-[#8B7A67] opacity-60'
                  }`}
                >
                  <Music className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onToggleSound}
                  title={soundEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
                  aria-label="Toggle SFX"
                  className={`p-1 rounded hover:bg-[#E5CFA4] cursor-pointer ${
                    soundEnabled ? 'text-[#2D1B0E]' : 'text-[#8B7A67] opacity-60'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal('credits')}
                  title="Giới thiệu, Quy chuẩn Đồ họa & Nguồn mở"
                  aria-label="Open credits and graphics guide"
                  className="p-1 rounded hover:bg-[#E5CFA4] text-[#5B4128] hover:text-[#2D1B0E] cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-[11px] text-[#5B4128] flex items-center justify-between gap-2 tabular-nums">
              <span className="inline-flex items-center gap-0.5 font-bold text-[#9A5B06]">
                <Zap className="w-3 h-3 text-[#D97706]" />
                {state.stamina ?? 100}/{state.maxStamina ?? 100}
              </span>
              <span>☀ {state.resources.sunDrops}</span>
              <span>🦴 {state.resources.petTreats}</span>
              <span>✦ {state.resources.evolutionEssence}</span>
            </div>
          </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={onToggleMinimap}
              title="Ẩn/hiện bản đồ nhỏ (M)"
              className="px-2.5 py-2 rounded-xl border-2 border-[#7D4F24] bg-[#F6E7C8] hover:bg-[#EAD5AC] text-[#2D1B0E] text-xs font-bold shadow-md transition-transform active:scale-95 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5 text-[#7D4F24]" />
              <span>{minimapVisible ? 'Ẩn Map (M)' : 'Hiện Map (M)'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleHud}
              title={
                hudCollapsed
                  ? 'Hiện lại thanh chức năng & bảng thông tin (Tab)'
                  : 'Ẩn thanh chức năng & bảng thời gian (Tab hoặc H)'
              }
              className="px-2.5 py-2 rounded-xl border-2 border-[#7D4F24] bg-[#F6E7C8] hover:bg-[#EAD5AC] text-[#2D1B0E] text-xs font-bold shadow-md transition-transform active:scale-95 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
            >
              {hudCollapsed ? (
                <Eye className="w-3.5 h-3.5 text-[#5C8D58]" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-[#7D4F24]" />
              )}
              <span>{hudCollapsed ? 'Hiện HUD (Tab)' : 'Ẩn HUD (Tab)'}</span>
            </button>

            {!hudCollapsed && (
              <>
                <button
                  type="button"
                  onClick={onSleepNextDay}
                  title="Nghỉ ngơi tại Nhà Nông Trại để sang sáng hôm sau (06:00)"
                  className="px-3 py-2 rounded-xl border-2 border-[#4B396E] bg-[#5B4782] hover:bg-[#49376B] text-white text-xs font-bold shadow-md transition-transform active:scale-95 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Moon className="w-3.5 h-3.5 text-[#FDE68A]" />
                  <span>Ngủ qua ngày</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenModal('idle')}
                  className={`px-3 py-2 rounded-xl border-2 text-xs font-bold shadow-md transition-transform active:scale-95 cursor-pointer whitespace-nowrap tabular-nums ${
                    offlinePreview?.eligible
                      ? 'bg-[#659B5E] border-[#385E33] text-white hover:bg-[#54874E]'
                      : 'bg-[#F6E7C8] border-[#7D4F24] text-[#2D1B0E] hover:bg-[#EAD5AC]'
                  }`}
                >
                  {offlinePreview?.eligible
                    ? `Idle (+${offlinePreview.totalCoins}g)`
                    : 'Sổ Idle'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Visiting Mode Top Banner */}
      {visitingFarm && (
        <div className="pointer-events-auto self-center bg-[#2D1B0E]/92 border-2 border-[#D99B16] text-[#FFF7E2] rounded-xl px-4 py-2 shadow-xl flex flex-wrap items-center justify-center gap-3 text-xs">
          <span>
            Đang thăm nông trại <strong className="text-[#FFE066]">{visitingFarm.farmName}</strong>{' '}
            của <strong>{visitingFarm.ownerName}</strong> · Click ô đất để tưới giúp bạn bè!
          </span>
          <button
            type="button"
            onClick={onReturnHome}
            className="px-3 py-1 rounded-lg bg-[#5C8D58] hover:bg-[#4B7648] text-white font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Quay về nông trại</span>
          </button>
        </div>
      )}

      {/* Bottom Row: Compact Minimap + Context Prompt + Chat + Hotbar */}
      <div className="flex flex-col items-center gap-2">
        {hudCollapsed ? (
          minimapWidget && (
            <div className="flex justify-end w-full max-w-5xl px-1">
              {minimapWidget}
            </div>
          )
        ) : (
        <div className="flex flex-wrap items-end justify-between gap-2 w-full max-w-5xl px-1">
          <div className="bg-[#2D1B0E]/85 text-[#FFF7E2] px-3.5 py-1.5 rounded-lg text-xs font-medium shadow">
            {buildModeItem ? (
              <span>
                <strong className="text-[#FFE066]">[Chế độ Xây dựng]</strong>{' '}
                {buildModeItem === 'remove'
                  ? 'Click vào công trình đã đặt để thu hồi về túi'
                  : `Click ô đất trống để đặt ${PLACEABLE_META[buildModeItem].nameVi}`}
              </span>
            ) : nearestHint ? (
              <span>
                <strong className="text-[#FFE066]">[E / Click]</strong> {nearestHint}
              </span>
            ) : (
              <span>
                WASD / Click đất để đi · [Tab] Ẩn thanh · [M] Map · Click cổng hoặc vật thể
              </span>
            )}
          </div>

          <div className="flex items-end gap-2">
            {/* Quick Co-op Chat Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                onSendChatBubble(chatText.trim());
                setChatText('');
              }}
              className="pointer-events-auto flex items-center gap-1 bg-[#FAF0D7]/95 border-2 border-[#6B421D] rounded-xl px-2 py-1 shadow"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#7D4F24] shrink-0" />
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                maxLength={60}
                placeholder="Nhắn bong bóng..."
                className="w-28 sm:w-36 bg-transparent text-xs text-[#2D1B0E] placeholder-[#8B735B] focus:outline-none"
              />
              <button
                type="submit"
                className="p-1 rounded-lg bg-[#5C8D58] hover:bg-[#4B7648] text-white cursor-pointer"
                title="Gửi lời nhắn"
              >
                <Send className="w-3 h-3" />
              </button>
            </form>

            {/* Compact Zone Minimap (toggled by M) */}
            {minimapWidget}
          </div>

          {/* Compact Touch / Mouse D-Pad for mobile */}
          <div className="pointer-events-auto sm:hidden grid grid-cols-3 gap-1 bg-[#F6E7C8]/90 border-2 border-[#7D4F24] rounded-xl p-1">
            <div />
            <button
              type="button"
              onPointerDown={() => onMobileMove(0, -1)}
              onPointerUp={() => onMobileMove(0, 0)}
              onPointerLeave={() => onMobileMove(0, 0)}
              className="w-8 h-8 rounded bg-[#EAD5AC] text-xs font-bold"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => onMobileMove(-1, 0)}
              onPointerUp={() => onMobileMove(0, 0)}
              onPointerLeave={() => onMobileMove(0, 0)}
              className="w-8 h-8 rounded bg-[#EAD5AC] text-xs font-bold"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={() => onMobileMove(0, 1)}
              onPointerUp={() => onMobileMove(0, 0)}
              onPointerLeave={() => onMobileMove(0, 0)}
              className="w-8 h-8 rounded bg-[#EAD5AC] text-xs font-bold"
            >
              ▼
            </button>
            <button
              type="button"
              onPointerDown={() => onMobileMove(1, 0)}
              onPointerUp={() => onMobileMove(0, 0)}
              onPointerLeave={() => onMobileMove(0, 0)}
              className="w-8 h-8 rounded bg-[#EAD5AC] text-xs font-bold"
            >
              ▶
            </button>
          </div>
        </div>
        )}

        {/* Build Mode Palette OR 10-Slot Stardew Hotbar */}
        {buildModeItem && !visitingFarm ? (
          <div className="pointer-events-auto bg-[#F6E7C8]/95 border-2 border-[#6B421D] rounded-2xl p-2 shadow-xl flex items-center gap-1.5 overflow-x-auto max-w-full">
            {BUILD_ITEMS_ORDER.map((itemId) => {
              const meta = PLACEABLE_META[itemId];
              const count = state.craftedDecor?.[itemId] ?? 0;
              const active = buildModeItem === itemId;
              return (
                <button
                  key={itemId}
                  type="button"
                  onClick={() => onSelectBuildItem(itemId)}
                  className={`px-3 py-2 rounded-xl border-2 text-left transition-transform cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#FFF5D6] border-[#D97706] -translate-y-0.5 shadow'
                      : 'bg-[#FAF0D7] border-[#9A6E40] hover:bg-[#FFF8EA]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#2D1B0E]">{meta.nameVi}</div>
                  <div className="text-[10px] font-mono font-bold text-[#5C8D58] tabular-nums">
                    Túi: {count}
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onSelectBuildItem('remove')}
              className={`px-3 py-2 rounded-xl border-2 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 ${
                buildModeItem === 'remove'
                  ? 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B]'
                  : 'bg-[#FAF0D7] border-[#9A6E40] text-[#7F1D1D]'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Thu hồi</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectBuildItem(null)}
              className="px-3 py-2 rounded-xl border-2 border-[#6B421D] bg-[#7D4F24] hover:bg-[#5E3918] text-white text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
            >
              Thoát Xây dựng
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto bg-[#D8B480]/95 border-2 border-[#6B421D] rounded-2xl p-1.5 shadow-xl flex items-center gap-1 overflow-x-auto max-w-full">
            {hotbarTools.map((tool, idx) => {
              const selected = idx === selectedToolIndex;
              const keyLabel = idx === 9 ? '0' : String(idx + 1);

              let badgeCount: number | null = null;
              if (tool.kind === 'seed') badgeCount = state.seeds[tool.cropId] ?? 0;
              if (tool.kind === 'compost') badgeCount = state.resources.fertilizer;
              if (tool.kind === 'egg_pouch') badgeCount = state.eggs[tool.eggType] ?? 0;
              if (tool.kind === 'pet_treats') badgeCount = state.resources.petTreats;

              return (
                <button
                  key={idx}
                  type="button"
                  title={tool.label}
                  onClick={() => {
                    if (tool.kind === 'egg_pouch' && selected) {
                      onCycleEggType();
                    } else {
                      onSelectToolIndex(idx);
                    }
                  }}
                  className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 flex flex-col items-center justify-center transition-transform cursor-pointer shrink-0 ${
                    selected
                      ? 'bg-[#FFF5D6] border-[#D9534F] -translate-y-1 shadow-md'
                      : 'bg-[#F5E7CE] border-[#9A6E40] hover:bg-[#FAF0DC]'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 text-[10px] font-mono font-bold text-[#6B421D]">
                    {keyLabel}
                  </span>

                  {tool.kind === 'watering_can' && (
                    <Droplets className="w-6 h-6 text-[#3E88B5]" />
                  )}
                  {tool.kind === 'harvest_basket' && (
                    <Sprout className="w-6 h-6 text-[#5C8D58]" />
                  )}
                  {tool.kind === 'seed' && (
                    <CropIcon cropId={tool.cropId} className="w-7 h-7" />
                  )}
                  {tool.kind === 'compost' && (
                    <Sparkles className="w-6 h-6 text-[#698F44]" />
                  )}
                  {tool.kind === 'egg_pouch' && (
                    <EggArtwork eggType={tool.eggType} size="sm" preferSvg className="!w-8 !h-8" />
                  )}
                  {tool.kind === 'pet_treats' && (
                    <Award className="w-6 h-6 text-[#C96B4B]" />
                  )}

                  {badgeCount !== null && (
                    <span className="absolute bottom-0.5 right-1 text-[10px] font-mono font-bold text-[#2D1B0E] tabular-nums">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={onQuickSellGoods}
              title="Bán sạch nông sản & sản phẩm chuồng trại"
              className="ml-1 px-3 h-12 sm:h-14 rounded-xl border-2 border-[#7D4F24] bg-[#659B5E] hover:bg-[#53854D] text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0"
            >
              <PackageOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Bán hết</span>
            </button>
          </div>
        )}

        {/* Selected Tool Caption */}
        {!buildModeItem && (
          <div className="text-[11px] font-semibold text-[#FFFDF9] drop-shadow">
            Đang chọn: {hotbarTools[selectedToolIndex]?.label}
            {hotbarTools[selectedToolIndex]?.kind === 'egg_pouch' &&
              ' (Click lại ô để đổi loại trứng)'}
            {hotbarTools[selectedToolIndex]?.kind === 'seed' && (() => {
              const cid = (hotbarTools[selectedToolIndex] as { kind: 'seed'; cropId: CropId }).cropId;
              const crop = CROPS[cid];
              const inFav = crop.favoriteSeasons.includes(season);
              return ` · ${crop.growSeconds}s (${inFav ? 'Đúng mùa +25% tốc độ!' : `Hợp: ${crop.favoriteSeasons.map((s) => SEASON_META[s].nameVi).join(', ')}`})`;
            })()}
            {hotbarTools[selectedToolIndex]?.kind === 'egg_pouch' &&
              ` · ${EGG_CONFIGS[(hotbarTools[selectedToolIndex] as { kind: 'egg_pouch'; eggType: EggType }).eggType].rarity}`}
          </div>
        )}
      </div>
    </div>
  );
};
