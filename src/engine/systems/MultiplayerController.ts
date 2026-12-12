import { BattleState, PlayerSlotId, UnitInstance } from '../types/battle.types';

export class MultiplayerController {
  public static getSlotForUnit(state: BattleState, unit: UnitInstance) {
    return state.playerSlots.find((s) => s.unitId === unit.id) ?? null;
  }

  public static isUnitAIControlled(state: BattleState, unit: UnitInstance): boolean {
    if (state.mode === '1V1_AI') {
      return unit.team === 'B';
    }
    const slot = this.getSlotForUnit(state, unit);
    return slot?.isAI ?? false;
  }

  public static canSlotCommandUnit(
    state: BattleState,
    unit: UnitInstance,
    actingSlotId?: PlayerSlotId
  ): { allowed: boolean; reason?: string } {
    if (state.mode !== '3V3_MULTIPLAYER') {
      return { allowed: true };
    }
    if (!actingSlotId) {
      return { allowed: true };
    }
    if (unit.controllerSlot !== actingSlotId) {
      return {
        allowed: false,
        reason: `${unit.name} thuộc quyền điều khiển của ${unit.controllerSlot}, không phải ${actingSlotId}.`,
      };
    }
    return { allowed: true };
  }
}
