import {
  BattleEvent,
  BattleState,
  UnitInstance,
} from '../types/battle.types';
import { ActionPointSystem } from './ActionPointSystem';
import { BattleResultSystem } from './BattleResultSystem';
import { CooldownManager } from './CooldownManager';
import { GridMapSystem } from './GridMapSystem';
import { HealthSystem } from './HealthSystem';
import { PassiveSystem } from './PassiveSystem';
import { StatusEffectSystem } from './StatusEffectSystem';

export class TurnManager {
  /**
   * Tạo hàng đợi Initiative đầu mỗi round:
   * - Lấy tất cả nhân vật còn sống
   * - Sắp xếp theo effectiveSpeed giảm dần
   * - Bằng SPEED -> xáo trộn ngẫu nhiên trong nhóm đồng SPEED (không đảo thứ tự khi round đang chạy)
   */
  public static buildRoundInitiativeQueue(
    units: UnitInstance[],
    rng: () => number = Math.random
  ): string[] {
    const alive = units.filter((u) => u.isAlive);
    for (const u of alive) {
      StatusEffectSystem.recalculateEffectiveSpeed(u);
    }

    // Nhóm theo effectiveSpeed để random công bằng các đơn vị đồng SPEED
    const bySpeed = new Map<number, UnitInstance[]>();
    for (const u of alive) {
      const group = bySpeed.get(u.effectiveSpeed) ?? [];
      group.push(u);
      bySpeed.set(u.effectiveSpeed, group);
    }

    const sortedSpeeds = Array.from(bySpeed.keys()).sort((a, b) => b - a);
    const queue: string[] = [];

    for (const spd of sortedSpeeds) {
      const group = [...(bySpeed.get(spd) ?? [])];
      // Fisher-Yates shuffle
      for (let i = group.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = group[i];
        group[i] = group[j];
        group[j] = tmp;
      }
      for (const u of group) {
        queue.push(u.id);
      }
    }

    return queue;
  }

  public static getCurrentTurnUnit(state: BattleState): UnitInstance | null {
    if (state.phase !== 'BATTLE') return null;
    const id = state.initiative.queue[state.initiative.currentIndex];
    if (!id) return null;
    return state.units.find((u) => u.id === id) ?? null;
  }

  public static prepareCurrentUnitTurn(state: BattleState): BattleEvent[] {
    const unit = this.getCurrentTurnUnit(state);
    if (!unit || !unit.isAlive) return [];

    const events: BattleEvent[] = [];
    const isDisabled = StatusEffectSystem.isUnitDisabled(unit);

    // Giảm hồi chiêu 1 lần duy nhất tại đầu lượt của chính nhân vật
    CooldownManager.tickOnUnitTurnStart(unit);
    ActionPointSystem.resetForNewTurn(unit, isDisabled);

    state.selectedUnitId = unit.id;
    state.actionMode = 'NONE';
    state.turnOrderCounter += 1;

    events.push({
      type: 'UNIT_TURN_STARTED',
      unitId: unit.id,
      roundNumber: state.initiative.roundNumber,
      isDisabled,
    });

    if (!isDisabled) {
      events.push(...PassiveSystem.onUnitTurnStart(state, unit));
    }

    return events;
  }

  public static startNewRound(
    state: BattleState,
    rng: () => number = Math.random
  ): BattleEvent[] {
    const events: BattleEvent[] = [];
    state.initiative.roundNumber += 1;

    events.push(...PassiveSystem.onRoundStart(state));

    const queue = this.buildRoundInitiativeQueue(state.units, rng);
    state.initiative.queue = queue;
    state.initiative.currentIndex = 0;

    events.push({
      type: 'ROUND_STARTED',
      roundNumber: state.initiative.roundNumber,
      queue: [...queue],
    });

    events.push(...this.prepareCurrentUnitTurn(state));
    return events;
  }

  public static resolveEndOfRoundEffects(
    state: BattleState,
    rng: () => number = Math.random
  ): BattleEvent[] {
    const events: BattleEvent[] = [];

    // 1. Mưa sao băng của Musa tồn tại sang cuối vòng
    const starfalls = state.tileEffects.filter((e) => e.kind === 'STARFALL');
    for (const star of starfalls) {
      const enemy = GridMapSystem.getAliveUnitAt(state.units, star.row, star.col);
      if (enemy && enemy.team !== star.team) {
        const owner = state.units.find((u) => u.id === star.ownerId) ?? null;
        const dmgRes = HealthSystem.applyDamage(state, owner, enemy, star.damage, {
          isSingleTarget: false,
          rng,
        });
        events.push(...dmgRes.events);
      }
    }
    state.tileEffects = state.tileEffects
      .map((e) =>
        e.kind === 'LIGHT_PATH' ? e : { ...e, remainingRounds: e.remainingRounds - 1 }
      )
      .filter((e) => e.remainingRounds > 0);

    // 2. Hình nhân Alice tự tấn công kẻ địch gần nhất (1 ST)
    for (const puppet of state.summons) {
      if (!puppet.isAlive) continue;
      const owner = state.units.find((u) => u.id === puppet.ownerId) ?? null;
      const nearbyEnemy = state.units
        .filter((u) => u.isAlive && u.team !== puppet.team)
        .sort(
          (a, b) =>
            GridMapSystem.manhattanDistance({ row: puppet.row, col: puppet.col }, { row: a.row, col: a.col }) -
            GridMapSystem.manhattanDistance({ row: puppet.row, col: puppet.col }, { row: b.row, col: b.col })
        )[0];

      if (
        nearbyEnemy &&
        GridMapSystem.manhattanDistance({ row: puppet.row, col: puppet.col }, { row: nearbyEnemy.row, col: nearbyEnemy.col }) <= 2
      ) {
        const dmgRes = HealthSystem.applyDamage(state, owner, nearbyEnemy, 1, {
          isSingleTarget: true,
          rng,
        });
        events.push(...dmgRes.events);
      }
    }

    // 3. Babara Trấn Thiên Âm Nhã Tập (nốt nhạc lơ lửng phát nổ sau 3 lượt)
    for (const unit of state.units) {
      if (!unit.isAlive || unit.defId !== 'babara' || !unit.signatureEnabled) continue;
      if (unit.babaraStoredHeal > 0) {
        unit.babaraNoteTimer += 1;
        if (unit.babaraNoteTimer >= 3) {
          const dmg = Math.min(4, unit.babaraStoredHeal);
          unit.babaraStoredHeal = 0;
          unit.babaraNoteTimer = 0;
          const target = state.units
            .filter((u) => u.isAlive && u.team !== unit.team)
            .sort(
              (a, b) =>
                GridMapSystem.manhattanDistance({ row: unit.row, col: unit.col }, { row: a.row, col: a.col }) -
                GridMapSystem.manhattanDistance({ row: unit.row, col: unit.col }, { row: b.row, col: b.col })
            )[0];
          if (target) {
            const dmgRes = HealthSystem.applyDamage(state, unit, target, dmg, {
              isSingleTarget: true,
              rng,
            });
            events.push(...dmgRes.events);
          }
        }
      }
    }

    // 4. Giảm thời hạn hiệu ứng trạng thái và bậc SPEED cuối round
    StatusEffectSystem.tickEndOfRound(state.units);

    return events;
  }

  public static advanceTurn(
    state: BattleState,
    rng: () => number = Math.random
  ): BattleEvent[] {
    const events: BattleEvent[] = [];
    const current = this.getCurrentTurnUnit(state);
    if (current) {
      events.push({
        type: 'UNIT_TURN_ENDED',
        unitId: current.id,
        roundNumber: state.initiative.roundNumber,
      });
    }

    const immediateWinner = BattleResultSystem.checkWinner(state);
    if (immediateWinner) {
      state.phase = 'ENDED';
      state.winner = immediateWinner;
      state.actionMode = 'NONE';
      events.push({ type: 'BATTLE_ENDED', winner: immediateWinner });
      return events;
    }

    // Tìm nhân vật còn sống tiếp theo trong hàng đợi đã khóa của round hiện tại
    let nextIndex = state.initiative.currentIndex + 1;
    while (nextIndex < state.initiative.queue.length) {
      const nextId = state.initiative.queue[nextIndex];
      const nextUnit = state.units.find((u) => u.id === nextId);
      if (nextUnit && nextUnit.isAlive) {
        state.initiative.currentIndex = nextIndex;
        events.push(...this.prepareCurrentUnitTurn(state));
        return events;
      }
      nextIndex += 1;
    }

    // Đã hết tất cả nhân vật trong round -> kết thúc round & sang round mới
    events.push(...this.resolveEndOfRoundEffects(state, rng));

    const postRoundWinner = BattleResultSystem.checkWinner(state);
    if (postRoundWinner) {
      state.phase = 'ENDED';
      state.winner = postRoundWinner;
      state.actionMode = 'NONE';
      events.push({ type: 'BATTLE_ENDED', winner: postRoundWinner });
      return events;
    }

    events.push(...this.startNewRound(state, rng));
    return events;
  }
}
