import {
  BattleEvent,
  BattleState,
  GridCoord,
  MapConfig,
  SummonEntity,
  UnitInstance,
} from '../types/battle.types';
import { GridMapSystem } from './GridMapSystem';
import { StatusEffectSystem } from './StatusEffectSystem';

export interface ReachableTile {
  row: number;
  col: number;
  distance: number;
  path: GridCoord[];
}

export class MovementSystem {
  /**
   * Công thức quy đổi SPEED hiệu dụng -> số ô di chuyển:
   * - 1 .. 9   -> 1 ô
   * - 10 .. 14 -> 2 ô
   * - 15 .. 20 -> 3 ô
   */
  public static getMovementRange(effectiveSpeed: number): number {
    if (effectiveSpeed >= 15) return 3;
    if (effectiveSpeed >= 10) return 2;
    return 1;
  }

  /**
   * Tìm toàn bộ ô có thể đi bằng BFS 4 hướng (lên, xuống, trái, phải).
   * Không đi chéo, không đi xuyên chướng ngại vật hoặc đơn vị sống.
   */
  public static getReachableTiles(
    map: MapConfig,
    units: UnitInstance[],
    summons: SummonEntity[],
    unit: UnitInstance
  ): ReachableTile[] {
    if (!unit.isAlive) return [];
    if (StatusEffectSystem.isUnitDisabled(unit)) return [];
    if (StatusEffectSystem.hasStatus(unit, 'ROOT')) return [];

    const maxRange = this.getMovementRange(unit.effectiveSpeed);
    const start: GridCoord = { row: unit.row, col: unit.col };
    const visited = new Set<string>([GridMapSystem.coordKey(start.row, start.col)]);
    const queue: Array<{ coord: GridCoord; dist: number; path: GridCoord[] }> = [
      { coord: start, dist: 0, path: [] },
    ];
    const results: ReachableTile[] = [];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current.dist >= maxRange) continue;

      const neighbors = GridMapSystem.getOrthogonalNeighbors(map, current.coord.row, current.coord.col);
      for (const next of neighbors) {
        const key = GridMapSystem.coordKey(next.row, next.col);
        if (visited.has(key)) continue;

        if (GridMapSystem.isTileBlocked(map, units, summons, next.row, next.col)) {
          continue;
        }

        visited.add(key);
        const nextPath = [...current.path, next];
        const nextDist = current.dist + 1;
        results.push({
          row: next.row,
          col: next.col,
          distance: nextDist,
          path: nextPath,
        });
        queue.push({ coord: next, dist: nextDist, path: nextPath });
      }
    }

    return results;
  }

  public static findPathTo(
    map: MapConfig,
    units: UnitInstance[],
    summons: SummonEntity[],
    unit: UnitInstance,
    target: GridCoord
  ): GridCoord[] | null {
    const reachable = this.getReachableTiles(map, units, summons, unit);
    const found = reachable.find((t) => t.row === target.row && t.col === target.col);
    return found ? found.path : null;
  }

  public static findClosestEmptyNeighbor(
    map: MapConfig,
    units: UnitInstance[],
    summons: SummonEntity[],
    origin: GridCoord,
    target: GridCoord,
    ignoreUnitId?: string
  ): GridCoord | null {
    const neighbors = GridMapSystem.getOrthogonalNeighbors(map, target.row, target.col).filter(
      (n) => !GridMapSystem.isTileBlocked(map, units, summons, n.row, n.col, ignoreUnitId)
    );
    if (neighbors.length === 0) return null;
    neighbors.sort(
      (a, b) =>
        GridMapSystem.manhattanDistance(origin, a) - GridMapSystem.manhattanDistance(origin, b)
    );
    return neighbors[0];
  }

  /**
   * Kiểm tra hiệu ứng ô (Bom bẫy của Koichi, Con Đường Ánh Sáng của Angela) khi nhân vật bước vào ô.
   */
  public static resolveTileEntryEffects(
    state: BattleState,
    unit: UnitInstance,
    applyDamageFn: (attacker: UnitInstance | null, target: UnitInstance, amount: number, trueDamage: boolean) => BattleEvent[],
    applyHealFn: (source: UnitInstance | null, target: UnitInstance, amount: number) => BattleEvent[]
  ): BattleEvent[] {
    const events: BattleEvent[] = [];
    const matching = state.tileEffects.filter((e) => e.row === unit.row && e.col === unit.col);

    for (const effect of matching) {
      if (effect.kind === 'TRAP' && effect.team !== unit.team) {
        const owner = state.units.find((u) => u.id === effect.ownerId) ?? null;
        events.push(...applyDamageFn(owner, unit, effect.damage, false));
        if (effect.applySlow && unit.isAlive) {
          StatusEffectSystem.applyStatusEffect(unit, {
            type: 'SLOW',
            label: 'Bom Làm Chậm',
            remainingRounds: 1,
            value: 1,
            sourceId: effect.ownerId,
            isPositive: false,
          });
        }
        state.tileEffects = state.tileEffects.filter((e) => e.id !== effect.id);
      } else if (effect.kind === 'LIGHT_PATH') {
        if (effect.team === unit.team) {
          const alreadyHealed = effect.triggeredUnits?.includes(unit.id) ?? false;
          if (!alreadyHealed && effect.heal) {
            const owner = state.units.find((u) => u.id === effect.ownerId) ?? null;
            events.push(...applyHealFn(owner, unit, effect.heal));
            effect.triggeredUnits = [...(effect.triggeredUnits ?? []), unit.id];
          }
        } else {
          const owner = state.units.find((u) => u.id === effect.ownerId) ?? null;
          events.push(...applyDamageFn(owner, unit, effect.damage, false));
          if (effect.applySlow && unit.isAlive) {
            StatusEffectSystem.applyStatusEffect(unit, {
              type: 'SLOW',
              label: 'Thánh Quang Làm Chậm',
              remainingRounds: 1,
              value: 1,
              sourceId: effect.ownerId,
              isPositive: false,
            });
          }
        }
      }
    }

    return events;
  }
}
