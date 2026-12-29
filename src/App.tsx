import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCurriculum } from './data/curricula';
import { PhaserGame, PhaserGameHandle } from './game/PhaserGame';
import { NearbyTarget } from './game/WorldScene';
import { DialogueModal } from './components/DialogueModal';
import { GameHUD } from './components/GameHUD';
import { InventoryModal } from './components/InventoryModal';
import { MistakeBookModal } from './components/MistakeBookModal';
import { ProfileSelectScreen } from './components/ProfileSelectScreen';
import { QuizModal } from './components/QuizModal';
import { VirtualControls } from './components/VirtualControls';
import { soundManager } from './services/audio';
import {
  applyRewardsToSave,
  getActiveMistakeIds,
  loadSaveHydrated,
  loadSaveSync,
  loadSettings,
  persistSave,
  recordQuestionOutcome,
  resetPlayerSave,
  saveSettings
} from './services/storage';
import { ttsManager } from './services/tts';
import { ActiveEncounter, PlayerId, PlayerSaveData, Question, RewardItem } from './types/game';

interface QuizSessionState {
  title: string;
  subtitle?: string;
  questions: Question[];
  isReviewMode: boolean;
  bonusExp: number;
  bonusGold: number;
  rewardItem?: RewardItem;
  sourceEncounter: ActiveEncounter;
}

export const App: React.FC = () => {
  const [saves, setSaves] = useState<Record<PlayerId, PlayerSaveData>>(() => ({
    playerA: loadSaveSync('playerA'),
    playerB: loadSaveSync('playerB')
  }));
  const [activePlayerId, setActivePlayerId] = useState<PlayerId | null>(null);
  const [settings, setSettings] = useState(() => loadSettings());

  const [nearbyTarget, setNearbyTarget] = useState<NearbyTarget | null>(null);
  const [dialogueNpc, setDialogueNpc] = useState<Extract<ActiveEncounter, { kind: 'npc' }>['npc'] | null>(null);
  const [quizSession, setQuizSession] = useState<QuizSessionState | null>(null);
  const [showMistakeBook, setShowMistakeBook] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const phaserRef = useRef<PhaserGameHandle | null>(null);

  // Sync audio & TTS settings
  useEffect(() => {
    soundManager.setMuted(settings.muted);
    ttsManager.setEnabled(settings.ttsEnabled && !settings.muted);
  }, [settings]);

  // Hydrate saves from IndexedDB if newer
  useEffect(() => {
    let mounted = true;
    Promise.all([loadSaveHydrated('playerA'), loadSaveHydrated('playerB')]).then(([a, b]) => {
      if (mounted) {
        setSaves({ playerA: a, playerB: b });
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const activeCurriculum = useMemo(
    () => (activePlayerId ? getCurriculum(activePlayerId) : null),
    [activePlayerId]
  );

  const activeSave = activePlayerId ? saves[activePlayerId] : null;
  const activeMistakeIds = useMemo(
    () => (activeSave ? getActiveMistakeIds(activeSave) : []),
    [activeSave]
  );

  const updateCurrentSave = useCallback(
    (updater: (prev: PlayerSaveData) => PlayerSaveData) => {
      if (!activePlayerId) return;
      setSaves((prev) => {
        const updated = persistSave(updater(prev[activePlayerId]));
        return { ...prev, [activePlayerId]: updated };
      });
    },
    [activePlayerId]
  );

  const openQuizForEncounter = useCallback(
    (encounter: ActiveEncounter) => {
      if (!activeCurriculum || !activeSave) return;
      const questionMap = new Map(activeCurriculum.questions.map((q) => [q.id, q]));

      if (encounter.kind === 'npc') {
        const qs = encounter.npc.questionIds
          .map((id) => questionMap.get(id))
          .filter((q): q is Question => Boolean(q));
        setQuizSession({
          title: `${encounter.npc.name} · 随堂挑战`,
          subtitle: encounter.npc.lesson.title,
          questions: qs,
          isReviewMode: false,
          bonusExp: 20,
          bonusGold: 15,
          sourceEncounter: encounter
        });
      } else if (encounter.kind === 'chest') {
        const q = questionMap.get(encounter.chest.questionId);
        if (!q) return;
        const alreadyOpened = activeSave.openedChestIds.includes(encounter.chest.id);
        setQuizSession({
          title: `🎁 ${encounter.chest.name}`,
          subtitle: alreadyOpened ? '宝箱已开启过，再温习一次谜题吧！' : '答对谜题即可开启宝箱！',
          questions: [q],
          isReviewMode: false,
          bonusExp: alreadyOpened ? 5 : 20,
          bonusGold: alreadyOpened ? 5 : encounter.chest.bonusGold,
          rewardItem: alreadyOpened ? undefined : encounter.chest.rewardItem,
          sourceEncounter: encounter
        });
      } else if (encounter.kind === 'monster') {
        const qs = encounter.monster.questionIds
          .map((id) => questionMap.get(id))
          .filter((q): q is Question => Boolean(q));
        const alreadyDefeated = activeSave.defeatedMonsterIds.includes(encounter.monster.id);
        setQuizSession({
          title: `⚔️ ${encounter.monster.name}`,
          subtitle: encounter.monster.intro,
          questions: qs,
          isReviewMode: false,
          bonusExp: alreadyDefeated ? 15 : encounter.monster.rewardExp,
          bonusGold: alreadyDefeated ? 10 : encounter.monster.rewardGold,
          rewardItem: alreadyDefeated ? undefined : encounter.monster.rewardItem,
          sourceEncounter: encounter
        });
      } else if (encounter.kind === 'review-monster') {
        const qs = encounter.mistakeQuestionIds
          .map((id) => questionMap.get(id))
          .filter((q): q is Question => Boolean(q));
        if (qs.length === 0) return;
        setQuizSession({
          title: '📖 错题复习试炼',
          subtitle: '连续答对即可击败复习小怪，彻底掌握知识点！',
          questions: qs,
          isReviewMode: true,
          bonusExp: 35,
          bonusGold: 25,
          sourceEncounter: encounter
        });
      }
    },
    [activeCurriculum, activeSave]
  );

  const handleTriggerEncounter = useCallback(
    (encounter: ActiveEncounter) => {
      if (encounter.kind === 'npc') {
        setDialogueNpc(encounter.npc);
      } else {
        openQuizForEncounter(encounter);
      }
    },
    [openQuizForEncounter]
  );

  const handleQuestionResult = useCallback(
    (question: Question, isCorrect: boolean) => {
      if (!quizSession) return;
      updateCurrentSave((prev) => {
        let next = recordQuestionOutcome(
          prev,
          question.id,
          question.unitId,
          isCorrect,
          quizSession.isReviewMode
        );
        if (isCorrect) {
          const res = applyRewardsToSave(next, question.rewardExp, question.rewardGold);
          next = res.updated;
          if (res.leveledUp) {
            soundManager.playLevelUp();
            showToast(`🎉 恭喜升级到 Lv.${next.level}！生命上限提升！`);
          }
        }
        return next;
      });
    },
    [quizSession, showToast, updateCurrentSave]
  );

  const handleCompleteEncounter = useCallback(
    (allCorrect: boolean) => {
      if (!quizSession) return;
      const { sourceEncounter, bonusExp, bonusGold, rewardItem } = quizSession;

      updateCurrentSave((prev) => {
        let next = { ...prev };

        if (sourceEncounter.kind === 'npc') {
          if (!next.talkedNpcIds.includes(sourceEncounter.npc.id)) {
            next.talkedNpcIds = [...next.talkedNpcIds, sourceEncounter.npc.id];
          }
        } else if (sourceEncounter.kind === 'chest' && allCorrect) {
          if (!next.openedChestIds.includes(sourceEncounter.chest.id)) {
            next.openedChestIds = [...next.openedChestIds, sourceEncounter.chest.id];
          }
        } else if (sourceEncounter.kind === 'monster' && allCorrect) {
          if (!next.defeatedMonsterIds.includes(sourceEncounter.monster.id)) {
            next.defeatedMonsterIds = [...next.defeatedMonsterIds, sourceEncounter.monster.id];
          }
        }

        if (allCorrect) {
          const res = applyRewardsToSave(next, bonusExp, bonusGold, rewardItem);
          next = res.updated;
          if (res.leveledUp) {
            soundManager.playLevelUp();
            showToast(`🎉 太厉害了！升到 Lv.${next.level}！`);
          }
        }
        return next;
      });
    },
    [quizSession, showToast, updateCurrentSave]
  );

  const handlePositionSave = useCallback(
    (x: number, y: number) => {
      updateCurrentSave((prev) => ({
        ...prev,
        lastPosition: { x, y }
      }));
    },
    [updateCurrentSave]
  );

  const handleToggleMute = () => {
    const nextSettings = { ...settings, muted: !settings.muted };
    setSettings(nextSettings);
    saveSettings(nextSettings);
    if (!nextSettings.muted) {
      soundManager.setMuted(false);
      soundManager.playClick();
    }
  };

  if (!activePlayerId || !activeCurriculum || !activeSave) {
    return (
      <ProfileSelectScreen
        saves={saves}
        onSelectPlayer={(pid) => {
          setNearbyTarget(null);
          setDialogueNpc(null);
          setQuizSession(null);
          setShowMistakeBook(false);
          setShowInventory(false);
          setActivePlayerId(pid);
        }}
        onResetPlayer={(pid) => {
          const fresh = resetPlayerSave(pid);
          setSaves((prev) => ({ ...prev, [pid]: fresh }));
          showToast('存档已重置为初始冒险状态！');
        }}
      />
    );
  }

  const anyModalOpen = Boolean(dialogueNpc || quizSession || showMistakeBook || showInventory);

  return (
    <div className="game-shell">
      <GameHUD
        curriculum={activeCurriculum}
        saveData={activeSave}
        activeMistakeCount={activeMistakeIds.length}
        muted={settings.muted}
        onToggleMute={handleToggleMute}
        onOpenMistakeBook={() => setShowMistakeBook(true)}
        onOpenInventory={() => setShowInventory(true)}
        onSwitchUser={() => {
          ttsManager.stop();
          setActivePlayerId(null);
        }}
      />

      <main className="game-stage">
        <PhaserGame
          ref={phaserRef}
          curriculum={activeCurriculum}
          saveData={activeSave}
          activeMistakeIds={activeMistakeIds}
          paused={anyModalOpen}
          onNearbyTargetChange={setNearbyTarget}
          onTriggerEncounter={handleTriggerEncounter}
          onPositionSave={handlePositionSave}
        />

        <VirtualControls
          nearbyTarget={nearbyTarget}
          activeMistakeCount={activeMistakeIds.length}
          theme={activeCurriculum.worldId}
          onMoveVector={(x, y) => phaserRef.current?.setJoystickVector(x, y)}
          onInteract={() => phaserRef.current?.triggerNearbyInteraction()}
          onQuickReview={() =>
            openQuizForEncounter({
              kind: 'review-monster',
              mistakeQuestionIds: activeMistakeIds
            })
          }
        />

        {toastMsg && <div className="floating-toast">{toastMsg}</div>}
      </main>

      {dialogueNpc && (
        <DialogueModal
          npc={dialogueNpc}
          theme={activeCurriculum.worldId}
          onStartQuiz={() => {
            const npc = dialogueNpc;
            setDialogueNpc(null);
            openQuizForEncounter({ kind: 'npc', npc });
          }}
          onClose={() => setDialogueNpc(null)}
        />
      )}

      {quizSession && (
        <QuizModal
          title={quizSession.title}
          subtitle={quizSession.subtitle}
          questions={quizSession.questions}
          isReviewMode={quizSession.isReviewMode}
          bonusExp={quizSession.bonusExp}
          bonusGold={quizSession.bonusGold}
          rewardItem={quizSession.rewardItem}
          theme={activeCurriculum.worldId}
          onQuestionResult={handleQuestionResult}
          onCompleteEncounter={(allCorrect) => handleCompleteEncounter(allCorrect)}
          onClose={() => setQuizSession(null)}
        />
      )}

      {showMistakeBook && (
        <MistakeBookModal
          curriculum={activeCurriculum}
          saveData={activeSave}
          onStartReview={(qIds) => {
            setShowMistakeBook(false);
            openQuizForEncounter({ kind: 'review-monster', mistakeQuestionIds: qIds });
          }}
          onClose={() => setShowMistakeBook(false)}
        />
      )}

      {showInventory && (
        <InventoryModal
          curriculum={activeCurriculum}
          saveData={activeSave}
          onEquipItem={(itemId) =>
            updateCurrentSave((prev) => ({ ...prev, equippedItemId: itemId }))
          }
          onClose={() => setShowInventory(false)}
        />
      )}
    </div>
  );
};
