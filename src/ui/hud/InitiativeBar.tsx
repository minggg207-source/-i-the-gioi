import { ArrowDown, ArrowUp, Pause, Settings2, Swords, Volume2, VolumeX } from 'lucide-react';
import { MultiplayerController } from '../../engine/systems/MultiplayerController';
import { TurnManager } from '../../engine/systems/TurnManager';
import { BattleState } from '../../engine/types/battle.types';

interface InitiativeBarProps {
  state: BattleState;
  muted: boolean;
  isAIThinking: boolean;
  onToggleMute: () => void;
  onOpenSetup: () => void;
  onOpenPause: () => void;
  onSelectUnit: (unitId: string) => void;
}

export function InitiativeBar({
  state,
  muted,
  isAIThinking,
  onToggleMute,
  onOpenSetup,
  onOpenPause,
  onSelectUnit,
}: InitiativeBarProps) {
  const activeUnit = TurnManager.getCurrentTurnUnit(state);
  const modeLabel =
    state.mode === '1V1_AI'
      ? '1V1 vs AI'
      : state.mode === '1V1_LOCAL'
      ? '1V1 Cục bộ'
      : '3V3 6-Player';

  const queueUnits = state.initiative.queue
    .map((id) => state.units.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u));

  return (
    <header
      data-testid="initiative-bar"
      className="h-16 px-4 bg-[#0d1426] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0"
    >
      {/* Trái: Vòng & Lượt hiện tại */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-md border border-amber-500/60 bg-amber-500/10 flex items-center justify-center">
            <Swords className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold tracking-wider text-slate-50">
                NORMAN RPG
              </span>
              <span className="text-[10px] font-mono-num font-bold text-slate-400 uppercase">
                {modeLabel}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono-num">
              {state.phase === 'DEPLOYMENT' && 'Giai đoạn Triển khai 3×8'}
              {state.phase === 'BATTLE' && activeUnit && (
                <span>
                  Vòng {state.initiative.roundNumber} ·{' '}
                  <span className={activeUnit.team === 'A' ? 'text-sky-300 font-bold' : 'text-rose-300 font-bold'}>
                    {isAIThinking
                      ? `AI (${activeUnit.name}) đang tính...`
                      : state.mode === '3V3_MULTIPLAYER'
                      ? `${activeUnit.controllerSlot} · ${activeUnit.name}`
                      : `Lượt ${activeUnit.name}`}
                  </span>
                </span>
              )}
              {state.phase === 'ENDED' && `Trận đấu kết thúc · Đội ${state.winner} thắng`}
            </div>
          </div>
        </div>
      </div>

      {/* Giữa: Thanh Initiative Order đã khóa của vòng */}
      <div className="flex-1 min-w-0 flex items-center justify-center">
        {state.phase === 'DEPLOYMENT' ? (
          <div className="text-xs text-slate-300 bg-slate-900/80 border border-slate-700 px-3.5 py-1.5 rounded">
            Nhấn vào tướng để đổi ô triển khai · Hàng đợi <span className="text-amber-300 font-semibold">SPEED Initiative</span> sẽ khóa ngay khi giao tranh
          </div>
        ) : (
          <div
            data-testid="initiative-queue"
            className="flex items-center gap-1.5 overflow-x-auto max-w-full py-1 px-1"
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1 shrink-0">
              Thứ tự:
            </span>
            {queueUnits.map((unit, idx) => {
              const isCurrent = activeUnit?.id === unit.id && state.phase === 'BATTLE';
              const isDone = idx < state.initiative.currentIndex && state.phase === 'BATTLE';
              const isAI = MultiplayerController.isUnitAIControlled(state, unit);
              const teamBorder =
                unit.team === 'A'
                  ? isCurrent
                    ? 'border-amber-400 bg-sky-950/90'
                    : 'border-sky-500/60 bg-slate-900/90'
                  : isCurrent
                  ? 'border-amber-400 bg-rose-950/90'
                  : 'border-rose-500/60 bg-slate-900/90';

              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => onSelectUnit(unit.id)}
                  title={`${unit.name} · SPEED hiệu dụng ${unit.effectiveSpeed} (Gốc ${unit.baseSpeed})`}
                  className={`relative shrink-0 flex items-center gap-1.5 px-2 py-1 rounded border transition-all cursor-pointer ${teamBorder} ${
                    !unit.isAlive ? 'opacity-30 grayscale' : isDone ? 'opacity-55' : 'opacity-100'
                  } ${isCurrent ? 'ring-2 ring-amber-400/70 scale-[1.03]' : ''}`}
                >
                  <span className="font-mono-num text-[10px] font-bold text-slate-400">
                    {idx + 1}.
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      unit.team === 'A' ? 'text-sky-200' : 'text-rose-200'
                    }`}
                  >
                    {unit.shortCode}
                  </span>
                  <span className="font-mono-num text-[11px] font-bold text-amber-300">
                    {unit.effectiveSpeed}
                  </span>
                  {unit.speedRankTotal > 0 && (
                    <ArrowUp className="w-3 h-3 text-emerald-400 shrink-0" aria-label="Tăng tốc" />
                  )}
                  {unit.speedRankTotal < 0 && (
                    <ArrowDown className="w-3 h-3 text-rose-400 shrink-0" aria-label="Làm chậm" />
                  )}
                  {state.mode === '3V3_MULTIPLAYER' && (
                    <span className="font-mono-num text-[9px] text-emerald-300">
                      {unit.controllerSlot}
                    </span>
                  )}
                  {isAI && state.mode === '1V1_AI' && (
                    <span className="font-mono-num text-[9px] text-rose-400">AI</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Phải: Âm thanh, Đổi đội hình & Tạm dừng */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenSetup();
          }}
          tabIndex={-1}
          title="Đổi đội hình / Chế độ"
          className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 cursor-pointer"
        >
          <Settings2 className="w-3.5 h-3.5 text-sky-400" />
          <span className="hidden xl:inline">Đội hình</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          tabIndex={-1}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="w-9 h-9 flex items-center justify-center rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
        </button>

        <button
          type="button"
          data-testid="pause-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenPause();
          }}
          tabIndex={-1}
          className="inline-flex items-center gap-1.5 px-3 h-9 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
        >
          <Pause className="w-3.5 h-3.5 text-amber-400" />
          <span>Menu</span>
        </button>
      </div>
    </header>
  );
}
