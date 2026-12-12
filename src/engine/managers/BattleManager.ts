import { CharacterDatabase } from '../database/CharacterDatabase';
import { ActionPointSystem } from '../systems/ActionPointSystem';
import { AIController } from '../systems/AIController';
import { BasicAttackSystem } from '../systems/BasicAttackSystem';
import { BattleResultSystem } from '../systems/BattleResultSystem';
import { CharacterSelectionSystem } from '../systems/CharacterSelectionSystem';
import { GridMapSystem } from '../systems/GridMapSystem';
import { HealthSystem } from '../systems/HealthSystem';
import { MovementSystem } from '../systems/MovementSystem';
import { MultiplayerController } from '../systems/MultiplayerController';
import { PassiveSystem } from '../systems/PassiveSystem';
import { SkillSystem } from '../systems/SkillSystem';
import { TurnManager } from '../systems/TurnManager';
import {
  ActionMode,
  BattleEvent,
  BattleLogEntry,
  BattleSetupConfig,
  BattleState,
  CommandResult,
  GridCoord,
  PlayerSlotId,
  TeamId,
} from '../types/battle.types';

export function cloneBattleState(state: BattleState): BattleState {
  return JSON.parse(JSON.stringify(state)) as BattleState;
}

let globalLogSeq = 0;

export class BattleManager {
  private rng: () => number;

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
  }

  public createInitialState(config?: Partial<BattleSetupConfig>): BattleState {
    const presets = CharacterDatabase.getAllPresets();
    const defaultPreset = presets[0];
    const fullConfig: BattleSetupConfig = {
      mode: config?.mode ?? '1V1_AI',
      mapId: config?.mapId ?? CharacterDatabase.getAllMaps()[0].id,
      teamADefIds: config?.teamADefIds ?? (defaultPreset.teamA as [string, string, string]),
      teamBDefIds: config?.teamBDefIds ?? (defaultPreset.teamB as [string, string, string]),
      emblemsByIndex: config?.emblemsByIndex,
      signaturesEnabled: config?.signaturesEnabled ?? false,
    };

    const map = CharacterDatabase.getMapById(fullConfig.mapId);
    const { units, playerSlots } = CharacterSelectionSystem.buildBattleSetup(fullConfig);

    return {
      mode: fullConfig.mode,
      map,
      phase: 'DEPLOYMENT',
      initiative: {
        roundNumber: 0,
        queue: [],
        currentIndex: 0,
      },
      selectedUnitId: units[0]?.id ?? null,
      actionMode: 'NONE',
      units,
      summons: [],
      tileEffects: [],
      playerSlots,
      winner: null,
      logs: [
        {
          id: 'log_init',
          round: 0,
          actorName: 'Hệ thống',
          team: 'SYSTEM',
          message: `Bản đồ ${map.name} (3×8) sẵn sàng. Sắp xếp đội hình và nhấn Bắt đầu giao tranh.`,
        },
      ],
      signaturesEnabled: Boolean(fullConfig.signaturesEnabled),
      turnOrderCounter: 0,
    };
  }

  private pushLog(
    state: BattleState,
    actorName: string,
    team: TeamId | 'SYSTEM',
    message: string
  ): void {
    globalLogSeq += 1;
    const entry: BattleLogEntry = {
      id: `log_${state.initiative.roundNumber}_${state.turnOrderCounter}_${globalLogSeq}_${Date.now().toString(36)}`,
      round: state.initiative.roundNumber,
      actorName,
      team,
      message,
    };
    state.logs = [entry, ...state.logs].slice(0, 80);
  }

  public updateSetup(state: BattleState, config: BattleSetupConfig): CommandResult {
    const next = this.createInitialState(config);
    return { state: next, events: [{ type: 'SETUP_UPDATED' }] };
  }

  public deployUnit(state: BattleState, unitId: string, to: GridCoord): CommandResult {
    const next = cloneBattleState(state);
    const res = CharacterSelectionSystem.deployUnit(next, unitId, to);
    if (!res.ok) {
      return { state, events: [], error: res.error };
    }
    const unit = next.units.find((u) => u.id === unitId)!;
    this.pushLog(
      next,
      unit.name,
      unit.team,
      `Triển khai tại ô ${GridMapSystem.formatCoord(to.row, to.col)}.`
    );
    return {
      state: next,
      events: [{ type: 'DEPLOY_UPDATED', unitId, to, swappedWithUnitId: res.swappedWithUnitId }],
    };
  }

  public startBattle(state: BattleState): CommandResult {
    if (state.phase !== 'DEPLOYMENT') {
      return { state, events: [], error: 'Trận đấu đã bắt đầu.' };
    }
    const next = cloneBattleState(state);
    next.phase = 'BATTLE';
    const events = TurnManager.startNewRound(next, this.rng);
    const active = TurnManager.getCurrentTurnUnit(next);
    this.pushLog(
      next,
      'Initiative',
      'SYSTEM',
      `Vòng 1 bắt đầu! Thứ tự SPEED đã khóa. Lượt đầu: ${active?.name ?? '—'} (SPEED ${active?.effectiveSpeed ?? 0}).`
    );
    return { state: next, events };
  }

  public selectUnit(state: BattleState, unitId: string | null): CommandResult {
    const next = cloneBattleState(state);
    next.selectedUnitId = unitId;
    return { state: next, events: [] };
  }

  public setActionMode(state: BattleState, mode: ActionMode): CommandResult {
    const next = cloneBattleState(state);
    next.actionMode = mode;
    return { state: next, events: [] };
  }

  public moveActiveUnit(
    state: BattleState,
    target: GridCoord,
    actingSlotId?: PlayerSlotId
  ): CommandResult {
    if (state.phase !== 'BATTLE') {
      return { state, events: [], error: 'Trận đấu chưa ở giai đoạn chiến đấu.' };
    }
    const next = cloneBattleState(state);
    const active = TurnManager.getCurrentTurnUnit(next);
    if (!active) {
      return { state, events: [], error: 'Không có nhân vật đang hành động.' };
    }

    const perm = MultiplayerController.canSlotCommandUnit(next, active, actingSlotId);
    if (!perm.allowed) {
      return { state, events: [], error: perm.reason };
    }

    if (!ActionPointSystem.canMove(active)) {
      return {
        state,
        events: [],
        error: active.actionPoints.isDisabled
          ? `${active.name} đang bị vô hiệu hóa.`
          : `${active.name} đã di chuyển trong lượt này.`,
      };
    }

    const path = MovementSystem.findPathTo(next.map, next.units, next.summons, active, target);
    if (!path) {
      return { state, events: [], error: 'Ô đích không hợp lệ hoặc vượt quá tầm di chuyển 4 hướng.' };
    }

    const from = { row: active.row, col: active.col };
    active.row = target.row;
    active.col = target.col;
    ActionPointSystem.markMoved(active);
    next.actionMode = 'NONE';

    const events: BattleEvent[] = [
      {
        type: 'UNIT_MOVED',
        unitId: active.id,
        team: active.team,
        path,
        from,
        to: target,
      },
    ];

    events.push(
      ...MovementSystem.resolveTileEntryEffects(
        next,
        active,
        (atk, tgt, amt, trueDmg) =>
          HealthSystem.applyDamage(next, atk, tgt, amt, { trueDamage: trueDmg, rng: this.rng }).events,
        (src, tgt, amt) => HealthSystem.applyHeal(src, tgt, amt)
      )
    );

    this.pushLog(
      next,
      active.name,
      active.team,
      `Di chuyển từ ${GridMapSystem.formatCoord(from.row, from.col)} → ${GridMapSystem.formatCoord(target.row, target.col)}.`
    );

    const winner = BattleResultSystem.checkWinner(next);
    if (winner) {
      next.phase = 'ENDED';
      next.winner = winner;
      events.push({ type: 'BATTLE_ENDED', winner });
      return { state: next, events };
    }

    if (!active.isAlive || !ActionPointSystem.hasAnyRemainingStep(active)) {
      events.push(...TurnManager.advanceTurn(next, this.rng));
    }

    return { state: next, events };
  }

  public performBasicAttack(
    state: BattleState,
    targetUnitId: string,
    actingSlotId?: PlayerSlotId
  ): CommandResult {
    if (state.phase !== 'BATTLE') {
      return { state, events: [], error: 'Trận đấu chưa bắt đầu.' };
    }
    const next = cloneBattleState(state);
    const active = TurnManager.getCurrentTurnUnit(next);
    if (!active) return { state, events: [], error: 'Không có nhân vật đang hành động.' };

    const perm = MultiplayerController.canSlotCommandUnit(next, active, actingSlotId);
    if (!perm.allowed) return { state, events: [], error: perm.reason };

    if (!ActionPointSystem.canUseBasicAttack(active)) {
      return { state, events: [], error: `${active.name} không thể đánh thường lúc này.` };
    }

    const target = next.units.find((u) => u.id === targetUnitId && u.isAlive && u.team !== active.team);
    if (!target) {
      return { state, events: [], error: 'Cần chọn 1 mục tiêu đối phương hợp lệ.' };
    }

    const res = BasicAttackSystem.execute(next, active, target, this.rng);
    if (!res.ok) return { state, events: [], error: res.error };

    ActionPointSystem.markMainActionUsed(active);
    next.actionMode = 'NONE';
    const events = [...res.events];

    this.pushLog(
      next,
      active.name,
      active.team,
      `${active.basicAttack.label} vào ${target.name} (HP còn ${target.hp}/${target.maxHp}).`
    );

    const winner = BattleResultSystem.checkWinner(next);
    if (winner) {
      next.phase = 'ENDED';
      next.winner = winner;
      events.push({ type: 'BATTLE_ENDED', winner });
      return { state: next, events };
    }

    if (!ActionPointSystem.hasAnyRemainingStep(active)) {
      events.push(...TurnManager.advanceTurn(next, this.rng));
    }

    return { state: next, events };
  }

  public performSkill(
    state: BattleState,
    targetCoord: GridCoord,
    actingSlotId?: PlayerSlotId
  ): CommandResult {
    if (state.phase !== 'BATTLE') {
      return { state, events: [], error: 'Trận đấu chưa bắt đầu.' };
    }
    const next = cloneBattleState(state);
    const active = TurnManager.getCurrentTurnUnit(next);
    if (!active) return { state, events: [], error: 'Không có nhân vật đang hành động.' };

    const perm = MultiplayerController.canSlotCommandUnit(next, active, actingSlotId);
    if (!perm.allowed) return { state, events: [], error: perm.reason };

    if (!ActionPointSystem.canUseSkill(active)) {
      return {
        state,
        events: [],
        error:
          active.cooldownRemaining > 0
            ? `${active.skill.name} đang hồi chiêu (${active.cooldownRemaining} lượt).`
            : `${active.name} không thể sử dụng kỹ năng lúc này.`,
      };
    }

    const res = SkillSystem.execute(next, active, targetCoord, this.rng);
    if (!res.ok) return { state, events: [], error: res.error };

    ActionPointSystem.markMainActionUsed(active);
    next.actionMode = 'NONE';
    const events = [...res.events];

    this.pushLog(
      next,
      active.name,
      active.team,
      `Thi triển ${active.skill.name} tại ${GridMapSystem.formatCoord(targetCoord.row, targetCoord.col)}.`
    );

    const winner = BattleResultSystem.checkWinner(next);
    if (winner) {
      next.phase = 'ENDED';
      next.winner = winner;
      events.push({ type: 'BATTLE_ENDED', winner });
      return { state: next, events };
    }

    if (!ActionPointSystem.hasAnyRemainingStep(active)) {
      events.push(...TurnManager.advanceTurn(next, this.rng));
    }

    return { state: next, events };
  }

  public performActivePassive(
    state: BattleState,
    targetCoord: GridCoord,
    actingSlotId?: PlayerSlotId
  ): CommandResult {
    if (state.phase !== 'BATTLE') {
      return { state, events: [], error: 'Trận đấu chưa bắt đầu.' };
    }
    const next = cloneBattleState(state);
    const active = TurnManager.getCurrentTurnUnit(next);
    if (!active) return { state, events: [], error: 'Không có nhân vật đang hành động.' };

    const perm = MultiplayerController.canSlotCommandUnit(next, active, actingSlotId);
    if (!perm.allowed) return { state, events: [], error: perm.reason };

    if (!ActionPointSystem.canUseActivePassive(active)) {
      return { state, events: [], error: `${active.name} chưa thể kích hoạt nội tại.` };
    }

    const res = PassiveSystem.executeActivePassive(next, active, targetCoord);
    if (!res.ok) return { state, events: [], error: res.error };

    ActionPointSystem.markMainActionUsed(active);
    next.actionMode = 'NONE';
    const events = [...res.events];

    this.pushLog(
      next,
      active.name,
      active.team,
      `Kích hoạt nội tại ${active.passive.name}.`
    );

    if (!ActionPointSystem.hasAnyRemainingStep(active)) {
      events.push(...TurnManager.advanceTurn(next, this.rng));
    }

    return { state: next, events };
  }

  public endUnitTurn(state: BattleState, actingSlotId?: PlayerSlotId): CommandResult {
    if (state.phase !== 'BATTLE') {
      return { state, events: [], error: 'Trận đấu chưa bắt đầu.' };
    }
    const next = cloneBattleState(state);
    const active = TurnManager.getCurrentTurnUnit(next);
    if (!active) return { state, events: [], error: 'Không có nhân vật đang hành động.' };

    const perm = MultiplayerController.canSlotCommandUnit(next, active, actingSlotId);
    if (!perm.allowed) return { state, events: [], error: perm.reason };

    this.pushLog(
      next,
      active.name,
      active.team,
      active.actionPoints.isDisabled ? 'Bỏ qua lượt do đang bị vô hiệu hóa.' : 'Kết thúc lượt hành động.'
    );

    const events = TurnManager.advanceTurn(next, this.rng);
    return { state: next, events };
  }

  public executeAIStep(state: BattleState): CommandResult {
    if (state.phase !== 'BATTLE') {
      return { state, events: [] };
    }
    const active = TurnManager.getCurrentTurnUnit(state);
    if (!active) return { state, events: [] };

    const cmd = AIController.decideNextStep(state, active);
    switch (cmd.type) {
      case 'MOVE':
        return this.moveActiveUnit(state, cmd.to);
      case 'SKILL':
        return this.performSkill(state, cmd.target);
      case 'ACTIVE_PASSIVE':
        return this.performActivePassive(state, cmd.target);
      case 'BASIC_ATTACK':
        return this.performBasicAttack(state, cmd.targetId);
      case 'END_TURN':
      default:
        return this.endUnitTurn(state);
    }
  }
}
