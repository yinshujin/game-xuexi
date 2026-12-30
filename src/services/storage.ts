import {
  AppSettings,
  BoyUpgradeState,
  GirlWardrobeState,
  MistakeRecord,
  PlayerId,
  PlayerSaveData,
  RewardItem,
  WardrobeSlot,
  WeaponEffectId
} from '../types/game';
import {
  WARDROBE_ITEMS,
  WEAPON_EFFECTS,
  createDefaultBoyUpgrades,
  createDefaultGirlWardrobe,
  getBoyCombatMetrics,
  getStatUpgradeCost,
  getWardrobeItem
} from '../data/progressionData';

const STORAGE_PREFIX = 'starlight_quest_rpg_v2';
const LEGACY_PREFIX = 'starlight_quest_rpg_v1';
const SETTINGS_KEY = `${STORAGE_PREFIX}_settings`;
const DB_NAME = 'StarlightQuestOfflineDB';
const DB_VERSION = 1;
const STORE_NAME = 'saves';

export function createDefaultSave(playerId: PlayerId): PlayerSaveData {
  if (playerId === 'playerA') {
    const boyUpgrades = createDefaultBoyUpgrades();
    const metrics = getBoyCombatMetrics(boyUpgrades);
    return {
      playerId: 'playerA',
      nickname: '星光游侠 Leo（二年级英语）',
      level: 1,
      exp: 0,
      nextLevelExp: 100,
      gold: 40,
      crystals: 20,
      hp: metrics.maxHp,
      maxHp: metrics.maxHp,
      inventory: [
        {
          id: 'spark-blaster',
          name: '星蓝脉冲枪',
          icon: '🔫',
          description: '恐龙岛探险家的初始光能射手，答对英语题即可升级武器威力与特效！',
          rarity: 'common'
        }
      ],
      equippedItemId: 'spark-blaster',
      boyUpgrades,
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
    nickname: '星辰小魔女 Luna（五年级数学）',
    level: 1,
    exp: 0,
    nextLevelExp: 100,
    gold: 50,
    crystals: 30,
    hp: 100,
    maxHp: 100,
    inventory: [
      {
        id: 'star-wand',
        name: '微光星愿权杖',
        icon: '🪄',
        description: '星辰魔法学院的入门星杖，解开几何与分数谜题可收集更多华丽装扮！',
        rarity: 'common'
      }
    ],
    equippedItemId: 'star-wand',
    girlWardrobe: createDefaultGirlWardrobe(),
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

function hydrateSave(playerId: PlayerId, parsed: Partial<PlayerSaveData>): PlayerSaveData {
  const base = createDefaultSave(playerId);
  const merged: PlayerSaveData = {
    ...base,
    ...parsed,
    playerId,
    crystals: typeof parsed.crystals === 'number' ? parsed.crystals : base.crystals
  };

  if (playerId === 'playerA') {
    const defBoy = createDefaultBoyUpgrades();
    merged.boyUpgrades = {
      ...defBoy,
      ...(parsed.boyUpgrades || {}),
      unlockedEffects: Array.from(
        new Set([...(parsed.boyUpgrades?.unlockedEffects || []), 'spark'])
      ) as WeaponEffectId[]
    };
    const metrics = getBoyCombatMetrics(merged.boyUpgrades);
    merged.maxHp = Math.max(merged.maxHp, metrics.maxHp);
    merged.hp = Math.min(merged.maxHp, Math.max(1, merged.hp || merged.maxHp));
  } else {
    const defGirl = createDefaultGirlWardrobe();
    const prevWardrobe = parsed.girlWardrobe;
    const unlockedSet = new Set([
      ...defGirl.unlockedIds,
      ...(prevWardrobe?.unlockedIds || [])
    ]);
    // Also auto-unlock wardrobe items tied to inventory items already earned
    merged.inventory.forEach((inv) => {
      WARDROBE_ITEMS.forEach((w) => {
        if (w.unlockedByRewardId === inv.id) {
          unlockedSet.add(w.id);
        }
      });
    });

    merged.girlWardrobe = {
      unlockedIds: Array.from(unlockedSet),
      equipped: {
        ...defGirl.equipped,
        ...(prevWardrobe?.equipped || {})
      }
    };
  }

  return merged;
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
    const raw =
      localStorage.getItem(getSaveKey(playerId)) ||
      localStorage.getItem(`${LEGACY_PREFIX}_save_${playerId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
      return hydrateSave(playerId, parsed);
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
    const hydrated = hydrateSave(playerId, idb);
    try {
      localStorage.setItem(getSaveKey(playerId), JSON.stringify(hydrated));
    } catch {
      // ignore quota errors
    }
    return hydrated;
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
  item?: RewardItem,
  crystalGain = 0
): { updated: PlayerSaveData; leveledUp: boolean; unlockedWardrobeNames: string[] } {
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

  let girlWardrobe = save.girlWardrobe;
  const unlockedWardrobeNames: string[] = [];

  if (save.playerId === 'playerB' && girlWardrobe && item) {
    const unlockedSet = new Set(girlWardrobe.unlockedIds);
    const nextEquipped = { ...girlWardrobe.equipped };
    WARDROBE_ITEMS.forEach((w) => {
      if (w.unlockedByRewardId === item.id && !unlockedSet.has(w.id)) {
        unlockedSet.add(w.id);
        nextEquipped[w.slot] = w.id;
        unlockedWardrobeNames.push(w.name);
      }
    });
    girlWardrobe = {
      unlockedIds: Array.from(unlockedSet),
      equipped: nextEquipped
    };
  }

  return {
    leveledUp,
    unlockedWardrobeNames,
    updated: {
      ...save,
      level,
      exp,
      nextLevelExp,
      gold: save.gold + goldGain,
      crystals: (save.crystals ?? 0) + crystalGain,
      hp: leveledUp ? maxHp : Math.min(maxHp, save.hp + (crystalGain > 0 ? 10 : 0)),
      maxHp,
      inventory,
      girlWardrobe
    }
  };
}

export function upgradeBoyStat(
  save: PlayerSaveData,
  stat: 'attackLevel' | 'hpLevel' | 'fireRateLevel'
): { ok: boolean; updated: PlayerSaveData; message: string } {
  const upgrades: BoyUpgradeState = save.boyUpgrades || createDefaultBoyUpgrades();
  const currentLevel = upgrades[stat];
  if (currentLevel >= 6) {
    return { ok: false, updated: save, message: '该属性已升至满级 Lv.6！' };
  }
  const cost = getStatUpgradeCost(currentLevel);
  if (save.crystals < cost.crystals || save.gold < cost.gold) {
    return {
      ok: false,
      updated: save,
      message: `资源不足！需要 ${cost.crystals} 晶石和 ${cost.gold} 金币`
    };
  }

  const nextUpgrades: BoyUpgradeState = {
    ...upgrades,
    [stat]: currentLevel + 1
  };
  const metrics = getBoyCombatMetrics(nextUpgrades);
  const nextMaxHp = Math.max(save.maxHp, metrics.maxHp) + (stat === 'hpLevel' ? 35 : 0);

  return {
    ok: true,
    message: '强化成功！战力大幅提升！',
    updated: {
      ...save,
      gold: save.gold - cost.gold,
      crystals: save.crystals - cost.crystals,
      maxHp: stat === 'hpLevel' ? Math.max(metrics.maxHp, save.maxHp + 20) : save.maxHp,
      hp: stat === 'hpLevel' ? Math.max(metrics.maxHp, save.maxHp + 20) : nextMaxHp,
      boyUpgrades: nextUpgrades
    }
  };
}

export function unlockOrEquipWeaponEffect(
  save: PlayerSaveData,
  effectId: WeaponEffectId
): { ok: boolean; updated: PlayerSaveData; message: string } {
  const upgrades: BoyUpgradeState = save.boyUpgrades || createDefaultBoyUpgrades();
  const cfg = WEAPON_EFFECTS[effectId];

  if (upgrades.unlockedEffects.includes(effectId)) {
    return {
      ok: true,
      message: `已切换攻击特效：${cfg.name}`,
      updated: {
        ...save,
        boyUpgrades: {
          ...upgrades,
          activeEffectId: effectId
        }
      }
    };
  }

  if (save.crystals < cfg.unlockCostCrystals || save.gold < cfg.unlockCostGold) {
    return {
      ok: false,
      updated: save,
      message: `解锁 ${cfg.name} 需要 ${cfg.unlockCostCrystals} 晶石和 ${cfg.unlockCostGold} 金币！`
    };
  }

  return {
    ok: true,
    message: `解锁并装备了「${cfg.name}」！快去射击体验特效吧！`,
    updated: {
      ...save,
      crystals: save.crystals - cfg.unlockCostCrystals,
      gold: save.gold - cfg.unlockCostGold,
      boyUpgrades: {
        ...upgrades,
        unlockedEffects: [...upgrades.unlockedEffects, effectId],
        activeEffectId: effectId
      }
    }
  };
}

export function unlockOrEquipWardrobeItem(
  save: PlayerSaveData,
  itemId: string
): { ok: boolean; updated: PlayerSaveData; message: string } {
  const wardrobe: GirlWardrobeState = save.girlWardrobe || createDefaultGirlWardrobe();
  const item = getWardrobeItem(itemId);

  if (wardrobe.unlockedIds.includes(itemId)) {
    return {
      ok: true,
      message: `已换上「${item.name}」！`,
      updated: {
        ...save,
        girlWardrobe: {
          ...wardrobe,
          equipped: {
            ...wardrobe.equipped,
            [item.slot as WardrobeSlot]: item.id
          }
        }
      }
    };
  }

  if (save.crystals < item.costRibbons || save.gold < item.costGold) {
    return {
      ok: false,
      updated: save,
      message: `需要 ${item.costRibbons} 星愿丝缎和 ${item.costGold} 金币，去答题或开宝箱收集吧！`
    };
  }

  return {
    ok: true,
    message: `解锁并穿上了「${item.name}」！`,
    updated: {
      ...save,
      crystals: save.crystals - item.costRibbons,
      gold: save.gold - item.costGold,
      girlWardrobe: {
        unlockedIds: [...wardrobe.unlockedIds, item.id],
        equipped: {
          ...wardrobe.equipped,
          [item.slot]: item.id
        }
      }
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
