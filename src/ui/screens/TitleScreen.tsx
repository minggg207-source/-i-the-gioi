import { useEffect } from 'react';
import { Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import titleBg from '../../assets/images/norman_title_bg_1797008397204.jpg';

interface TitleScreenProps {
  hasSavedMatch: boolean;
  muted: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  hasSavedMatch,
  muted,
  onStartNew,
  onContinue,
  onToggleMute,
}: TitleScreenProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartNew();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        onToggleMute();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStartNew, onToggleMute]);

  return (
    <div
      data-testid="title-screen"
      className="relative w-full h-screen overflow-hidden select-none bg-[#0b1020] text-slate-100"
    >
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#0a1024] via-[#141c38] to-[#1e1b4b]"
        aria-hidden="true"
      />
      <img
        src={titleBg}
        alt="Đấu trường Chiến thuật Norman 3x8"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-90"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#070b16]/95 via-[#090f1e]/78 to-transparent"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#070b16]/92 via-transparent to-[#070b16]/45"
        aria-hidden="true"
      />

      <div className="absolute top-5 right-6 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          tabIndex={-1}
          title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="w-10 h-10 flex items-center justify-center rounded-md border border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
        </button>
      </div>

      <div className="relative z-10 h-full flex flex-col justify-between px-8 py-8 md:px-14 md:py-12">
        <div className="pt-4 md:pt-8 max-w-2xl">
          <div className="flex items-center gap-3.5 mb-5">
            <svg
              width="44"
              height="44"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0 drop-shadow-[0_2px_10px_rgba(245,158,11,0.35)]"
            >
              <polygon
                points="24,3 42,13 42,35 24,45 6,35 6,13"
                fill="#0f172a"
                stroke="#f59e0b"
                strokeWidth="2.2"
              />
              <polygon
                points="24,9 36,16 36,32 24,39 12,32 12,16"
                fill="#172554"
                stroke="#38bdf8"
                strokeWidth="1.2"
              />
              <path d="M24 12L26.8 25L24 35L21.2 25L24 12Z" fill="#f8fafc" />
              <path d="M17 24H31" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            <div className="border-l-2 border-amber-500/80 pl-3">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-400">
                Đấu Trường Chiến Thuật 3×8
              </span>
              <span className="block text-xs text-slate-300 mt-0.5">
                Hybrid Speed Initiative · 19 Nhân Vật Norman · 1V1 &amp; 3V3
              </span>
            </div>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-wider text-slate-50 drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]">
            NORMAN RPG
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg">
            Tuyển chọn đội hình 3 anh hùng Thành phố Norman, làm chủ thứ tự hành động theo tốc độ SPEED, di chuyển chiến thuật 4 hướng và kết hợp kỹ năng trấn phái để giành chiến thắng.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              data-start="true"
              data-testid="start-battle-btn"
              onClick={onStartNew}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-md bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-bold text-sm tracking-wide shadow-[0_6px_24px_rgba(245,158,11,0.35)] transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Bắt đầu chiến đấu</span>
            </button>

            {hasSavedMatch && (
              <button
                type="button"
                data-testid="continue-battle-btn"
                onClick={onContinue}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-md border border-sky-500/70 bg-slate-900/90 hover:bg-slate-800 text-sky-200 font-semibold text-sm transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-sky-400" />
                <span>Tiếp tục trận dở</span>
              </button>
            )}
          </div>
        </div>

        <div className="text-xs text-slate-400 tracking-wide md:whitespace-nowrap">
          Chuột trái: Chọn anh hùng, di chuyển &amp; tung chiêu · Enter: Vào thiết lập · M: Âm thanh · Esc: Tạm dừng
        </div>
      </div>
    </div>
  );
}
