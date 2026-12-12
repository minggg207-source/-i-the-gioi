import test from 'node:test';
import assert from 'node:assert/strict';
import { CharacterDatabase } from '../engine/database/CharacterDatabase';
import { VisualAssetManager } from './VisualAssetManager';
import { VisualResolver } from './VisualResolver';
import { ChibiAnimationState, VisualContext } from './types/visual.types';

const ALL_STATES: ChibiAnimationState[] = [
  'IDLE',
  'MOVE',
  'BASIC_ATTACK',
  'SKILL',
  'PASSIVE_EFFECT',
  'HIT',
  'DEFEAT',
];

test('1. 19/19 Hero ID Parity: mỗi nhân vật Norman có đúng 1 HeroVisualProfile liên kết qua heroId', () => {
  const heroes = CharacterDatabase.getAllCharacters();
  const profiles = VisualResolver.getAllProfiles();
  assert.equal(heroes.length, 19);
  assert.equal(profiles.length, 19);

  for (const hero of heroes) {
    assert.equal(VisualResolver.hasProfile(hero.id), true, `Thiếu visual profile cho ${hero.id}`);
    const profile = VisualResolver.getProfile(hero.id);
    assert.equal(profile.heroId, hero.id);
    for (const anim of ALL_STATES) {
      assert.ok(profile.chibiAnimations[anim], `${hero.id} thiếu animation ${anim}`);
      assert.ok(profile.chibiAnimations[anim].durationMs > 0);
    }
  }
});

test('2. VisualResolver tự động chuyển Normal Form ngoài trận và Chibi Form trong chiến đấu', () => {
  const normalContexts: VisualContext[] = [
    'LOBBY',
    'CHARACTER_LIST',
    'PROFILE',
    'SKILL_DETAIL',
    'SETUP',
    'RESULT',
  ];
  const chibiContexts: VisualContext[] = ['DEPLOYMENT', 'BATTLE'];

  for (const ctx of normalContexts) {
    const res = VisualResolver.resolve('butterfly', ctx);
    assert.equal(res.form, 'NORMAL', `Ngữ cảnh ${ctx} phải dùng NORMAL`);
    assert.equal(res.heroId, 'butterfly');
  }

  for (const ctx of chibiContexts) {
    const res = VisualResolver.resolve('butterfly', ctx);
    assert.equal(res.form, 'CHIBI', `Ngữ cảnh ${ctx} phải dùng CHIBI`);
    assert.equal(res.heroId, 'butterfly');
  }
});

test('3. Fallback an toàn khi heroId không hợp lệ hoặc thiếu tài sản ảnh', () => {
  const unknown = VisualResolver.resolve('unknown_hero_xyz', 'BATTLE');
  assert.equal(unknown.form, 'CHIBI');
  assert.equal(unknown.usedFallback, true);
  assert.ok(unknown.profile.heroId.length > 0);
});

test('4. VisualAssetManager lazy-load riêng Normal ngoài trận và tối đa 6 Chibi trong trận', async () => {
  VisualAssetManager.clearCache();
  await VisualAssetManager.preloadNormalRoster(['butterfly', 'violet', 'alice']);
  assert.equal(VisualAssetManager.getCacheSize('NORMAL'), 3);
  assert.equal(VisualAssetManager.getCacheSize('CHIBI'), 0);

  await VisualAssetManager.preloadBattleChibiSquad([
    'butterfly',
    'raiven',
    'angela',
    'violet',
    'alan',
    'windy',
    'omega', // Tham số dư thứ 7 phải bị lọc chỉ nạp 6 tướng trận đấu
  ]);
  assert.equal(VisualAssetManager.getCacheSize('CHIBI'), 6);
  assert.ok(VisualAssetManager.getCached('butterfly', 'CHIBI'));
  assert.equal(VisualAssetManager.getCached('omega', 'CHIBI'), null);
});

test('5. Nhân vật thử nghiệm Butterfly đã đánh dấu pilotVerified và giữ nguyên dữ liệu chiến đấu gốc', () => {
  const butterfly = CharacterDatabase.getCharacterById('butterfly');
  const visual = VisualResolver.resolve('butterfly', 'BATTLE');
  assert.equal(visual.profile.visualMetadata.pilotVerified, true);
  assert.equal(butterfly.maxHp, 14);
  assert.equal(butterfly.baseSpeed, 17);
  assert.equal(butterfly.skill.name, 'Kiếm Vũ Bóng Đêm');
});
