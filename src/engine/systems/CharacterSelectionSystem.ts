import { CharacterDatabase } from '../database/CharacterDatabase';
import {
  BattleSetupConfig,
  BattleState,
  GridCoord,
  PlayerSlotConfig,
  PlayerSlotId,
  TeamId,
  UnitInstance,
} from '../types/battle.types';
import { GridMapSystem } from './GridMapSystem';
import { StatusEffectSystem } from './StatusEffectSystem';

const TEAM_A_DEFAULT_POSITIONS: GridCoord[] = [
  { row: 0, col: 1 },
  { row: 1, col: 1 },
  { row: 2, col: 0 },
];

const TEAM_B_DEFAULT_POSITIONS: GridCoord[] = [
  { row: 0, col: 6 },
  { row: 1, col: 6 },
  { row: 2, col: 7 },
];

export class CharacterSelectionSystem {
  public static createUnitInstance(
    defId: string,
    team: TeamId,
    indexInTeam: number,
    pos: GridCoord,
    emblemId: string | null,
    signatureEnabled: boolean,
    controllerSlot: PlayerSlotId
  ): UnitInstance {
    const def = CharacterDatabase.getCharacterById(defId);
    const bonusHp = emblemId === 'emblem_truong_sinh' ? 2 : 0;
    const maxHp = def.maxHp + bonusHp;

    const unit: UnitInstance = {
      id: `${team.toLowerCase()}_${def.id}_${indexInTeam + 1}`,
      defId: def.id,
      name: def.name,
      shortCode: def.shortCode,
      faction: def.faction,
      role: def.role,
      team,
      maxHp,
      hp: maxHp,
      shield: 0,
      baseSpeed: def.baseSpeed,
      speedModifiers: [],
      speedRankTotal: 0,
      effectiveSpeed: def.baseSpeed,
      weapon: def.weapon,
      basicAttack: { ...def.basicAttack },
      passive: { ...def.passive },
      skill: { ...def.skill },
      signatureItem: { ...def.signatureItem },
      signatureEnabled,
      emblemId,
      accentColor: def.accentColor,
      row: pos.row,
      col: pos.col,
      isAlive: true,
      actionPoints: {
        hasMoved: false,
        hasUsedMainAction: false,
        isDisabled: false,
      },
      cooldownRemaining: 0,
      passiveCooldownRemaining: 0,
      statusEffects: [],
      skillUsesCount: 0,
      skillCycleIndex: 0,
      passiveStacks: 0,
      passiveTriggerCount: 0,
      ammoRemaining: def.id === 'koichi' ? 3 : null,
      summonedCount: 0,
      alicePhase: 1,
      aliceNoSkillTurns: def.id === 'alice' ? 3 : 0,
      omegaMode: 'DESTROY',
      nextBasicBonusDamage: 0,
      emblemIceShieldUsed: false,
      emblemPhoenixUsed: false,
      emblemSpellStacks: 0,
      babaraStoredHeal: 0,
      babaraNoteTimer: 0,
      controllerSlot,
      stats: {
        damageDealt: 0,
        healingDone: 0,
        kills: 0,
        skillsUsed: 0,
        basicAttacksUsed: 0,
        passivesTriggered: 0,
        damageBlocked: 0,
      },
    };

    if (emblemId === 'emblem_than_toc') {
      StatusEffectSystem.applySpeedRankModifier(unit, {
        sourceId: unit.id,
        label: 'Bước Chân Thần Tốc',
        rankDelta: 1,
        remainingRounds: 999,
      });
    }

    return unit;
  }

  public static buildBattleSetup(config: BattleSetupConfig): {
    units: UnitInstance[];
    playerSlots: PlayerSlotConfig[];
  } {
    const units: UnitInstance[] = [];
    const playerSlots: PlayerSlotConfig[] = [];
    const signaturesEnabled = Boolean(config.signaturesEnabled);

    config.teamADefIds.forEach((defId, idx) => {
      const slotId = (`P${idx + 1}`) as PlayerSlotId;
      const emblemKey = `A_${idx}`;
      const def = CharacterDatabase.getCharacterById(defId);
      const emblemId =
        config.emblemsByIndex && emblemKey in config.emblemsByIndex
          ? config.emblemsByIndex[emblemKey] ?? null
          : def.recommendedEmblemId;
      const unit = this.createUnitInstance(
        defId,
        'A',
        idx,
        TEAM_A_DEFAULT_POSITIONS[idx],
        emblemId,
        signaturesEnabled,
        config.mode === '3V3_MULTIPLAYER' ? slotId : 'P1'
      );
      units.push(unit);
      playerSlots.push({
        slotId,
        label: config.mode === '3V3_MULTIPLAYER' ? `Người chơi ${idx + 1}` : 'Người chơi A',
        team: 'A',
        unitId: unit.id,
        isAI: false,
      });
    });

    config.teamBDefIds.forEach((defId, idx) => {
      const slotId = (`P${idx + 4}`) as PlayerSlotId;
      const emblemKey = `B_${idx}`;
      const def = CharacterDatabase.getCharacterById(defId);
      const emblemId =
        config.emblemsByIndex && emblemKey in config.emblemsByIndex
          ? config.emblemsByIndex[emblemKey] ?? null
          : def.recommendedEmblemId;
      const isAI = config.mode === '1V1_AI';
      const unit = this.createUnitInstance(
        defId,
        'B',
        idx,
        TEAM_B_DEFAULT_POSITIONS[idx],
        emblemId,
        signaturesEnabled,
        config.mode === '3V3_MULTIPLAYER' ? slotId : 'P2'
      );
      units.push(unit);
      playerSlots.push({
        slotId,
        label: isAI ? `AI Bot ${idx + 1}` : config.mode === '3V3_MULTIPLAYER' ? `Người chơi ${idx + 4}` : 'Người chơi B',
        team: 'B',
        unitId: unit.id,
        isAI,
      });
    });

    return { units, playerSlots };
  }

  public static deployUnit(
    state: BattleState,
    unitId: string,
    target: GridCoord
  ): { ok: boolean; error?: string; swappedWithUnitId?: string } {
    if (state.phase !== 'DEPLOYMENT') {
      return { ok: false, error: 'Chỉ được điều chỉnh vị trí trong giai đoạn triển khai.' };
    }
    const unit = state.units.find((u) => u.id === unitId);
    if (!unit) return { ok: false, error: 'Không tìm thấy nhân vật.' };

    if (!GridMapSystem.isInBounds(state.map, target.row, target.col)) {
      return { ok: false, error: 'Ô triển khai ngoài phạm vi 3×8.' };
    }
    if (GridMapSystem.isObstacle(state.map, target.row, target.col)) {
      return { ok: false, error: 'Không thể đặt nhân vật lên chướng ngại vật.' };
    }

    const validCols = unit.team === 'A' ? state.map.teamADeployCols : state.map.teamBDeployCols;
    if (!validCols.includes(target.col)) {
      return {
        ok: false,
        error: `Đội ${unit.team} chỉ triển khai ở cột ${validCols.map((c) => c + 1).join(', ')}.`,
      };
    }

    const occupant = GridMapSystem.getAliveUnitAt(state.units, target.row, target.col);
    if (occupant && occupant.id !== unit.id) {
      if (occupant.team !== unit.team) {
        return { ok: false, error: 'Không thể hoán đổi với nhân vật đội đối phương.' };
      }
      const prevRow = unit.row;
      const prevCol = unit.col;
      unit.row = target.row;
      unit.col = target.col;
      occupant.row = prevRow;
      occupant.col = prevCol;
      return { ok: true, swappedWithUnitId: occupant.id };
    }

    unit.row = target.row;
    unit.col = target.col;
    return { ok: true };
  }
}
