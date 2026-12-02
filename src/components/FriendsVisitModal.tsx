import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Droplets, Home, RefreshCw, Search, Users, Wifi, X } from 'lucide-react';
import { SEASON_META, WEATHER_META } from '../../shared/economy';
import { PlayerFarmState, PublicFarmSnapshot } from '../../shared/types';
import { fetchPublicFarmByUid, fetchPublicFarms } from '../firebase';
import { gameApi } from '../game/apiClient';

interface FriendsVisitModalProps {
  isOpen: boolean;
  state: PlayerFarmState;
  authUid: string | null;
  visitingFarm: PublicFarmSnapshot | null;
  onClose: () => void;
  onVisitFarm: (farm: PublicFarmSnapshot) => void;
  onJoinLiveRoomOnly: (roomId: string, hostName: string) => void;
  onReturnHome: () => void;
  onToast: (msg: string) => void;
}

export const FriendsVisitModal: React.FC<FriendsVisitModalProps> = ({
  isOpen,
  state,
  authUid,
  visitingFarm,
  onClose,
  onVisitFarm,
  onJoinLiveRoomOnly,
  onReturnHome,
  onToast,
}) => {
  const [publicFarms, setPublicFarms] = useState<PublicFarmSnapshot[]>([]);
  const [liveRooms, setLiveRooms] = useState<
    { roomId: string; playerCount: number; hostName: string }[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [uidInput, setUidInput] = useState('');

  const myRoomCode = authUid || state.playerId;

  const refreshDirectory = useCallback(async () => {
    setLoading(true);
    try {
      const [roomsRes, farmsRes] = await Promise.all([
        gameApi.listLiveRooms().catch(() => ({ rooms: [] })),
        fetchPublicFarms(12).catch(() => []),
      ]);
      setLiveRooms(roomsRes.rooms ?? []);
      setPublicFarms(farmsRes ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      refreshDirectory();
    }
  }, [isOpen, refreshDirectory]);

  if (!isOpen) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(myRoomCode);
      onToast('Đã sao chép Mã Nông Trại của bạn!');
    } catch {
      onToast(`Mã của bạn: ${myRoomCode}`);
    }
  };

  const handleJoinByCode = async (targetCode: string, fallbackName = 'Nông Trại Bạn Bè') => {
    const clean = targetCode.trim();
    if (!clean) return;
    if (clean === myRoomCode) {
      onReturnHome();
      onClose();
      return;
    }
    setLoading(true);
    try {
      const snap = await fetchPublicFarmByUid(clean).catch(() => null);
      if (snap) {
        onVisitFarm(snap);
        onClose();
      } else {
        onJoinLiveRoomOnly(clean, fallbackName);
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#241A12]/70 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl bg-[#FAF6EE] border-4 border-[#7D4F24] rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#F6E7C8] border-b-2 border-[#C9AA78] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#5C8D58] text-white flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#2D1B0E]">
                Thăm Nông Trại Bạn Bè & Co-op Trực Tiếp
              </h2>
              <p className="text-xs text-[#5B4128]">
                Đi dạo cùng bạn bè theo thời gian thực, trò chuyện bong bóng và tưới nước giúp nhau!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng danh sách bạn bè"
            className="p-1.5 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* My Room Code + Return Home Banner */}
          <div className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#7D4F24]">
                Mã Phòng Nông Trại Của Bạn (Gửi cho bạn bè cùng vào):
              </div>
              <div className="flex items-center gap-2">
                <code className="px-2.5 py-1 rounded-lg bg-[#F6E7C8] border border-[#C9AA78] font-mono text-xs font-bold text-[#2D1B0E] select-all">
                  {myRoomCode}
                </code>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="px-2.5 py-1 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-xs font-bold text-[#2D1B0E] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Sao chép</span>
                </button>
              </div>
              {!authUid && (
                <p className="text-[11px] text-[#8E5306]">
                  Chế độ Khách: Bạn vẫn có thể vào phòng trực tiếp bằng mã, hoặc đăng nhập Google để lưu nông trại lên danh sách hàng xóm công khai.
                </p>
              )}
            </div>

            {visitingFarm && (
              <button
                type="button"
                onClick={() => {
                  onReturnHome();
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-[#7D4F24] hover:bg-[#613C19] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Quay về Nông Trại của tôi</span>
              </button>
            )}
          </div>

          {/* Search by Room Code / Host UID */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#7D4F24] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={uidInput}
                onChange={(e) => setUidInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleJoinByCode(uidInput);
                }}
                placeholder="Nhập Mã Phòng hoặc UID của bạn bè..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FFFDF9] border-2 border-[#C9AA78] text-sm text-[#2D1B0E] focus:outline-none focus:border-[#5C8D58]"
              />
            </div>
            <button
              type="button"
              disabled={!uidInput.trim() || loading}
              onClick={() => handleJoinByCode(uidInput)}
              className="px-4 py-2 rounded-xl bg-[#5C8D58] hover:bg-[#4B7648] disabled:bg-[#C6BBA9] text-white text-xs font-bold cursor-pointer"
            >
              Ghé Thăm Ngay
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={refreshDirectory}
              className="px-3 py-2 rounded-xl bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>

          {/* Active Live WebSocket Rooms */}
          <div className="space-y-2">
            <h3 className="font-display font-bold text-sm text-[#2D1B0E] flex items-center gap-1.5">
              <Wifi className="w-4 h-4 text-[#16A34A]" />
              <span>Phòng Đang Online Trực Tiếp ({liveRooms.length})</span>
            </h3>
            {liveRooms.length === 0 ? (
              <div className="rounded-xl bg-[#F5EFE2] border border-[#DFD2BC] px-4 py-3 text-xs text-[#6B5F52]">
                Chưa có phòng nào khác đang mở kết nối lúc này. Hãy gửi mã phòng của bạn cho bạn bè hoặc chọn nông trại hàng xóm bên dưới!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {liveRooms.map((room) => (
                  <div
                    key={room.roomId}
                    className="bg-[#FFFDF9] border-2 border-[#A7F3D0] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#2D1B0E] truncate">
                        {room.hostName}
                      </div>
                      <div className="text-[11px] text-[#3D6A39] font-semibold tabular-nums">
                        {room.playerCount} người đang dạo sân · Mã: {room.roomId.slice(0, 10)}...
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJoinByCode(room.roomId, room.hostName)}
                      className="px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      {room.roomId === myRoomCode ? 'Đang ở đây' : 'Vào Chơi Chung'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Firestore Public Farms Directory */}
          <div className="space-y-2">
            <h3 className="font-display font-bold text-sm text-[#2D1B0E]">
              Danh Sách Nông Trại Hàng Xóm ({publicFarms.length})
            </h3>
            {publicFarms.length === 0 ? (
              <div className="rounded-xl bg-[#F5EFE2] border border-[#DFD2BC] px-4 py-4 text-xs text-[#6B5F52] text-center">
                Chưa có nông trại hàng xóm nào đăng tải công khai. Đăng nhập Google để nông trại của bạn xuất hiện tại đây!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {publicFarms.map((farm) => {
                  const isSelf = farm.ownerUid === myRoomCode;
                  const seasonVi = SEASON_META[farm.season]?.nameVi ?? farm.season;
                  const weatherVi = WEATHER_META[farm.weather]?.nameVi ?? farm.weather;
                  return (
                    <div
                      key={farm.ownerUid}
                      className="bg-[#FFFDF9] border-2 border-[#D3B686] rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm text-[#2D1B0E] truncate">
                            {farm.farmName}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-[#7D4F24] bg-[#F6E7C8] px-1.5 py-0.5 rounded tabular-nums shrink-0">
                            Lv.{farm.level}
                          </span>
                        </div>
                        <div className="text-xs text-[#5B4128] truncate">
                          Chủ trại: <strong>{farm.ownerName}</strong>
                        </div>
                        <div className="text-[11px] text-[#6B5F52] flex items-center justify-between gap-1">
                          <span>
                            {seasonVi} · {weatherVi}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#0284C7] font-semibold tabular-nums">
                            <Droplets className="w-3 h-3" />
                            {farm.waterHelpsReceived}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6B5F52] tabular-nums">
                          Công trình sân vườn: {farm.placedStructures.length}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (isSelf) {
                            onReturnHome();
                          } else {
                            onVisitFarm(farm);
                          }
                          onClose();
                        }}
                        className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${
                          isSelf
                            ? 'bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E]'
                            : 'bg-[#5C8D58] hover:bg-[#4B7648] text-white'
                        }`}
                      >
                        {isSelf ? 'Nông trại của bạn' : 'Ghé Thăm'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
