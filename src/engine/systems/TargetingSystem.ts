import {
  BattleState,
  GridCoord,
  UnitInstance,
} from '../types/battle.types';
import { GridMapSystem } from './GridMapSystem';

export class TargetingSystem {
  public static getBasicAttackTargets(state: BattleState, attacker: UnitInstance): UnitInstance[] {
    if (!attacker.isAlive) return [];
    const range =
      attacker.defId === 'omega' && attacker.omegaMode === 'DEFENSE'
        ? 3
        : attacker.basicAttack.range;

    return state.units.filter(
      (u) =>
        u.isAlive &&
        u.team !== attacker.team &&
        GridMapSystem.manhattanDistance(
          { row: attacker.row, col: attacker.col },
          { row: u.row, col: u.col }
        ) <= range
    );
  }

  public static getSkillValidCoords(state: BattleState, caster: UnitInstance): GridCoord[] {
    if (!caster.isAlive) return [];
    const range =
      caster.defId === 'omega'
        ? caster.omegaMode === 'DEFENSE'
          ? 3
          : 1
        : caster.skill.range;

    const origin = { row: caster.row, col: caster.col };
    const coords: GridCoord[] = [];

    if (caster.skill.targetType === 'ALLY_OR_SELF') {
      for (const u of state.units) {
        if (!u.isAlive || u.team !== caster.team) continue;
        if (GridMapSystem.manhattanDistance(origin, { row: u.row, col: u.col }) <= range) {
          coords.push({ row: u.row, col: u.col });
        }
      }
      return coords;
    }

    if (caster.skill.targetType === 'ENEMY_OR_TILE') {
      for (let r = 0; r < state.map.rows; r++) {
        for (let c = 0; c < state.map.cols; c++) {
          if (GridMapSystem.isObstacle(state.map, r, c)) continue;
          if (GridMapSystem.manhattanDistance(origin, { row: r, col: c }) <= range) {
            coords.push({ row: r, col: c });
          }
        }
      }
      return coords;
    }

    for (const u of state.units) {
      if (!u.isAlive || u.team === caster.team) continue;
      if (GridMapSystem.manhattanDistance(origin, { row: u.row, col: u.col }) <= range) {
        coords.push({ row: u.row, col: u.col });
      }
    }
    return coords;
  }

  public static getActivePassiveValidCoords(state: BattleState, unit: UnitInstance): GridCoord[] {
    if (!unit.isAlive || unit.passive.type !== 'ACTIVE') return [];
    const origin = { row: unit.row, col: unit.col };
    const range = unit.passive.range;

    if (unit.passive.targetType === 'SELF') {
      return [origin];
    }

    if (unit.passive.targetType === 'ALLY') {
      return state.units
        .filter(
          (u) =>
            u.isAlive &&
            u.team === unit.team &&
            u.id !== unit.id &&
            GridMapSystem.manhattanDistance(origin, { row: u.row, col: u.col }) <= range
        )
        .map((u) => ({ row: u.row, col: u.col }));
    }

    if (unit.passive.targetType === 'EMPTY_TILE') {
      const coords: GridCoord[] = [];
      for (let r = 0; r < state.map.rows; r++) {
        for (let c = 0; c < state.map.cols; c++) {
          if (GridMapSystem.manhattanDistance(origin, { row: r, col: c }) > range) continue;
          if (GridMapSystem.manhattanDistance(origin, { row: r, col: c }) === 0) continue;
          if (GridMapSystem.isTileBlocked(state.map, state.units, state.summons, r, c)) continue;
          coords.push({ row: r, col: c });
        }
      }
      return coords;
    }

    return [];
  }
}
