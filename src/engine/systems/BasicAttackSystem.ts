import {
  BattleEvent,
  BattleState,
  UnitInstance,
} from '../types/battle.types';
import { GridMapSystem } from './GridMapSystem';
import { HealthSystem } from './HealthSystem';
import { PassiveSystem } from './PassiveSystem';
import { StatusEffectSystem } from './StatusEffectSystem';

export class BasicAttackSystem {
  public static execute(
    state: BattleState,
    attacker: UnitInstance,
    target: UnitInstance,
    rng: () => number = Math.random
  ): { ok: boolean; events: BattleEvent[]; error?: string } {
    const range =
      attacker.defId === 'omega' && attacker.omegaMode === 'DEFENSE'
        ? 3
        : attacker.basicAttack.range;

    const dist = GridMapSystem.manhattanDistance(
      { row: attacker.row, col: attacker.col },
      { row: target.row, col: target.col }
    );

    if (dist > range) {
      return {
        ok: false,
        events: [],
        error: `${target.name} nằm ngoài tầm đánh thường (${range} ô).`,
      };
    }

    const events: BattleEvent[] = [];
    let damage =
      attacker.basicAttack.damage +
      PassiveSystem.getLowHpDamageBonus(attacker) +
      PassiveSystem.getEmblemAttackBonus(state, attacker, rng) +
      attacker.nextBasicBonusDamage;

    attacker.nextBasicBonusDamage = 0;

    const dmgRes = HealthSystem.applyDamage(state, attacker, target, damage, {
      trueDamage: false,
      isSingleTarget: true,
      rng,
    });
    attacker.stats.basicAttacksUsed += 1;

    events.push({
      type: 'BASIC_ATTACK_USED',
      attackerId: attacker.id,
      targetId: target.id,
      damage: dmgRes.finalHpDamage,
    });
    events.push(...dmgRes.events);

    // Hút máu nếu có LIFESTEAL
    const lifestealEffect = attacker.statusEffects.find(
      (s) => s.type === 'LIFESTEAL' && s.remainingRounds > 0
    );
    if (lifestealEffect && dmgRes.finalHpDamage > 0) {
      events.push(...HealthSystem.applyHeal(attacker, attacker, lifestealEffect.value));
    }

    // Alan tích Long Ấn qua đòn đánh thường
    if (attacker.defId === 'alan') {
      events.push(
        ...PassiveSystem.handleAlanDragonMark(
          state,
          attacker,
          { row: target.row, col: target.col },
          rng
        )
      );
    }

    if (dmgRes.killed) {
      events.push(...PassiveSystem.onEnemyKilled(attacker));
    }

    return { ok: true, events };
  }
}
