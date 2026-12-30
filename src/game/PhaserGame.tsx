import React, { useEffect, useImperativeHandle, useRef } from 'react';
import Phaser from 'phaser';
import { ActiveEncounter, CurriculumData, PlayerSaveData } from '../types/game';
import { NearbyTarget, WorldScene } from './WorldScene';

export interface PhaserGameHandle {
  setJoystickVector: (x: number, y: number) => void;
  triggerNearbyInteraction: () => void;
  setFiringHeld: (held: boolean) => void;
}

interface PhaserGameProps {
  curriculum: CurriculumData;
  saveData: PlayerSaveData;
  activeMistakeIds: string[];
  paused: boolean;
  onNearbyTargetChange: (target: NearbyTarget | null) => void;
  onTriggerEncounter: (encounter: ActiveEncounter) => void;
  onPositionSave: (x: number, y: number) => void;
  onPlayerDamaged: (amount: number) => void;
  onCollectCombatLoot: (crystals: number, gold: number, exp: number, label: string) => void;
}

export const PhaserGame = React.forwardRef<PhaserGameHandle, PhaserGameProps>(
  (
    {
      curriculum,
      saveData,
      activeMistakeIds,
      paused,
      onNearbyTargetChange,
      onTriggerEncounter,
      onPositionSave,
      onPlayerDamaged,
      onCollectCombatLoot
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const sceneRef = useRef<WorldScene | null>(null);
    const gameRef = useRef<Phaser.Game | null>(null);

    const callbacksRef = useRef({
      onNearbyTargetChange,
      onTriggerEncounter,
      onPositionSave,
      onPlayerDamaged,
      onCollectCombatLoot
    });
    callbacksRef.current = {
      onNearbyTargetChange,
      onTriggerEncounter,
      onPositionSave,
      onPlayerDamaged,
      onCollectCombatLoot
    };

    useImperativeHandle(ref, () => ({
      setJoystickVector: (x: number, y: number) => {
        sceneRef.current?.setJoystickVector(x, y);
      },
      triggerNearbyInteraction: () => {
        sceneRef.current?.triggerNearbyInteraction();
      },
      setFiringHeld: (held: boolean) => {
        sceneRef.current?.setFiringHeld(held);
      }
    }));

    useEffect(() => {
      if (!containerRef.current) return;

      const scene = new WorldScene();
      scene.initData(curriculum, saveData, activeMistakeIds, {
        onNearbyTargetChange: (t) => callbacksRef.current.onNearbyTargetChange(t),
        onTriggerEncounter: (e) => callbacksRef.current.onTriggerEncounter(e),
        onPositionSave: (x, y) => callbacksRef.current.onPositionSave(x, y),
        onPlayerDamaged: (amount) => callbacksRef.current.onPlayerDamaged(amount),
        onCollectCombatLoot: (crystals, gold, exp, label) =>
          callbacksRef.current.onCollectCombatLoot(crystals, gold, exp, label)
      });
      sceneRef.current = scene;

      const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: containerRef.current,
        width: containerRef.current.clientWidth || window.innerWidth,
        height: containerRef.current.clientHeight || window.innerHeight,
        backgroundColor: curriculum.worldId === 'playerA' ? '#5bbdd5' : '#354373',
        pixelArt: false,
        antialias: true,
        roundPixels: false,
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.CENTER_BOTH
        },
        scene: [scene]
      });
      gameRef.current = game;

      return () => {
        sceneRef.current = null;
        game.destroy(true);
        gameRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [curriculum.worldId]);

    useEffect(() => {
      sceneRef.current?.syncSaveState(saveData, activeMistakeIds);
    }, [saveData, activeMistakeIds]);

    useEffect(() => {
      sceneRef.current?.setModalPaused(paused);
    }, [paused]);

    return (
      <div
        ref={containerRef}
        className="phaser-canvas-container"
        aria-label={curriculum.map.name}
      />
    );
  }
);

PhaserGame.displayName = 'PhaserGame';
