import {
  BattleEvent,
  BattleState,
  GridCoord,
  UnitInstance,
} from '../types/battle.types';
import { CooldownManager } from './CooldownManager';
import { GridMapSystem } from './GridMapSystem';
import { HealthSystem } from './HealthSystem';
import { StatusEffectSystem } from './StatusEffectSystem';

export class PassiveSystem {
  public static getLowHpDamageBonus(unit: UnitInstance): number {
    if (unit.defId !== 'akachi' && unit.defId !== 'sakura') return 0;
    const ratio = unit.hp / unit.maxHp;
    let bonus = 0;
    if (ratio <= 0.35) bonus = 2;
    else if (ratio <= 0.67) bonus = 1;

    if (unit.signatureEnabled && ratio < 0.5) {
      bonus += 1;
    }
    return bonus;
  }

  public static getEmblemAttackBonus(
    state: BattleState,
    attacker: UnitInstance,
    rng: () => number
  ): number {
    let bonus = 0;
    if (attacker.emblemId === 'emblem_mau_lanh') {
      bonus += 1;
    }
    if (attacker.emblemId === 'emblem_an_toan') {
      const teamUnits = state.units.filter((u) => u.team === attacker.team);
      const allAlive = teamUnits.length === 3 && teamUnits.every((u) => u.isAlive);
      const hasNearbyAlly = teamUnits.some(
        (u) =>
          u.id !== attacker.id &&
          u.isAlive &&
          GridMapSystem.manhattanDistance(
            { row: attacker.row, col: attacker.col },
            { row: u.row, col: u.col }
          ) <= 2
      );
      if (allAlive && hasNearbyAlly && rng() < 0.5) {
        bonus += 1;
      }
    }
    return bonus;
  }

  public static onRoundStart(state: BattleState): BattleEvent[] {
    const events: BattleEvent[] = [];

    for (const unit of state.units) {
      if (!unit.isAlive) continue;

      // Windy: Gió Thuận Hòa (+1 bậc SPEED cho đồng đội trong 2 ô)
      if (unit.defId === 'windy') {
        const allies = state.units.filter(
          (u) =>
            u.isAlive &&
            u.team === unit.team &&
            u.id !== unit.id &&
            GridMapSystem.manhattanDistance(
              { row: unit.row, col: unit.col },
              { row: u.row, col: u.col }
            ) <= 2
        );
        if (allies.length > 0) {
          unit.stats.passivesTriggered += 1;
          events.push({
            type: 'PASSIVE_TRIGGERED',
            unitId: unit.id,
            passiveName: unit.passive.name,
            isActive: false,
          });
        }
        for (const ally of allies) {
          StatusEffectSystem.applySpeedRankModifier(ally, {
            sourceId: unit.id,
            label: 'Gió Thuận Hòa',
            rankDelta: 1,
            remainingRounds: 1,
          });
          events.push({
            type: 'SPEED_MODIFIED',
            targetId: ally.id,
            rankDelta: 1,
            effectiveSpeed: ally.effectiveSpeed,
            label: 'Gió Thuận Hòa',
          });
          if (unit.signatureEnabled && state.initiative.roundNumber === 1) {
            events.push(...HealthSystem.applyShield(unit, ally, 1));
          }
        }
      }

      // Captain: Đồng Hành
      if (unit.defId === 'captain') {
        const nearbyAllies = state.units.filter(
          (u) =>
            u.isAlive &&
            u.team === unit.team &&
            u.id !== unit.id &&
            GridMapSystem.manhattanDistance(
              { row: unit.row, col: unit.col },
              { row: u.row, col: u.col }
            ) <= 2
        ).length;
        const deadAllies = state.units.filter((u) => !u.isAlive && u.team === unit.team).length;

        StatusEffectSystem.removeSpeedModifiersByLabel(unit, 'Đồng Hành (Chậm)');
        StatusEffectSystem.removeSpeedModifiersByLabel(unit, 'Đồng Hành (Độc chiến)');

        if (nearbyAllies > 0) {
          const shieldAmt = unit.signatureEnabled ? 4 : 2;
          events.push(...HealthSystem.applyShield(unit, unit, shieldAmt));
          StatusEffectSystem.applySpeedRankModifier(unit, {
            sourceId: unit.id,
            label: 'Đồng Hành (Chậm)',
            rankDelta: -1,
            remainingRounds: 1,
          });
          unit.stats.passivesTriggered += 1;
        } else if (deadAllies > 0) {
          StatusEffectSystem.applySpeedRankModifier(unit, {
            sourceId: unit.id,
            label: 'Đồng Hành (Độc chiến)',
            rankDelta: Math.min(3, deadAllies),
            remainingRounds: 1,
          });
          unit.stats.passivesTriggered += 1;
        }
      }
    }

    return events;
  }

  public static onUnitTurnStart(state: BattleState, unit: UnitInstance): BattleEvent[] {
    const events: BattleEvent[] = [];

    if (unit.defId === 'alice' && unit.alicePhase === 1 && unit.aliceNoSkillTurns > 0) {
      unit.aliceNoSkillTurns = Math.max(0, unit.aliceNoSkillTurns - 1);
      if (unit.aliceNoSkillTurns === 0) {
        unit.alicePhase = 2;
      }
    }

    // Olivia: Y Đức / Cấp Cứu đầu lượt hồi máu cho đồng đội gần bị thương
    if (unit.defId === 'olivia') {
      const injuredAllies = state.units
        .filter(
          (u) =>
            u.isAlive &&
            u.team === unit.team &&
            u.hp < u.maxHp &&
            GridMapSystem.manhattanDistance(
              { row: unit.row, col: unit.col },
              { row: u.row, col: u.col }
            ) <= 2
        )
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);

      if (injuredAllies.length > 0) {
        const target = injuredAllies[0];
        let baseHeal = target.hp < target.maxHp * 0.5 ? 2 : 1;
        if (unit.signatureEnabled) baseHeal += 1;
        unit.stats.passivesTriggered += 1;
        events.push({
          type: 'PASSIVE_TRIGGERED',
          unitId: unit.id,
          passiveName: unit.passive.name,
          isActive: false,
        });
        events.push(...HealthSystem.applyHeal(unit, target, baseHeal));
      }
    }

    return events;
  }

  public static handleAlanDragonMark(
    state: BattleState,
    alan: UnitInstance,
    impactCoord: GridCoord,
    rng: () => number
  ): BattleEvent[] {
    if (alan.defId !== 'alan') return [];
    const events: BattleEvent[] = [];
    alan.passiveStacks += 1;
    const threshold = alan.signatureEnabled ? 2 : 3;

    if (alan.passiveStacks >= threshold) {
      alan.passiveStacks = 0;
      alan.passiveTriggerCount += 1;
      alan.stats.passivesTriggered += 1;
      events.push({
        type: 'PASSIVE_TRIGGERED',
        unitId: alan.id,
        passiveName: alan.passive.name,
        isActive: false,
      });

      const area = GridMapSystem.getCrossArea(state.map, impactCoord);
      for (const cell of area) {
        const enemy = GridMapSystem.getAliveUnitAt(state.units, cell.row, cell.col);
        if (enemy && enemy.team !== alan.team) {
          const dmgRes = HealthSystem.applyDamage(state, alan, enemy, 2, {
            isSingleTarget: false,
            rng,
          });
          events.push(...dmgRes.events);
          if (enemy.isAlive) {
            const st = StatusEffectSystem.applyStatusEffect(enemy, {
              type: 'STUN',
              label: 'Long Ấn Choáng',
              remainingRounds: 1,
              value: 1,
              sourceId: alan.id,
              isPositive: false,
            });
            if (st.applied) {
              events.push({
                type: 'STATUS_APPLIED',
                targetId: enemy.id,
                status: 'STUN',
                label: 'Choáng',
              });
            }
          }
        }
      }

      StatusEffectSystem.applyStatusEffect(alan, {
        type: 'IMMUNE_CC',
        label: 'Long Hồn Hộ Thể',
        remainingRounds: 1,
        value: 1,
        sourceId: alan.id,
        isPositive: true,
      });
      events.push(...HealthSystem.applyHeal(alan, alan, 2));
    }

    return events;
  }

  public static onEnemyKilled(
    attacker: UnitInstance
  ): BattleEvent[] {
    const events: BattleEvent[] = [];

    if (attacker.defId === 'butterfly') {
      CooldownManager.resetSkillCooldown(attacker);
      attacker.stats.passivesTriggered += 1;
      StatusEffectSystem.applySpeedRankModifier(attacker, {
        sourceId: attacker.id,
        label: 'Ám Sát Liên Hoàn',
        rankDelta: 1,
        remainingRounds: 1,
      });
      events.push({
        type: 'PASSIVE_TRIGGERED',
        unitId: attacker.id,
        passiveName: attacker.passive.name,
        isActive: false,
      });
      events.push({
        type: 'SPEED_MODIFIED',
        targetId: attacker.id,
        rankDelta: 1,
        effectiveSpeed: attacker.effectiveSpeed,
        label: 'Ám Sát Liên Hoàn',
      });
    }

    if (attacker.defId === 'violet') {
      attacker.stats.passivesTriggered += 1;
      const duration = attacker.signatureEnabled ? 3 : 2;
      StatusEffectSystem.applyStatusEffect(attacker, {
        type: 'LIFESTEAL',
        label: 'Truy Kích Hút Máu',
        remainingRounds: duration,
        value: attacker.signatureEnabled ? 2 : 1,
        sourceId: attacker.id,
        isPositive: true,
      });
      StatusEffectSystem.applySpeedRankModifier(attacker, {
        sourceId: attacker.id,
        label: 'Truy Kích',
        rankDelta: 1,
        remainingRounds: 1,
      });
      events.push({
        type: 'PASSIVE_TRIGGERED',
        unitId: attacker.id,
        passiveName: attacker.passive.name,
        isActive: false,
      });
    }

    if (attacker.defId === 'koichi' && attacker.ammoRemaining !== null) {
      attacker.ammoRemaining = Math.min(3, attacker.ammoRemaining + 1);
    }

    return events;
  }

  public static executeActivePassive(
    state: BattleState,
    unit: UnitInstance,
    targetCoord: GridCoord
  ): { ok: boolean; events: BattleEvent[]; error?: string } {
    if (unit.passive.type !== 'ACTIVE') {
      return { ok: false, events: [], error: `${unit.name} sử dụng nội tại tự động, không kích hoạt thủ công.` };
    }

    const events: BattleEvent[] = [];

    // Ayumi: Chơi Đùa (Hoán đổi vị trí với đồng đội và hồi +2 HP)
    if (unit.defId === 'ayumi') {
      const ally = GridMapSystem.getAliveUnitAt(state.units, targetCoord.row, targetCoord.col);
      if (!ally || ally.team !== unit.team || ally.id === unit.id) {
        return { ok: false, events: [], error: 'Cần chọn 1 đồng đội hợp lệ trong tầm 3 ô để hoán đổi.' };
      }
      const dist = GridMapSystem.manhattanDistance(
        { row: unit.row, col: unit.col },
        { row: ally.row, col: ally.col }
      );
      if (dist > unit.passive.range) {
        return { ok: false, events: [], error: 'Đồng đội nằm ngoài tầm Chơi Đùa (3 ô).' };
      }

      const oldAyumi = { row: unit.row, col: unit.col };
      const oldAlly = { row: ally.row, col: ally.col };
      unit.row = oldAlly.row;
      unit.col = oldAlly.col;
      ally.row = oldAyumi.row;
      ally.col = oldAyumi.col;

      unit.stats.passivesTriggered += 1;
      CooldownManager.setPassiveCooldown(unit, unit.passive.cooldown);
      events.push({
        type: 'PASSIVE_TRIGGERED',
        unitId: unit.id,
        passiveName: unit.passive.name,
        isActive: true,
      });
      events.push(...HealthSystem.applyHeal(unit, ally, 2));
      if (unit.signatureEnabled) {
        events.push(...HealthSystem.applyShield(unit, unit, 2));
      }
      return { ok: true, events };
    }

    // Omega: Biến Đổi (Chuyển đổi Hủy Diệt <-> Phòng Thủ)
    if (unit.defId === 'omega') {
      unit.omegaMode = unit.omegaMode === 'DESTROY' ? 'DEFENSE' : 'DESTROY';
      unit.stats.passivesTriggered += 1;
      CooldownManager.setPassiveCooldown(unit, unit.passive.cooldown);
      events.push({
        type: 'PASSIVE_TRIGGERED',
        unitId: unit.id,
        passiveName: unit.passive.name,
        isActive: true,
      });

      if (unit.omegaMode === 'DESTROY') {
        StatusEffectSystem.applySpeedRankModifier(unit, {
          sourceId: unit.id,
          label: 'Chế độ Hủy Diệt',
          rankDelta: 1,
          remainingRounds: 2,
        });
      } else {
        StatusEffectSystem.removeSpeedModifiersByLabel(unit, 'Chế độ Hủy Diệt');
        events.push(...HealthSystem.applyShield(unit, unit, 2));
      }

      if (unit.signatureEnabled) {
        events.push(...HealthSystem.applyHeal(unit, unit, 1));
      }
      return { ok: true, events };
    }

    // Koichi: Cảnh Giác (Đặt bom bẫy)
    if (unit.defId === 'koichi') {
      const dist = GridMapSystem.manhattanDistance(
        { row: unit.row, col: unit.col },
        targetCoord
      );
      if (dist === 0 || dist > unit.passive.range) {
        return { ok: false, events: [], error: 'Vị trí đặt bom bẫy ngoài tầm 2 ô.' };
      }
      if (GridMapSystem.isTileBlocked(state.map, state.units, state.summons, targetCoord.row, targetCoord.col)) {
        return { ok: false, events: [], error: 'Chỉ có thể đặt bom bẫy vào ô trống.' };
      }
      const maxTraps = unit.signatureEnabled ? 2 : 1;
      const existingTraps = state.tileEffects.filter(
        (e) => e.ownerId === unit.id && e.kind === 'TRAP'
      );
      if (existingTraps.length >= maxTraps) {
        const oldest = existingTraps[0];
        state.tileEffects = state.tileEffects.filter((e) => e.id !== oldest.id);
      }

      state.tileEffects.push({
        id: `trap_${unit.id}_${Date.now()}_${state.tileEffects.length}`,
        kind: 'TRAP',
        ownerId: unit.id,
        team: unit.team,
        row: targetCoord.row,
        col: targetCoord.col,
        damage: 2,
        remainingRounds: 4,
        applySlow: unit.signatureEnabled,
      });
      unit.stats.passivesTriggered += 1;
      CooldownManager.setPassiveCooldown(unit, unit.passive.cooldown);
      events.push({
        type: 'PASSIVE_TRIGGERED',
        unitId: unit.id,
        passiveName: unit.passive.name,
        isActive: true,
      });
      return { ok: true, events };
    }

    // Upmax: Thiên Tài (Nhảy giữa 2 robot tới ô trống trong tầm 2 ô)
    if (unit.defId === 'upmax') {
      const dist = GridMapSystem.manhattanDistance(
        { row: unit.row, col: unit.col },
        targetCoord
      );
      if (dist === 0 || dist > unit.passive.range) {
        return { ok: false, events: [], error: 'Ô nhảy robot phải nằm trong tầm 2 ô.' };
      }
      if (GridMapSystem.isTileBlocked(state.map, state.units, state.summons, targetCoord.row, targetCoord.col)) {
        return { ok: false, events: [], error: 'Ô đích bị chặn hoặc đang có nhân vật.' };
      }
      const from = { row: unit.row, col: unit.col };
      unit.row = targetCoord.row;
      unit.col = targetCoord.col;
      unit.stats.passivesTriggered += 1;
      CooldownManager.setPassiveCooldown(unit, unit.passive.cooldown);
      events.push({
        type: 'UNIT_MOVED',
        unitId: unit.id,
        team: unit.team,
        path: [targetCoord],
        from,
        to: targetCoord,
      });
      events.push({
        type: 'PASSIVE_TRIGGERED',
        unitId: unit.id,
        passiveName: unit.passive.name,
        isActive: true,
      });
      StatusEffectSystem.applySpeedRankModifier(unit, {
        sourceId: unit.id,
        label: 'Robot Biến Hình',
        rankDelta: 1,
        remainingRounds: 1,
      });
      events.push(...HealthSystem.applyShield(unit, unit, 1));
      if (unit.signatureEnabled) {
        events.push(...HealthSystem.applyHeal(unit, unit, 1));
      }
      return { ok: true, events };
    }

    return { ok: false, events: [], error: 'Nội tại chủ động chưa được hỗ trợ.' };
  }
}
