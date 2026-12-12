import { UnitInstance } from '../types/battle.types';

export class CooldownManager {
  /**
   * Tick cooldown 1 lần duy nhất khi tới lượt của chính nhân vật đó.
   * Không giảm nhiều lần trong cùng 1 round.
   */
  public static tickOnUnitTurnStart(unit: UnitInstance): void {
    if (unit.cooldownRemaining > 0) {
      unit.cooldownRemaining = Math.max(0, unit.cooldownRemaining - 1);
    }
    if (unit.passiveCooldownRemaining > 0) {
      unit.passiveCooldownRemaining = Math.max(0, unit.passiveCooldownRemaining - 1);
    }
  }

  /**
   * Đặt hồi chiêu sau khi dùng kỹ năng chủ động.
   * Vì tick diễn ra ở đầu lượt tiếp theo của nhân vật:
   * - cooldown = 1 -> lượt sau tick về 0 -> dùng được ngay (1 lượt chờ)
   * - cooldown = 2 -> lượt 2 còn 1, lượt 3 tick về 0 -> dùng lại ở lượt thứ 3 (chờ 2 lượt)
   * - cooldown = 4 (ví dụ Noelle / Lữ Bố) -> chờ đủ 4 lượt
   */
  public static setSkillCooldown(unit: UnitInstance, cooldownTurns: number): void {
    unit.cooldownRemaining = Math.max(0, Math.floor(cooldownTurns));
  }

  public static setPassiveCooldown(unit: UnitInstance, cooldownTurns: number): void {
    unit.passiveCooldownRemaining = Math.max(0, Math.floor(cooldownTurns));
  }

  public static resetSkillCooldown(unit: UnitInstance): void {
    unit.cooldownRemaining = 0;
  }

  public static isSkillReady(unit: UnitInstance): boolean {
    return unit.cooldownRemaining === 0;
  }
}
