import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { AI_ARTWORK_URLS } from '../game/spriteLoader';

interface GoogleAuthModalProps {
  isOpen: boolean;
  loading: boolean;
  error: string | null;
  canDismiss: boolean;
  onGoogleLogin: () => void;
  onPlayGuest: () => void;
}

export const GoogleAuthModal: React.FC<GoogleAuthModalProps> = ({
  isOpen,
  loading,
  error,
  canDismiss,
  onGoogleLogin,
  onPlayGuest,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231910]/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-xl bg-[#FAF6EE] border-4 border-[#7D4F24] rounded-3xl shadow-2xl overflow-hidden">
        {canDismiss && (
          <button
            type="button"
            onClick={onPlayGuest}
            aria-label="Đóng"
            className="absolute top-3.5 right-3.5 z-10 p-1.5 rounded-lg bg-[#EAD5AC] hover:bg-[#DFC38D] text-[#2D1B0E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Cozy illustrated showcase header */}
        <div className="relative bg-gradient-to-b from-[#F5E7C6] to-[#FAF6EE] px-6 pt-7 pb-5 border-b border-[#E5D6B8] text-center">
          <div className="flex items-end justify-center gap-3 mb-4">
            <img
              src={AI_ARTWORK_URLS.pastel_hen}
              alt="Pastel Hen"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-contain bg-white border-2 border-[#D9C29A] p-1 shadow-sm -rotate-6"
            />
            <img
              src={AI_ARTWORK_URLS.farmer}
              alt="Happy Farm Farmer"
              referrerPolicy="no-referrer"
              className="w-24 h-24 rounded-2xl object-contain bg-white border-2 border-[#7D4F24] p-1 shadow-md"
            />
            <img
              src={AI_ARTWORK_URLS.pet_mythic}
              alt="Mythical Farm Pet"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-contain bg-white border-2 border-[#C7A6E2] p-1 shadow-sm rotate-6"
            />
          </div>

          <h1 className="font-display text-3xl font-bold text-[#2D1B0E] tracking-tight">
            Happy Farm Valley
          </h1>
          <p className="text-sm text-[#5B4128] mt-1.5 max-w-md mx-auto">
            Trồng trọt, chăm sóc vật nuôi, ấp Trứng Bí Ẩn và thu thập thú cưng huyền thoại với tiến trình lưu đám mây.
          </p>
        </div>

        {/* Auth Actions */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-[#D98276] bg-[#FDF1EF] px-4 py-2.5 text-xs font-medium text-[#8C2D22]">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={onGoogleLogin}
            className="w-full py-3.5 px-5 rounded-xl border-2 border-[#5D442B] bg-white hover:bg-[#FFF9ED] text-[#2D1B0E] font-bold text-sm shadow-sm flex items-center justify-center gap-3 transition-transform active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>
              {loading ? 'Đang kết nối Google...' : 'Đăng nhập bằng Google'}
            </span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={onPlayGuest}
            className="w-full py-2.5 px-4 rounded-xl border-2 border-[#C9AA78] bg-[#F2E3C2] hover:bg-[#EAD5AC] text-[#4C341D] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#925B0A]" />
            <span>Chơi thử nhanh chế độ Khách (Lưu trên trình duyệt)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
