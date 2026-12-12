import {
  SpeedRankModifier,
  StatusEffectInstance,
  StatusEffectType,
  UnitInstance,
} from '../types/battle.types';

export const MIN_EFFECTIVE_SPEED = 1;
export const MAX_EFFECTIVE_SPEED = 20;
export const MIN_SPEED_RANK_TOTAL = -3;
export const MAX_SPEED_RANK_TOTAL = 3;
export const SPEED_POINTS_PER_RANK = 2;

export class StatusEffectSystem {
  public static clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Tính lại bậc SPEED tổng hợp và SPEED hiệu dụng:
   * - Cộng dồn mọi hiệu ứng tăng/giảm bậc hiện có, giới hạn trong [-3, +3]
   * - Mỗi 1 bậc = 2 SPEED
   * - SPEED hiệu dụng = clamp(baseSpeed + clampedRank * 2, 1, 20)
   * - Không thay đổi baseSpeed gốc
   */
  public static recalculateEffectiveSpeed(unit: UnitInstance): void {
    const rawRankSum = unit.speedModifiers.reduce((sum, mod) => sum + mod.rankDelta, 0);
    const clampedRank = this.clamp(rawRankSum, MIN_SPEED_RANK_TOTAL, MAX_SPEED_RANK_TOTAL);
    unit.speedRankTotal = clampedRank;
    unit.effectiveSpeed = this.clamp(
      unit.baseSpeed + clampedRank * SPEED_POINTS_PER_RANK,
      MIN_EFFECTIVE_SPEED,
      MAX_EFFECTIVE_SPEED
    );
  }

  /**
   * Thêm hoặc làm mới một hiệu ứng bậc SPEED với thời hạn riêng.
   * Lưu ý: Không tự đảo thứ tự hành động trong round hiện tại; Queue đã khóa đầu round.
   */
  public static applySpeedRankModifier(
    unit: UnitInstance,
    modifier: Omit<SpeedRankModifier, 'id'> & { id?: string }
  ): SpeedRankModifier {
    const id = modifier.id ?? `spd_${modifier.sourceId}_${modifier.label}_${unit.speedModifiers.length + 1}`;
    const existing = unit.speedModifiers.find(
      (m) => m.label === modifier.label && m.sourceId === modifier.sourceId
    );
    if (existing) {
      existing.rankDelta = this.clamp(modifier.rankDelta, MIN_SPEED_RANK_TOTAL, MAX_SPEED_RANK_TOTAL);
      existing.remainingRounds = Math.max(existing.remainingRounds, modifier.remainingRounds);
      this.recalculateEffectiveSpeed(unit);
      return existing;
    }

    const entry: SpeedRankModifier = {
      id,
      sourceId: modifier.sourceId,
      label: modifier.label,
      rankDelta: this.clamp(modifier.rankDelta, MIN_SPEED_RANK_TOTAL, MAX_SPEED_RANK_TOTAL),
      remainingRounds: Math.max(1, modifier.remainingRounds),
    };
    unit.speedModifiers.push(entry);
    this.recalculateEffectiveSpeed(unit);
    return entry;
  }

  public static removeSpeedModifiersByLabel(unit: UnitInstance, label: string): void {
    unit.speedModifiers = unit.speedModifiers.filter((m) => m.label !== label);
    this.recalculateEffectiveSpeed(unit);
  }

  public static isImmuneToCC(unit: UnitInstance): boolean {
    if (unit.signatureEnabled && unit.defId === 'butterfly') return true;
    if (unit.defId === 'alice' && unit.alicePhase === 1 && unit.aliceNoSkillTurns > 0) return true;
    return unit.statusEffects.some((s) => s.type === 'IMMUNE_CC' && s.remainingRounds > 0);
  }

  public static applyStatusEffect(
    unit: UnitInstance,
    effect: Omit<StatusEffectInstance, 'id'> & { id?: string }
  ): { applied: boolean; blockedByImmunity: boolean; blockedByEmblem: boolean } {
    const isCrowdControl =
      effect.type === 'STUN' ||
      effect.type === 'PARALYZE' ||
      effect.type === 'ROOT' ||
      effect.type === 'SLOW';

    if (isCrowdControl && this.isImmuneToCC(unit)) {
      return { applied: false, blockedByImmunity: true, blockedByEmblem: false };
    }

    if (isCrowdControl && unit.emblemId === 'emblem_ngoc_bang' && !unit.emblemIceShieldUsed) {
      unit.emblemIceShieldUsed = true;
      unit.shield += unit.emblemId === 'emblem_ngoc_bang' ? 1 : 0;
      return { applied: false, blockedByImmunity: false, blockedByEmblem: true };
    }

    if (isCrowdControl && unit.emblemId === 'emblem_nhat_ky') {
      unit.emblemSpellStacks += 1;
    }

    if (effect.type === 'SLOW') {
      const rankLoss = effect.value > 0 ? -Math.abs(effect.value) : -1;
      this.applySpeedRankModifier(unit, {
        id: `slow_${effect.sourceId}_${Date.now()}`,
        sourceId: effect.sourceId,
        label: effect.label || 'Làm chậm',
        rankDelta: rankLoss,
        remainingRounds: effect.remainingRounds,
      });
    } else if (effect.type === 'HASTE') {
      const rankGain = effect.value > 0 ? Math.abs(effect.value) : 1;
      this.applySpeedRankModifier(unit, {
        id: `haste_${effect.sourceId}_${Date.now()}`,
        sourceId: effect.sourceId,
        label: effect.label || 'Tăng tốc',
        rankDelta: rankGain,
        remainingRounds: effect.remainingRounds,
      });
    }

    const existing = unit.statusEffects.find((s) => s.type === effect.type && s.label === effect.label);
    if (existing) {
      existing.remainingRounds = Math.max(existing.remainingRounds, effect.remainingRounds);
      existing.value = Math.max(existing.value, effect.value);
    } else {
      unit.statusEffects.push({
        id: effect.id ?? `st_${effect.type}_${unit.statusEffects.length + 1}`,
        type: effect.type,
        label: effect.label,
        remainingRounds: Math.max(1, effect.remainingRounds),
        value: effect.value,
        sourceId: effect.sourceId,
        isPositive: effect.isPositive,
      });
    }

    return { applied: true, blockedByImmunity: false, blockedByEmblem: false };
  }

  public static isUnitDisabled(unit: UnitInstance): boolean {
    if (!unit.isAlive) return true;
    return unit.statusEffects.some((s) => s.type === 'STUN' && s.remainingRounds > 0);
  }

  public static hasStatus(unit: UnitInstance, type: StatusEffectType): boolean {
    return unit.statusEffects.some((s) => s.type === type && s.remainingRounds > 0);
  }

  public static tickEndOfRound(units: UnitInstance[]): void {
    for (const unit of units) {
      if (!unit.isAlive) continue;

      unit.statusEffects = unit.statusEffects
        .map((s) => ({ ...s, remainingRounds: s.remainingRounds - 1 }))
        .filter((s) => s.remainingRounds > 0);

      unit.speedModifiers = unit.speedModifiers
        .map((m) => ({ ...m, remainingRounds: m.remainingRounds - 1 }))
        .filter((m) => m.remainingRounds > 0);

      this.recalculateEffectiveSpeed(unit);
    }
  }
}
