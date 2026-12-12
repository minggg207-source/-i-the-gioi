import { UnitInstance, UnitTurnStatusFlag } from '../types/battle.types';

export class ActionPointSystem {
  public static resetForNewTurn(unit: UnitInstance, isDisabled: boolean): void {
    unit.actionPoints = {
      hasMoved: false,
      hasUsedMainAction: false,
      isDisabled,
    };
  }

  public static canMove(unit: UnitInstance): boolean {
    if (!unit.isAlive) return false;
    if (unit.actionPoints.isDisabled) return false;
    if (unit.statusEffects.some((s) => s.type === 'ROOT' && s.remainingRounds > 0)) return false;
    return !unit.actionPoints.hasMoved;
  }

  public static canUseBasicAttack(unit: UnitInstance): boolean {
    if (!unit.isAlive) return false;
    if (unit.actionPoints.isDisabled) return false;
    if (unit.statusEffects.some((s) => s.type === 'PARALYZE' && s.remainingRounds > 0)) return false;
    return !unit.actionPoints.hasUsedMainAction;
  }

  public static canUseSkill(unit: UnitInstance): boolean {
    if (!unit.isAlive) return false;
    if (unit.actionPoints.isDisabled) return false;
    if (unit.statusEffects.some((s) => s.type === 'PARALYZE' && s.remainingRounds > 0)) return false;
    if (unit.actionPoints.hasUsedMainAction) return false;
    if (unit.cooldownRemaining > 0) return false;
    if (unit.ammoRemaining !== null && unit.ammoRemaining <= 0) return false;
    return true;
  }

  public static canUseActivePassive(unit: UnitInstance): boolean {
    if (!unit.isAlive) return false;
    if (unit.actionPoints.isDisabled) return false;
    if (unit.passive.type !== 'ACTIVE') return false;
    if (unit.actionPoints.hasUsedMainAction) return false;
    return unit.passiveCooldownRemaining <= 0;
  }

  public static markMoved(unit: UnitInstance): void {
    unit.actionPoints.hasMoved = true;
  }

  public static markMainActionUsed(unit: UnitInstance): void {
    unit.actionPoints.hasUsedMainAction = true;
  }

  public static hasAnyRemainingStep(unit: UnitInstance): boolean {
    if (!unit.isAlive || unit.actionPoints.isDisabled) return false;
    return this.canMove(unit) || this.canUseBasicAttack(unit) || this.canUseSkill(unit) || this.canUseActivePassive(unit);
  }

  public static getStatusFlags(unit: UnitInstance): {
    moveStatus: 'Chưa di chuyển' | 'Đã di chuyển' | 'Đang bị vô hiệu hóa';
    actionStatus: 'Chưa hành động' | 'Đã hành động' | 'Đang bị vô hiệu hóa';
    labels: UnitTurnStatusFlag[];
  } {
    if (unit.actionPoints.isDisabled) {
      return {
        moveStatus: 'Đang bị vô hiệu hóa',
        actionStatus: 'Đang bị vô hiệu hóa',
        labels: ['Đang bị vô hiệu hóa'],
      };
    }

    const moveStatus = unit.actionPoints.hasMoved ? 'Đã di chuyển' : 'Chưa di chuyển';
    const actionStatus = unit.actionPoints.hasUsedMainAction ? 'Đã hành động' : 'Chưa hành động';
    return {
      moveStatus,
      actionStatus,
      labels: [moveStatus, actionStatus],
    };
  }
}
