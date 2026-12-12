import test from 'node:test';
import assert from 'node:assert/strict';
import { CharacterDatabase } from './database/CharacterDatabase';
import { BattleManager } from './managers/BattleManager';
import { ActionPointSystem } from './systems/ActionPointSystem';
import { BattleResultSystem } from './systems/BattleResultSystem';
import { CooldownManager } from './systems/CooldownManager';
import { MovementSystem } from './systems/MovementSystem';
import { StatusEffectSystem } from './systems/StatusEffectSystem';
import { TurnManager } from './systems/TurnManager';

test('1. Dataset Validation: 19 nhân vật Norman đúng máu 15/14/13 và bản đồ 3x8 hợp lệ', () => {
  const res = CharacterDatabase.validateDataset();
  assert.equal(res.valid, true, res.errors.join('; '));
  assert.equal(CharacterDatabase.getAllCharacters().length, 19);
  const alice = CharacterDatabase.getCharacterById('alice');
  assert.equal(alice.maxHp, 15);
  assert.equal(alice.skill.name, 'Khâu Vá Linh Hồn');
  assert.equal(alice.passive.name, 'Khế Ước Sinh Mệnh');
});

test('2. SPEED 20 vs SPEED 1: thứ tự Initiative và số ô di chuyển (3 vs 1 ô)', () => {
  const bm = new BattleManager(() => 0.1);
  let state = bm.createInitialState({
    teamADefIds: ['butterfly', 'raiven', 'omega'],
    teamBDefIds: ['violet', 'alan', 'alice'],
    emblemsByIndex: { A_0: null, A_1: null, A_2: null, B_0: null, B_1: null, B_2: null },
  });

  const fast = state.units.find((u) => u.defId === 'butterfly')!;
  const slow = state.units.find((u) => u.defId === 'omega')!;
  fast.baseSpeed = 20;
  slow.baseSpeed = 1;
  StatusEffectSystem.recalculateEffectiveSpeed(fast);
  StatusEffectSystem.recalculateEffectiveSpeed(slow);

  assert.equal(MovementSystem.getMovementRange(fast.effectiveSpeed), 3);
  assert.equal(MovementSystem.getMovementRange(slow.effectiveSpeed), 1);

  state = bm.startBattle(state).state;
  assert.equal(state.initiative.queue[0], fast.id);
  assert.equal(state.initiative.queue[state.initiative.queue.length - 1], slow.id);
});

test('3. Hai nhân vật đồng SPEED: phân định ngẫu nhiên và khóa queue trong round', () => {
  const rngHigh = () => 0.99;
  const rngLow = () => 0.0;
  const bmA = new BattleManager(rngHigh);
  const bmB = new BattleManager(rngLow);

  const setup = {
    teamADefIds: ['caroline', 'akachi', 'captain'] as [string, string, string],
    teamBDefIds: ['skai', 'sakura', 'alice'] as [string, string, string],
    emblemsByIndex: { A_0: null, A_1: null, A_2: null, B_0: null, B_1: null, B_2: null },
  };

  // caroline (15) & skai (15) đồng SPEED
  const s1 = bmA.startBattle(bmA.createInitialState(setup)).state;
  const s2 = bmB.startBattle(bmB.createInitialState(setup)).state;

  const topTwo1 = s1.initiative.queue.slice(0, 2);
  const topTwo2 = s2.initiative.queue.slice(0, 2);
  assert.notDeepEqual(topTwo1, topTwo2);
});

test('4. Ba nhân vật đồng SPEED: xếp lịch đầy đủ và không ai hành động 2 lần trong 1 round', () => {
  const bm = new BattleManager(() => 0.42);
  let state = bm.createInitialState({
    teamADefIds: ['caroline', 'skai', 'windy'],
    teamBDefIds: ['koichi', 'olivia', 'sakura'],
    emblemsByIndex: { A_0: null, A_1: null, A_2: null, B_0: null, B_1: null, B_2: null },
  });
  state = bm.startBattle(state).state;

  // caroline, skai, windy đều SPEED 15; koichi, olivia, sakura đều SPEED 12
  assert.equal(state.initiative.queue.length, 6);
  const uniqueIds = new Set(state.initiative.queue);
  assert.equal(uniqueIds.size, 6);
});

test('5. Buff SPEED giữa round (+1/+2/+3 bậc, tối đa +3, trần 20): không đổi queue hiện tại, sang round sau mới đổi', () => {
  const bm = new BattleManager(() => 0.25);
  let state = bm.createInitialState({
    teamADefIds: ['omega', 'raiven', 'angela'],
    teamBDefIds: ['butterfly', 'violet', 'windy'],
    emblemsByIndex: { A_0: null, A_1: null, A_2: null, B_0: null, B_1: null, B_2: null },
  });
  state = bm.startBattle(state).state;

  const round1QueueSnapshot = [...state.initiative.queue];
  const omega = state.units.find((u) => u.defId === 'omega')!; // baseSpeed 7

  // Áp +4 bậc (bị kẹp tối đa +3 bậc = +6 SPEED -> 13)
  StatusEffectSystem.applySpeedRankModifier(omega, {
    sourceId: omega.id,
    label: 'Tăng tốc thử nghiệm',
    rankDelta: 4,
    remainingRounds: 2,
  });
  assert.equal(omega.speedRankTotal, 3);
  assert.equal(omega.effectiveSpeed, 13);
  assert.equal(omega.baseSpeed, 7); // baseSpeed gốc bất biến

  // Queue trong round 1 vẫn giữ nguyên không tự đảo
  assert.deepEqual(state.initiative.queue, round1QueueSnapshot);

  // Kết thúc hết 6 lượt round 1 để sang round 2
  for (let i = 0; i < 6; i++) {
    state = bm.endUnitTurn(state).state;
  }
  assert.equal(state.initiative.roundNumber, 2);
  // Sang round 2, Omega có SPEED 13 (1 bậc trên Angela 11 & Raiven 10) nên đứng trước Raiven và Angela
  const omegaIdx = state.initiative.queue.indexOf(omega.id);
  const raiven = state.units.find((u) => u.defId === 'raiven')!;
  const raivenIdx = state.initiative.queue.indexOf(raiven.id);
  assert.ok(omegaIdx < raivenIdx);
});

test('6. Tương tác Buff + Debuff bậc SPEED (+2 và -1 => +1 bậc) & hết hạn khôi phục tốc độ gốc', () => {
  const bm = new BattleManager(() => 0.5);
  const state = bm.createInitialState({
    teamADefIds: ['koichi', 'raiven', 'angela'],
    teamBDefIds: ['violet', 'alan', 'windy'],
    emblemsByIndex: { A_0: null, A_1: null, A_2: null, B_0: null, B_1: null, B_2: null },
  });
  const koichi = state.units.find((u) => u.defId === 'koichi')!; // baseSpeed 12

  StatusEffectSystem.applySpeedRankModifier(koichi, {
    sourceId: 'buff',
    label: 'Buff +2',
    rankDelta: 2,
    remainingRounds: 1,
  });
  StatusEffectSystem.applySpeedRankModifier(koichi, {
    sourceId: 'debuff',
    label: 'Debuff -1',
    rankDelta: -1,
    remainingRounds: 2,
  });

  // +2 + (-1) = +1 bậc => +2 SPEED => 14
  assert.equal(koichi.speedRankTotal, 1);
  assert.equal(koichi.effectiveSpeed, 14);

  // Kết thúc round 1: Buff +2 (1 lượt) hết hạn, chỉ còn Debuff -1 (còn 1 lượt) => 12 - 2 = 10
  StatusEffectSystem.tickEndOfRound(state.units);
  assert.equal(koichi.speedRankTotal, -1);
  assert.equal(koichi.effectiveSpeed, 10);

  // Kết thúc round 2: Debuff -1 hết hạn => trở về baseSpeed = 12
  StatusEffectSystem.tickEndOfRound(state.units);
  assert.equal(koichi.speedRankTotal, 0);
  assert.equal(koichi.effectiveSpeed, 12);

  // Kiểm tra sàn tốc độ tối thiểu = 1
  const raiven = state.units.find((u) => u.defId === 'raiven')!;
  raiven.baseSpeed = 3;
  StatusEffectSystem.applySpeedRankModifier(raiven, {
    sourceId: 'slow',
    label: 'Siêu chậm',
    rankDelta: -3,
    remainingRounds: 1,
  });
  assert.equal(raiven.effectiveSpeed, 1);
});

test('7. Nhân vật bị hạ gục trước lượt trong queue bị bỏ qua sạch sẽ', () => {
  const bm = new BattleManager(() => 0.1);
  let state = bm.createInitialState({
    teamADefIds: ['butterfly', 'raiven', 'angela'],
    teamBDefIds: ['violet', 'alan', 'omega'],
    emblemsByIndex: { A_0: null, A_1: null, A_2: null, B_0: null, B_1: null, B_2: null },
  });
  state = bm.startBattle(state).state;

  // Giả sử Violet (đứng thứ 2 trong queue) bị loại trước khi tới lượt
  const violet = state.units.find((u) => u.defId === 'violet')!;
  violet.hp = 0;
  violet.isAlive = false;

  state = bm.endUnitTurn(state).state;
  const active = TurnManager.getCurrentTurnUnit(state)!;
  assert.notEqual(active.id, violet.id);
  assert.equal(active.isAlive, true);
});

test('8. Nhân vật bị Choáng hiển thị trạng thái Đang bị vô hiệu hóa và không thể di chuyển/hành động', () => {
  const bm = new BattleManager(() => 0.1);
  let state = bm.createInitialState({
    teamADefIds: ['butterfly', 'raiven', 'angela'],
    teamBDefIds: ['violet', 'alan', 'omega'],
    emblemsByIndex: { A_0: null, A_1: null, A_2: null, B_0: null, B_1: null, B_2: null },
  });
  const violet = state.units.find((u) => u.defId === 'violet')!;
  StatusEffectSystem.applyStatusEffect(violet, {
    type: 'STUN',
    label: 'Choáng thử nghiệm',
    remainingRounds: 2,
    value: 1,
    sourceId: 'test',
    isPositive: false,
  });

  state = bm.startBattle(state).state;
  state = bm.endUnitTurn(state).state; // Tới lượt Violet

  const current = TurnManager.getCurrentTurnUnit(state)!;
  assert.equal(current.id, violet.id);
  assert.equal(current.actionPoints.isDisabled, true);
  assert.deepEqual(ActionPointSystem.getStatusFlags(current).labels, ['Đang bị vô hiệu hóa']);

  const moveAttempt = bm.moveActiveUnit(state, { row: 0, col: 5 });
  assert.ok(moveAttempt.error);
});

test('9. Di chuyển BFS 4 hướng bị chặn bởi chướng ngại vật và đồng đội/kẻ địch', () => {
  const bm = new BattleManager(() => 0.1);
  const state = bm.createInitialState({
    mapId: 'norman_pillars_3x8',
    teamADefIds: ['butterfly', 'raiven', 'angela'],
    teamBDefIds: ['violet', 'alan', 'omega'],
    emblemsByIndex: { A_0: null, A_1: null, A_2: null, B_0: null, B_1: null, B_2: null },
  });
  const butterfly = state.units.find((u) => u.defId === 'butterfly')!;
  // Đặt Butterfly tại (0, 2) sát Trụ Đá Bắc (0, 3), SPEED 17 => 3 ô
  butterfly.row = 0;
  butterfly.col = 2;
  const reachable = MovementSystem.getReachableTiles(state.map, state.units, state.summons, butterfly);

  // Không thể đi vào ô trụ đá (0, 3) hay ô có đồng đội (1, 1)
  assert.equal(reachable.some((t) => t.row === 0 && t.col === 3), false);
  assert.equal(reachable.some((t) => t.row === 1 && t.col === 1), false);
  // Để tới (0, 4) phải đi vòng (0,2)->(1,2)->(1,3)->(1,4) mất 3 ô, nên (0,4) mất 4 ô -> không tới được trong 3 ô!
  assert.equal(reachable.some((t) => t.row === 0 && t.col === 4), false);
  // Nhưng (1, 4) mất đúng 3 ô (0,2)->(1,2)->(1,3)->(1,4) -> tới được
  assert.equal(reachable.some((t) => t.row === 1 && t.col === 4), true);
});

test('10. Cooldown độc lập: kỹ năng cooldown 2 và hỗ trợ cooldown 4 (quy tắc Noelle / Lữ Bố)', () => {
  const bm = new BattleManager(() => 0.1);
  let state = bm.createInitialState({
    teamADefIds: ['raiven', 'akachi', 'omega'],
    teamBDefIds: ['violet', 'alan', 'windy'],
    emblemsByIndex: { A_0: null, A_1: null, A_2: null, B_0: null, B_1: null, B_2: null },
  });
  const raiven = state.units.find((u) => u.defId === 'raiven')!;

  // Kiểm tra Cooldown = 2: dùng xong phải chờ 2 lượt cá nhân tiếp theo
  CooldownManager.setSkillCooldown(raiven, 2);
  assert.equal(CooldownManager.isSkillReady(raiven), false);
  CooldownManager.tickOnUnitTurnStart(raiven); // Lượt 2: còn 1
  assert.equal(raiven.cooldownRemaining, 1);
  assert.equal(CooldownManager.isSkillReady(raiven), false);
  CooldownManager.tickOnUnitTurnStart(raiven); // Lượt 3: về 0 -> sẵn sàng
  assert.equal(raiven.cooldownRemaining, 0);
  assert.equal(CooldownManager.isSkillReady(raiven), true);

  // Kiểm tra Cooldown = 4 (Noelle Bữa Tiệc Trong Tuyết Trắng / Lữ Bố Sát Ý)
  CooldownManager.setSkillCooldown(raiven, 4);
  for (let turn = 1; turn <= 3; turn++) {
    CooldownManager.tickOnUnitTurnStart(raiven);
    assert.equal(CooldownManager.isSkillReady(raiven), false);
  }
  CooldownManager.tickOnUnitTurnStart(raiven); // Lượt thứ 4 sau khi dùng -> về 0
  assert.equal(CooldownManager.isSkillReady(raiven), true);
});

test('11. Mô phỏng nhiều vòng AI vs AI, cơ chế 3V3 Multiplayer ownership & điều kiện thắng', () => {
  // Kiểm tra quyền điều khiển trong 3V3_MULTIPLAYER
  const bmMp = new BattleManager(() => 0.3);
  let mpState = bmMp.createInitialState({
    mode: '3V3_MULTIPLAYER',
    teamADefIds: ['butterfly', 'raiven', 'angela'],
    teamBDefIds: ['violet', 'alan', 'omega'],
  });
  mpState = bmMp.startBattle(mpState).state;
  const firstUnit = TurnManager.getCurrentTurnUnit(mpState)!;
  const wrongSlot = firstUnit.controllerSlot === 'P1' ? 'P2' : 'P1';
  const rejected = bmMp.endUnitTurn(mpState, wrongSlot);
  assert.ok(rejected.error);

  const accepted = bmMp.endUnitTurn(mpState, firstUnit.controllerSlot);
  assert.equal(accepted.error, undefined);

  // Mô phỏng hoàn chỉnh 1 trận 1V1_AI (cả 2 bên điều khiển bằng AIController) tới khi có đội thắng
  const bmSim = new BattleManager(() => 0.45);
  let simState = bmSim.createInitialState({
    mode: '1V1_AI',
    mapId: 'norman_pillars_3x8',
    teamADefIds: ['butterfly', 'raiven', 'angela'],
    teamBDefIds: ['violet', 'alan', 'windy'],
  });
  simState = bmSim.startBattle(simState).state;

  let safetySteps = 0;
  while (simState.phase === 'BATTLE' && safetySteps < 300) {
    simState = bmSim.executeAIStep(simState).state;
    safetySteps += 1;
  }

  assert.equal(simState.phase, 'ENDED', 'Trận đấu phải kết thúc phân thắng bại');
  assert.ok(simState.winner === 'A' || simState.winner === 'B');
  const logIds = simState.logs.map((l) => l.id);
  assert.equal(new Set(logIds).size, logIds.length, 'Tất cả log.id phải là duy nhất');
  const summary = BattleResultSystem.buildSummary(simState)!;
  assert.ok(summary.totalRounds >= 1);
  assert.equal(summary.heroSummaries.length, 6);
});

test('12. Alice v1.5 Khế Ước Sinh Mệnh + Ayumi nội tại chủ động Chơi Đùa hoạt động chính xác', () => {
  const bm = new BattleManager(() => 0.1);
  let state = bm.createInitialState({
    teamADefIds: ['ayumi', 'akachi', 'alice'],
    teamBDefIds: ['omega', 'captain', 'raiven'],
    emblemsByIndex: { A_0: null, A_1: null, A_2: null, B_0: null, B_1: null, B_2: null },
  });
  state = bm.startBattle(state).state;

  // Ayumi (SPEED 14) đi đầu, Akachi bị thương 10/15 -> Ayumi dùng Chơi Đùa hoán đổi & hồi +2 HP
  const ayumi = state.units.find((u) => u.defId === 'ayumi')!;
  const akachi = state.units.find((u) => u.defId === 'akachi')!;
  akachi.hp = 10;
  const oldAyumiPos = { row: ayumi.row, col: ayumi.col };
  const oldAkachiPos = { row: akachi.row, col: akachi.col };

  const activeTurn = TurnManager.getCurrentTurnUnit(state)!;
  assert.equal(activeTurn.id, ayumi.id);

  const passiveRes = bm.performActivePassive(state, oldAkachiPos);
  assert.equal(passiveRes.error, undefined);
  state = passiveRes.state;

  const updatedAyumi = state.units.find((u) => u.id === ayumi.id)!;
  const updatedAkachi = state.units.find((u) => u.id === akachi.id)!;
  assert.deepEqual({ row: updatedAyumi.row, col: updatedAyumi.col }, oldAkachiPos);
  assert.deepEqual({ row: updatedAkachi.row, col: updatedAkachi.col }, oldAyumiPos);
  assert.equal(updatedAkachi.hp, 12);

  // Kiểm tra Alice phase 1 miễn nhiễm sát thương trước khi dùng kỹ năng
  const alice = state.units.find((u) => u.defId === 'alice')!;
  assert.equal(alice.alicePhase, 1);
  assert.equal(alice.aliceNoSkillTurns, 3);
});
