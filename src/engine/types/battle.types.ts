export type TeamId = 'A' | 'B';

export type GameMode = '1V1_AI' | '1V1_LOCAL' | '3V3_MULTIPLAYER';

export type BattlePhase = 'SETUP' | 'DEPLOYMENT' | 'BATTLE' | 'ENDED';

export type ActionMode = 'NONE' | 'MOVE' | 'BASIC_ATTACK' | 'SKILL' | 'ACTIVE_PASSIVE';

export type UnitRole =
  | 'Đấu sĩ'
  | 'Đỡ đòn'
  | 'Đấu sĩ / Đỡ đòn'
  | 'Đỡ đòn / Đấu sĩ'
  | 'Đỡ đòn / Xạ thủ'
  | 'Đỡ đòn / Pháp sư'
  | 'Sát thủ'
  | 'Sát thủ / Xạ thủ'
  | 'Sát thủ cận chiến'
  | 'Trợ thủ'
  | 'Trợ thủ / Pháp sư'
  | 'Pháp sư'
  | 'Pháp sư / Trợ thủ'
  | 'Xạ thủ'
  | 'Xạ thủ / Pháp sư công nghệ';

export type PassiveTriggerType = 'AUTO' | 'ACTIVE';

export type TargetType =
  | 'NONE'
  | 'SELF'
  | 'ENEMY'
  | 'ALLY'
  | 'ALLY_OR_SELF'
  | 'EMPTY_TILE'
  | 'ENEMY_OR_TILE';

export type StatusEffectType =
  | 'STUN'
  | 'PARALYZE'
  | 'ROOT'
  | 'SLOW'
  | 'HASTE'
  | 'IMMUNE_CC'
  | 'LIFESTEAL'
  | 'INVULNERABLE'
  | 'DAMAGE_REDUCTION';

export type OmegaMode = 'DESTROY' | 'DEFENSE';

export type PlayerSlotId = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6';

export interface GridCoord {
  row: number;
  col: number;
}

export interface MapObstacle {
  row: number;
  col: number;
  label: string;
}

export interface MapConfig {
  id: string;
  name: string;
  description: string;
  rows: number;
  cols: number;
  teamADeployCols: number[];
  teamBDeployCols: number[];
  obstacles: MapObstacle[];
}

export interface BasicAttackDef {
  range: number;
  damage: number;
  label: string;
}

export interface PassiveDef {
  name: string;
  type: PassiveTriggerType;
  cooldown: number;
  range: number;
  targetType: TargetType;
  desc: string;
}

export interface SkillDef {
  name: string;
  cooldown: number;
  range: number;
  targetType: TargetType;
  damage: number;
  subsequentDamage?: number;
  damageCycle?: number[];
  dashToTarget?: boolean;
  pushDistance?: number;
  trueDamage?: boolean;
  aoeCross?: boolean;
  shieldAmount?: number;
  statusApplied?: StatusEffectType;
  statusDuration?: number;
  effectKind: string;
  desc: string;
}

export interface SignatureItemDef {
  name: string;
  shortEffect: string;
  desc: string;
}

export interface EmblemDef {
  id: string;
  name: string;
  triggerType: PassiveTriggerType;
  shortEffect: string;
  desc: string;
}

export interface TeamPresetDef {
  id: string;
  name: string;
  teamA: string[];
  teamB: string[];
}

export interface CharacterDef {
  id: string;
  name: string;
  shortCode: string;
  faction: string;
  role: UnitRole;
  maxHp: number;
  baseSpeed: number;
  weapon: string;
  basicAttack: BasicAttackDef;
  passive: PassiveDef;
  skill: SkillDef;
  signatureItem: SignatureItemDef;
  recommendedEmblemId: string;
  accentColor: string;
}

export interface CharacterDataset {
  emblems: EmblemDef[];
  presets: TeamPresetDef[];
  characters: CharacterDef[];
}

export interface SpeedRankModifier {
  id: string;
  sourceId: string;
  label: string;
  rankDelta: number; // -3 .. +3
  remainingRounds: number;
}

export interface StatusEffectInstance {
  id: string;
  type: StatusEffectType;
  label: string;
  remainingRounds: number;
  value: number;
  sourceId: string;
  isPositive: boolean;
}

export interface ActionPoints {
  hasMoved: boolean;
  hasUsedMainAction: boolean;
  isDisabled: boolean;
}

export type UnitTurnStatusFlag =
  | 'Chưa di chuyển'
  | 'Đã di chuyển'
  | 'Chưa hành động'
  | 'Đã hành động'
  | 'Đang bị vô hiệu hóa';

export interface UnitBattleStats {
  damageDealt: number;
  healingDone: number;
  kills: number;
  skillsUsed: number;
  basicAttacksUsed: number;
  passivesTriggered: number;
  damageBlocked: number;
}

export interface UnitInstance {
  id: string;
  defId: string;
  name: string;
  shortCode: string;
  faction: string;
  role: UnitRole;
  team: TeamId;
  maxHp: number;
  hp: number;
  shield: number;
  baseSpeed: number;
  speedModifiers: SpeedRankModifier[];
  speedRankTotal: number;
  effectiveSpeed: number;
  weapon: string;
  basicAttack: BasicAttackDef;
  passive: PassiveDef;
  skill: SkillDef;
  signatureItem: SignatureItemDef;
  signatureEnabled: boolean;
  emblemId: string | null;
  accentColor: string;
  row: number;
  col: number;
  isAlive: boolean;
  actionPoints: ActionPoints;
  cooldownRemaining: number;
  passiveCooldownRemaining: number;
  statusEffects: StatusEffectInstance[];
  skillUsesCount: number;
  skillCycleIndex: number;
  passiveStacks: number;
  passiveTriggerCount: number;
  ammoRemaining: number | null;
  summonedCount: number;
  alicePhase: 1 | 2 | 3;
  aliceNoSkillTurns: number;
  omegaMode: OmegaMode;
  nextBasicBonusDamage: number;
  emblemIceShieldUsed: boolean;
  emblemPhoenixUsed: boolean;
  emblemSpellStacks: number;
  babaraStoredHeal: number;
  babaraNoteTimer: number;
  controllerSlot: PlayerSlotId;
  stats: UnitBattleStats;
}

export interface SummonEntity {
  id: string;
  ownerId: string;
  team: TeamId;
  name: string;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  isAlive: boolean;
}

export interface BoardTileEffect {
  id: string;
  kind: 'TRAP' | 'LIGHT_PATH' | 'STARFALL';
  ownerId: string;
  team: TeamId;
  row: number;
  col: number;
  damage: number;
  heal?: number;
  remainingRounds: number;
  applySlow?: boolean;
  triggeredUnits?: string[];
}

export interface InitiativeState {
  roundNumber: number;
  queue: string[];
  currentIndex: number;
}

export interface PlayerSlotConfig {
  slotId: PlayerSlotId;
  label: string;
  team: TeamId;
  unitId: string;
  isAI: boolean;
}

export interface BattleLogEntry {
  id: string;
  round: number;
  actorName: string;
  team: TeamId | 'SYSTEM';
  message: string;
}

export interface BattleSetupConfig {
  mode: GameMode;
  mapId: string;
  teamADefIds: [string, string, string];
  teamBDefIds: [string, string, string];
  emblemsByIndex?: Record<string, string | null>;
  signaturesEnabled?: boolean;
}

export interface BattleState {
  mode: GameMode;
  map: MapConfig;
  phase: BattlePhase;
  initiative: InitiativeState;
  selectedUnitId: string | null;
  actionMode: ActionMode;
  units: UnitInstance[];
  summons: SummonEntity[];
  tileEffects: BoardTileEffect[];
  playerSlots: PlayerSlotConfig[];
  winner: TeamId | null;
  logs: BattleLogEntry[];
  signaturesEnabled: boolean;
  turnOrderCounter: number;
}

export type BattleEvent =
  | { type: 'SETUP_UPDATED' }
  | { type: 'DEPLOY_UPDATED'; unitId: string; to: GridCoord; swappedWithUnitId?: string }
  | { type: 'ROUND_STARTED'; roundNumber: number; queue: string[] }
  | { type: 'UNIT_TURN_STARTED'; unitId: string; roundNumber: number; isDisabled: boolean }
  | { type: 'UNIT_MOVED'; unitId: string; team: TeamId; path: GridCoord[]; from: GridCoord; to: GridCoord }
  | { type: 'DAMAGE_APPLIED'; attackerId: string; targetId: string; amount: number; trueDamage: boolean; dodged?: boolean; redirectedToSummonId?: string }
  | { type: 'HEAL_APPLIED'; sourceId: string; targetId: string; amount: number }
  | { type: 'SHIELD_APPLIED'; sourceId: string; targetId: string; amount: number }
  | { type: 'STATUS_APPLIED'; targetId: string; status: StatusEffectType; label: string }
  | { type: 'SPEED_MODIFIED'; targetId: string; rankDelta: number; effectiveSpeed: number; label: string }
  | { type: 'BASIC_ATTACK_USED'; attackerId: string; targetId: string; damage: number }
  | { type: 'SKILL_USED'; attackerId: string; skillName: string; targetCoord: GridCoord; affectedUnitIds: string[] }
  | { type: 'PASSIVE_TRIGGERED'; unitId: string; passiveName: string; isActive: boolean }
  | { type: 'UNIT_ELIMINATED'; unitId: string; team: TeamId }
  | { type: 'UNIT_TURN_ENDED'; unitId: string; roundNumber: number }
  | { type: 'BATTLE_ENDED'; winner: TeamId };

export interface CommandResult {
  state: BattleState;
  events: BattleEvent[];
  error?: string;
}

export interface BattleHeroSummary {
  unitId: string;
  name: string;
  team: TeamId;
  role: UnitRole;
  hp: number;
  maxHp: number;
  isAlive: boolean;
  controllerSlot: PlayerSlotId;
  stats: UnitBattleStats;
}

export interface BattleResultSummary {
  winner: TeamId;
  mode: GameMode;
  totalRounds: number;
  teamASurvivors: number;
  teamBSurvivors: number;
  heroSummaries: BattleHeroSummary[];
}
