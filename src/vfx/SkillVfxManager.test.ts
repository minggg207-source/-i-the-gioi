import test from 'node:test';
import assert from 'node:assert/strict';
import { CharacterDatabase } from '../engine/database/CharacterDatabase';
import { SkillVfxManager } from './SkillVfxManager';
import { TOY_PERSONALITIES } from '../visual/renderers/toyPersonality';

test('Fantasy Toy: cả 19 nhân vật đều có cá tính và bạn đồng hành riêng', () => {
  const allHeroes = CharacterDatabase.getAllCharacters();
  assert.equal(allHeroes.length, 19);
  for (const hero of allHeroes) {
    assert.ok(TOY_PERSONALITIES[hero.id], `Thiếu cá tính cho ${hero.id}`);
  }
  const toys = Object.values(TOY_PERSONALITIES);
  assert.equal(new Set(toys.map((t) => t.companion)).size, 19);
  assert.equal(new Set(toys.map((t) => t.title)).size, 19);
});

test('Butterfly Skill VFX descriptors separate Basic Attack, Skill, and Passive phases', () => {
  const basic = SkillVfxManager.getDescriptor('butterfly', 'BASIC_ATTACK');
  const skill = SkillVfxManager.getDescriptor('butterfly', 'SKILL');
  const passive = SkillVfxManager.getDescriptor('butterfly', 'PASSIVE');

  assert.deepEqual(basic.phases, ['CAST', 'IMPACT', 'END']);
  assert.deepEqual(skill.phases, ['CAST', 'PROJECTILE', 'IMPACT', 'END']);
  assert.deepEqual(passive.phases, ['CAST', 'STATUS', 'END']);

  assert.ok(skill.particleBudget > basic.particleBudget);
  assert.ok(skill.totalDurationMs > basic.totalDurationMs);
});

test('SkillVfxManager enforces particle budget cap and cleans up allocations safely', () => {
  const manager = new SkillVfxManager(null, {
    maxConcurrentParticles: 20,
    maxAfterimagesPerDash: 2,
    defaultParticleLifetimeMs: 300,
  });

  assert.equal(manager.getActiveParticleCount(), 0);
  const first = manager.allocateParticleSlots(14);
  assert.equal(first, 14);
  const second = manager.allocateParticleSlots(12);
  assert.equal(second, 6);
  assert.equal(manager.getActiveParticleCount(), 20);

  const overflow = manager.allocateParticleSlots(5);
  assert.equal(overflow, 0);

  manager.releaseParticleSlots(25);
  assert.equal(manager.getActiveParticleCount(), 0);
  manager.destroy();
});

test('Butterfly gameplay stats and skills remain 100% unchanged after visual upgrade', () => {
  const butterfly = CharacterDatabase.getCharacterById('butterfly');
  assert.equal(butterfly.maxHp, 14);
  assert.equal(butterfly.baseSpeed, 17);
  assert.equal(butterfly.basicAttack.damage, 1);
  assert.equal(butterfly.basicAttack.range, 1);
  assert.equal(butterfly.skill.damage, 3);
  assert.equal(butterfly.skill.subsequentDamage, 2);
  assert.equal(butterfly.skill.range, 2);
  assert.equal(butterfly.skill.cooldown, 2);
});
