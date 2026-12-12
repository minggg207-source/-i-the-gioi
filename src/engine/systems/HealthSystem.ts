import { BattleEvent, BattleState, UnitInstance } from '../types/battle.types';
import { StatusEffectSystem } from './StatusEffectSystem';

export class HealthSystem {
  public static applyShield(
    source: UnitInstance | null,
    target: UnitInstance,
    baseAmount: number
  ): BattleEvent[] {
    if (!target.isAlive || baseAmount <= 0) return [];
    let finalAmount = baseAmount;
    if (target.emblemId === 'emblem_thu_tinh') {
      finalAmount += 1;
    }
    target.shield += finalAmount;
    return [
      {
        type: 'SHIELD_APPLIED',
        sourceId: source?.id ?? target.id,
        targetId: target.id,
        amount: finalAmount,
      },
    ];
  }

  public static applyHeal(
    source: UnitInstance | null,
    target: UnitInstance,
    baseAmount: number
  ): BattleEvent[] {
    if (!target.isAlive || baseAmount <= 0) return [];
    let finalHeal = baseAmount;
    if (target.emblemId === 'emblem_doa_hoa') {
      finalHeal += 1;
    }
    if (source && source.defId === 'olivia') {
      finalHeal += 1;
    }

    const prevHp = target.hp;
    target.hp = Math.min(target.maxHp, target.hp + finalHeal);
    const actualHeal = target.hp - prevHp;

    if (source && actualHeal > 0) {
      source.stats.healingDone += actualHeal;
    }
    if (source && source.defId === 'babara' && source.signatureEnabled && actualHeal > 0) {
      source.babaraStoredHeal += actualHeal;
    }

    return actualHeal > 0
      ? [{ type: 'HEAL_APPLIED', sourceId: source?.id ?? target.id, targetId: target.id, amount: actualHeal }]
      : [];
  }

  public static applyDamage(
    state: BattleState,
    attacker: UnitInstance | null,
    target: UnitInstance,
    rawAmount: number,
    options: { trueDamage?: boolean; isSingleTarget?: boolean; rng?: () => number } = {}
  ): { events: BattleEvent[]; finalHpDamage: number; killed: boolean } {
    if (!target.isAlive || rawAmount <= 0) {
      return { events: [], finalHpDamage: 0, killed: false };
    }

    const events: BattleEvent[] = [];
    const rng = options.rng ?? Math.random;
    const isSingleTarget = options.isSingleTarget ?? true;
    const trueDamage = options.trueDamage ?? false;

    // 1. Alice Nội tại: Khế Ước Sinh Mệnh
    if (target.defId === 'alice') {
      if (target.alicePhase === 1 && target.aliceNoSkillTurns > 0) {
        target.stats.damageBlocked += rawAmount;
        events.push({
          type: 'DAMAGE_APPLIED',
          attackerId: attacker?.id ?? 'SYSTEM',
          targetId: target.id,
          amount: 0,
          trueDamage,
          dodged: true,
        });
        return { events, finalHpDamage: 0, killed: false };
      }

      if (target.alicePhase === 3 && isSingleTarget) {
        const puppet = state.summons.find(
          (s) => s.isAlive && s.ownerId === target.id
        );
        if (puppet) {
          puppet.hp = Math.max(0, puppet.hp - rawAmount);
          if (puppet.hp === 0) {
            puppet.isAlive = false;
          }
          target.stats.damageBlocked += rawAmount;
          events.push({
            type: 'DAMAGE_APPLIED',
            attackerId: attacker?.id ?? 'SYSTEM',
            targetId: target.id,
            amount: rawAmount,
            trueDamage,
            redirectedToSummonId: puppet.id,
          });
          return { events, finalHpDamage: 0, killed: false };
        }
      }
    }

    // 2. Caroline Nội tại: Dẻo Dai (25% né tránh)
    if (target.defId === 'caroline') {
      const bonusRate = target.emblemId === 'emblem_khuc_ca' ? 0.1 : 0;
      if (rng() < 0.25 + bonusRate) {
        target.stats.damageBlocked += rawAmount;
        if (target.signatureEnabled) {
          target.nextBasicBonusDamage += 1;
          StatusEffectSystem.applySpeedRankModifier(target, {
            sourceId: target.id,
            label: 'Dẻo Dai Trấn',
            rankDelta: 1,
            remainingRounds: 1,
          });
        }
        events.push({
          type: 'DAMAGE_APPLIED',
          attackerId: attacker?.id ?? 'SYSTEM',
          targetId: target.id,
          amount: 0,
          trueDamage,
          dodged: true,
        });
        return { events, finalHpDamage: 0, killed: false };
      }
    }

    // 3. Tính giảm sát thương
    let remainingDamage = rawAmount;
    if (target.defId === 'alice' && target.alicePhase === 2) {
      const reduced = Math.max(1, Math.floor(remainingDamage / 2));
      target.stats.damageBlocked += remainingDamage - reduced;
      remainingDamage = reduced;
    }

    if (StatusEffectSystem.hasStatus(target, 'DAMAGE_REDUCTION')) {
      const reduced = Math.max(1, remainingDamage - 1);
      target.stats.damageBlocked += remainingDamage - reduced;
      remainingDamage = reduced;
    }

    // 4. Giáp ảo / Lá chắn (Sát thương chuẩn bỏ qua giáp)
    if (!trueDamage && target.shield > 0) {
      const absorbed = Math.min(target.shield, remainingDamage);
      target.shield -= absorbed;
      target.stats.damageBlocked += absorbed;
      remainingDamage -= absorbed;
    }

    // 5. Trừ HP và kiểm tra Phù hiệu Thời Khắc Sao Đổi Ngôi
    if (remainingDamage >= target.hp && target.emblemId === 'emblem_sao_doi_ngoi' && !target.emblemPhoenixUsed) {
      target.emblemPhoenixUsed = true;
      target.hp = 1;
      StatusEffectSystem.applyStatusEffect(target, {
        type: 'ROOT',
        label: 'Sao Đổi Ngôi',
        remainingRounds: 1,
        value: 1,
        sourceId: target.id,
        isPositive: false,
      });
      remainingDamage = Math.max(0, remainingDamage - 1);
    } else {
      target.hp = Math.max(0, target.hp - remainingDamage);
    }

    if (attacker && remainingDamage > 0) {
      attacker.stats.damageDealt += remainingDamage;
    }

    events.push({
      type: 'DAMAGE_APPLIED',
      attackerId: attacker?.id ?? 'SYSTEM',
      targetId: target.id,
      amount: remainingDamage,
      trueDamage,
    });

    let killed = false;
    if (target.hp === 0) {
      target.isAlive = false;
      killed = true;
      if (attacker) {
        attacker.stats.kills += 1;
      }
      events.push({
        type: 'UNIT_ELIMINATED',
        unitId: target.id,
        team: target.team,
      });

      // Angela nội tại ẩn: Phán Quyết Cuối Cùng (đáp trả 2/3 hoặc 100% với Trấn)
      if (target.defId === 'angela' && attacker && attacker.isAlive && remainingDamage > 0) {
        const ratio = target.signatureEnabled ? 1 : 2 / 3;
        const retaliateDmg = Math.max(1, Math.round(remainingDamage * ratio));
        target.stats.passivesTriggered += 1;
        const retRes = this.applyDamage(state, target, attacker, retaliateDmg, {
          trueDamage: false,
          isSingleTarget: true,
          rng,
        });
        events.push(...retRes.events);
      }
    }

    return { events, finalHpDamage: remainingDamage, killed };
  }
}
