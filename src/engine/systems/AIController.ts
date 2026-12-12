import { BattleState, GridCoord, UnitInstance } from '../types/battle.types';
import { ActionPointSystem } from './ActionPointSystem';
import { GridMapSystem } from './GridMapSystem';
import { MovementSystem } from './MovementSystem';
import { TargetingSystem } from './TargetingSystem';

export type AICommand =
  | { type: 'MOVE'; to: GridCoord }
  | { type: 'SKILL'; target: GridCoord }
  | { type: 'ACTIVE_PASSIVE'; target: GridCoord }
  | { type: 'BASIC_ATTACK'; targetId: string }
  | { type: 'END_TURN' };

export class AIController {
  public static decideNextStep(state: BattleState, unit: UnitInstance): AICommand {
    if (!unit.isAlive || unit.actionPoints.isDisabled) {
      return { type: 'END_TURN' };
    }

    const enemies = state.units.filter((u) => u.isAlive && u.team !== unit.team);
    if (enemies.length === 0) {
      return { type: 'END_TURN' };
    }

    const sortTargetsByPriority = (list: UnitInstance[]) =>
      [...list].sort((a, b) => {
        if (a.hp !== b.hp) return a.hp - b.hp;
        return (
          GridMapSystem.manhattanDistance({ row: unit.row, col: unit.col }, { row: a.row, col: a.col }) -
          GridMapSystem.manhattanDistance({ row: unit.row, col: unit.col }, { row: b.row, col: b.col })
        );
      });

    // 1. Kiểm tra nếu có thể tung Kỹ năng ngay tại vị trí hiện tại
    if (ActionPointSystem.canUseSkill(unit)) {
      const validSkillCoords = TargetingSystem.getSkillValidCoords(state, unit);
      if (validSkillCoords.length > 0) {
        if (unit.skill.targetType === 'ALLY_OR_SELF') {
          const injuredAllies = state.units
            .filter(
              (a) =>
                a.isAlive &&
                a.team === unit.team &&
                validSkillCoords.some((c) => c.row === a.row && c.col === a.col)
            )
            .sort((a, b) => a.hp + a.shield - (b.hp + b.shield));
          if (injuredAllies.length > 0) {
            return { type: 'SKILL', target: { row: injuredAllies[0].row, col: injuredAllies[0].col } };
          }
        } else {
          const targetableEnemies = enemies.filter((e) =>
            validSkillCoords.some((c) => c.row === e.row && c.col === e.col)
          );
          if (targetableEnemies.length > 0) {
            const best = sortTargetsByPriority(targetableEnemies)[0];
            return { type: 'SKILL', target: { row: best.row, col: best.col } };
          }
        }
      }
    }

    // 2. Nếu có Nội tại chủ động hữu ích (ví dụ Ayumi hồi máu đồng đội thấp máu, Omega chuyển Defense khi thấp máu)
    if (ActionPointSystem.canUseActivePassive(unit)) {
      const passiveCoords = TargetingSystem.getActivePassiveValidCoords(state, unit);
      if (passiveCoords.length > 0) {
        if (unit.defId === 'ayumi') {
          const injuredAlly = state.units
            .filter(
              (a) =>
                a.isAlive &&
                a.team === unit.team &&
                a.id !== unit.id &&
                a.hp < a.maxHp &&
                passiveCoords.some((c) => c.row === a.row && c.col === a.col)
            )
            .sort((a, b) => a.hp - b.hp)[0];
          if (injuredAlly) {
            return { type: 'ACTIVE_PASSIVE', target: { row: injuredAlly.row, col: injuredAlly.col } };
          }
        } else if (unit.defId === 'omega' && unit.omegaMode === 'DESTROY' && unit.hp <= 7) {
          return { type: 'ACTIVE_PASSIVE', target: passiveCoords[0] };
        } else if (unit.defId === 'koichi') {
          const frontTrap = passiveCoords.sort((a, b) => a.col - b.col)[0];
          if (frontTrap) {
            return { type: 'ACTIVE_PASSIVE', target: frontTrap };
          }
        }
      }
    }

    // 3. Nếu chưa di chuyển, kiểm tra xem di chuyển có giúp áp sát để đánh/tung chiêu hay giữ khoảng cách tốt hơn không
    if (ActionPointSystem.canMove(unit)) {
      const reachable = MovementSystem.getReachableTiles(state.map, state.units, state.summons, unit);
      if (reachable.length > 0) {
        const currentBasicTargets = TargetingSystem.getBasicAttackTargets(state, unit);
        const preferredRange = unit.skill.range >= 3 || unit.basicAttack.range >= 3 ? unit.basicAttack.range : 1;
        const nearestEnemy = sortTargetsByPriority(enemies)[0];

        // Chọn ô tốt nhất:
        // - Với tướng tầm xa: giữ khoảng cách <= preferredRange nhưng tối đa hóa khoảng cách an toàn (>= 2 nếu có thể)
        // - Với cận chiến: tiến sát nhất tới kẻ địch ưu tiên
        if (currentBasicTargets.length === 0 || preferredRange === 1) {
          const scored = reachable.map((tile) => {
            const distToTarget = GridMapSystem.manhattanDistance(tile, {
              row: nearestEnemy.row,
              col: nearestEnemy.col,
            });
            const hasTrapPenalty = state.tileEffects.some(
              (ef) => ef.kind === 'TRAP' && ef.team !== unit.team && ef.row === tile.row && ef.col === tile.col
            )
              ? 100
              : 0;
            let score = 0;
            if (preferredRange >= 3) {
              score = distToTarget <= preferredRange ? distToTarget * 2 : -distToTarget * 3;
            } else {
              score = -distToTarget * 4;
            }
            return { tile, score: score - hasTrapPenalty };
          });
          scored.sort((a, b) => b.score - a.score);
          const currentDist = GridMapSystem.manhattanDistance(
            { row: unit.row, col: unit.col },
            { row: nearestEnemy.row, col: nearestEnemy.col }
          );
          if (scored[0] && (preferredRange === 1 ? GridMapSystem.manhattanDistance(scored[0].tile, nearestEnemy) < currentDist : currentBasicTargets.length === 0)) {
            return { type: 'MOVE', to: { row: scored[0].tile.row, col: scored[0].tile.col } };
          }
        }
      }
    }

    // 4. Đánh thường nếu có mục tiêu trong tầm
    if (ActionPointSystem.canUseBasicAttack(unit)) {
      const basicTargets = TargetingSystem.getBasicAttackTargets(state, unit);
      if (basicTargets.length > 0) {
        const best = sortTargetsByPriority(basicTargets)[0];
        return { type: 'BASIC_ATTACK', targetId: best.id };
      }
    }

    return { type: 'END_TURN' };
  }
}
