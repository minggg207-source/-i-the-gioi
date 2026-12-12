import { GridCoord, MapConfig, SummonEntity, UnitInstance } from '../types/battle.types';

const ROW_LABELS = ['A', 'B', 'C'];

export class GridMapSystem {
  public static isInBounds(map: MapConfig, row: number, col: number): boolean {
    return row >= 0 && row < map.rows && col >= 0 && col < map.cols;
  }

  public static coordKey(row: number, col: number): string {
    return `${row},${col}`;
  }

  public static formatCoord(row: number, col: number): string {
    const rLabel = ROW_LABELS[row] ?? `R${row + 1}`;
    return `${rLabel}${col + 1}`;
  }

  public static manhattanDistance(a: GridCoord, b: GridCoord): number {
    return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
  }

  public static isObstacle(map: MapConfig, row: number, col: number): boolean {
    return map.obstacles.some((o) => o.row === row && o.col === col);
  }

  public static getAliveUnitAt(units: UnitInstance[], row: number, col: number): UnitInstance | null {
    return units.find((u) => u.isAlive && u.row === row && u.col === col) ?? null;
  }

  public static getAliveSummonAt(summons: SummonEntity[], row: number, col: number): SummonEntity | null {
    return summons.find((s) => s.isAlive && s.row === row && s.col === col) ?? null;
  }

  public static isTileBlocked(
    map: MapConfig,
    units: UnitInstance[],
    summons: SummonEntity[],
    row: number,
    col: number,
    ignoreUnitId?: string
  ): boolean {
    if (!this.isInBounds(map, row, col)) return true;
    if (this.isObstacle(map, row, col)) return true;
    const unitAt = units.find((u) => u.isAlive && u.id !== ignoreUnitId && u.row === row && u.col === col);
    if (unitAt) return true;
    const summonAt = summons.find((s) => s.isAlive && s.row === row && s.col === col);
    return Boolean(summonAt);
  }

  public static getOrthogonalNeighbors(map: MapConfig, row: number, col: number): GridCoord[] {
    const dirs: GridCoord[] = [
      { row: -1, col: 0 },
      { row: 1, col: 0 },
      { row: 0, col: -1 },
      { row: 0, col: 1 },
    ];
    const results: GridCoord[] = [];
    for (const d of dirs) {
      const nr = row + d.row;
      const nc = col + d.col;
      if (this.isInBounds(map, nr, nc)) {
        results.push({ row: nr, col: nc });
      }
    }
    return results;
  }

  public static getCrossArea(map: MapConfig, center: GridCoord): GridCoord[] {
    const cells: GridCoord[] = [];
    if (this.isInBounds(map, center.row, center.col)) {
      cells.push({ row: center.row, col: center.col });
    }
    for (const n of this.getOrthogonalNeighbors(map, center.row, center.col)) {
      cells.push(n);
    }
    return cells;
  }
}
