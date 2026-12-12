import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { BattleScene, BattleSceneCallbacks, SceneVisualPayload } from './scenes/BattleScene';

interface PhaserGameContainerProps {
  payload: SceneVisualPayload;
  callbacks: BattleSceneCallbacks;
}

export function PhaserGameContainer({ payload, callbacks }: PhaserGameContainerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BattleScene | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const callbacksRef = useRef<BattleSceneCallbacks>(callbacks);
  const latestPayloadRef = useRef<SceneVisualPayload>(payload);

  callbacksRef.current = callbacks;
  latestPayloadRef.current = payload;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || gameRef.current) return;

    const scene = new BattleScene({
      onTileClick: (r, c) => callbacksRef.current.onTileClick(r, c),
      onTileHover: (coord) => callbacksRef.current.onTileHover(coord),
    });
    sceneRef.current = scene;

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: container,
      width: 920,
      height: 440,
      backgroundColor: '#090e1c',
      fps: {
        target: 30,
        limit: 30,
      },
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
      render: {
        antialias: true,
        pixelArt: false,
      },
    });

    gameRef.current = game;
    scene.syncPayload(latestPayloadRef.current);

    return () => {
      sceneRef.current = null;
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.updateCallbacks({
        onTileClick: (r, c) => callbacksRef.current.onTileClick(r, c),
        onTileHover: (coord) => callbacksRef.current.onTileHover(coord),
      });
      sceneRef.current.syncPayload(payload);
    }
  }, [payload]);

  return (
    <div
      ref={mountRef}
      data-testid="phaser-board-container"
      className="w-full h-full flex items-center justify-center overflow-hidden rounded-lg border border-slate-800 bg-[#0c1222] shadow-[inset_0_0_40px_rgba(2,6,23,0.65)]"
    />
  );
}
