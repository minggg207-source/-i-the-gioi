import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundFX } from '../audio/SoundFX';
import { BattleManager } from '../engine/managers/BattleManager';
import { ActionPointSystem } from '../engine/systems/ActionPointSystem';
import { GridMapSystem } from '../engine/systems/GridMapSystem';
import { MovementSystem } from '../engine/systems/MovementSystem';
import { MultiplayerController } from '../engine/systems/MultiplayerController';
import { TargetingSystem } from '../engine/systems/TargetingSystem';
import { TurnManager } from '../engine/systems/TurnManager';
import {
  ActionMode,
  BattleEvent,
  BattleSetupConfig,
  BattleState,
  CommandResult,
  GridCoord,
} from '../engine/types/battle.types';
import { PhaserGameContainer } from '../phaser/PhaserGameContainer';
import { SceneVisualPayload } from '../phaser/scenes/BattleScene';
import { SaveManager } from '../storage/SaveManager';
import { VisualAssetManager } from '../visual/VisualAssetManager';
import { ActionControlBar } from './hud/ActionControlBar';
import { InitiativeBar } from './hud/InitiativeBar';
import { TeamRosterPanel } from './hud/TeamRosterPanel';
import { PauseModal } from './modals/PauseModal';
import { VictoryModal } from './modals/VictoryModal';
import { SetupScreen } from './screens/SetupScreen';
import { TitleScreen } from './screens/TitleScreen';

type ScreenView = 'TITLE' | 'SETUP' | 'PLAYING' | 'PAUSED';

function isAutostartRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export function UIManager() {
  const battleManagerRef = useRef(new BattleManager());

  const [savedMatch, setSavedMatch] = useState<BattleState | null>(() => SaveManager.loadBattle());
  const [setupConfig, setSetupConfig] = useState<BattleSetupConfig>(() => {
    const initial = battleManagerRef.current.createInitialState();
    return {
      mode: initial.mode,
      mapId: initial.map.id,
      teamADefIds: initial.units.filter((u) => u.team === 'A').map((u) => u.defId) as [
        string,
        string,
        string,
      ],
      teamBDefIds: initial.units.filter((u) => u.team === 'B').map((u) => u.defId) as [
        string,
        string,
        string,
      ],
      signaturesEnabled: initial.signaturesEnabled,
    };
  });

  const [battleState, setBattleState] = useState<BattleState>(() =>
    battleManagerRef.current.createInitialState()
  );
  const [screen, setScreen] = useState<ScreenView>(() =>
    isAutostartRequested() ? 'PLAYING' : 'TITLE'
  );
  const [recentEvents, setRecentEvents] = useState<BattleEvent[]>([]);
  const [hoveredTile, setHoveredTile] = useState<GridCoord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(() => {
    const settings = SaveManager.loadSettings();
    soundFX.setMuted(settings.muted);
    return settings.muted;
  });

  // Cập nhật thuộc tính body data-state
  useEffect(() => {
    const bodyState =
      screen === 'TITLE'
        ? 'title'
        : screen === 'SETUP'
        ? 'setup'
        : screen === 'PAUSED'
        ? 'paused'
        : battleState.phase === 'ENDED'
        ? 'gameover'
        : 'playing';
    document.body.dataset.state = bodyState;
  }, [screen, battleState.phase]);

  useEffect(() => {
    if (screen === 'PLAYING') {
      void VisualAssetManager.preloadBattleChibiSquad(battleState.units.map((u) => u.defId));
    }
  }, [screen, battleState.units]);

  const applyCommandResult = useCallback((result: CommandResult) => {
    if (result.error) {
      setErrorMsg(result.error);
      return;
    }
    setErrorMsg(null);
    setBattleState(result.state);
    setRecentEvents(result.events);

    if (result.state.phase === 'ENDED') {
      SaveManager.clearBattle();
      setSavedMatch(null);
    } else {
      SaveManager.saveBattle(result.state);
      setSavedMatch(result.state);
    }

    for (const ev of result.events) {
      if (ev.type === 'UNIT_MOVED') {
        soundFX.playMove();
      } else if (ev.type === 'DAMAGE_APPLIED' && ev.amount > 0) {
        soundFX.playSkillHit(false);
      } else if (ev.type === 'UNIT_ELIMINATED') {
        soundFX.playSkillHit(true);
      } else if (ev.type === 'ROUND_STARTED') {
        soundFX.playTurnChange();
      } else if (ev.type === 'BATTLE_ENDED') {
        soundFX.playVictory();
      }
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      SaveManager.saveSettings({ muted: next });
      return next;
    });
  }, []);

  const handleOpenSetup = useCallback(() => {
    setErrorMsg(null);
    setScreen('SETUP');
  }, []);

  const handleConfirmSetup = useCallback(
    (config: BattleSetupConfig) => {
      setSetupConfig(config);
      const fresh = battleManagerRef.current.createInitialState(config);
      setBattleState(fresh);
      setRecentEvents([]);
      setErrorMsg(null);
      SaveManager.saveBattle(fresh);
      setSavedMatch(fresh);
      setScreen('PLAYING');
      soundFX.playSelect();
    },
    []
  );

  const handleContinueMatch = useCallback(() => {
    const loaded = SaveManager.loadBattle();
    if (!loaded) {
      handleOpenSetup();
      return;
    }
    setBattleState(loaded);
    setRecentEvents([]);
    setErrorMsg(null);
    setScreen('PLAYING');
    soundFX.playSelect();
  }, [handleOpenSetup]);

  const handleRestartSameMatch = useCallback(() => {
    const fresh = battleManagerRef.current.createInitialState(setupConfig);
    setBattleState(fresh);
    setRecentEvents([]);
    setErrorMsg(null);
    SaveManager.saveBattle(fresh);
    setSavedMatch(fresh);
    setScreen('PLAYING');
    soundFX.playSelect();
  }, [setupConfig]);

  const handleStartCombat = useCallback(() => {
    applyCommandResult(battleManagerRef.current.startBattle(battleState));
  }, [applyCommandResult, battleState]);

  const handleSelectUnit = useCallback(
    (unitId: string) => {
      soundFX.playSelect();
      applyCommandResult(battleManagerRef.current.selectUnit(battleState, unitId));
    },
    [applyCommandResult, battleState]
  );

  const handleSetActionMode = useCallback(
    (mode: ActionMode) => {
      soundFX.playSelect();
      applyCommandResult(battleManagerRef.current.setActionMode(battleState, mode));
    },
    [applyCommandResult, battleState]
  );

  const handleEndTurn = useCallback(() => {
    const active = TurnManager.getCurrentTurnUnit(battleState);
    applyCommandResult(
      battleManagerRef.current.endUnitTurn(battleState, active?.controllerSlot)
    );
  }, [applyCommandResult, battleState]);

  // Tính toán danh sách ô hợp lệ để tô sáng trên bàn cờ 3×8
  const boardHighlights = useMemo(() => {
    const activeUnit = TurnManager.getCurrentTurnUnit(battleState);
    if (
      battleState.phase !== 'BATTLE' ||
      !activeUnit ||
      !activeUnit.isAlive ||
      MultiplayerController.isUnitAIControlled(battleState, activeUnit)
    ) {
      return {
        reachableKeys: [] as string[],
        reachablePaths: {} as Record<string, GridCoord[]>,
        validSkillKeys: [] as string[],
        validBasicTargetIds: [] as string[],
        validPassiveKeys: [] as string[],
      };
    }

    const reachable =
      battleState.actionMode === 'MOVE' && ActionPointSystem.canMove(activeUnit)
        ? MovementSystem.getReachableTiles(
            battleState.map,
            battleState.units,
            battleState.summons,
            activeUnit
          )
        : [];

    const reachableKeys = reachable.map((t) => GridMapSystem.coordKey(t.row, t.col));
    const reachablePaths: Record<string, GridCoord[]> = {};
    for (const t of reachable) {
      reachablePaths[GridMapSystem.coordKey(t.row, t.col)] = t.path;
    }

    const validBasicTargetIds =
      battleState.actionMode === 'BASIC_ATTACK' &&
      ActionPointSystem.canUseBasicAttack(activeUnit)
        ? TargetingSystem.getBasicAttackTargets(battleState, activeUnit).map((u) => u.id)
        : [];

    const validSkillKeys =
      battleState.actionMode === 'SKILL' && ActionPointSystem.canUseSkill(activeUnit)
        ? TargetingSystem.getSkillValidCoords(battleState, activeUnit).map((c) =>
            GridMapSystem.coordKey(c.row, c.col)
          )
        : [];

    const validPassiveKeys =
      battleState.actionMode === 'ACTIVE_PASSIVE' &&
      ActionPointSystem.canUseActivePassive(activeUnit)
        ? TargetingSystem.getActivePassiveValidCoords(battleState, activeUnit).map((c) =>
            GridMapSystem.coordKey(c.row, c.col)
          )
        : [];

    return {
      reachableKeys,
      reachablePaths,
      validSkillKeys,
      validBasicTargetIds,
      validPassiveKeys,
    };
  }, [battleState]);

  const activeTurnUnit = TurnManager.getCurrentTurnUnit(battleState);
  const isAIThinking =
    screen === 'PLAYING' &&
    battleState.phase === 'BATTLE' &&
    activeTurnUnit !== null &&
    MultiplayerController.isUnitAIControlled(battleState, activeTurnUnit);

  // Điều khiển lượt AI tự động với độ trễ trực quan
  useEffect(() => {
    if (!isAIThinking) return;
    const timer = window.setTimeout(() => {
      applyCommandResult(battleManagerRef.current.executeAIStep(battleState));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [isAIThinking, battleState, applyCommandResult]);

  // Xử lý click vào ô bàn cờ 3×8
  const handleTileClick = useCallback(
    (row: number, col: number) => {
      if (screen !== 'PLAYING' || isAIThinking) return;

      const clickedUnit = GridMapSystem.getAliveUnitAt(battleState.units, row, col);

      // Giai đoạn Triển khai
      if (battleState.phase === 'DEPLOYMENT') {
        const selected = battleState.units.find((u) => u.id === battleState.selectedUnitId);
        if (clickedUnit && (!selected || clickedUnit.team !== selected.team)) {
          handleSelectUnit(clickedUnit.id);
          return;
        }
        if (selected) {
          const validCols =
            selected.team === 'A'
              ? battleState.map.teamADeployCols
              : battleState.map.teamBDeployCols;
          if (validCols.includes(col)) {
            applyCommandResult(
              battleManagerRef.current.deployUnit(battleState, selected.id, { row, col })
            );
            soundFX.playMove();
            return;
          }
        }
        if (clickedUnit) {
          handleSelectUnit(clickedUnit.id);
        }
        return;
      }

      if (battleState.phase !== 'BATTLE' || !activeTurnUnit) return;
      const slotId = activeTurnUnit.controllerSlot;

      if (battleState.actionMode === 'MOVE') {
        const key = GridMapSystem.coordKey(row, col);
        if (boardHighlights.reachableKeys.includes(key)) {
          applyCommandResult(
            battleManagerRef.current.moveActiveUnit(battleState, { row, col }, slotId)
          );
          return;
        }
      }

      if (battleState.actionMode === 'BASIC_ATTACK') {
        if (clickedUnit && boardHighlights.validBasicTargetIds.includes(clickedUnit.id)) {
          applyCommandResult(
            battleManagerRef.current.performBasicAttack(battleState, clickedUnit.id, slotId)
          );
          return;
        }
      }

      if (battleState.actionMode === 'SKILL') {
        const key = GridMapSystem.coordKey(row, col);
        if (boardHighlights.validSkillKeys.includes(key)) {
          applyCommandResult(
            battleManagerRef.current.performSkill(battleState, { row, col }, slotId)
          );
          return;
        }
      }

      if (battleState.actionMode === 'ACTIVE_PASSIVE') {
        const key = GridMapSystem.coordKey(row, col);
        if (boardHighlights.validPassiveKeys.includes(key)) {
          applyCommandResult(
            battleManagerRef.current.performActivePassive(battleState, { row, col }, slotId)
          );
          return;
        }
      }

      // Nhấn vào nhân vật để xem hồ sơ nhanh
      if (clickedUnit) {
        handleSelectUnit(clickedUnit.id);
      }
    },
    [
      screen,
      isAIThinking,
      battleState,
      activeTurnUnit,
      boardHighlights,
      applyCommandResult,
      handleSelectUnit,
    ]
  );

  // Phím tắt điều khiển khi đang chơi
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'PLAYING' && screen !== 'PAUSED') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setScreen((prev) => (prev === 'PLAYING' ? 'PAUSED' : 'PLAYING'));
        return;
      }
      if (screen !== 'PLAYING' || isAIThinking) return;

      const lower = e.key.toLowerCase();
      if (lower === 'm') {
        handleToggleMute();
      } else if (battleState.phase === 'BATTLE' && activeTurnUnit) {
        if (e.key === '1' && ActionPointSystem.canMove(activeTurnUnit)) {
          handleSetActionMode('MOVE');
        } else if (e.key === '2' && ActionPointSystem.canUseBasicAttack(activeTurnUnit)) {
          handleSetActionMode('BASIC_ATTACK');
        } else if (e.key === '3' && ActionPointSystem.canUseSkill(activeTurnUnit)) {
          handleSetActionMode('SKILL');
        } else if (e.key === '4' && ActionPointSystem.canUseActivePassive(activeTurnUnit)) {
          handleSetActionMode('ACTIVE_PASSIVE');
        } else if (lower === 'e') {
          handleEndTurn();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    isAIThinking,
    battleState.phase,
    activeTurnUnit,
    handleToggleMute,
    handleSetActionMode,
    handleEndTurn,
  ]);

  const visualPayload: SceneVisualPayload = useMemo(
    () => ({
      state: battleState,
      reachableKeys: boardHighlights.reachableKeys,
      reachablePaths: boardHighlights.reachablePaths,
      validSkillKeys: boardHighlights.validSkillKeys,
      validBasicTargetIds: boardHighlights.validBasicTargetIds,
      validPassiveKeys: boardHighlights.validPassiveKeys,
      events: recentEvents,
    }),
    [battleState, boardHighlights, recentEvents]
  );

  if (screen === 'TITLE') {
    return (
      <TitleScreen
        hasSavedMatch={savedMatch !== null && savedMatch.phase !== 'ENDED'}
        muted={muted}
        onStartNew={handleOpenSetup}
        onContinue={handleContinueMatch}
        onToggleMute={handleToggleMute}
      />
    );
  }

  if (screen === 'SETUP') {
    return (
      <SetupScreen
        initialConfig={setupConfig}
        onConfirm={handleConfirmSetup}
        onBackToTitle={() => setScreen('TITLE')}
      />
    );
  }

  return (
    <div
      data-testid="battle-screen"
      className="h-screen w-full overflow-hidden bg-[#090e1c] text-slate-100 flex flex-col select-none"
    >
      <InitiativeBar
        state={battleState}
        muted={muted}
        isAIThinking={isAIThinking}
        onToggleMute={handleToggleMute}
        onOpenSetup={handleOpenSetup}
        onOpenPause={() => setScreen('PAUSED')}
        onSelectUnit={handleSelectUnit}
      />

      <main className="flex-1 min-h-0 flex items-stretch overflow-hidden">
        <TeamRosterPanel team="A" state={battleState} onSelectUnit={handleSelectUnit} />

        <div className="flex-1 min-w-0 p-3 flex flex-col items-center justify-center bg-[#090e1c]">
          <div className="w-full max-w-[940px] h-full max-h-[460px] aspect-[920/440]">
            <PhaserGameContainer
              payload={visualPayload}
              callbacks={{
                onTileClick: handleTileClick,
                onTileHover: setHoveredTile,
              }}
            />
          </div>
        </div>

        <TeamRosterPanel team="B" state={battleState} onSelectUnit={handleSelectUnit} />
      </main>

      <ActionControlBar
        state={battleState}
        hoveredTile={hoveredTile}
        errorMsg={errorMsg}
        isAIThinking={isAIThinking}
        onStartCombat={handleStartCombat}
        onSetActionMode={handleSetActionMode}
        onEndTurn={handleEndTurn}
      />

      {screen === 'PAUSED' && (
        <PauseModal
          onResume={() => setScreen('PLAYING')}
          onRestart={handleRestartSameMatch}
          onOpenSetup={handleOpenSetup}
          onExitTitle={() => setScreen('TITLE')}
        />
      )}

      {battleState.phase === 'ENDED' && (
        <VictoryModal
          state={battleState}
          onPlayAgain={handleRestartSameMatch}
          onOpenSetup={handleOpenSetup}
        />
      )}
    </div>
  );
}
