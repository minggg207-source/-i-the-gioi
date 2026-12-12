import { Play, RotateCcw, Settings2, Home } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSetup: () => void;
  onExitTitle: () => void;
}

export function PauseModal({
  onResume,
  onRestart,
  onOpenSetup,
  onExitTitle,
}: PauseModalProps) {
  return (
    <div
      data-testid="pause-modal"
      className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-sm rounded-lg border border-slate-700 bg-[#0f172a] p-6 shadow-2xl">
        <h2 className="font-display text-lg font-bold tracking-wider text-slate-50 text-center">
          TẠM DỪNG TRẬN ĐẤU
        </h2>
        <p className="text-xs text-slate-400 text-center mt-1">
          Chọn thao tác để tiếp tục hoặc điều chỉnh đội hình
        </p>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Tiếp tục trận đấu</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 font-semibold text-xs cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-sky-400" />
            <span>Đấu lại từ đầu</span>
          </button>

          <button
            type="button"
            onClick={onOpenSetup}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 font-semibold text-xs cursor-pointer"
          >
            <Settings2 className="w-4 h-4 text-emerald-400" />
            <span>Đổi đội hình / Chế độ</span>
          </button>

          <button
            type="button"
            onClick={onExitTitle}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded border border-slate-800 bg-slate-950 hover:bg-slate-900 text-slate-400 font-medium text-xs cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Về màn hình chính</span>
          </button>
        </div>
      </div>
    </div>
  );
}
