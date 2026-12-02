import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, PackageOpen, Sparkles, Sun, X } from 'lucide-react';
import { HatchResult } from '../server/gameEngine';
import {
  ANIMALS,
  CROPS,
  DAYS_PER_SEASON,
  EGG_CONFIGS,
  OFFLINE_CAP_TIERS,
  PET_SPECIES,
  SEASON_META,
  WEATHER_META,
} from '../shared/economy';
import { getNpcHearts, GiftItemKey, NPC_DEFINITIONS, pickNpcDialogue } from '../shared/npcs';
import { getInterpolatedMinuteOfDay } from '../shared/petHelpers';
import { RELIC_META } from '../shared/storyChapters';
import {
  AnimalId,
  CookedDishId,
  CraftItemId,
  CropId,
  EggType,
  GraphicsQuality,
  MineFloorState,
  NpcId,
  OfflineRewardPreview,
  PetInstance,
  PlayerFarmState,
  PublicFarmSnapshot,
  RandomEvent,
  WorldZoneId,
} from '../shared/types';
import { COOKED_DISHES } from '../shared/worldActivities';
import { AnimalIcon, EggArtwork } from './components/ArtAssets';
import { CraftingModal } from './components/CraftingModal';
import { EggGardenView } from './components/EggGardenView';
import { EggHatchScreen } from './components/EggHatchScreen';
import { FishingMinigameModal } from './components/FishingMinigameModal';
import { FriendsVisitModal } from './components/FriendsVisitModal';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import { IdleRewardPopup } from './components/IdleRewardPopup';
import { MarketStoveModal, MarketStoveTab } from './components/MarketStoveModal';
import { MineModal } from './components/MineModal';
import { NpcDialogueModal, NpcModalTab } from './components/NpcDialogueModal';
import { PetCenterView } from './components/PetCenterView';
import { QuarrySmelterModal, QuarrySmelterTab } from './components/QuarrySmelterModal';
import { RandomEventCenter } from './components/RandomEventCenter';
import { ShopAndQuestsView } from './components/ShopAndQuestsView';
import {
  FloatingWorldText,
  HotbarTool,
  StardewFarmCanvas,
  WorldInteractionEvent,
} from './components/StardewFarmCanvas';
import { ModalScreen, StardewHud } from './components/StardewHud';
import { ZONE_CONFIGS } from './game/worldMap';
import {
  auth,
  helpWaterPublicFarm,
  loadUserFarmFromFirestore,
  onAuthStateChanged,
  saveUserFarmToFirestore,
  signInWithGooglePopup,
  signOutGoogle,
  User,
} from './firebase';
import {
  clearLocalSnapshot,
  gameApi,
  saveLocalSnapshot,
  setActivePlayerId,
} from './game/apiClient';
import { cozyAudio } from './game/sound';
import {
  getStoredGraphicsQuality,
  GRAPHICS_QUALITY_SETTINGS,
  setStoredGraphicsQuality,
} from './game/spriteAtlas';
import { FarmRoomSocketClient, RemoteFarmPlayer } from './game/wsClient';

const EGG_CYCLE_ORDER: EggType[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythical',
  'event',
];

export default function App() {
  const [state, setState] = useState<PlayerFarmState | null>(null);
  const [offlinePreview, setOfflinePreview] = useState<OfflineRewardPreview | null>(
    null
  );
  const [activeModal, setActiveModal] = useState<ModalScreen>(null);
  const [activeHatch, setActiveHatch] = useState<HatchResult | null>(null);
  const [chestReveal, setChestReveal] = useState<RandomEvent | null>(null);
  const [barnPenIndex, setBarnPenIndex] = useState<number | null>(null);
  const [barnOverviewOpen, setBarnOverviewOpen] = useState(false);
  const [petInitialTab, setPetInitialTab] = useState<'roster' | 'fusion'>('roster');
  const [marketInitialTab, setMarketInitialTab] = useState<'shop' | 'quests'>('shop');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedToolIndex, setSelectedToolIndex] = useState(1); // Harvest Basket default
  const [selectedEggType, setSelectedEggType] = useState<EggType>('common');
  const [nearestHint, setNearestHint] = useState<string | null>(null);
  const [floatingTexts, setFloatingTexts] = useState<FloatingWorldText[]>([]);
  const [mobileMoveVec, setMobileMoveVec] = useState({ dx: 0, dy: 0 });
  const [farmhouseMenuOpen, setFarmhouseMenuOpen] = useState(false);
  const [fishingOpen, setFishingOpen] = useState(false);
  const [mineOpen, setMineOpen] = useState(false);
  const [mineFloorState, setMineFloorState] = useState<MineFloorState | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [minimapVisible, setMinimapVisible] = useState(true);
  const [playerTile, setPlayerTile] = useState({ col: 16, row: 6 });
  const [npcModalInitialTab, setNpcModalInitialTab] = useState<NpcModalTab>('talk');
  const [marketStoveOpen, setMarketStoveOpen] = useState(false);
  const [marketStoveTab, setMarketStoveTab] = useState<MarketStoveTab>('stall');
  const [quarrySmelterOpen, setQuarrySmelterOpen] = useState(false);
  const [quarrySmelterTab, setQuarrySmelterTab] = useState<QuarrySmelterTab>('smelter');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() =>
    getStoredGraphicsQuality()
  );
  const [buildModeItem, setBuildModeItem] = useState<CraftItemId | 'remove' | null>(null);
  const [visitingFarm, setVisitingFarm] = useState<PublicFarmSnapshot | null>(null);
  const [remotePlayers, setRemotePlayers] = useState<RemoteFarmPlayer[]>([]);
  const [localChatBubble, setLocalChatBubble] = useState<{
    text: string;
    expiresAt: number;
  } | null>(null);
  const socketRef = useRef<FarmRoomSocketClient | null>(null);
  const playerPosRef = useRef({ x: 16 * 48, y: 6 * 48 });
  const [activeNpc, setActiveNpc] = useState<{
    npcId: NpcId;
    dialogueLine: string;
    worldX: number;
    worldY: number;
    lastReaction?: {
      tier: 'love' | 'like' | 'neutral';
      reactionLine: string;
    } | null;
  } | null>(null);

  // Google Auth & Firestore Cloud Sync state
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [guestChosen, setGuestChosen] = useState(() => {
    try {
      return localStorage.getItem('happy_farm_guest_mode_v1') === 'true';
    } catch {
      return false;
    }
  });
  const authUserRef = useRef<User | null>(null);
  authUserRef.current = authUser;

  const hotbarTools: HotbarTool[] = useMemo(
    () => [
      { kind: 'watering_can', label: 'Watering Can' },
      { kind: 'harvest_basket', label: 'Harvest Basket' },
      { kind: 'seed', cropId: 'wheat', label: 'Honey Wheat Seeds' },
      { kind: 'seed', cropId: 'strawberry', label: 'Blush Berry Seeds' },
      { kind: 'seed', cropId: 'sun_carrot', label: 'Sun Carrot Seeds' },
      { kind: 'seed', cropId: 'golden_pumpkin', label: 'Butter Pumpkin Seeds' },
      { kind: 'compost', label: 'Pastel Compost' },
      {
        kind: 'egg_pouch',
        eggType: selectedEggType,
        label: `${EGG_CONFIGS[selectedEggType].name} Pouch`,
      },
      { kind: 'pet_treats', label: 'Pet Treats' },
      { kind: 'seed', cropId: 'starfruit', label: 'Starlight Melon Seeds' },
    ],
    [selectedEggType]
  );

  const spawnFloatingText = useCallback(
    (x: number, y: number, text: string, color = '#FFF9C4') => {
      const id = Date.now() + Math.random();
      setFloatingTexts((prev) => [
        ...prev.slice(-14),
        { id, x, y, text, color, createdAt: performance.now() },
      ]);
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const persistCloudSave = useCallback((nextState: PlayerFarmState) => {
    const user = authUserRef.current;
    if (!user) return;
    saveUserFarmToFirestore(user, nextState).catch((err) => {
      console.error('Cloud save sync warning:', err);
    });
  }, []);

  const syncFarm = useCallback(
    async (openIdleIfEligible = false, userOverride?: User | null) => {
      try {
        const user = userOverride !== undefined ? userOverride : authUserRef.current;
        if (user) {
          setActivePlayerId(user.uid);
          const cloudState = await loadUserFarmFromFirestore(user);
          if (cloudState) {
            saveLocalSnapshot(cloudState);
          }
        } else {
          setActivePlayerId(null);
        }

        const res = await gameApi.sync();
        setState(res.state);
        setOfflinePreview(res.offlinePreview);
        setNowMs(res.serverNow);
        if (user) {
          persistCloudSave(res.state);
        }
        if (openIdleIfEligible && res.offlinePreview.eligible) {
          setActiveModal('idle');
        }
        setLoadError(null);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Unable to reach farm server');
      }
    },
    [persistCloudSave]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        setAuthModalOpen(false);
        await syncFarm(true, user);
      } else {
        if (!guestChosen) {
          setAuthModalOpen(true);
        }
        await syncFarm(!guestChosen ? false : true, null);
      }
    });
    return () => unsub();
  }, [guestChosen, syncFarm]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Browser audio autoplay gesture unlock + ambient environment sync
  useEffect(() => {
    const unlock = () => {
      cozyAudio.unlockFromGesture();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (!state?.worldCalendar) return;
    const min = getInterpolatedMinuteOfDay(state.worldCalendar, nowMs);
    cozyAudio.setEnvironment(min, state.worldCalendar.weather);
  }, [state?.worldCalendar, nowMs]);

  // Live Co-op WebSocket room lifecycle (own farm or visiting friend farm)
  const activeRoomId = visitingFarm?.ownerUid || authUser?.uid || state?.playerId || '';
  const localDisplayName = authUser?.displayName || state?.farmName || 'Nông dân';
  const localPlayerId = authUser?.uid || state?.playerId || 'guest';

  useEffect(() => {
    if (!activeRoomId) return;
    const client = new FarmRoomSocketClient({
      onRoster: (_selfId, players) => {
        setRemotePlayers(players);
      },
      onPlayerJoined: (player) => {
        setRemotePlayers((prev) => [
          ...prev.filter((p) => p.clientId !== player.clientId),
          player,
        ]);
      },
      onPlayerMoved: (clientId, x, y, dir, isMoving) => {
        setRemotePlayers((prev) =>
          prev.map((p) =>
            p.clientId === clientId ? { ...p, x, y, dir, isMoving } : p
          )
        );
      },
      onPlayerLeft: (clientId) => {
        setRemotePlayers((prev) => prev.filter((p) => p.clientId !== clientId));
      },
      onChatBubble: (clientId, _displayName, text) => {
        const expiresAt = Date.now() + 4500;
        setRemotePlayers((prev) =>
          prev.map((p) =>
            p.clientId === clientId
              ? { ...p, chatText: text, chatExpiresAt: expiresAt }
              : p
          )
        );
      },
      onWaterHelp: (helperName, plotIndex) => {
        showToast(`${helperName} vừa tưới giúp ô đất #${plotIndex + 1}!`);
        setVisitingFarm((prev) =>
          prev
            ? {
                ...prev,
                plotsPreview: prev.plotsPreview.map((p) =>
                  p.index === plotIndex ? { ...p, watered: true } : p
                ),
                waterHelpsReceived: prev.waterHelpsReceived + 1,
              }
            : null
        );
      },
    });

    socketRef.current = client;
    client.connect(
      activeRoomId,
      localPlayerId,
      localDisplayName,
      playerPosRef.current.x,
      playerPosRef.current.y
    );

    return () => {
      client.dispose();
      if (socketRef.current === client) {
        socketRef.current = null;
      }
      setRemotePlayers([]);
    };
  }, [activeRoomId, localDisplayName, localPlayerId, showToast]);

  // Hotbar keys 1-9, 0, Tab/H HUD collapse, and Esc to close modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'Tab' || e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        setHudCollapsed((prev) => !prev);
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setMinimapVisible((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setActiveModal(null);
        setChestReveal(null);
        setActiveNpc(null);
        setFarmhouseMenuOpen(false);
        setFishingOpen(false);
        setMineOpen(false);
        setMarketStoveOpen(false);
        setQuarrySmelterOpen(false);
        setBuildModeItem(null);
        return;
      }
      if (e.key >= '1' && e.key <= '9') {
        setSelectedToolIndex(Number(e.key) - 1);
      } else if (e.key === '0') {
        setSelectedToolIndex(9);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const runAction = async <T,>(fn: () => Promise<T>): Promise<T | null> => {
    setBusy(true);
    try {
      const res = await fn();
      if (res && typeof res === 'object' && 'state' in res) {
        const s = (res as { state?: PlayerFarmState }).state;
        if (s) persistCloudSave(s);
      }
      return res;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action could not be completed');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const user = await signInWithGooglePopup();
      setAuthModalOpen(false);
      showToast(`Chào mừng nông dân ${user.displayName || 'Google'}!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập Google thất bại.';
      setAuthError(
        msg.includes('popup-closed')
          ? 'Bạn đã đóng cửa sổ đăng nhập Google.'
          : msg
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePlayGuest = () => {
    try {
      localStorage.setItem('happy_farm_guest_mode_v1', 'true');
    } catch {
      // ignore
    }
    setGuestChosen(true);
    setAuthModalOpen(false);
  };

  const handleSignOut = async () => {
    await signOutGoogle();
    setActivePlayerId(null);
    setAuthModalOpen(true);
    showToast('Đã đăng xuất tài khoản Google.');
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    cozyAudio.enabled = next;
    setSoundEnabled(next);
  };

  const handleToggleBgm = () => {
    const next = !bgmEnabled;
    cozyAudio.unlockFromGesture();
    cozyAudio.setBgmEnabled(next);
    setBgmEnabled(next);
  };

  const handleCycleGraphicsQuality = () => {
    const order: GraphicsQuality[] = ['high', 'medium', 'low'];
    const next = order[(order.indexOf(graphicsQuality) + 1) % order.length];
    setGraphicsQuality(next);
    setStoredGraphicsQuality(next);
    showToast(`Chất lượng đồ họa: ${GRAPHICS_QUALITY_SETTINGS[next].labelVi}`);
  };

  const handleSendChatBubble = (text: string) => {
    setLocalChatBubble({ text, expiresAt: Date.now() + 4500 });
    socketRef.current?.sendChat(text);
  };

  const handlePlaceOrRemoveStructure = async (col: number, row: number) => {
    if (!state || !buildModeItem || visitingFarm) return;
    if (buildModeItem === 'remove') {
      const existing = state.placedStructures?.find(
        (s) => s.col === col && s.row === row
      );
      if (!existing) {
        showToast('Không có công trình nào ở ô này để thu hồi.');
        return;
      }
      const res = await runAction(() => gameApi.removeStructure(existing.uid));
      if (res) {
        cozyAudio.playPop();
        setState(res.state);
        setNowMs(res.serverNow);
        spawnFloatingText((col + 0.5) * 48, row * 48, 'Đã thu hồi về túi', '#FDE68A');
      }
      return;
    }

    const res = await runAction(() =>
      gameApi.placeStructure(buildModeItem, col, row)
    );
    if (res) {
      cozyAudio.playBuildPlace();
      setState(res.state);
      setNowMs(res.serverNow);
      spawnFloatingText((col + 0.5) * 48, row * 48, 'Đã đặt công trình!', '#BBF7D0');
    }
  };

  const handleVisitWaterHelp = async (
    plotIndex: number,
    worldX: number,
    worldY: number
  ) => {
    if (!visitingFarm) return;
    cozyAudio.playWaterSplash();
    setVisitingFarm((prev) =>
      prev
        ? {
            ...prev,
            plotsPreview: prev.plotsPreview.map((p) =>
              p.index === plotIndex ? { ...p, watered: true } : p
            ),
            waterHelpsReceived: prev.waterHelpsReceived + 1,
          }
        : null
    );
    socketRef.current?.sendWaterHelp(plotIndex);
    spawnFloatingText(worldX, worldY - 14, 'Tưới giúp bạn bè!', '#BAE6FD');
    if (authUser) {
      helpWaterPublicFarm(visitingFarm.ownerUid, plotIndex).catch(() => {});
    }
  };

  const handleSleepNextDay = async () => {
    const res = await runAction(() => gameApi.sleepNextDay());
    if (!res) return;
    cozyAudio.playMorningChime();
    setState(res.state);
    setNowMs(res.serverNow);
    setFarmhouseMenuOpen(false);
    const cal = res.state.worldCalendar;
    const seasonName = SEASON_META[cal.season].nameVi;
    const weatherName = WEATHER_META[cal.weather].nameVi;
    showToast(
      cal.weather === 'rainy'
        ? `Chào buổi sáng! ${seasonName} Ngày ${cal.day}/${DAYS_PER_SEASON} · ${weatherName} (Cây tự động được tưới!)`
        : `Chào buổi sáng! ${seasonName} Ngày ${cal.day}/${DAYS_PER_SEASON} · ${weatherName}`
    );
  };

  const handleGiftNpc = async (npcId: NpcId, giftKey: GiftItemKey) => {
    const [prefix, itemId] = giftKey.split(':');
    const giftCategory: 'crop' | 'animal_good' | 'dish' =
      prefix === 'crop' ? 'crop' : prefix === 'dish' ? 'dish' : 'animal_good';
    const res = await runAction(() => gameApi.giftNpc(npcId, giftCategory, itemId));
    if (!res) return;
    cozyAudio.playGiftHeart(res.tier === 'love');
    setState(res.state);
    setNowMs(res.serverNow);
    setActiveNpc((prev) =>
      prev && prev.npcId === npcId
        ? {
            ...prev,
            lastReaction: {
              tier: res.tier,
              reactionLine: res.reactionLine,
            },
          }
        : prev
    );
    if (activeNpc) {
      spawnFloatingText(
        activeNpc.worldX,
        activeNpc.worldY - 22,
        `+${res.pointsGained} ♥`,
        res.tier === 'love' ? '#FB7185' : '#FDE047'
      );
    }
    if (res.unlockedMilestones.length > 0) {
      const m = res.unlockedMilestones[res.unlockedMilestones.length - 1];
      showToast(
        `Đạt mốc ${m.hearts} Tim với ${NPC_DEFINITIONS[npcId].name}: "${m.title}" (+${m.coins}g)!`
      );
    }
  };

  const handleZoneTravel = async (
    toZone: WorldZoneId,
    spawnCol: number,
    spawnRow: number
  ) => {
    if (visitingFarm) {
      showToast('Hãy quay về nông trại của bạn trước khi đi qua khu vực khác!');
      return;
    }
    setBuildModeItem(null);
    playerPosRef.current = { x: spawnCol * 48, y: spawnRow * 48 };
    setPlayerTile({ col: Math.floor(spawnCol), row: Math.floor(spawnRow) });
    const res = await runAction(() => gameApi.travelToZone(toZone));
    if (!res) return;
    cozyAudio.playPop();
    setState(res.state);
    setNowMs(res.serverNow);
    if (res.floorState) {
      setMineFloorState(res.floorState);
    } else if (toZone === 'mine_cavern' && !mineFloorState) {
      const mRes = await runAction(() => gameApi.enterMine());
      if (mRes) {
        setState(mRes.state);
        setMineFloorState(mRes.floorState);
      }
    }
    const zoneName = ZONE_CONFIGS[toZone].nameVi;
    showToast(`Đã đến ${zoneName}`);
  };

  const handleMakeStoryChoice = async (
    npcId: NpcId,
    chapterNumber: number,
    choiceId: string
  ) => {
    const res = await runAction(() =>
      gameApi.makeStoryChoice(npcId, chapterNumber, choiceId)
    );
    if (!res) return;
    cozyAudio.playGiftHeart(true);
    setState(res.state);
    setNowMs(res.serverNow);
    setActiveNpc((prev) =>
      prev && prev.npcId === npcId
        ? {
            ...prev,
            lastReaction: {
              tier: 'love',
              reactionLine: res.choice.replyText,
            },
          }
        : prev
    );
    if (res.completedImmediately) {
      showToast(`Hoàn thành Chương ${chapterNumber} với ${NPC_DEFINITIONS[npcId].name}!`);
    }
  };

  const handleClaimStoryTask = async (npcId: NpcId, chapterNumber: number) => {
    const res = await runAction(() => gameApi.claimStoryTask(npcId, chapterNumber));
    if (!res) return;
    cozyAudio.playClaimCascade();
    setState(res.state);
    setNowMs(res.serverNow);
    if (res.unlockedRelic && RELIC_META[res.unlockedRelic]) {
      showToast(`Nhận Kỷ vật hiếm: ${RELIC_META[res.unlockedRelic].nameVi}!`);
    } else if (
      res.unlockedRecipeId &&
      COOKED_DISHES[res.unlockedRecipeId as CookedDishId]
    ) {
      showToast(
        `Đã mở khóa công thức mới: ${COOKED_DISHES[res.unlockedRecipeId as CookedDishId].nameVi}!`
      );
    } else {
      showToast(`Hoàn thành nhiệm vụ chương: ${res.chapterTitle}!`);
    }
  };

  const handleOpenJournal = () => {
    if (!state) return;
    const cal = state.worldCalendar;
    const targetId: NpcId = activeNpc?.npcId ?? 'barnaby';
    const hearts = getNpcHearts(state.npcRelations[targetId]?.points ?? 0);
    const dialogueLine = pickNpcDialogue(
      targetId,
      cal.season,
      cal.weather,
      getInterpolatedMinuteOfDay(cal, nowMs),
      hearts,
      cal.totalDays
    );
    setNpcModalInitialTab('journal');
    setActiveNpc({
      npcId: targetId,
      dialogueLine,
      worldX: playerPosRef.current.x,
      worldY: playerPosRef.current.y,
      lastReaction: null,
    });
  };

  const handleCookDish = async (dishId: CookedDishId) => {
    const res = await runAction(() => gameApi.cookDish(dishId));
    if (!res) return;
    cozyAudio.playCraftChime();
    setState(res.state);
    setNowMs(res.serverNow);
    showToast(`Đã nấu xong 1 ${res.dishName}!`);
  };

  const handleEatDish = async (dishId: CookedDishId) => {
    const res = await runAction(() => gameApi.eatCookedDish(dishId));
    if (!res) return;
    cozyAudio.playPop();
    setState(res.state);
    setNowMs(res.serverNow);
    showToast(`Đã thưởng thức ${res.dishName} (+${res.restored} Thể lực)!`);
  };

  const handleSellAtMarket = async (
    category: 'crop' | 'fish' | 'dish' | 'material',
    itemId: string,
    quantity: number
  ) => {
    const res = await runAction(() =>
      gameApi.sellAtMarket(category, itemId, quantity)
    );
    if (!res) return;
    cozyAudio.playCoin();
    setState(res.state);
    setNowMs(res.serverNow);
    showToast(
      `Đã bán ${quantity}× ${res.itemName} nhận +${res.earned}g${res.bonusApplied ? ' (Ưu đãi +35%!)' : ''}`
    );
  };

  const handleStartSmelt = async (barId: 'copperBar' | 'ironBar' | 'goldBar') => {
    const res = await runAction(() => gameApi.startSmelt(barId));
    if (!res) return;
    cozyAudio.playCraftChime();
    setState(res.state);
    setNowMs(res.serverNow);
    showToast('Đã bỏ quặng vào Lò Luyện Kim!');
  };

  const handleCollectSmelt = async (jobUid: string) => {
    const res = await runAction(() => gameApi.collectSmelt(jobUid));
    if (!res) return;
    cozyAudio.playClaimCascade();
    setState(res.state);
    setNowMs(res.serverNow);
    showToast('Đã thu hoạch Thỏi Kim Loại!');
  };

  const handleEatSnack = async (snackType: 'berryTart' | 'strawberry') => {
    const res = await runAction(() => gameApi.eatSnack(snackType));
    if (!res) return;
    cozyAudio.playPop();
    setState(res.state);
    setNowMs(res.serverNow);
    showToast(`Hồi +${res.restored} Thể lực!`);
  };

  const handleCycleEggType = () => {
    if (!state) return;
    const ownedList = EGG_CYCLE_ORDER.filter((et) => (state.eggs[et] ?? 0) > 0);
    const pool = ownedList.length > 0 ? ownedList : EGG_CYCLE_ORDER;
    const curIdx = pool.indexOf(selectedEggType);
    const next = pool[(curIdx + 1) % pool.length];
    setSelectedEggType(next);
  };

  const handleClaimIdle = async () => {
    const res = await runAction(() => gameApi.claimIdle());
    if (!res) return;
    cozyAudio.playClaimCascade();
    setState(res.state);
    setOfflinePreview(res.offlinePreview);
    setNowMs(res.serverNow);
    showToast(
      res.bonusRareEgg
        ? `Claimed +${res.claimed.totalCoins}g and discovered a Bonus Rare Egg!`
        : `Claimed +${res.claimed.totalCoins}g and +${res.claimed.totalXp} XP!`
    );
  };

  const handleSimulateAway = async (hours: number) => {
    const res = await runAction(() => gameApi.simulateAway(hours));
    if (!res) return;
    setState(res.state);
    setOfflinePreview(res.offlinePreview);
    setNowMs(res.serverNow);
    showToast(`Previewed ${hours}h offline harvest accumulation.`);
  };

  const handleUpgradeOfflineCap = async () => {
    if (!state) return;
    const nextTier = OFFLINE_CAP_TIERS[state.offlineCapTier + 1];
    if (!nextTier) return;
    const res = await runAction(() =>
      gameApi.shopPurchase({
        category: 'offline_cap',
        itemId: String(nextTier.tier),
        quantity: 1,
      })
    );
    if (!res) return;
    cozyAudio.playCoin();
    setState(res.state);
    await syncFarm(false);
    showToast(`Offline storage upgraded to ${nextTier.hours} hours!`);
  };

  const handleIncubate = async (eggType: EggType, slotIndex: number) => {
    const res = await runAction(() => gameApi.incubateEgg(eggType, slotIndex));
    if (!res) return;
    cozyAudio.playPop();
    setState(res.state);
    setNowMs(res.serverNow);
    showToast(`Placed ${EGG_CONFIGS[eggType].name} in Nest #${slotIndex + 1}.`);
  };

  const handleSpeedup = async (slotIndex: number, mode: 'sunDrops' | 'coins') => {
    const res = await runAction(() => gameApi.speedupIncubation(slotIndex, mode));
    if (!res) return;
    cozyAudio.playCoin();
    setState(res.state);
    setNowMs(res.serverNow);
    showToast(`Nest #${slotIndex + 1} is ready to hatch!`);
  };

  const handleHatch = async (slotIndex: number) => {
    const res = await runAction(() => gameApi.hatchEgg(slotIndex));
    if (!res) return;
    setState(res.state);
    setNowMs(res.serverNow);
    setActiveModal(null);
    setActiveHatch(res.hatch);
  };

  const handleUnlockIncubatorSlot = async (slotIndex: number) => {
    const res = await runAction(() =>
      gameApi.shopPurchase({
        category: 'incubator_slot',
        itemId: String(slotIndex),
        quantity: 1,
      })
    );
    if (!res) return;
    cozyAudio.playCoin();
    setState(res.state);
    showToast(`Unlocked Incubator Nest #${slotIndex + 1}!`);
  };

  const handleEquipToggle = async (petUid: string, equip: boolean) => {
    const res = await runAction(() => gameApi.equipPet(petUid, equip));
    if (!res) return;
    cozyAudio.playPop();
    setState(res.state);
  };

  const handleUpgradePet = async (petUid: string) => {
    const res = await runAction(() => gameApi.upgradePet(petUid));
    if (!res) return;
    cozyAudio.playClaimCascade();
    setState(res.state);
    showToast('Companion leveled up!');
  };

  const handleEvolvePet = async (petUid: string) => {
    const res = await runAction(() => gameApi.evolvePet(petUid));
    if (!res) return;
    cozyAudio.playHatchFanfare(true);
    setState(res.state);
    showToast('Companion evolved into a higher form!');
  };

  const handleFusePets = async (petUids: string[]): Promise<PetInstance | null> => {
    const res = await runAction(() => gameApi.fusePets(petUids));
    if (!res) return null;
    cozyAudio.playHatchFanfare(true);
    setState(res.state);
    showToast('Pet Fusion succeeded!');
    return res.forgedPet;
  };

  const handleSellAllGoods = async () => {
    const res = await runAction(() =>
      gameApi.farmAction({ action: 'sell_all_goods' })
    );
    if (!res) return;
    cozyAudio.playCoin();
    setState(res.state);
    showToast('Sold all harvested crops and barn goods!');
  };

  const handleShopPurchase = async (
    category: 'seed' | 'egg' | 'resource' | 'offline_cap',
    itemId: string,
    quantity = 1
  ) => {
    const res = await runAction(() =>
      gameApi.shopPurchase({ category, itemId, quantity })
    );
    if (!res) return;
    cozyAudio.playCoin();
    setState(res.state);
    if (category === 'offline_cap') {
      await syncFarm(false);
    }
    showToast('Purchase complete!');
  };

  const handleClaimQuest = async (questId: string) => {
    const res = await runAction(() => gameApi.claimQuest(questId));
    if (!res) return;
    cozyAudio.playClaimCascade();
    setState(res.state);
    showToast('Quest reward claimed!');
  };

  const handleEventProgress = async (eventId: string) => {
    const res = await runAction(() => gameApi.eventAction(eventId, 'progress'));
    if (!res) return;
    cozyAudio.playPop();
    setState(res.state);
    setNowMs(res.serverNow);
  };

  const handleEventClaim = async (eventId: string) => {
    const evSnapshot = state?.events.find((e) => e.id === eventId) ?? null;
    const res = await runAction(() => gameApi.eventAction(eventId, 'claim'));
    if (!res) return;
    cozyAudio.playClaimCascade();
    setState(res.state);
    setNowMs(res.serverNow);
    if (evSnapshot) {
      setChestReveal(evSnapshot);
    } else {
      showToast('Event rewards added to your farm!');
    }
  };

  const handleSpawnEvent = async () => {
    const res = await runAction(() => gameApi.eventAction('', 'spawn_new'));
    if (!res) return;
    cozyAudio.playPop();
    setState(res.state);
    setNowMs(res.serverNow);
    showToast('A new Random Event spawned on your farm map!');
  };

  const handleGenerateAiLore = async (eventId: string): Promise<string | null> => {
    setBusy(true);
    try {
      const res = await gameApi.generateEventLore(eventId);
      setState(res.state);
      setNowMs(res.serverNow);
      showToast('AI Chronicle updated event story!');
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Unable to generate AI story.';
    } finally {
      setBusy(false);
    }
  };

  // Stardew World Context Interaction Handler
  const handleWorldInteract = async (target: WorldInteractionEvent) => {
    if (!state || busy) return;
    const tool = hotbarTools[selectedToolIndex];

    if (target.kind === 'zone_portal' && target.portal) {
      await handleZoneTravel(
        target.portal.toZone,
        target.portal.spawnCol,
        target.portal.spawnRow
      );
      return;
    }
    if (target.kind === 'daily_market_stall') {
      setMarketStoveTab('stall');
      setMarketStoveOpen(true);
      return;
    }
    if (target.kind === 'cooking_stove') {
      setMarketStoveTab('stove');
      setMarketStoveOpen(true);
      return;
    }
    if (target.kind === 'ore_smelter') {
      setQuarrySmelterTab('smelter');
      setQuarrySmelterOpen(true);
      return;
    }
    if (target.kind === 'quarry_mine_gate' || target.kind === 'mine_entrance') {
      await handleZoneTravel('mine_cavern', 12.5, 4.5);
      return;
    }
    if (target.kind === 'quarry_node' && target.quarryNodeId) {
      const res = await runAction(() =>
        gameApi.hitQuarryNode(target.quarryNodeId!)
      );
      if (res) {
        cozyAudio.playPickaxeHit();
        setState(res.state);
        setNowMs(res.serverNow);
        if (res.drops.length > 0) {
          spawnFloatingText(
            target.worldX,
            target.worldY - 14,
            res.drops.map((d) => d.label).join(' '),
            res.drops[0].color
          );
        } else {
          spawnFloatingText(target.worldX, target.worldY - 12, 'Cốp!', '#E2E8F0');
        }
      }
      return;
    }
    if (target.kind === 'mine_tile' && target.mineTileIndex !== undefined) {
      const res = await runAction(() =>
        gameApi.hitMineTile(target.mineTileIndex!)
      );
      if (res) {
        cozyAudio.playPickaxeHit();
        setState(res.state);
        setMineFloorState(res.floorState);
        setNowMs(res.serverNow);
        if (res.drops.length > 0) {
          spawnFloatingText(
            target.worldX,
            target.worldY - 14,
            res.drops.map((d) => d.label).join(' '),
            res.drops[0].color
          );
        } else {
          spawnFloatingText(target.worldX, target.worldY - 12, 'Keng!', '#CBD5E1');
        }
        if (res.ladderRevealed) {
          showToast('Đã tìm thấy Thang Xuống Tầng Dưới! Bước lại gần để đi xuống.');
        }
        if (res.foundEgg) {
          showToast(`Nhặt được Trứng ${EGG_CONFIGS[res.foundEgg].name} trong hang đá!`);
        }
      }
      return;
    }
    if (target.kind === 'mine_ladder') {
      const res = await runAction(() => gameApi.descendMine());
      if (res) {
        cozyAudio.playPop();
        setState(res.state);
        setMineFloorState(res.floorState);
        setNowMs(res.serverNow);
        showToast(`Đã xuống Tầng ${res.floorState.floor} của Hầm Mỏ Pha Lê!`);
      }
      return;
    }
    if (target.kind === 'shipping_bin') {
      await syncFarm(false);
      setActiveModal('idle');
      return;
    }
    if (target.kind === 'farmhouse') {
      setFarmhouseMenuOpen(true);
      return;
    }
    if (target.kind === 'npc_villager' && target.npcId) {
      const npcId = target.npcId;
      const res = await runAction(() => gameApi.talkToNpc(npcId));
      if (!res) return;
      cozyAudio.playNpcTalk();
      setState(res.state);
      setNowMs(res.serverNow);
      const cal = res.state.worldCalendar;
      const hearts = getNpcHearts(res.state.npcRelations[npcId]?.points ?? 0);
      const dialogueLine = pickNpcDialogue(
        npcId,
        cal.season,
        cal.weather,
        getInterpolatedMinuteOfDay(cal, res.serverNow),
        hearts,
        cal.totalDays
      );
      setNpcModalInitialTab('talk');
      setActiveNpc({
        npcId,
        dialogueLine,
        worldX: target.worldX,
        worldY: target.worldY,
        lastReaction: null,
      });
      if (res.pointsGained > 0) {
        spawnFloatingText(target.worldX, target.worldY - 22, '+25 ♥ Trò chuyện', '#F9A8D4');
      }
      if (res.unlockedMilestones.length > 0) {
        const m = res.unlockedMilestones[res.unlockedMilestones.length - 1];
        showToast(
          `Đạt mốc ${m.hearts} Tim với ${NPC_DEFINITIONS[npcId].name}: "${m.title}" (+${m.coins}g)!`
        );
      }
      return;
    }
    if (target.kind === 'merchant_cart') {
      setMarketInitialTab('shop');
      setActiveModal('market');
      return;
    }
    if (target.kind === 'guild_hall') {
      setMarketInitialTab('quests');
      setActiveModal('market');
      return;
    }
    if (target.kind === 'windmill') {
      setBusy(true);
      try {
        const res = await gameApi.farmAction({ action: 'sell_all_goods' });
        cozyAudio.playCoin();
        setState(res.state);
        setNowMs(res.serverNow);
        persistCloudSave(res.state);
        const earned = Math.max(0, res.state.coins - state.coins);
        spawnFloatingText(
          target.worldX,
          target.worldY - 14,
          earned > 0 ? `+${earned}g Đã bán nông sản!` : 'Đã bán sạch nông sản!',
          '#FDE047'
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('NOTHING_TO_SELL') || msg.toLowerCase().includes('nothing')) {
          spawnFloatingText(target.worldX, target.worldY - 14, 'Kho trống! Ghé Cửa Hàng', '#FDE68A');
          setMarketInitialTab('shop');
          setActiveModal('market');
        } else {
          showToast(msg || 'Không thể bán nông sản lúc này');
        }
      } finally {
        setBusy(false);
      }
      return;
    }
    if (target.kind === 'notice_board' || target.kind === 'observatory') {
      setActiveModal('events');
      return;
    }
    if (target.kind === 'pet_sanctuary') {
      setPetInitialTab('roster');
      setActiveModal('pets');
      return;
    }
    if (target.kind === 'fusion_forge') {
      setPetInitialTab('fusion');
      setActiveModal('pets');
      return;
    }
    if (target.kind === 'egg_shrine') {
      setActiveModal('eggs');
      return;
    }
    if (target.kind === 'greenhouse') {
      setBusy(true);
      try {
        const res = await gameApi.farmAction({ action: 'water_all' });
        cozyAudio.playPop();
        setState(res.state);
        setNowMs(res.serverNow);
        persistCloudSave(res.state);
        spawnFloatingText(target.worldX, target.worldY - 14, 'Đã tưới toàn bộ cây!', '#BAE6FD');
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('NO_UNWATERED_CROPS')) {
          setMarketInitialTab('shop');
          setActiveModal('market');
          showToast('Mọi cây đã được tưới — mở Cửa Hàng Hạt Giống!');
        } else {
          showToast(msg || 'Không thể tưới tự động lúc này');
        }
      } finally {
        setBusy(false);
      }
      return;
    }
    if (target.kind === 'red_barn') {
      setBarnOverviewOpen(true);
      return;
    }
    if (target.kind === 'fishing_pier') {
      setFishingOpen(true);
      return;
    }
    if (target.kind === 'crafting_bench') {
      setActiveModal('craft');
      return;
    }
    if (
      target.kind === 'wishing_fountain' ||
      target.kind === 'orchard_basket' ||
      target.kind === 'watermill'
    ) {
      const spotMap: Record<string, string> = {
        wishing_fountain: 'wishing_fountain',
        orchard_basket: 'orchard',
        watermill: 'watermill',
      };
      const spotId = spotMap[target.kind];
      setBusy(true);
      try {
        const res = await gameApi.farmAction({ action: 'forage_spot', spotId });
        setState(res.state);
        setNowMs(res.serverNow);
        persistCloudSave(res.state);
        const coinDiff = Math.max(0, res.state.coins - state.coins);
        if (target.kind === 'wishing_fountain') {
          cozyAudio.playClaimCascade();
          spawnFloatingText(
            target.worldX,
            target.worldY - 16,
            `+2 Sun Drops · +${coinDiff}g`,
            '#BAE6FD'
          );
        } else if (target.kind === 'orchard_basket') {
          cozyAudio.playPop();
          spawnFloatingText(
            target.worldX,
            target.worldY - 16,
            '+2 Bánh Thú · +1 Phân Bón',
            '#BBF7D0'
          );
        } else {
          cozyAudio.playPop();
          spawnFloatingText(
            target.worldX,
            target.worldY - 16,
            `+2 Phân Bón · +${coinDiff}g`,
            '#BEF264'
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        const cdMatch = msg.match(/COOLDOWN_(\d+)S/);
        if (cdMatch) {
          spawnFloatingText(
            target.worldX,
            target.worldY - 14,
            `Đợi ${cdMatch[1]}s nữa nhé!`,
            '#FDE68A'
          );
        } else {
          showToast(msg || 'Không thể thu hoạch khu vực này lúc này');
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    if (target.kind === 'crop_plot' && target.index !== undefined) {
      const plot = state.plots.find((p) => p.index === target.index);
      if (!plot) return;
      if (!plot.unlocked) {
        spawnFloatingText(target.worldX, target.worldY - 12, `Unlocks Lv.${plot.index - 2}`, '#FCD34D');
        return;
      }

      if (!plot.cropId) {
        const cropToPlant: CropId | null =
          tool.kind === 'seed' && (state.seeds[tool.cropId] ?? 0) > 0
            ? tool.cropId
            : (['wheat', 'strawberry', 'sun_carrot', 'golden_pumpkin', 'starfruit'] as CropId[]).find(
                (cid) => (state.seeds[cid] ?? 0) > 0
              ) ?? null;

        if (!cropToPlant) {
          spawnFloatingText(target.worldX, target.worldY - 12, 'No Seeds! Visit Shop', '#FCA5A5');
          return;
        }
        const res = await runAction(() =>
          gameApi.farmAction({ action: 'plant', plotIndex: plot.index, cropId: cropToPlant })
        );
        if (res) {
          cozyAudio.playPop();
          setState(res.state);
          setNowMs(res.serverNow);
          spawnFloatingText(target.worldX, target.worldY - 12, `Planted ${CROPS[cropToPlant].name}`, '#D9F99D');
        }
        return;
      }

      const isReady = plot.readyAt !== null && Date.now() >= plot.readyAt;
      if (isReady) {
        const prevCommonEggs = state.eggs.common;
        const cropName = CROPS[plot.cropId].name;
        const res = await runAction(() =>
          gameApi.farmAction({ action: 'harvest', plotIndex: plot.index })
        );
        if (res) {
          cozyAudio.playPop();
          setState(res.state);
          setNowMs(res.serverNow);
          const foundEgg = res.state.eggs.common > prevCommonEggs;
          spawnFloatingText(
            target.worldX,
            target.worldY - 14,
            foundEgg ? `+1 ${cropName} & Common Egg!` : `+1 ${cropName}`,
            foundEgg ? '#FDE047' : '#BBF7D0'
          );
        }
        return;
      }

      if (tool.kind === 'compost' && state.resources.fertilizer > 0) {
        const res = await runAction(() =>
          gameApi.farmAction({ action: 'fertilize', plotIndex: plot.index })
        );
        if (res) {
          cozyAudio.playCoin();
          setState(res.state);
          setNowMs(res.serverNow);
          spawnFloatingText(target.worldX, target.worldY - 12, 'Compost Applied! Ready!', '#BEF264');
        }
        return;
      }

      if (!plot.watered) {
        const res = await runAction(() =>
          gameApi.farmAction({ action: 'water', plotIndex: plot.index })
        );
        if (res) {
          cozyAudio.playPop();
          setState(res.state);
          setNowMs(res.serverNow);
          spawnFloatingText(target.worldX, target.worldY - 12, 'Watered! (-25% time)', '#BAE6FD');
        }
      } else if (plot.readyAt) {
        const rem = Math.max(1, Math.ceil((plot.readyAt - Date.now()) / 1000));
        spawnFloatingText(target.worldX, target.worldY - 12, `Growing (${rem}s)`, '#FDE68A');
      }
      return;
    }

    if (target.kind === 'incubator_nest' && target.index !== undefined) {
      const slot = state.incubators.find((s) => s.slotIndex === target.index);
      if (!slot) return;
      if (!slot.unlocked) {
        setActiveModal('eggs');
        return;
      }
      if (slot.eggType && slot.completesAt && Date.now() >= slot.completesAt) {
        await handleHatch(slot.slotIndex);
        return;
      }
      if (!slot.eggType) {
        const preferred =
          (state.eggs[selectedEggType] ?? 0) > 0
            ? selectedEggType
            : EGG_CYCLE_ORDER.find((et) => (state.eggs[et] ?? 0) > 0) ?? null;
        if (preferred) {
          await handleIncubate(preferred, slot.slotIndex);
          spawnFloatingText(
            target.worldX,
            target.worldY - 14,
            `Incubating ${EGG_CONFIGS[preferred].name}`,
            '#FDE68A'
          );
          return;
        }
      }
      setActiveModal('eggs');
      return;
    }

    if (target.kind === 'animal_pen' && target.index !== undefined) {
      const pen = state.pens.find((p) => p.index === target.index);
      if (!pen) return;
      if (!pen.unlocked) {
        spawnFloatingText(target.worldX, target.worldY - 12, `Unlocks Lv.${pen.index}`, '#FCD34D');
        return;
      }
      if (!pen.animalId) {
        setBarnPenIndex(pen.index);
        return;
      }

      const cfg = ANIMALS[pen.animalId];
      const elapsedSec = pen.lastCollectedAt
        ? Math.floor((Date.now() - pen.lastCollectedAt) / 1000)
        : cfg.cycleSeconds;
      const readyQty = Math.min(
        5,
        pen.readyCount + Math.floor(elapsedSec / cfg.cycleSeconds)
      );
      if (readyQty > 0) {
        const res = await runAction(() =>
          gameApi.farmAction({ action: 'collect_animal', penIndex: pen.index })
        );
        if (res) {
          cozyAudio.playPop();
          setState(res.state);
          setNowMs(res.serverNow);
          spawnFloatingText(
            target.worldX,
            target.worldY - 14,
            `+${readyQty}x ${cfg.productName}`,
            '#FDE68A'
          );
        }
      } else {
        spawnFloatingText(target.worldX, target.worldY - 12, `${cfg.name} is resting`, '#E5E7EB');
      }
      return;
    }

    if (target.kind === 'event_node' && target.eventId) {
      const ev = state.events.find((e) => e.id === target.eventId);
      if (!ev) return;
      if (ev.currentProgress < ev.targetProgress) {
        const res = await runAction(() => gameApi.eventAction(ev.id, 'progress'));
        if (res) {
          cozyAudio.playPop();
          setState(res.state);
          setNowMs(res.serverNow);
          const updated = res.state.events.find((e) => e.id === ev.id);
          spawnFloatingText(
            target.worldX,
            target.worldY - 16,
            `${ev.title}: ${updated?.currentProgress ?? 1}/${ev.targetProgress}`,
            '#E9D5FF'
          );
        }
      } else if (!ev.rewardClaimed) {
        await handleEventClaim(ev.id);
      }
      return;
    }

    if (target.kind === 'pet_companion' && target.petUid) {
      const pet = state.pets.find((p) => p.uid === target.petUid);
      if (!pet) return;
      const sp = PET_SPECIES[pet.speciesId];
      if (tool.kind === 'pet_treats' && state.resources.petTreats > 0) {
        await handleUpgradePet(pet.uid);
        spawnFloatingText(
          target.worldX,
          target.worldY - 14,
          `♥ ${sp?.name} Lv Up!`,
          '#F9A8D4'
        );
      } else {
        cozyAudio.playPop();
        spawnFloatingText(
          target.worldX,
          target.worldY - 14,
          `♥ ${sp?.evolutions[pet.evolutionStage - 1]?.name ?? 'Pet'}`,
          '#F9A8D4'
        );
      }
    }
  };

  const handleResetDemo = async () => {
    clearLocalSnapshot();
    localStorage.removeItem('happy_farm_player_id_v1');
    setActiveModal(null);
    await syncFarm(true);
    showToast('Started a fresh Sunny Meadow Demo Farm!');
  };

  if (loadError && !state) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAF6EE]">
        <div className="max-w-md w-full rounded-2xl border-2 border-[#7D4F24] bg-[#F6E7C8] p-6 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#2D1B0E]">
            Happy Farm
          </h1>
          <p className="text-sm text-[#5B4128]">{loadError}</p>
          <button
            type="button"
            onClick={() => syncFarm(false)}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] cursor-pointer"
          >
            Reconnect Farm
          </button>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF6EE]">
        <div className="text-sm font-medium text-[#5B4128]">
          Loading Sunny Meadow Valley...
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#7FB069] select-none">
      {/* Live Playable 2D Top-Down Stardew-style Farm World */}
      <StardewFarmCanvas
        state={state}
        offlinePreview={offlinePreview}
        selectedTool={hotbarTools[selectedToolIndex]}
        floatingTexts={floatingTexts}
        mobileMoveVec={mobileMoveVec}
        visitingFarm={visitingFarm}
        remotePlayers={remotePlayers}
        localChatBubble={localChatBubble}
        graphicsQuality={graphicsQuality}
        buildModeItem={visitingFarm ? null : buildModeItem}
        mineFloorState={mineFloorState}
        onZoneTravel={handleZoneTravel}
        onPlayerTileChange={(col, row) => setPlayerTile({ col, row })}
        onPlaceOrRemoveStructure={handlePlaceOrRemoveStructure}
        onVisitWaterHelp={handleVisitWaterHelp}
        onPlayerMove={(x, y, dir, isMoving) => {
          playerPosRef.current = { x, y };
          socketRef.current?.sendMove(x, y, dir, isMoving);
        }}
        onInteract={handleWorldInteract}
        onNearestHintChange={setNearestHint}
      />

      {/* Stardew HUD Overlay */}
      <StardewHud
        state={state}
        offlinePreview={offlinePreview}
        nowMs={nowMs}
        selectedToolIndex={selectedToolIndex}
        hotbarTools={hotbarTools}
        nearestHint={nearestHint}
        soundEnabled={soundEnabled}
        bgmEnabled={bgmEnabled}
        graphicsQuality={graphicsQuality}
        buildModeItem={visitingFarm ? null : buildModeItem}
        visitingFarm={visitingFarm}
        onlinePlayerCount={remotePlayers.length}
        hudCollapsed={hudCollapsed}
        minimapVisible={minimapVisible}
        playerTile={playerTile}
        onToggleHud={() => setHudCollapsed((prev) => !prev)}
        onToggleMinimap={() => setMinimapVisible((prev) => !prev)}
        onOpenJournal={handleOpenJournal}
        authUser={
          authUser
            ? {
                uid: authUser.uid,
                displayName: authUser.displayName,
                photoURL: authUser.photoURL,
              }
            : null
        }
        onOpenAuthModal={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
        onSelectToolIndex={setSelectedToolIndex}
        onCycleEggType={handleCycleEggType}
        onOpenModal={async (m) => {
          if (m === 'idle') await syncFarm(false);
          if (m === 'pets') setPetInitialTab('roster');
          if (m === 'market') setMarketInitialTab('shop');
          setActiveModal(m);
        }}
        onToggleSound={handleToggleSound}
        onToggleBgm={handleToggleBgm}
        onCycleGraphicsQuality={handleCycleGraphicsQuality}
        onSelectBuildItem={(item) => setBuildModeItem(item)}
        onReturnHome={() => {
          setVisitingFarm(null);
          showToast('Đã quay về nông trại của bạn!');
        }}
        onSendChatBubble={handleSendChatBubble}
        onSleepNextDay={handleSleepNextDay}
        onQuickSellGoods={handleSellAllGoods}
        onMobileMove={(dx, dy) => setMobileMoveVec({ dx, dy })}
      />

      {/* Action Toast */}
      {toast && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-40 bg-[#2D1B0E]/92 text-[#FFF7E2] border border-[#C9AA78] px-4 py-2 rounded-xl shadow-lg text-xs sm:text-sm font-medium">
          {toast}
        </div>
      )}

      {/* Idle Reward Popup (Shipping Bin / Rest) */}
      <IdleRewardPopup
        isOpen={activeModal === 'idle'}
        onClose={() => setActiveModal(null)}
        state={state}
        preview={offlinePreview}
        onClaimAll={handleClaimIdle}
        onUpgradeCap={handleUpgradeOfflineCap}
        onSimulateAway={handleSimulateAway}
        busy={busy}
      />

      {/* Mystery Egg Garden Modal */}
      {activeModal === 'eggs' && (
        <WorldModalShell
          title="Mystery Egg Garden & Incubator"
          onClose={() => setActiveModal(null)}
        >
          <EggGardenView
            state={state}
            nowMs={nowMs}
            busy={busy}
            onIncubate={handleIncubate}
            onSpeedup={handleSpeedup}
            onHatch={handleHatch}
            onUnlockSlot={handleUnlockIncubatorSlot}
            onBuyEgg={(eggType) => handleShopPurchase('egg', eggType, 1)}
          />
        </WorldModalShell>
      )}

      {/* Pet Sanctuary Modal */}
      {activeModal === 'pets' && (
        <WorldModalShell
          title="Pet Sanctuary & Collection Book"
          onClose={() => setActiveModal(null)}
        >
          <PetCenterView
            state={state}
            busy={busy}
            initialTab={petInitialTab}
            onEquipToggle={handleEquipToggle}
            onUpgradePet={handleUpgradePet}
            onEvolvePet={handleEvolvePet}
            onFusePets={handleFusePets}
          />
        </WorldModalShell>
      )}

      {/* Random Event Center Modal */}
      {activeModal === 'events' && (
        <WorldModalShell
          title="Village Notice Board — Random Events"
          onClose={() => setActiveModal(null)}
        >
          <RandomEventCenter
            state={state}
            nowMs={nowMs}
            busy={busy}
            onEventProgress={handleEventProgress}
            onEventClaim={handleEventClaim}
            onSpawnEvent={handleSpawnEvent}
            onGenerateAiLore={handleGenerateAiLore}
          />
        </WorldModalShell>
      )}

      {/* Merchant Shop & Quests Modal */}
      {activeModal === 'market' && (
        <WorldModalShell
          title="Merchant Caravan & Homestead Quests"
          onClose={() => setActiveModal(null)}
          footerExtra={
            <button
              type="button"
              onClick={handleResetDemo}
              className="text-xs text-[#6B5F52] hover:text-[#2B2620] underline cursor-pointer"
            >
              Reset Demo Farm
            </button>
          }
        >
          <ShopAndQuestsView
            state={state}
            busy={busy}
            initialTab={marketInitialTab}
            onPurchase={handleShopPurchase}
            onClaimQuest={handleClaimQuest}
          />
        </WorldModalShell>
      )}

      {/* Fishing Pier Tension-Bar Minigame Modal */}
      <FishingMinigameModal
        isOpen={fishingOpen}
        state={state}
        busy={busy}
        onClose={() => setFishingOpen(false)}
        onStateUpdate={(nextState, serverNow) => {
          setState(nextState);
          setNowMs(serverNow);
          persistCloudSave(nextState);
        }}
        onToast={showToast}
      />

      {/* Northeast Crystal Mine Cavern Modal */}
      <MineModal
        isOpen={mineOpen}
        state={state}
        floorState={mineFloorState}
        busy={busy}
        onClose={() => setMineOpen(false)}
        onFloorUpdate={(nextState, nextFloor, serverNow) => {
          setState(nextState);
          setMineFloorState(nextFloor);
          setNowMs(serverNow);
          persistCloudSave(nextState);
        }}
        onStateUpdate={(nextState, serverNow) => {
          setState(nextState);
          setNowMs(serverNow);
          persistCloudSave(nextState);
        }}
        onToast={showToast}
      />

      {/* Crafting Workbench Modal */}
      <CraftingModal
        isOpen={activeModal === 'craft'}
        state={state}
        busy={busy}
        onClose={() => setActiveModal(null)}
        onStateUpdate={(nextState, serverNow) => {
          setState(nextState);
          setNowMs(serverNow);
          persistCloudSave(nextState);
        }}
        onEnterBuildMode={(itemId) => {
          setVisitingFarm(null);
          setBuildModeItem(itemId);
          showToast('Đã bật Chế độ Xây dựng! Click ô đất trống trên sân để đặt.');
        }}
        onToast={showToast}
      />

      {/* Friend Farm Visit & Real-Time Co-op Modal */}
      <FriendsVisitModal
        isOpen={activeModal === 'friends'}
        state={state}
        authUid={authUser?.uid ?? null}
        visitingFarm={visitingFarm}
        onClose={() => setActiveModal(null)}
        onVisitFarm={(farm) => {
          setBuildModeItem(null);
          setVisitingFarm(farm);
          showToast(`Đang ghé thăm ${farm.farmName}!`);
        }}
        onJoinLiveRoomOnly={(roomId, hostName) => {
          setBuildModeItem(null);
          setVisitingFarm({
            ownerUid: roomId,
            ownerName: hostName,
            farmName: `Phòng của ${hostName}`,
            level: 1,
            season: state.worldCalendar.season,
            weather: state.worldCalendar.weather,
            minuteOfDay: state.worldCalendar.minuteOfDay,
            placedStructures: [],
            plotsPreview: [],
            waterHelpsReceived: 0,
            updatedAt: Date.now(),
          });
          showToast(`Đã kết nối vào phòng trực tiếp (${hostName})!`);
        }}
        onReturnHome={() => {
          setVisitingFarm(null);
          showToast('Đã quay về nông trại của bạn!');
        }}
        onToast={showToast}
      />

      {/* Stardew-style Mystery Chest / Event Crate Reveal Modal */}
      {chestReveal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1A17]/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#F6E7C8] border-4 border-[#7D4F24] rounded-2xl p-6 text-center shadow-2xl space-y-4">
            <div className="text-xs font-bold text-[#8E5306]">
              Treasure Chest Opened!
            </div>
            <h2 className="font-display text-2xl font-bold text-[#2D1B0E]">
              {chestReveal.title}
            </h2>
            <div className="py-4 bg-[#FFFDF9] border-2 border-[#D3B686] rounded-xl flex flex-col items-center gap-2">
              {chestReveal.rewards.eggType ? (
                <EggArtwork eggType={chestReveal.rewards.eggType} size="md" />
              ) : (
                <Sparkles className="w-12 h-12 text-[#D99B16]" />
              )}
              <div className="text-sm font-bold text-[#2D1B0E] tabular-nums">
                +{chestReveal.rewards.coins}g · +{chestReveal.rewards.sunDrops} Sun Drops · +
                {chestReveal.rewards.petTreats} Treats
              </div>
              {chestReveal.rewards.eggType && (
                <div className="text-xs font-semibold text-[#4C7A49]">
                  +{chestReveal.rewards.eggCount ?? 1}x{' '}
                  {EGG_CONFIGS[chestReveal.rewards.eggType].name}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setChestReveal(null)}
              className="w-full py-2.5 rounded-xl text-sm font-bold bg-[#5C8D58] text-white hover:bg-[#4B7648] cursor-pointer"
            >
              Collect into Bag
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen Rarity Egg Hatching Stage */}
      <EggHatchScreen
        hatchResult={activeHatch}
        onClose={() => setActiveHatch(null)}
        onInspectPets={() => {
          setActiveHatch(null);
          setPetInitialTab('roster');
          setActiveModal('pets');
        }}
      />

      {/* Red Barn Livestock Overview Modal */}
      {barnOverviewOpen && (
        <WorldModalShell
          title="Chuồng Đỏ & Đồng Cỏ Chăn Nuôi"
          onClose={() => setBarnOverviewOpen(false)}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFDF9] border-2 border-[#D3B686] rounded-xl px-4 py-3">
              <p className="text-sm text-[#5B4128]">
                Quản lý 4 chuồng thú đồng cỏ. Thu hoạch sản phẩm định kỳ hoặc nhận nuôi thêm vật nuôi mới!
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const res = await runAction(() =>
                    gameApi.farmAction({ action: 'sell_all_goods' })
                  );
                  if (res) {
                    cozyAudio.playCoin();
                    setState(res.state);
                    setNowMs(res.serverNow);
                    showToast('Đã bán toàn bộ nông sản & sản phẩm chuồng trại!');
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#D99B16] text-white hover:bg-[#B8800E] disabled:opacity-50 cursor-pointer"
              >
                Bán sạch kho nông sản
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {state.pens.map((pen) => {
                const animalCfg = pen.animalId ? ANIMALS[pen.animalId] : null;
                const elapsedSec =
                  animalCfg && pen.lastCollectedAt
                    ? Math.floor((nowMs - pen.lastCollectedAt) / 1000)
                    : animalCfg
                    ? animalCfg.cycleSeconds
                    : 0;
                const readyQty = animalCfg
                  ? Math.min(5, pen.readyCount + Math.floor(elapsedSec / animalCfg.cycleSeconds))
                  : 0;

                return (
                  <div
                    key={pen.index}
                    className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#7D4F24]">
                        Chuồng #{pen.index + 1}
                      </span>
                      {pen.unlocked ? (
                        <span className="text-[11px] font-semibold text-[#3D6A39]">
                          {animalCfg ? `${readyQty}/5 sẵn sàng` : 'Đang trống'}
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-[#8B7A67]">
                          Khóa (Lv.{pen.index})
                        </span>
                      )}
                    </div>

                    {!pen.unlocked ? (
                      <div className="py-6 text-center text-xs text-[#6B5F52]">
                        Đạt cấp {pen.index} để mở khóa thêm chuồng thú.
                      </div>
                    ) : animalCfg && pen.animalId ? (
                      <>
                        <div className="flex flex-col items-center text-center gap-1.5">
                          <AnimalIcon animalId={pen.animalId} className="w-20 h-20" />
                          <div className="font-display font-bold text-base text-[#2D1B0E]">
                            {animalCfg.name}
                          </div>
                          <div className="text-xs text-[#5B4128] tabular-nums">
                            {animalCfg.productName} · {animalCfg.productSellPrice}g / {animalCfg.cycleSeconds}s
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy || readyQty === 0}
                          onClick={async () => {
                            const res = await runAction(() =>
                              gameApi.farmAction({
                                action: 'collect_animal',
                                penIndex: pen.index,
                              })
                            );
                            if (res) {
                              cozyAudio.playPop();
                              setState(res.state);
                              setNowMs(res.serverNow);
                              showToast(
                                `Thu hoạch +${readyQty} ${animalCfg.productName}!`
                              );
                            }
                          }}
                          className="w-full py-2 rounded-xl text-xs font-bold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:bg-[#C6BBA9] disabled:text-[#6B5F52] cursor-pointer"
                        >
                          {readyQty > 0
                            ? `Thu ${readyQty}x ${animalCfg.productName}`
                            : 'Đang sản xuất...'}
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="py-6 text-center text-xs text-[#6B5F52]">
                          Chuồng trống sẵn sàng đón thú mới.
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setBarnOverviewOpen(false);
                            setBarnPenIndex(pen.index);
                          }}
                          className="w-full py-2 rounded-xl text-xs font-bold bg-[#7D4F24] text-[#FFF7E2] hover:bg-[#663F1B] cursor-pointer"
                        >
                          Chọn vật nuôi
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </WorldModalShell>
      )}

      {activeModal === 'credits' && (
        <WorldModalShell
          title="Giới thiệu, Quy chuẩn Đồ họa & Nguồn mở"
          onClose={() => setActiveModal(null)}
        >
          <div className="space-y-5 text-sm text-[#4C341D]">
            <section className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DCCB] pb-2">
                <h3 className="font-display text-lg font-bold text-[#2D1B0E]">
                  Quy chuẩn Đồ họa Hợp nhất
                </h3>
                <span className="text-xs font-bold text-[#7D4F24]">
                  Đang dùng: {GRAPHICS_QUALITY_SETTINGS[graphicsQuality].labelVi}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="bg-[#FAF4E8] border border-[#E5D2B0] rounded-xl p-3 space-y-1">
                  <div className="font-bold text-[#2D1B0E]">Lưới & Tỉ lệ</div>
                  <p className="text-[#5B4128]">
                    Ô lưới chuẩn 48×48 px đồng nhất cho đất trồng, hàng rào, đường đá và công trình.
                  </p>
                </div>
                <div className="bg-[#FAF4E8] border border-[#E5D2B0] rounded-xl p-3 space-y-1">
                  <div className="font-bold text-[#2D1B0E]">Ánh sáng & Bóng đổ</div>
                  <p className="text-[#5B4128]">
                    Nguồn sáng cố định từ trên-trái, đổ bóng mềm chéo xuống phải theo giờ trong ngày.
                  </p>
                </div>
                <div className="bg-[#FAF4E8] border border-[#E5D2B0] rounded-xl p-3 space-y-1">
                  <div className="font-bold text-[#2D1B0E]">Nhân vật & Dụng cụ</div>
                  <p className="text-[#5B4128]">
                    Dụng cụ cầm tay khớp thanh hotbar, nhún squash-and-stretch, biểu cảm bong bóng vector và khăn len mùa Đông.
                  </p>
                </div>
                <div className="bg-[#FAF4E8] border border-[#E5D2B0] rounded-xl p-3 space-y-1">
                  <div className="font-bold text-[#2D1B0E]">4 Mùa & Ổ Trứng</div>
                  <p className="text-[#5B4128]">
                    Mái tuyết mùa Đông, hoa anh đào mùa Xuân, lá thu và 4 cấp vết nứt vỏ khi ấp trứng.
                  </p>
                </div>
              </div>
            </section>

            <section className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DCCB] pb-2">
                <h3 className="font-display text-lg font-bold text-[#2D1B0E]">
                  Ngân sách Hiệu năng theo Mức Đồ họa
                </h3>
                <button
                  type="button"
                  onClick={handleCycleGraphicsQuality}
                  className="px-3 py-1 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-xs font-bold text-[#2D1B0E] cursor-pointer"
                >
                  Đổi mức ({GRAPHICS_QUALITY_SETTINGS[graphicsQuality].labelVi})
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((tier) => {
                  const cfg = GRAPHICS_QUALITY_SETTINGS[tier];
                  const active = graphicsQuality === tier;
                  return (
                    <div
                      key={tier}
                      className={`rounded-xl p-3 border-2 space-y-1.5 ${
                        active
                          ? 'bg-[#F5ECD9] border-[#8E5306]'
                          : 'bg-[#FAF4E8] border-[#E5D2B0]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-[#2D1B0E]">
                        <span>Mức {cfg.labelVi}</span>
                        {active && (
                          <span className="text-[11px] text-[#8E5306]">Đang chọn</span>
                        )}
                      </div>
                      <div className="text-[#5B4128] tabular-nums space-y-0.5">
                        <div>Độ phân giải tối đa: {cfg.maxDpr}x DPR</div>
                        <div>Hạt hành động tối đa: {cfg.maxActionParticles}</div>
                        <div>
                          Bóng đổ & tia nắng:{' '}
                          {cfg.enableShadows ? 'Bật đầy đủ' : 'Tắt để nhẹ máy'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4 sm:p-5 space-y-3">
              <h3 className="font-display text-lg font-bold text-[#2D1B0E] border-b border-[#E5DCCB] pb-2">
                Ghi công Mã nguồn mở, Font & Giấy phép (CREDITS)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#D3B686] text-[#6B4A2B]">
                      <th className="py-2 pr-3 font-bold">Hạng mục</th>
                      <th className="py-2 pr-3 font-bold">Nguồn / Dự án</th>
                      <th className="py-2 pr-3 font-bold">Giấy phép</th>
                      <th className="py-2 font-bold">Ứng dụng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE4D0] text-[#4C341D]">
                    <tr>
                      <td className="py-2 pr-3 font-semibold">Typography</td>
                      <td className="py-2 pr-3">Baloo 2, Fraunces, Plus Jakarta Sans, JetBrains Mono</td>
                      <td className="py-2 pr-3 font-mono">SIL OFL 1.1</td>
                      <td className="py-2">Giao diện giấy/gỗ và bảng số liệu</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold">Bộ Icon UI</td>
                      <td className="py-2 pr-3">Lucide React Icons</td>
                      <td className="py-2 pr-3 font-mono">ISC</td>
                      <td className="py-2">Icon công cụ, thời tiết và điều hướng HUD</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold">Kiến trúc Engine</td>
                      <td className="py-2 pr-3">jeremyckahn/farmhand &amp; colyseus/tutorial-phaser</td>
                      <td className="py-2 pr-3 font-mono">MIT</td>
                      <td className="py-2">Tách engine thuần TypeScript và phòng thăm bạn bè</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold">Bản đồ &amp; Minigame</td>
                      <td className="py-2 pr-3">stardew_harvest_crossing, fishing-sim, html-dungeon-crawl</td>
                      <td className="py-2 pr-3 font-mono">MIT / Mở</td>
                      <td className="py-2">Auto-tiling 4-bit, câu cá quán tính &amp; hầm mỏ</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-semibold">Mỹ thuật &amp; Âm thanh</td>
                      <td className="py-2 pr-3">Canvas 2D Sprite Atlas &amp; Web Audio (cảm hứng Kenney / OpenGameArt)</td>
                      <td className="py-2 pr-3 font-mono">CC0 1.0</td>
                      <td className="py-2">Sprite thủ công đồng bộ palette &amp; nhạc Cozy</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </WorldModalShell>
      )}

      {/* Barn Animal Adoption Modal (Showcasing AI Barn Animals) */}
      {barnPenIndex !== null && (
        <WorldModalShell
          title={`Chọn vật nuôi cho Chuồng #${barnPenIndex + 1}`}
          onClose={() => setBarnPenIndex(null)}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(Object.keys(ANIMALS) as AnimalId[]).map((animalId) => {
              const cfg = ANIMALS[animalId];
              const unlocked = state.level >= cfg.unlockLevel;
              const affordable = state.coins >= cfg.buyCost;
              return (
                <div
                  key={animalId}
                  className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex flex-col items-center text-center gap-2">
                    <AnimalIcon animalId={animalId} className="w-24 h-24" />
                    <div className="font-display font-bold text-lg text-[#2D1B0E]">
                      {cfg.name}
                    </div>
                    <p className="text-xs text-[#5B4128]">{cfg.description}</p>
                    <div className="text-xs font-semibold text-[#3D6A39] tabular-nums">
                      {cfg.productName} ({cfg.productSellPrice}g / {cfg.cycleSeconds}s)
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy || !unlocked || !affordable}
                    onClick={async () => {
                      const targetPen = barnPenIndex;
                      const res = await runAction(() =>
                        gameApi.farmAction({
                          action: 'buy_animal',
                          penIndex: targetPen,
                          animalId,
                        })
                      );
                      if (res) {
                        cozyAudio.playCoin();
                        setState(res.state);
                        setBarnPenIndex(null);
                        showToast(`Đã nhận nuôi ${cfg.name} vào Chuồng #${targetPen + 1}!`);
                      }
                    }}
                    className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:bg-[#C6BBA9] disabled:text-[#6B5F52] cursor-pointer"
                  >
                    {!unlocked
                      ? `Mở khóa Lv.${cfg.unlockLevel}`
                      : `Nhận nuôi · ${cfg.buyCost}g`}
                  </button>
                </div>
              );
            })}
          </div>
        </WorldModalShell>
      )}

      {/* Village NPC Dialogue, Branching Stories & Journal Modal */}
      <NpcDialogueModal
        npcId={activeNpc?.npcId ?? null}
        state={state}
        dialogueLine={activeNpc?.dialogueLine ?? ''}
        lastReaction={activeNpc?.lastReaction ?? null}
        initialTab={npcModalInitialTab}
        busy={busy}
        onClose={() => setActiveNpc(null)}
        onSelectNpc={(nextId) => {
          const cal = state.worldCalendar;
          const hearts = getNpcHearts(state.npcRelations[nextId]?.points ?? 0);
          const nextLine = pickNpcDialogue(
            nextId,
            cal.season,
            cal.weather,
            getInterpolatedMinuteOfDay(cal, nowMs),
            hearts,
            cal.totalDays
          );
          setNpcModalInitialTab('story');
          setActiveNpc({
            npcId: nextId,
            dialogueLine: nextLine,
            worldX: playerPosRef.current.x,
            worldY: playerPosRef.current.y,
            lastReaction: null,
          });
        }}
        onGift={handleGiftNpc}
        onMakeStoryChoice={handleMakeStoryChoice}
        onClaimStoryTask={handleClaimStoryTask}
      />

      {/* Market Plaza Daily Stall & Chef Bo Cooking Stove Modal */}
      <MarketStoveModal
        isOpen={marketStoveOpen}
        initialTab={marketStoveTab}
        state={state}
        busy={busy}
        onClose={() => setMarketStoveOpen(false)}
        onSellItem={handleSellAtMarket}
        onCookDish={handleCookDish}
        onEatDish={handleEatDish}
      />

      {/* Quarry Ore Smelter & Mineral Inventory Modal */}
      <QuarrySmelterModal
        isOpen={quarrySmelterOpen}
        initialTab={quarrySmelterTab}
        state={state}
        nowMs={nowMs}
        busy={busy}
        onClose={() => setQuarrySmelterOpen(false)}
        onStartSmelt={handleStartSmelt}
        onCollectSmelt={handleCollectSmelt}
        onEatSnack={handleEatSnack}
      />

      {/* Farmhouse Hearth Modal: Sleep to Morning vs Idle Harvest Ledger */}
      {farmhouseMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F160E]/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FAF6EE] border-4 border-[#7D4F24] rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3 bg-[#F6E7C8] border-b-2 border-[#C9AA78] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#2D1B0E]">
                Nhà Nông Trại Ấm Áp
              </h2>
              <button
                type="button"
                onClick={() => setFarmhouseMenuOpen(false)}
                className="p-1 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm text-[#5B4128]">
              <p>
                Hôm nay là{' '}
                <strong className="text-[#2D1B0E]">
                  {SEASON_META[state.worldCalendar.season].nameVi} · Ngày{' '}
                  {state.worldCalendar.day}/{DAYS_PER_SEASON}
                </strong>
                . Dự báo ngày mai:{' '}
                <strong className="text-[#2D1B0E]">
                  {WEATHER_META[state.worldCalendar.tomorrowWeather].nameVi}
                </strong>
                .
              </p>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSleepNextDay}
                  className="w-full py-3 px-4 rounded-xl bg-[#5B4782] hover:bg-[#49376B] text-white font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Moon className="w-4 h-4 text-[#FDE68A]" />
                  <span>Ngủ đến 06:00 sáng mai (Đổi ngày & Làm mới quà NPC)</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setFarmhouseMenuOpen(false);
                    await syncFarm(false);
                    setActiveModal('idle');
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-[#EED9B1] hover:bg-[#E2C692] border-2 border-[#9E7540] text-[#2D1B0E] font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <PackageOpen className="w-4 h-4 text-[#7D4F24]" />
                  <span>Xem Sổ Thu Hoạch Idle Offline</span>
                </button>
              </div>
              <div className="text-xs text-[#6B5F52] flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-[#D97706]" />
                <span>Mẹo: Ngày mưa tự động tưới toàn bộ cây ngoài trời!</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Google Sign-In Gate / Account Modal */}
      <GoogleAuthModal
        isOpen={authReady && authModalOpen && !authUser}
        loading={authLoading}
        error={authError}
        canDismiss={Boolean(state)}
        onGoogleLogin={handleGoogleLogin}
        onPlayGuest={handlePlayGuest}
      />
    </div>
  );
}

interface WorldModalShellProps {
  title: string;
  onClose: () => void;
  footerExtra?: React.ReactNode;
  children: React.ReactNode;
}

const WorldModalShell: React.FC<WorldModalShellProps> = ({
  title,
  onClose,
  footerExtra,
  children,
}) => (
  <div
    className="fixed inset-0 z-40 flex items-center justify-center bg-[#241A12]/65 backdrop-blur-xs p-3 sm:p-6"
    role="dialog"
    aria-modal="true"
  >
    <div className="w-full max-w-6xl bg-[#FAF6EE] border-4 border-[#7D4F24] rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
      <div className="px-6 py-3.5 bg-[#F6E7C8] border-b-2 border-[#C9AA78] flex items-center justify-between gap-4">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2D1B0E]">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="p-1.5 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-5 sm:p-6 overflow-y-auto flex-1">{children}</div>
      {footerExtra && (
        <div className="px-6 py-2.5 bg-[#F5EFE2] border-t border-[#E5DCCB] flex justify-end">
          {footerExtra}
        </div>
      )}
    </div>
  </div>
);
