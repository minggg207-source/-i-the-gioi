import { Footprints, Play, SkipForward, Sparkles, Sword, Swords } from 'lucide-react';
import { CharacterDatabase } from '../../engine/database/CharacterDatabase';
import { ActionPointSystem } from '../../engine/systems/ActionPointSystem';
import { MovementSystem } from '../../engine/systems/MovementSystem';
import { MultiplayerController } from '../../engine/systems/MultiplayerController';
import { TurnManager } from '../../engine/systems/TurnManager';
import { ActionMode, BattleState, GridCoord } from '../../engine/types/battle.types';
import { HeroBadgeIcon } from '../components/HeroBadgeIcon';

interface ActionControlBarProps {
  state: BattleState;
  hoveredTile: GridCoord | null;
  errorMsg: string | null;
  isAIThinking: boolean;
  onStartCombat: () => void;
  onSetActionMode: (mode: ActionMode) => void;
  onEndTurn: () => void;
}

export function ActionControlBar({
  state,
  hoveredTile,
  errorMsg,
  isAIThinking,
  onStartCombat,
  onSetActionMode,
  onEndTurn,
}: ActionControlBarProps) {
  const activeTurnUnit = TurnManager.getCurrentTurnUnit(state);
  const inspectedUnit =
    state.units.find((u) => u.id === state.selectedUnitId) ??
    activeTurnUnit ??
    state.units[0];

  const isPlayerTurnControl =
    state.phase === 'BATTLE' &&
    activeTurnUnit !== null &&
    !MultiplayerController.isUnitAIControlled(state, activeTurnUnit) &&
    !isAIThinking;

  const canMove = isPlayerTurnControl && ActionPointSystem.canMove(activeTurnUnit);
  const canBasic = isPlayerTurnControl && ActionPointSystem.canUseBasicAttack(activeTurnUnit);
  const canSkill = isPlayerTurnControl && ActionPointSystem.canUseSkill(activeTurnUnit);
  const canActivePassive =
    isPlayerTurnControl && ActionPointSystem.canUseActivePassive(activeTurnUnit);

  const emblem = CharacterDatabase.getEmblemById(inspectedUnit.emblemId);
  const mov = MovementSystem.getMovementRange(inspectedUnit.effectiveSpeed);
  const activeFlags = activeTurnUnit ? ActionPointSystem.getStatusFlags(activeTurnUnit) : null;

  return (
    <footer
      data-testid="action-control-bar"
      className="h-36 px-4 py-2 bg-[#0d1426] border-t border-slate-800 flex items-center justify-between gap-4 shrink-0"
    >
      {/* Trái: Thông tin nhân vật đang xem */}
      <div className="flex items-center gap-3 min-w-0 max-w-xl">
        <HeroBadgeIcon
          heroId={inspectedUnit.defId}
          context="SKILL_DETAIL"
          shortCode={inspectedUnit.shortCode}
          accentColor={inspectedUnit.accentColor}
          team={inspectedUnit.team}
          size="lg"
          isAlive={inspectedUnit.isAlive}
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-display text-sm font-bold text-slate-50">
              {inspectedUnit.name}
            </span>
            <span className="text-[11px] text-slate-400">
              {inspectedUnit.role} · {inspectedUnit.weapon}
            </span>
            <span className="font-mono-num text-[11px] font-bold text-amber-300">
              SPD {inspectedUnit.effectiveSpeed} ({mov} ô)
            </span>
            {inspectedUnit.defId === 'omega' && (
              <span className="text-[10px] font-bold text-cyan-300">
                [{inspectedUnit.omegaMode === 'DESTROY' ? 'Hủy Diệt' : 'Phòng Thủ'}]
              </span>
            )}
          </div>

          <div className="text-[11px] text-slate-300 leading-snug line-clamp-2 mt-0.5">
            <span className="font-semibold text-sky-300">
              Nội tại ({inspectedUnit.passive.type === 'ACTIVE' ? 'Chủ động' : 'Tự động'}) — {inspectedUnit.passive.name}:
            </span>{' '}
            {inspectedUnit.passive.desc}
          </div>

          <div className="text-[11px] text-slate-300 leading-snug line-clamp-2 mt-0.5">
            <span className="font-semibold text-amber-300">
              Kỹ năng (CD {inspectedUnit.skill.cooldown}L) — {inspectedUnit.skill.name}:
            </span>{' '}
            {inspectedUnit.skill.desc}
          </div>

          <div className="text-[10px] text-slate-400 truncate mt-0.5">
            {emblem ? `Huy hiệu: ${emblem.name}` : 'Không Huy hiệu'}
            {inspectedUnit.signatureEnabled ? ` · Trấn: ${inspectedUnit.signatureItem.name}` : ''}
            {inspectedUnit.ammoRemaining !== null ? ` · Đạn: ${inspectedUnit.ammoRemaining}/3` : ''}
            {inspectedUnit.defId === 'alice' ? ` · Ghen Tị: ${inspectedUnit.passiveStacks}/3` : ''}
          </div>
        </div>
      </div>

      {/* Giữa: Nút hành động chiến thuật */}
      <div className="flex flex-col items-center gap-1.5 shrink-0">
        {state.phase === 'DEPLOYMENT' ? (
          <button
            type="button"
            data-testid="start-combat-btn"
            onClick={onStartCombat}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs tracking-wide shadow-[0_4px_16px_rgba(245,158,11,0.3)] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Bắt đầu giao tranh (Khóa SPEED)</span>
          </button>
        ) : state.phase === 'BATTLE' && activeTurnUnit ? (
          <>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="action-move-btn"
                disabled={!canMove}
                onClick={() => onSetActionMode(state.actionMode === 'MOVE' ? 'NONE' : 'MOVE')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded border text-xs font-bold transition-colors ${
                  !canMove
                    ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                    : state.actionMode === 'MOVE'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 cursor-pointer'
                    : 'border-slate-700 bg-slate-900 hover:border-emerald-500/70 text-slate-100 cursor-pointer'
                }`}
              >
                <Footprints className="w-3.5 h-3.5 text-emerald-400" />
                <span>Di chuyển ({MovementSystem.getMovementRange(activeTurnUnit.effectiveSpeed)})</span>
              </button>

              <button
                type="button"
                data-testid="action-basic-btn"
                disabled={!canBasic}
                onClick={() =>
                  onSetActionMode(state.actionMode === 'BASIC_ATTACK' ? 'NONE' : 'BASIC_ATTACK')
                }
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded border text-xs font-bold transition-colors ${
                  !canBasic
                    ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                    : state.actionMode === 'BASIC_ATTACK'
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200 cursor-pointer'
                    : 'border-slate-700 bg-slate-900 hover:border-sky-500/70 text-slate-100 cursor-pointer'
                }`}
              >
                <Sword className="w-3.5 h-3.5 text-sky-400" />
                <span>Đánh thường</span>
              </button>

              <button
                type="button"
                data-testid="action-skill-btn"
                disabled={!canSkill}
                onClick={() => onSetActionMode(state.actionMode === 'SKILL' ? 'NONE' : 'SKILL')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded border text-xs font-bold transition-colors ${
                  !canSkill
                    ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                    : state.actionMode === 'SKILL'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200 cursor-pointer'
                    : 'border-slate-700 bg-slate-900 hover:border-amber-500/70 text-slate-100 cursor-pointer'
                }`}
              >
                <Swords className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  Kỹ năng
                  {activeTurnUnit.cooldownRemaining > 0
                    ? ` (${activeTurnUnit.cooldownRemaining}L)`
                    : ''}
                </span>
              </button>

              {activeTurnUnit.passive.type === 'ACTIVE' && (
                <button
                  type="button"
                  data-testid="action-passive-btn"
                  disabled={!canActivePassive}
                  onClick={() =>
                    onSetActionMode(
                      state.actionMode === 'ACTIVE_PASSIVE' ? 'NONE' : 'ACTIVE_PASSIVE'
                    )
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded border text-xs font-bold transition-colors ${
                    !canActivePassive
                      ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                      : state.actionMode === 'ACTIVE_PASSIVE'
                      ? 'border-purple-400 bg-purple-500/20 text-purple-200 cursor-pointer'
                      : 'border-slate-700 bg-slate-900 hover:border-purple-500/70 text-slate-100 cursor-pointer'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  <span>
                    Nội tại
                    {activeTurnUnit.passiveCooldownRemaining > 0
                      ? ` (${activeTurnUnit.passiveCooldownRemaining}L)`
                      : ''}
                  </span>
                </button>
              )}

              <button
                type="button"
                data-testid="end-turn-btn"
                disabled={!isPlayerTurnControl}
                onClick={onEndTurn}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded border text-xs font-bold transition-colors ${
                  !isPlayerTurnControl
                    ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                    : 'border-slate-600 bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer'
                }`}
              >
                <SkipForward className="w-3.5 h-3.5 text-slate-300" />
                <span>Kết thúc lượt</span>
              </button>
            </div>

            <div className="text-[11px] text-slate-400 flex items-center gap-2">
              {errorMsg ? (
                <span className="text-rose-400 font-semibold">{errorMsg}</span>
              ) : activeFlags ? (
                <span>
                  Lượt {activeTurnUnit.name}
                  {state.mode === '3V3_MULTIPLAYER' ? ` (${activeTurnUnit.controllerSlot})` : ''}:{' '}
                  <strong className="text-slate-200">{activeFlags.labels.join(' · ')}</strong>
                  {hoveredTile ? ` · Ô ${String.fromCharCode(65 + hoveredTile.row)}${hoveredTile.col + 1}` : ''}
                </span>
              ) : null}
            </div>
          </>
        ) : null}
      </div>

      {/* Phải: Nhật ký chiến đấu 2 dòng mới nhất */}
      <div className="hidden lg:flex flex-col justify-center w-64 shrink-0 border-l border-slate-800 pl-3 gap-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Diễn biến mới nhất
        </span>
        {state.logs.slice(0, 2).map((log) => (
          <div key={log.id} className="text-[11px] text-slate-300 truncate">
            <span
              className={`font-semibold mr-1 ${
                log.team === 'A'
                  ? 'text-sky-400'
                  : log.team === 'B'
                  ? 'text-rose-400'
                  : 'text-amber-400'
              }`}
            >
              [{log.actorName}]
            </span>
            <span>{log.message}</span>
          </div>
        ))}
      </div>
    </footer>
  );
}
