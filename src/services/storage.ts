import { AppSettings, MistakeRecord, PlayerId, PlayerSaveData, RewardItem } from '../types/game';

const STORAGE_PREFIX = 'starlight_quest_rpg_v1';
const SETTINGS_KEY = `${STORAGE_PREFIX}_settings`;
const DB_NAME = 'StarlightQuestOfflineDB';
const DB_VERSION = 1;
const STORE_NAME = 'saves';

export function createDefaultSave(playerId: PlayerId): PlayerSaveData {
  if (playerId === 'playerA') {
    return {
      playerId: 'playerA',
      nickname: '小骑士 Leo（二年级英语）',
      level: 1,
      exp: 0,
      nextLevelExp: 100,
      gold: 30,
      hp: 100,
      maxHp: 100,
      inventory: [
        {
          id: 'wooden-sword',
          name: '像素木剑',
          icon: '🗡️',
          description: '恐龙岛冒险的起点装备，学会更多英文单词就能升级神剑！',
          rarity: 'common'
        }
      ],
      equippedItemId: 'wooden-sword',
      completedQuestionIds: [],
      openedChestIds: [],
      defeatedMonsterIds: [],
      talkedNpcIds: [],
      mistakes: {},
      totalAnswered: 0,
      totalCorrect: 0,
      lastPosition: { x: 4, y: 8 },
      updatedAt: Date.now()
    };
  }

  return {
    playerId: 'playerB',
    nickname: '星辰见习生 Luna（五年级数学）',
    level: 1,
    exp: 0,
    nextLevelExp: 100,
    gold: 30,
    hp: 100,
    maxHp: 100,
    inventory: [
      {
        id: 'star-wand',
        name: '微光星杖',
        icon: '🪄',
        description: '星辰魔法学院的入门魔杖，解开几何与因数谜题可唤醒星辉之力！',
        rarity: 'common'
      }
    ],
    equippedItemId: 'star-wand',
    completedQuestionIds: [],
    openedChestIds: [],
    defeatedMonsterIds: [],
    talkedNpcIds: [],
    mistakes: {},
    totalAnswered: 0,
    totalCorrect: 0,
    lastPosition: { x: 4, y: 8 },
    updatedAt: Date.now()
  };
}

function getSaveKey(playerId: PlayerId): string {
  return `${STORAGE_PREFIX}_save_${playerId}`;
}

function openIndexedDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'playerId' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeToIndexedDB(save: PlayerSaveData): Promise<void> {
  const db = await openIndexedDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(save);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function readFromIndexedDB(playerId: PlayerId): Promise<PlayerSaveData | null> {
  const db = await openIndexedDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(playerId);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as PlayerSaveData) || null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export function loadSaveSync(playerId: PlayerId): PlayerSaveData {
  try {
    const raw = localStorage.getItem(getSaveKey(playerId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
      return {
        ...createDefaultSave(playerId),
        ...parsed,
        playerId
      };
    }
  } catch {
    // ignore corrupt localStorage and fallback to default
  }
  return createDefaultSave(playerId);
}

export async function loadSaveHydrated(playerId: PlayerId): Promise<PlayerSaveData> {
  const local = loadSaveSync(playerId);
  const idb = await readFromIndexedDB(playerId);
  if (idb && (!localStorage.getItem(getSaveKey(playerId)) || idb.updatedAt > local.updatedAt)) {
    try {
      localStorage.setItem(getSaveKey(playerId), JSON.stringify(idb));
    } catch {
      // ignore quota errors
    }
    return {
      ...createDefaultSave(playerId),
      ...idb,
      playerId
    };
  }
  return local;
}

export function persistSave(save: PlayerSaveData): PlayerSaveData {
  const updated: PlayerSaveData = {
    ...save,
    updatedAt: Date.now()
  };
  try {
    localStorage.setItem(getSaveKey(save.playerId), JSON.stringify(updated));
  } catch {
    // ignore quota errors
  }
  void writeToIndexedDB(updated);
  return updated;
}

export function resetPlayerSave(playerId: PlayerId): PlayerSaveData {
  const fresh = createDefaultSave(playerId);
  return persistSave(fresh);
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { muted: false, ttsEnabled: true, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return { muted: false, ttsEnabled: true };
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function applyRewardsToSave(
  save: PlayerSaveData,
  expGain: number,
  goldGain: number,
  item?: RewardItem
): { updated: PlayerSaveData; leveledUp: boolean } {
  let exp = save.exp + expGain;
  let level = save.level;
  let nextLevelExp = save.nextLevelExp;
  let maxHp = save.maxHp;
  let leveledUp = false;

  while (exp >= nextLevelExp) {
    exp -= nextLevelExp;
    level += 1;
    nextLevelExp = Math.round(nextLevelExp * 1.35);
    maxHp += 15;
    leveledUp = true;
  }

  const inventory = [...save.inventory];
  if (item && !inventory.some((i) => i.id === item.id)) {
    inventory.push(item);
  }

  return {
    leveledUp,
    updated: {
      ...save,
      level,
      exp,
      nextLevelExp,
      gold: save.gold + goldGain,
      hp: leveledUp ? maxHp : save.hp,
      maxHp,
      inventory
    }
  };
}

export function recordQuestionOutcome(
  save: PlayerSaveData,
  questionId: string,
  unitId: string,
  isCorrect: boolean,
  isReviewMode: boolean
): PlayerSaveData {
  const mistakes = { ...save.mistakes };
  const completedSet = new Set(save.completedQuestionIds);
  const now = Date.now();

  if (isCorrect) {
    completedSet.add(questionId);
    const existing = mistakes[questionId];
    if (existing) {
      const nextStreak = existing.correctStreak + 1;
      // Spaced review: 2 consecutive correct answers in review marks it mastered
      const mastered = isReviewMode ? nextStreak >= 2 || existing.wrongCount === 1 : nextStreak >= 2;
      mistakes[questionId] = {
        ...existing,
        correctStreak: nextStreak,
        lastReviewedAt: now,
        nextReviewAt: now + (nextStreak === 1 ? 60_000 : 86_400_000),
        mastered
      };
    }
  } else {
    const existing: MistakeRecord | undefined = mistakes[questionId];
    mistakes[questionId] = {
      questionId,
      unitId,
      wrongCount: (existing?.wrongCount ?? 0) + 1,
      correctStreak: 0,
      lastWrongAt: now,
      lastReviewedAt: existing?.lastReviewedAt,
      nextReviewAt: now,
      mastered: false
    };
  }

  return {
    ...save,
    completedQuestionIds: Array.from(completedSet),
    mistakes,
    totalAnswered: save.totalAnswered + 1,
    totalCorrect: save.totalCorrect + (isCorrect ? 1 : 0)
  };
}

export function getActiveMistakeIds(save: PlayerSaveData): string[] {
  return Object.values(save.mistakes)
    .filter((m) => !m.mastered)
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt)
    .map((m) => m.questionId);
}
