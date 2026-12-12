import { ActionPointSystem } from '../../engine/systems/ActionPointSystem';
import { GridMapSystem } from '../../engine/systems/GridMapSystem';
import { MovementSystem } from '../../engine/systems/MovementSystem';
import { TurnManager } from '../../engine/systems/TurnManager';
import { BattleState, TeamId } from '../../engine/types/battle.types';
import { HeroBadgeIcon } from '../components/HeroBadgeIcon';

interface TeamRosterPanelProps {
  team: TeamId;
  state: BattleState;
  onSelectUnit: (unitId: string) => void;
}

export function TeamRosterPanel({ team, state, onSelectUnit }: TeamRosterPanelProps) {
  const isTeamA = team === 'A';
  const units = state.units.filter((u) => u.team === team);
  const aliveCount = units.filter((u) => u.isAlive).length;
  const activeUnit = TurnManager.getCurrentTurnUnit(state);

  return (
    <aside
      data-testid={`roster-team-${team.toLowerCase()}`}
      className="w-60 shrink-0 bg-[#0d1426] border-slate-800 flex flex-col p-2.5 gap-2 overflow-y-auto"
      style={{
        borderRightWidth: isTeamA ? 1 : 0,
        borderLeftWidth: isTeamA ? 0 : 1,
      }}
    >
      <div className="flex items-center justify-between px-1 pb-1.5 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-sm ${isTeamA ? 'bg-sky-400' : 'bg-rose-400'}`}
          />
          <h2
            className={`font-display text-xs font-bold tracking-wider uppercase ${
              isTeamA ? 'text-sky-300' : 'text-rose-300'
            }`}
          >
            {isTeamA ? 'Đội A (Xanh)' : state.mode === '1V1_AI' ? 'Đội B (AI)' : 'Đội B (Đỏ)'}
          </h2>
        </div>
        <span className="font-mono-num text-[11px] font-bold text-slate-300">
          {aliveCount}/3
        </span>
      </div>

      <div className="space-y-2">
        {units.map((unit) => {
          const isSelected = state.selectedUnitId === unit.id;
          const isActing = state.phase === 'BATTLE' && activeUnit?.id === unit.id;
          const hpPercent = Math.max(0, Math.round((unit.hp / unit.maxHp) * 100));
          const mov = MovementSystem.getMovementRange(unit.effectiveSpeed);
          const statusFlags = ActionPointSystem.getStatusFlags(unit);

          return (
            <button
              key={unit.id}
              type="button"
              data-testid={`roster-unit-${unit.id}`}
              onClick={() => onSelectUnit(unit.id)}
              className={`w-full text-left rounded-md border p-2 transition-all cursor-pointer ${
                !unit.isAlive
                  ? 'border-slate-800/80 bg-slate-900/35 opacity-50'
                  : isActing
                  ? 'border-amber-400 bg-slate-800/95 shadow-[0_0_12px_rgba(251,191,36,0.18)]'
                  : isSelected
                  ? 'border-sky-400/80 bg-slate-800/80'
                  : 'border-slate-800 bg-slate-900/75 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <HeroBadgeIcon
                    heroId={unit.defId}
                    context="PROFILE"
                    shortCode={unit.shortCode}
                    accentColor={unit.accentColor}
                    team={team}
                    size="sm"
                    isAlive={unit.isAlive}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-100 truncate">
                      {unit.name}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {unit.role} · {GridMapSystem.formatCoord(unit.row, unit.col)}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 font-mono-num">
                  <div className="text-[11px] font-bold text-amber-300">
                    SPD {unit.effectiveSpeed}
                    {unit.speedRankTotal !== 0 && (
                      <span
                        className={`ml-1 text-[10px] ${
                          unit.speedRankTotal > 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        ({unit.speedRankTotal > 0 ? `+${unit.speedRankTotal}` : unit.speedRankTotal})
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">MOV {mov}</div>
                </div>
              </div>

              {/* Thanh HP & Giáp */}
              <div className="mt-2">
                <div className="flex items-center justify-between text-[10px] font-mono-num mb-0.5">
                  <span className="text-slate-400">
                    HP {unit.hp}/{unit.maxHp}
                    {unit.shield > 0 && (
                      <span className="ml-1 text-amber-300 font-bold">+{unit.shield} Giáp</span>
                    )}
                  </span>
                  <span
                    className={
                      unit.cooldownRemaining === 0 ? 'text-emerald-400' : 'text-amber-400'
                    }
                  >
                    {unit.cooldownRemaining === 0 ? 'CD: Sẵn sàng' : `CD: ${unit.cooldownRemaining}L`}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                  <div
                    className={`h-full transition-all duration-200 ${
                      isTeamA ? 'bg-sky-400' : 'bg-rose-400'
                    }`}
                    style={{ width: `${hpPercent}%` }}
                  />
                </div>
              </div>

              {/* Trạng thái lượt rõ ràng (5 trạng thái) & hiệu ứng */}
              {state.phase === 'BATTLE' && unit.isAlive && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[10px]">
                  {unit.actionPoints.isDisabled ? (
                    <span className="text-amber-300 font-semibold">
                      Đang bị vô hiệu hóa
                    </span>
                  ) : isActing ? (
                    <>
                      <span
                        className={
                          statusFlags.moveStatus === 'Chưa di chuyển'
                            ? 'text-emerald-300 font-semibold'
                            : 'text-slate-500'
                        }
                      >
                        {statusFlags.moveStatus}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span
                        className={
                          statusFlags.actionStatus === 'Chưa hành động'
                            ? 'text-amber-300 font-semibold'
                            : 'text-slate-500'
                        }
                      >
                        {statusFlags.actionStatus}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-500">
                      {state.mode === '3V3_MULTIPLAYER' ? `Điều khiển: ${unit.controllerSlot}` : 'Chờ tới lượt'}
                    </span>
                  )}

                  {unit.statusEffects.length > 0 && (
                    <span className="ml-auto text-orange-300 font-semibold truncate">
                      {unit.statusEffects[0].label}
                    </span>
                  )}
                </div>
              )}

              {!unit.isAlive && (
                <div className="mt-1.5 text-[10px] font-bold text-rose-400 uppercase">
                  Đã bị loại
                </div>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
