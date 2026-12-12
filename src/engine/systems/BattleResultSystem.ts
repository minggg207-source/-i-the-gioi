import {
  BattleHeroSummary,
  BattleResultSummary,
  BattleState,
  TeamId,
} from '../types/battle.types';

export class BattleResultSystem {
  public static checkWinner(state: BattleState): TeamId | null {
    const aliveA = state.units.filter((u) => u.team === 'A' && u.isAlive).length;
    const aliveB = state.units.filter((u) => u.team === 'B' && u.isAlive).length;
    if (aliveA === 0) return 'B';
    if (aliveB === 0) return 'A';
    return null;
  }

  public static buildSummary(state: BattleState): BattleResultSummary | null {
    const winner = state.winner ?? this.checkWinner(state);
    if (!winner) return null;

    const heroSummaries: BattleHeroSummary[] = state.units.map((u) => ({
      unitId: u.id,
      name: u.name,
      team: u.team,
      role: u.role,
      hp: u.hp,
      maxHp: u.maxHp,
      isAlive: u.isAlive,
      controllerSlot: u.controllerSlot,
      stats: { ...u.stats },
    }));

    return {
      winner,
      mode: state.mode,
      totalRounds: state.initiative.roundNumber,
      teamASurvivors: state.units.filter((u) => u.team === 'A' && u.isAlive).length,
      teamBSurvivors: state.units.filter((u) => u.team === 'B' && u.isAlive).length,
      heroSummaries,
    };
  }
}
