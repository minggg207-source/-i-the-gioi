import {
  BattleEvent,
  BattleState,
  GridCoord,
  StatusEffectType,
  UnitInstance,
} from '../types/battle.types';
import { CooldownManager } from './CooldownManager';
import { GridMapSystem } from './GridMapSystem';
import { HealthSystem } from './HealthSystem';
import { MovementSystem } from './MovementSystem';
import { PassiveSystem } from './PassiveSystem';
import { StatusEffectSystem } from './StatusEffectSystem';

export class SkillSystem {
  public static execute(
    state: BattleState,
    caster: UnitInstance,
    targetCoord: GridCoord,
    rng: () => number = Math.random
  ): { ok: boolean; events: BattleEvent[]; error?: string } {
    const events: BattleEvent[] = [];
    const range =
      caster.defId === 'omega'
        ? caster.omegaMode === 'DEFENSE'
          ? 3
          : 1
        : caster.skill.range;

    const dist = GridMapSystem.manhattanDistance(
      { row: caster.row, col: caster.col },
      targetCoord
    );
    if (dist > range) {
      return { ok: false, events: [], error: `Mục tiêu nằm ngoài tầm kỹ năng (${range} ô).` };
    }

    const targetUnit = GridMapSystem.getAliveUnitAt(state.units, targetCoord.row, targetCoord.col);

    // 1. Kiểm tra tính hợp lệ của mục tiêu theo targetType
    if (caster.skill.targetType === 'ALLY_OR_SELF') {
      if (!targetUnit || targetUnit.team !== caster.team) {
        return { ok: false, events: [], error: 'Kỹ năng này cần chọn bản thân hoặc đồng đội.' };
      }
    } else if (caster.skill.targetType === 'ENEMY') {
      if (!targetUnit || targetUnit.team === caster.team) {
        return { ok: false, events: [], error: 'Kỹ năng này cần chọn 1 kẻ địch trong tầm.' };
      }
    } else if (caster.skill.targetType === 'ENEMY_OR_TILE') {
      if (GridMapSystem.isObstacle(state.map, targetCoord.row, targetCoord.col)) {
        return { ok: false, events: [], error: 'Không thể chọn ô chướng ngại vật.' };
      }
    }

    // Alice chuyển từ Giai đoạn 1 sang Giai đoạn 2 ngay khi dùng kỹ năng lần đầu
    if (caster.defId === 'alice' && caster.alicePhase === 1) {
      caster.alicePhase = 2;
      caster.aliceNoSkillTurns = 0;
    }

    caster.skillUsesCount += 1;
    caster.stats.skillsUsed += 1;
    const affectedUnitIds: string[] = [];

    // Helper: áp sát trước khi ra đòn nếu dashToTarget
    const tryDashAdjacentToTarget = (target: UnitInstance) => {
      const origin = { row: caster.row, col: caster.col };
      if (GridMapSystem.manhattanDistance(origin, { row: target.row, col: target.col }) <= 1) {
        return;
      }
      const spot = MovementSystem.findClosestEmptyNeighbor(
        state.map,
        state.units,
        state.summons,
        origin,
        { row: target.row, col: target.col },
        caster.id
      );
      if (spot) {
        caster.row = spot.row;
        caster.col = spot.col;
        events.push({
          type: 'UNIT_MOVED',
          unitId: caster.id,
          team: caster.team,
          path: [spot],
          from: origin,
          to: spot,
        });
      }
    };

    const emblemAtkBonus = PassiveSystem.getEmblemAttackBonus(state, caster, rng);
    const lowHpBonus = PassiveSystem.getLowHpDamageBonus(caster);

    // 2. Xử lý theo từng effectKind / nhân vật
    switch (caster.skill.effectKind) {
      case 'FIRST_BURST_DASH': {
        // Butterfly: lần đầu 3 ST, lần sau 2 ST
        const target = targetUnit!;
        tryDashAdjacentToTarget(target);
        const baseDmg = caster.skillUsesCount === 1 ? 3 : caster.skill.subsequentDamage ?? 2;
        const dmgRes = HealthSystem.applyDamage(state, caster, target, baseDmg + emblemAtkBonus, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);
        if (dmgRes.killed) {
          events.push(...PassiveSystem.onEnemyKilled(caster));
        }
        break;
      }

      case 'CYCLE_GUNSLINGER': {
        // Violet & Skai: chu kỳ 1 -> 2 -> 3 ST
        const target = targetUnit!;
        const cycle = caster.skill.damageCycle ?? [1, 2, 3];
        const baseDmg = cycle[caster.skillCycleIndex % cycle.length];
        caster.skillCycleIndex = (caster.skillCycleIndex + 1) % cycle.length;

        if (caster.defId === 'violet') {
          StatusEffectSystem.applySpeedRankModifier(caster, {
            sourceId: caster.id,
            label: 'Nhào Lộn',
            rankDelta: 1,
            remainingRounds: 1,
          });
          if (caster.signatureEnabled) {
            caster.nextBasicBonusDamage += 1;
          }
        }

        const dmgRes = HealthSystem.applyDamage(state, caster, target, baseDmg + emblemAtkBonus, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);

        if (caster.defId === 'skai' && caster.signatureEnabled && baseDmg === 3) {
          const nearbyEnemy = state.units.find(
            (u) =>
              u.isAlive &&
              u.team !== caster.team &&
              u.id !== target.id &&
              GridMapSystem.manhattanDistance({ row: target.row, col: target.col }, { row: u.row, col: u.col }) <= 2
          );
          if (nearbyEnemy) {
            const extraRes = HealthSystem.applyDamage(state, caster, nearbyEnemy, 1, {
              trueDamage: true,
              isSingleTarget: false,
              rng,
            });
            affectedUnitIds.push(nearbyEnemy.id);
            events.push(...extraRes.events);
          }
        }

        if (dmgRes.killed) {
          events.push(...PassiveSystem.onEnemyKilled(caster));
        }
        break;
      }

      case 'SHOTGUN_DASH': {
        // Caroline: lao áp sát + 3 ST
        const target = targetUnit!;
        tryDashAdjacentToTarget(target);
        if (caster.signatureEnabled) {
          events.push(...HealthSystem.applyShield(caster, caster, 1));
        }
        const dmgRes = HealthSystem.applyDamage(state, caster, target, 3 + emblemAtkBonus, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);
        if (dmgRes.killed) {
          events.push(...PassiveSystem.onEnemyKilled(caster));
        }
        break;
      }

      case 'WIND_PUSH': {
        // Windy: 1 ST + đẩy lùi 1 ô (2 ô với Trấn + Làm chậm)
        const target = targetUnit!;
        const pushDist = caster.signatureEnabled ? 2 : 1;
        const dmgRes = HealthSystem.applyDamage(state, caster, target, 1 + emblemAtkBonus, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);

        if (target.isAlive) {
          const dRow = Math.sign(target.row - caster.row);
          const dCol = Math.sign(target.col - caster.col);
          for (let step = 0; step < pushDist; step++) {
            const nr = target.row + dRow;
            const nc = target.col + dCol;
            if (!GridMapSystem.isTileBlocked(state.map, state.units, state.summons, nr, nc)) {
              const from = { row: target.row, col: target.col };
              target.row = nr;
              target.col = nc;
              events.push({
                type: 'UNIT_MOVED',
                unitId: target.id,
                team: target.team,
                path: [{ row: nr, col: nc }],
                from,
                to: { row: nr, col: nc },
              });
            } else {
              break;
            }
          }
          if (caster.signatureEnabled) {
            StatusEffectSystem.applyStatusEffect(target, {
              type: 'SLOW',
              label: 'Cơn Lốc Làm Chậm',
              remainingRounds: 1,
              value: 1,
              sourceId: caster.id,
              isPositive: false,
            });
          }
        }
        break;
      }

      case 'TURRET_BURST': {
        // Upmax: 2 ST trụ + 1 ST cá nhân (2 ST với Trấn)
        const target = targetUnit!;
        const totalDmg = (caster.signatureEnabled ? 4 : 3) + emblemAtkBonus;
        const dmgRes = HealthSystem.applyDamage(state, caster, target, totalDmg, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);
        if (dmgRes.killed) {
          events.push(...PassiveSystem.onEnemyKilled(caster));
        }
        break;
      }

      case 'STUN_BOLT': {
        // Ayumi: 1 ST + Choáng 1 lượt (Trấn nảy thêm 1 địch)
        const target = targetUnit!;
        const dmgRes = HealthSystem.applyDamage(state, caster, target, 1 + emblemAtkBonus, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);
        if (target.isAlive) {
          const st = StatusEffectSystem.applyStatusEffect(target, {
            type: 'STUN',
            label: 'Choáng Meo Meo',
            remainingRounds: 1,
            value: 1,
            sourceId: caster.id,
            isPositive: false,
          });
          if (st.applied) {
            events.push({ type: 'STATUS_APPLIED', targetId: target.id, status: 'STUN', label: 'Choáng' });
          }
        }
        if (caster.signatureEnabled) {
          const bounced = state.units.find(
            (u) =>
              u.isAlive &&
              u.team !== caster.team &&
              u.id !== target.id &&
              GridMapSystem.manhattanDistance({ row: target.row, col: target.col }, { row: u.row, col: u.col }) <= 2
          );
          if (bounced) {
            const bRes = HealthSystem.applyDamage(state, caster, bounced, 1, {
              isSingleTarget: false,
              rng,
            });
            affectedUnitIds.push(bounced.id);
            events.push(...bRes.events);
          }
        }
        break;
      }

      case 'STARFALL_AOE': {
        // Musa: Mưa sao băng hình chữ thập 2 ST + tồn tại thêm 1 đợt cuối vòng + Hòa Âm
        const cells = GridMapSystem.getCrossArea(state.map, targetCoord);
        for (const cell of cells) {
          const enemy = GridMapSystem.getAliveUnitAt(state.units, cell.row, cell.col);
          if (enemy && enemy.team !== caster.team) {
            const dmgRes = HealthSystem.applyDamage(state, caster, enemy, 2, {
              isSingleTarget: false,
              rng,
            });
            affectedUnitIds.push(enemy.id);
            events.push(...dmgRes.events);
          }
          state.tileEffects.push({
            id: `star_${caster.id}_${cell.row}_${cell.col}_${Date.now()}`,
            kind: 'STARFALL',
            ownerId: caster.id,
            team: caster.team,
            row: cell.row,
            col: cell.col,
            damage: 2,
            remainingRounds: 1,
          });
        }
        if (caster.signatureEnabled) {
          const lowestAlly = state.units
            .filter((u) => u.isAlive && u.team === caster.team)
            .sort((a, b) => a.hp - b.hp)[0];
          if (lowestAlly) {
            events.push(...HealthSystem.applyHeal(caster, lowestAlly, 1));
          }
        }
        // Nội tại Hòa Âm
        const sonicTarget = state.units
          .filter(
            (u) =>
              u.isAlive &&
              u.team !== caster.team &&
              GridMapSystem.manhattanDistance({ row: caster.row, col: caster.col }, { row: u.row, col: u.col }) <= 2
          )
          .sort(
            (a, b) =>
              GridMapSystem.manhattanDistance({ row: caster.row, col: caster.col }, { row: a.row, col: a.col }) -
              GridMapSystem.manhattanDistance({ row: caster.row, col: caster.col }, { row: b.row, col: b.col })
          )[0];
        if (sonicTarget) {
          caster.stats.passivesTriggered += 1;
          events.push({
            type: 'PASSIVE_TRIGGERED',
            unitId: caster.id,
            passiveName: caster.passive.name,
            isActive: false,
          });
          const sDmg = caster.signatureEnabled ? 3 : 2;
          const sRes = HealthSystem.applyDamage(state, caster, sonicTarget, sDmg, {
            isSingleTarget: true,
            rng,
          });
          events.push(...sRes.events);
        }
        break;
      }

      case 'DRAGON_DASH': {
        // Alan: lướt + 2 ST (+1 mỗi lần Long Ấn) + tích 1 Long Ấn
        const target = targetUnit!;
        tryDashAdjacentToTarget(target);
        const dmg = 2 + caster.passiveTriggerCount + emblemAtkBonus;
        const dmgRes = HealthSystem.applyDamage(state, caster, target, dmg, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);
        events.push(
          ...PassiveSystem.handleAlanDragonMark(
            state,
            caster,
            { row: target.row, col: target.col },
            rng
          )
        );
        break;
      }

      case 'SNIPER_SHOT': {
        // Koichi: bắn tỉa 4 ST (3 viên đạn, giết địch hồi 1)
        const target = targetUnit!;
        if (caster.ammoRemaining !== null) {
          caster.ammoRemaining = Math.max(0, caster.ammoRemaining - 1);
        }
        const isThirdShot = caster.ammoRemaining === 0;
        const trueDmg = caster.signatureEnabled && isThirdShot;
        const dmgRes = HealthSystem.applyDamage(state, caster, target, 4 + emblemAtkBonus, {
          trueDamage: trueDmg,
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);
        if (dmgRes.killed) {
          events.push(...PassiveSystem.onEnemyKilled(caster));
        }
        break;
      }

      case 'LUCKY_SHOT': {
        // Olivia: 1 ST (+1 với Trấn) + ngẫu nhiên Choáng / Tê liệt / Làm chậm
        const target = targetUnit!;
        const dmg = (caster.signatureEnabled ? 2 : 1) + emblemAtkBonus;
        const dmgRes = HealthSystem.applyDamage(state, caster, target, dmg, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);
        if (target.isAlive) {
          const roll = rng();
          let status: StatusEffectType = 'SLOW';
          let label = 'Làm chậm';
          let value = 2;
          let duration = caster.signatureEnabled ? 2 : 1;

          if (roll < 0.34) {
            status = 'STUN';
            label = 'Choáng';
            value = 1;
            duration = 1;
          } else if (roll < 0.67) {
            status = 'PARALYZE';
            label = 'Tê liệt';
            value = 1;
            duration = 1;
          }
          const st = StatusEffectSystem.applyStatusEffect(target, {
            type: status,
            label,
            remainingRounds: duration,
            value,
            sourceId: caster.id,
            isPositive: false,
          });
          if (st.applied) {
            events.push({ type: 'STATUS_APPLIED', targetId: target.id, status, label });
          }
        }
        break;
      }

      case 'MARTIAL_STUN': {
        // Akachi & Sakura: 3 ST + lowHpBonus + Choáng 1 lượt
        const target = targetUnit!;
        if (caster.defId === 'akachi' && caster.signatureEnabled && target.shield > 0) {
          target.shield = Math.max(0, target.shield - 1);
        }
        const alreadyCC =
          StatusEffectSystem.hasStatus(target, 'STUN') ||
          StatusEffectSystem.hasStatus(target, 'PARALYZE');
        const extraSakura = caster.defId === 'sakura' && caster.signatureEnabled && alreadyCC ? 1 : 0;

        const totalDmg = 3 + lowHpBonus + emblemAtkBonus + extraSakura;
        const dmgRes = HealthSystem.applyDamage(state, caster, target, totalDmg, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);
        if (target.isAlive) {
          const st = StatusEffectSystem.applyStatusEffect(target, {
            type: 'STUN',
            label: 'Choáng Võ Thuật',
            remainingRounds: 1,
            value: 1,
            sourceId: caster.id,
            isPositive: false,
          });
          if (st.applied) {
            events.push({ type: 'STATUS_APPLIED', targetId: target.id, status: 'STUN', label: 'Choáng' });
          }
        }
        break;
      }

      case 'MUSIC_BOUNCE': {
        // Babara: đánh tối đa 2 địch (1 ST + Làm chậm), kích hoạt Giai Điệu Chữa Lành (+1 HP) và mỗi 3 lần +3 HP
        const primary = targetUnit!;
        const enemies = [primary];
        const secondary = state.units.find(
          (u) =>
            u.isAlive &&
            u.team !== caster.team &&
            u.id !== primary.id &&
            GridMapSystem.manhattanDistance({ row: primary.row, col: primary.col }, { row: u.row, col: u.col }) <= 2
        );
        if (secondary) enemies.push(secondary);

        for (const e of enemies) {
          const dmgRes = HealthSystem.applyDamage(state, caster, e, 1, {
            isSingleTarget: enemies.length === 1,
            rng,
          });
          affectedUnitIds.push(e.id);
          events.push(...dmgRes.events);
          if (e.isAlive) {
            StatusEffectSystem.applyStatusEffect(e, {
              type: 'SLOW',
              label: 'Nốt Nhạc Làm Chậm',
              remainingRounds: 1,
              value: 1,
              sourceId: caster.id,
              isPositive: false,
            });
          }
        }

        // Nội tại Giai Điệu Chữa Lành (+1 HP) + mốc lần 3 (+3 HP)
        const healAmt = caster.skillUsesCount % 3 === 0 ? 3 : 1;
        caster.stats.passivesTriggered += 1;
        events.push({
          type: 'PASSIVE_TRIGGERED',
          unitId: caster.id,
          passiveName: caster.passive.name,
          isActive: false,
        });
        const nearbyAllies = state.units.filter(
          (u) =>
            u.isAlive &&
            u.team === caster.team &&
            GridMapSystem.manhattanDistance({ row: caster.row, col: caster.col }, { row: u.row, col: u.col }) <= 2
        );
        for (const ally of nearbyAllies) {
          events.push(...HealthSystem.applyHeal(caster, ally, healAmt));
        }
        break;
      }

      case 'HOLY_SHIELD': {
        // Angela: tạo Kết Giới Bảo Hộ (2 Giáp, 3 với Trấn) + đặt Con Đường Ánh Sáng
        const ally = targetUnit!;
        const shieldAmt = caster.signatureEnabled ? 3 : 2;
        affectedUnitIds.push(ally.id);
        events.push(...HealthSystem.applyShield(caster, ally, shieldAmt));

        // Tạo vệt Con Đường Ánh Sáng
        const existing = state.tileEffects.find(
          (e) => e.kind === 'LIGHT_PATH' && e.row === ally.row && e.col === ally.col
        );
        if (!existing) {
          state.tileEffects.push({
            id: `light_${caster.id}_${ally.row}_${ally.col}`,
            kind: 'LIGHT_PATH',
            ownerId: caster.id,
            team: caster.team,
            row: ally.row,
            col: ally.col,
            damage: 1,
            heal: caster.signatureEnabled ? 3 : 2,
            remainingRounds: 99,
            applySlow: caster.signatureEnabled,
            triggeredUnits: [],
          });
        }
        break;
      }

      case 'JUDGMENT_CLEAVE': {
        // Raiven: +1 bậc SPEED + miễn khống chế + giảm 1 ST + 3 Sát thương chuẩn + Choáng
        const target = targetUnit!;
        StatusEffectSystem.applySpeedRankModifier(caster, {
          sourceId: caster.id,
          label: 'Hành Quân Phán Quyết',
          rankDelta: 1,
          remainingRounds: 1,
        });
        StatusEffectSystem.applyStatusEffect(caster, {
          type: 'IMMUNE_CC',
          label: 'Tập Trung',
          remainingRounds: 1,
          value: 1,
          sourceId: caster.id,
          isPositive: true,
        });
        StatusEffectSystem.applyStatusEffect(caster, {
          type: 'DAMAGE_REDUCTION',
          label: 'Tập Trung Giảm ST',
          remainingRounds: 1,
          value: 1,
          sourceId: caster.id,
          isPositive: true,
        });
        caster.stats.passivesTriggered += 1;
        if (caster.signatureEnabled) {
          events.push(...HealthSystem.applyShield(caster, caster, 2));
        }
        tryDashAdjacentToTarget(target);
        const dmgRes = HealthSystem.applyDamage(state, caster, target, 3 + emblemAtkBonus, {
          trueDamage: true,
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);

        if (target.isAlive) {
          const st = StatusEffectSystem.applyStatusEffect(target, {
            type: 'STUN',
            label: 'Choáng Phán Quyết',
            remainingRounds: 1,
            value: 1,
            sourceId: caster.id,
            isPositive: false,
          });
          if (st.applied) {
            events.push({ type: 'STATUS_APPLIED', targetId: target.id, status: 'STUN', label: 'Choáng' });
          }
        }
        if (caster.signatureEnabled) {
          const adjEnemies = state.units.filter(
            (u) =>
              u.isAlive &&
              u.team !== caster.team &&
              u.id !== target.id &&
              GridMapSystem.manhattanDistance({ row: target.row, col: target.col }, { row: u.row, col: u.col }) <= 1
          );
          for (const adj of adjEnemies) {
            const sRes = HealthSystem.applyDamage(state, caster, adj, 1, {
              trueDamage: true,
              isSingleTarget: false,
              rng,
            });
            affectedUnitIds.push(adj.id);
            events.push(...sRes.events);
          }
        }
        break;
      }

      case 'LASER_CANNON': {
        // Captain: 2 ST (+1 mỗi đồng đội đã ngã xuống; Trấn khởi điểm 3 ST)
        const target = targetUnit!;
        const deadAllies = state.units.filter((u) => !u.isAlive && u.team === caster.team).length;
        const base = caster.signatureEnabled ? 3 : 2;
        const totalDmg = base + deadAllies + emblemAtkBonus;
        const dmgRes = HealthSystem.applyDamage(state, caster, target, totalDmg, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);

        if (caster.signatureEnabled && deadAllies > 0) {
          const pierceTarget = state.units.find(
            (u) =>
              u.isAlive &&
              u.team !== caster.team &&
              u.id !== target.id &&
              u.row === target.row &&
              GridMapSystem.manhattanDistance({ row: caster.row, col: caster.col }, { row: u.row, col: u.col }) <= range + 1
          );
          if (pierceTarget) {
            const pRes = HealthSystem.applyDamage(state, caster, pierceTarget, totalDmg, {
              isSingleTarget: false,
              rng,
            });
            affectedUnitIds.push(pierceTarget.id);
            events.push(...pRes.events);
          }
        }
        break;
      }

      case 'SOUL_STITCH': {
        // Alice (v1.5 kit): Gây 1 ST + tích 1 tầng Ghen Tị -> đủ 3 (hoặc 2 với Trấn) triệu hồi Hình nhân 7 HP (tối đa 2/trận)
        const target = targetUnit!;
        const dmgRes = HealthSystem.applyDamage(state, caster, target, 1 + emblemAtkBonus, {
          isSingleTarget: true,
          rng,
        });
        affectedUnitIds.push(target.id);
        events.push(...dmgRes.events);

        caster.passiveStacks += 1;
        const threshold = caster.signatureEnabled ? 2 : 3;
        if (caster.passiveStacks >= threshold && caster.summonedCount < 2) {
          caster.passiveStacks = 0;
          caster.summonedCount += 1;
          caster.alicePhase = 3;
          caster.stats.passivesTriggered += 1;

          // Tìm ô trống gần Alice hoặc mục tiêu để triệu hồi Hình nhân
          const spot =
            MovementSystem.findClosestEmptyNeighbor(
              state.map,
              state.units,
              state.summons,
              { row: caster.row, col: caster.col },
              { row: target.row, col: target.col }
            ) ??
            MovementSystem.findClosestEmptyNeighbor(
              state.map,
              state.units,
              state.summons,
              { row: caster.row, col: caster.col },
              { row: caster.row, col: caster.col }
            );

          if (spot) {
            const puppetHp = caster.signatureEnabled ? 9 : 7;
            state.summons.push({
              id: `puppet_${caster.id}_${caster.summonedCount}`,
              ownerId: caster.id,
              team: caster.team,
              name: `Hình nhân Alice #${caster.summonedCount}`,
              row: spot.row,
              col: spot.col,
              hp: puppetHp,
              maxHp: puppetHp,
              isAlive: true,
            });
            events.push({
              type: 'PASSIVE_TRIGGERED',
              unitId: caster.id,
              passiveName: 'Triệu hồi Hình nhân',
              isActive: false,
            });
          }
        }
        break;
      }

      case 'OMEGA_FORM_SKILL': {
        // Omega: Hủy Diệt (2 ST + Choáng) vs Phòng Thủ (2 ST tầm xa + 2 Giáp)
        const target = targetUnit!;
        if (caster.omegaMode === 'DESTROY') {
          const dmg = (caster.signatureEnabled ? 3 : 2) + emblemAtkBonus;
          const dmgRes = HealthSystem.applyDamage(state, caster, target, dmg, {
            isSingleTarget: true,
            rng,
          });
          affectedUnitIds.push(target.id);
          events.push(...dmgRes.events);
          if (target.isAlive) {
            const st = StatusEffectSystem.applyStatusEffect(target, {
              type: 'STUN',
              label: 'Hất Tung Omega',
              remainingRounds: 1,
              value: 1,
              sourceId: caster.id,
              isPositive: false,
            });
            if (st.applied) {
              events.push({ type: 'STATUS_APPLIED', targetId: target.id, status: 'STUN', label: 'Choáng' });
            }
          }
        } else {
          const shots = caster.signatureEnabled ? 2 : 1;
          events.push(...HealthSystem.applyShield(caster, caster, 2));
          for (let s = 0; s < shots; s++) {
            if (!target.isAlive) break;
            const dmgRes = HealthSystem.applyDamage(state, caster, target, s === 0 ? 2 : 1, {
              isSingleTarget: true,
              rng,
            });
            events.push(...dmgRes.events);
          }
          affectedUnitIds.push(target.id);
        }
        break;
      }

      default: {
        if (targetUnit) {
          const dmgRes = HealthSystem.applyDamage(
            state,
            caster,
            targetUnit,
            caster.skill.damage + emblemAtkBonus,
            { isSingleTarget: true, rng }
          );
          affectedUnitIds.push(targetUnit.id);
          events.push(...dmgRes.events);
        }
        break;
      }
    }

    // Phù hiệu Hoa Hồng Máu (+1/+2 HP khi dùng kỹ năng gây sát thương)
    if (caster.emblemId === 'emblem_hoa_hong_mau' && caster.skill.damage > 0) {
      const healVal = caster.skill.damage >= 2 ? 2 : 1;
      events.push(...HealthSystem.applyHeal(caster, caster, healVal));
    }

    CooldownManager.setSkillCooldown(caster, caster.skill.cooldown);
    events.push({
      type: 'SKILL_USED',
      attackerId: caster.id,
      skillName: caster.skill.name,
      targetCoord,
      affectedUnitIds,
    });

    return { ok: true, events };
  }
}
