import { GridCoord, TeamId } from '../../engine/types/battle.types';

export type VfxPhase = 'CAST' | 'PROJECTILE' | 'IMPACT' | 'AREA' | 'STATUS' | 'END';

export type VfxActionCategory = 'BASIC_ATTACK' | 'SKILL' | 'PASSIVE' | 'STATUS' | 'SELECTION';

export interface VfxPoint {
  x: number;
  y: number;
}

export interface VfxBudgetConfig {
  maxConcurrentParticles: number;
  maxAfterimagesPerDash: number;
  defaultParticleLifetimeMs: number;
}

export const DEFAULT_VFX_BUDGET: VfxBudgetConfig = {
  maxConcurrentParticles: 48,
  maxAfterimagesPerDash: 3,
  defaultParticleLifetimeMs: 420,
};

export interface SkillVfxDescriptor {
  heroId: string;
  category: VfxActionCategory;
  phases: VfxPhase[];
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  particleBudget: number;
  totalDurationMs: number;
}

export interface ButterflySkillPlayInput {
  casterPos: VfxPoint;
  dashFromPos?: VfxPoint;
  dashToPos?: VfxPoint;
  targetPos: VfxPoint;
  team: TeamId;
  hitCount?: number;
}

export interface ButterflyBasicPlayInput {
  attackerPos: VfxPoint;
  targetPos: VfxPoint;
  team: TeamId;
}

export interface BatchedActionContext {
  skillEvents: Array<{
    attackerId: string;
    skillName: string;
    targetCoord: GridCoord;
    affectedUnitIds: string[];
  }>;
  basicEvents: Array<{
    attackerId: string;
    targetId: string;
    damage: number;
  }>;
  moveEvents: Array<{
    unitId: string;
    from: GridCoord;
    to: GridCoord;
    path: GridCoord[];
  }>;
}
