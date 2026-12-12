import { useEffect, useState } from 'react';
import { ArrowLeft, Bot, Check, Shield, Sparkles, Swords, Users } from 'lucide-react';
import { CharacterDatabase } from '../../engine/database/CharacterDatabase';
import { MovementSystem } from '../../engine/systems/MovementSystem';
import { BattleSetupConfig, GameMode, TeamId } from '../../engine/types/battle.types';
import { VisualAssetManager } from '../../visual/VisualAssetManager';
import { NormalPortraitRenderer } from '../../visual/renderers/NormalPortraitRenderer';
import { HeroBadgeIcon } from '../components/HeroBadgeIcon';

interface SetupScreenProps {
  initialConfig: BattleSetupConfig;
  onConfirm: (config: BattleSetupConfig) => void;
  onBackToTitle: () => void;
}

export function SetupScreen({ initialConfig, onConfirm, onBackToTitle }: SetupScreenProps) {
  const allHeroes = CharacterDatabase.getAllCharacters();
  const allMaps = CharacterDatabase.getAllMaps();
  const allEmblems = CharacterDatabase.getAllEmblems();
  const presets = CharacterDatabase.getAllPresets();

  useEffect(() => {
    void VisualAssetManager.preloadNormalRoster(allHeroes.map((h) => h.id));
  }, [allHeroes]);

  const [mode, setMode] = useState<GameMode>(initialConfig.mode);
  const [mapId, setMapId] = useState<string>(initialConfig.mapId);
  const [teamA, setTeamA] = useState<[string, string, string]>([...initialConfig.teamADefIds]);
  const [teamB, setTeamB] = useState<[string, string, string]>([...initialConfig.teamBDefIds]);
  const [signaturesEnabled, setSignaturesEnabled] = useState<boolean>(
    Boolean(initialConfig.signaturesEnabled)
  );
  const [emblemsByIndex, setEmblemsByIndex] = useState<Record<string, string | null>>(() => {
    const init: Record<string, string | null> = {};
    initialConfig.teamADefIds.forEach((id, i) => {
      init[`A_${i}`] =
        initialConfig.emblemsByIndex?.[`A_${i}`] ??
        CharacterDatabase.getCharacterById(id).recommendedEmblemId;
    });
    initialConfig.teamBDefIds.forEach((id, i) => {
      init[`B_${i}`] =
        initialConfig.emblemsByIndex?.[`B_${i}`] ??
        CharacterDatabase.getCharacterById(id).recommendedEmblemId;
    });
    return init;
  });

  const [activeSlot, setActiveSlot] = useState<{ team: TeamId; index: number }>({
    team: 'A',
    index: 0,
  });

  const selectedHeroId =
    activeSlot.team === 'A' ? teamA[activeSlot.index] : teamB[activeSlot.index];
  const selectedHero = CharacterDatabase.getCharacterById(selectedHeroId);
  const activeEmblemKey = `${activeSlot.team}_${activeSlot.index}`;
  const activeEmblemId = emblemsByIndex[activeEmblemKey] ?? null;

  const handleAssignHero = (heroId: string) => {
    if (activeSlot.team === 'A') {
      if (teamA.includes(heroId)) return;
      const next: [string, string, string] = [...teamA] as [string, string, string];
      next[activeSlot.index] = heroId;
      setTeamA(next);
    } else {
      if (teamB.includes(heroId)) return;
      const next: [string, string, string] = [...teamB] as [string, string, string];
      next[activeSlot.index] = heroId;
      setTeamB(next);
    }
    const def = CharacterDatabase.getCharacterById(heroId);
    setEmblemsByIndex((prev) => ({
      ...prev,
      [activeEmblemKey]: def.recommendedEmblemId,
    }));
  };

  const applyPreset = (presetId: string) => {
    const p = presets.find((item) => item.id === presetId);
    if (!p) return;
    setTeamA([...p.teamA] as [string, string, string]);
    setTeamB([...p.teamB] as [string, string, string]);
    const nextEmblems: Record<string, string | null> = {};
    p.teamA.forEach((id, i) => {
      nextEmblems[`A_${i}`] = CharacterDatabase.getCharacterById(id).recommendedEmblemId;
    });
    p.teamB.forEach((id, i) => {
      nextEmblems[`B_${i}`] = CharacterDatabase.getCharacterById(id).recommendedEmblemId;
    });
    setEmblemsByIndex(nextEmblems);
  };

  const currentTeamIds = activeSlot.team === 'A' ? teamA : teamB;

  return (
    <div
      data-testid="setup-screen"
      className="h-screen w-full overflow-hidden bg-[#090e1c] text-slate-100 flex flex-col"
    >
      {/* Header */}
      <header className="shrink-0 h-14 px-5 border-b border-slate-800 bg-[#0d1426] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToTitle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Màn hình chính</span>
          </button>
          <div>
            <h1 className="font-display text-base font-bold tracking-wider text-slate-50">
              CHỌN CHẾ ĐỘ &amp; ĐỘI HÌNH 3v3
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="hidden lg:inline-flex items-center px-2.5 py-1 rounded border border-slate-700 bg-slate-900/90 hover:border-amber-500/60 text-[11px] font-medium text-slate-300 cursor-pointer"
            >
              {preset.name}
            </button>
          ))}
          <button
            type="button"
            data-testid="enter-deployment-btn"
            onClick={() =>
              onConfirm({
                mode,
                mapId,
                teamADefIds: teamA,
                teamBDefIds: teamB,
                emblemsByIndex,
                signaturesEnabled,
              })
            }
            className="inline-flex items-center gap-2 px-5 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs tracking-wide cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            <span>Vào sân triển khai (3×8)</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-3 p-4 overflow-hidden">
        {/* Cột trái: Chế độ, Bản đồ & 2 đội 3v3 */}
        <div className="col-span-4 flex flex-col gap-3 min-h-0 overflow-y-auto pr-1">
          {/* Chọn chế độ */}
          <section className="rounded-lg border border-slate-800 bg-[#0f172a] p-3">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              1. Chế độ chiến đấu
            </h2>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="mode-1v1-ai"
                onClick={() => setMode('1V1_AI')}
                className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                  mode === '1V1_AI'
                    ? 'border-amber-500 bg-amber-500/10 text-amber-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Bot className="w-3.5 h-3.5 text-amber-400" />
                  <span>1V1 vs AI</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Bạn cầm 3 tướng đấu AI</p>
              </button>

              <button
                type="button"
                data-testid="mode-1v1-local"
                onClick={() => setMode('1V1_LOCAL')}
                className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                  mode === '1V1_LOCAL'
                    ? 'border-sky-500 bg-sky-500/10 text-sky-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Swords className="w-3.5 h-3.5 text-sky-400" />
                  <span>1V1 Cục bộ</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">2 người điều khiển 2 đội</p>
              </button>

              <button
                type="button"
                data-testid="mode-3v3-mp"
                onClick={() => setMode('3V3_MULTIPLAYER')}
                className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                  mode === '3V3_MULTIPLAYER'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span>3V3 6-Player</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">P1–P6 mỗi người 1 tướng</p>
              </button>
            </div>
          </section>

          {/* Bản đồ & Trấn */}
          <section className="rounded-lg border border-slate-800 bg-[#0f172a] p-3">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              2. Đấu trường 3×8 &amp; Trấn phái
            </h2>
            <div className="grid grid-cols-2 gap-2 mb-2.5">
              {allMaps.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMapId(m.id)}
                  className={`p-2 rounded border text-left cursor-pointer ${
                    mapId === m.id
                      ? 'border-sky-500 bg-sky-950/50 text-sky-100'
                      : 'border-slate-700 bg-slate-900/60 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold truncate">{m.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {m.obstacles.length > 0 ? `${m.obstacles.length} trụ đá cản đường` : 'Sân phẳng không vật cản'}
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSignaturesEnabled((v) => !v)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded border text-xs cursor-pointer ${
                signaturesEnabled
                  ? 'border-amber-500/80 bg-amber-500/10 text-amber-200'
                  : 'border-slate-700 bg-slate-900/60 text-slate-300'
              }`}
            >
              <span className="flex items-center gap-2 font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Kích hoạt Trấn Nhân Vật (Đấu trường)</span>
              </span>
              <span className="font-mono-num text-[11px] font-bold">
                {signaturesEnabled ? 'ĐANG BẬT' : 'ĐANG TẮT'}
              </span>
            </button>
          </section>

          {/* 6 vị trí 2 đội */}
          <section className="rounded-lg border border-slate-800 bg-[#0f172a] p-3 flex-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              3. Chọn vị trí để gán nhân vật
            </h2>
            <div className="space-y-3">
              {(['A', 'B'] as TeamId[]).map((team) => {
                const list = team === 'A' ? teamA : teamB;
                const isTeamA = team === 'A';
                return (
                  <div key={team}>
                    <div
                      className={`text-[11px] font-bold uppercase tracking-wider mb-1.5 ${
                        isTeamA ? 'text-sky-400' : 'text-rose-400'
                      }`}
                    >
                      Đội {team} {isTeamA ? '(Xanh)' : mode === '1V1_AI' ? '(Đỏ · AI)' : '(Đỏ)'}
                    </div>
                    <div className="space-y-1.5">
                      {list.map((defId, idx) => {
                        const hero = CharacterDatabase.getCharacterById(defId);
                        const isSelected = activeSlot.team === team && activeSlot.index === idx;
                        const slotTag =
                          mode === '3V3_MULTIPLAYER'
                            ? `P${team === 'A' ? idx + 1 : idx + 4}`
                            : team === 'A'
                            ? `A${idx + 1}`
                            : mode === '1V1_AI'
                            ? `AI${idx + 1}`
                            : `B${idx + 1}`;
                        return (
                          <button
                            key={`${team}_${idx}`}
                            type="button"
                            onClick={() => setActiveSlot({ team, index: idx })}
                            className={`w-full flex items-center justify-between p-2 rounded border text-left transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-amber-400 bg-slate-800'
                                : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <HeroBadgeIcon
                                heroId={hero.id}
                                context="SETUP"
                                shortCode={hero.shortCode}
                                accentColor={hero.accentColor}
                                team={team}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-100 truncate">
                                  <span className="font-mono-num text-[10px] text-amber-400 mr-1.5">
                                    [{slotTag}]
                                  </span>
                                  {hero.name}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {hero.role} · HP {hero.maxHp} · SPD {hero.baseSpeed}
                                </div>
                              </div>
                            </div>
                            {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Cột giữa: Danh sách 19 Nhân vật Norman */}
        <div className="col-span-5 rounded-lg border border-slate-800 bg-[#0f172a] p-3 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Kho 19 Nhân Vật Thành Phố Norman
            </h2>
            <span className="text-[11px] text-amber-300 font-semibold">
              Đang chỉnh: Đội {activeSlot.team} · Vị trí #{activeSlot.index + 1}
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 gap-1.5 pr-1">
            {allHeroes.map((hero) => {
              const isCurrent = selectedHeroId === hero.id;
              const alreadyInTeam = currentTeamIds.includes(hero.id) && !isCurrent;
              const mov = MovementSystem.getMovementRange(hero.baseSpeed);
              return (
                <button
                  key={hero.id}
                  type="button"
                  disabled={alreadyInTeam}
                  onClick={() => handleAssignHero(hero.id)}
                  className={`flex items-center gap-2.5 p-2 rounded border text-left transition-colors ${
                    alreadyInTeam
                      ? 'opacity-40 border-slate-800 bg-slate-900/30 cursor-not-allowed'
                      : isCurrent
                      ? 'border-amber-400 bg-amber-500/15 cursor-pointer'
                      : 'border-slate-800 bg-slate-900/80 hover:border-slate-600 cursor-pointer'
                  }`}
                >
                  <HeroBadgeIcon
                    heroId={hero.id}
                    context="CHARACTER_LIST"
                    shortCode={hero.shortCode}
                    accentColor={hero.accentColor}
                    team={activeSlot.team}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-100 truncate">{hero.name}</span>
                      <span className="font-mono-num text-[10px] font-bold text-amber-300">
                        SPD {hero.baseSpeed}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{hero.role}</div>
                    <div className="flex items-center gap-2 text-[10px] font-mono-num text-slate-300 mt-0.5">
                      <span>HP {hero.maxHp}</span>
                      <span>MOV {mov}</span>
                      <span className="text-sky-400">
                        {hero.passive.type === 'ACTIVE' ? 'NT Chủ động' : 'NT Tự động'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cột phải: Chi tiết nhân vật & chọn Huy hiệu */}
        <div className="col-span-3 rounded-lg border border-slate-800 bg-[#0f172a] p-3 flex flex-col gap-3 min-h-0 overflow-y-auto">
          <div className="flex items-center gap-3 pb-2.5 border-b border-slate-800">
            <NormalPortraitRenderer
              heroId={selectedHero.id}
              context="PROFILE"
              team={activeSlot.team}
              size="lg"
            />
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-slate-50 truncate">
                {selectedHero.name}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                {selectedHero.role} · {selectedHero.weapon}
              </p>
              <div className="flex items-center gap-2.5 mt-1 font-mono-num text-[11px]">
                <span className="text-emerald-400 font-bold">HP {selectedHero.maxHp}</span>
                <span className="text-amber-300 font-bold">SPD {selectedHero.baseSpeed}</span>
                <span className="text-sky-300 font-bold">
                  MOV {MovementSystem.getMovementRange(selectedHero.baseSpeed)} ô
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
              <div className="font-bold text-slate-200 flex items-center justify-between">
                <span>Đánh thường: {selectedHero.basicAttack.label}</span>
                <span className="font-mono-num text-[11px] text-slate-400">
                  {selectedHero.basicAttack.damage} ST · Tầm {selectedHero.basicAttack.range}
                </span>
              </div>
            </div>

            <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
              <div className="font-bold text-sky-300 flex items-center justify-between">
                <span>Nội tại: {selectedHero.passive.name}</span>
                <span className="text-[10px] font-mono-num text-sky-400">
                  {selectedHero.passive.type === 'ACTIVE' ? `CHỦ ĐỘNG (${selectedHero.passive.cooldown}L)` : 'TỰ ĐỘNG'}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                {selectedHero.passive.desc}
              </p>
            </div>

            <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
              <div className="font-bold text-amber-300 flex items-center justify-between">
                <span>Kỹ năng: {selectedHero.skill.name}</span>
                <span className="text-[10px] font-mono-num text-amber-400">
                  CD {selectedHero.skill.cooldown}L · Tầm {selectedHero.skill.range}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                {selectedHero.skill.desc}
              </p>
            </div>

            <div className="rounded border border-amber-500/30 bg-amber-950/20 p-2">
              <div className="font-bold text-amber-200 flex items-center justify-between">
                <span>Trấn: {selectedHero.signatureItem.name}</span>
                <span className="text-[10px] font-mono-num">
                  {signaturesEnabled ? 'ĐÃ KÍCH HOẠT' : 'TẮT'}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                {selectedHero.signatureItem.desc}
              </p>
            </div>
          </div>

          <div className="pt-1 border-t border-slate-800">
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              <Shield className="w-3.5 h-3.5 text-sky-400" />
              <span>Huy Hiệu Đấu Trường</span>
            </label>
            <select
              value={activeEmblemId ?? ''}
              onChange={(e) =>
                setEmblemsByIndex((prev) => ({
                  ...prev,
                  [activeEmblemKey]: e.target.value || null,
                }))
              }
              className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
            >
              <option value="">Không mang Huy Hiệu</option>
              {allEmblems.map((em) => (
                <option key={em.id} value={em.id}>
                  {em.name} — {em.shortEffect}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
