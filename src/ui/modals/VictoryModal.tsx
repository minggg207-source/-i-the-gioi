import { RotateCcw, Settings2, Trophy } from 'lucide-react';
import { BattleResultSystem } from '../../engine/systems/BattleResultSystem';
import { BattleState } from '../../engine/types/battle.types';
import { NormalPortraitRenderer } from '../../visual/renderers/NormalPortraitRenderer';

interface VictoryModalProps {
  state: BattleState;
  onPlayAgain: () => void;
  onOpenSetup: () => void;
}

export function VictoryModal({ state, onPlayAgain, onOpenSetup }: VictoryModalProps) {
  const summary = BattleResultSystem.buildSummary(state);
  if (!summary) return null;

  const isTeamA = summary.winner === 'A';

  return (
    <div
      data-testid="victory-modal"
      className="fixed inset-0 z-50 bg-slate-950/88 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl rounded-lg border border-slate-700 bg-[#0f172a] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-md border flex items-center justify-center ${
                isTeamA
                  ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                  : 'border-rose-400 bg-rose-500/15 text-rose-300'
              }`}
            >
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold tracking-wider text-slate-50">
                ĐỘI {summary.winner} CHIẾN THẮNG!
              </h2>
              <p className="text-xs text-slate-400 font-mono-num">
                Tổng số vòng: {summary.totalRounds} · Đội A sống sót: {summary.teamASurvivors}/3 · Đội B sống sót: {summary.teamBSurvivors}/3
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSetup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5 text-sky-400" />
              <span>Đổi đội hình</span>
            </button>

            <button
              type="button"
              data-start="true"
              data-testid="play-again-btn"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Chơi lại</span>
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2 px-2">Nhân vật</th>
                <th className="py-2 px-2">Đội</th>
                <th className="py-2 px-2">Trạng thái</th>
                <th className="py-2 px-2 font-mono-num">HP</th>
                <th className="py-2 px-2 font-mono-num">Sát thương</th>
                <th className="py-2 px-2 font-mono-num">Hạ gục</th>
                <th className="py-2 px-2 font-mono-num">Hồi phục</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {summary.heroSummaries.map((h) => {
                const unitDefId = state.units.find((u) => u.id === h.unitId)?.defId;
                return (
                  <tr key={h.unitId} className="hover:bg-slate-900/60">
                    <td className="py-2 px-2 font-bold text-slate-100">
                      <div className="flex items-center gap-2">
                        {unitDefId && (
                          <NormalPortraitRenderer
                            heroId={unitDefId}
                            context="RESULT"
                            team={h.team}
                            size="sm"
                            isAlive={h.isAlive}
                          />
                        )}
                        <div>
                          <span>{h.name}</span>
                          {summary.mode === '3V3_MULTIPLAYER' && (
                            <span className="ml-1.5 font-mono-num text-[10px] text-emerald-400">
                              [{h.controllerSlot}]
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                  <td className="py-2 px-2">
                    <span
                      className={`font-bold ${
                        h.team === 'A' ? 'text-sky-400' : 'text-rose-400'
                      }`}
                    >
                      Đội {h.team}
                    </span>
                  </td>
                  <td className="py-2 px-2">
                    <span className={h.isAlive ? 'text-emerald-400 font-semibold' : 'text-rose-400'}>
                      {h.isAlive ? 'Còn sống' : 'Bị loại'}
                    </span>
                  </td>
                  <td className="py-2 px-2 font-mono-num text-slate-200">
                    {h.hp}/{h.maxHp}
                  </td>
                  <td className="py-2 px-2 font-mono-num text-amber-300 font-bold">
                    {h.stats.damageDealt}
                  </td>
                  <td className="py-2 px-2 font-mono-num text-slate-200">{h.stats.kills}</td>
                  <td className="py-2 px-2 font-mono-num text-emerald-300">
                    {h.stats.healingDone}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
