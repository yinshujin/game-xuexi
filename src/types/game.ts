export type PlayerId = 'playerA' | 'playerB';

export type QuestionType = 'choice' | 'input' | 'match';

export interface MatchPair {
  left: string;
  right: string;
}

export interface Question {
  id: string;
  unitId: string;
  type: QuestionType;
  prompt: string;
  speechText?: string;
  speechLang?: 'en-US' | 'zh-CN';
  hint?: string;
  // For 'choice'
  options?: string[];
  correctIndex?: number;
  // For 'input'
  acceptableAnswers?: string[];
  placeholder?: string;
  // For 'match'
  pairs?: MatchPair[];
  // Explanation & rewards
  explanation: string;
  rewardExp: number;
  rewardGold: number;
}

export interface MicroLesson {
  title: string;
  points: string[];
  speechText?: string;
  speechLang?: 'en-US' | 'zh-CN';
}

export interface MapPoint {
  x: number; // tile x
  y: number; // tile y
}

export interface NpcConfig {
  id: string;
  name: string;
  title: string;
  spriteKey: string;
  position: MapPoint;
  unitId: string;
  greeting: string;
  lesson: MicroLesson;
  questionIds: string[];
}

export interface ChestConfig {
  id: string;
  name: string;
  position: MapPoint;
  unitId: string;
  questionId: string;
  rewardItem?: RewardItem;
  bonusGold: number;
}

export interface MonsterConfig {
  id: string;
  name: string;
  spriteKey: string;
  position: MapPoint;
  unitId: string;
  intro: string;
  questionIds: string[];
  rewardExp: number;
  rewardGold: number;
  rewardItem?: RewardItem;
}

export interface RewardItem {
  id: string;
  name: string;
  icon: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic';
}

export interface CurriculumUnit {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  summary: string;
  keyFormulasOrWords: string[];
}

export interface MapConfig {
  id: string;
  name: string;
  width: number;
  height: number;
  tileSize: number;
  theme: 'dino-island' | 'star-academy';
  spawn: MapPoint;
  // 0 = walkable grass/floor, 1 = water/void border, 2 = path, 3 = tree/pillar obstacle, 4 = flower/crystal decor (walkable), 5 = bridge/stone plaza (walkable)
  layout: number[][];
}

export interface CurriculumData {
  worldId: PlayerId;
  curriculumVersion: string;
  gradeLabel: string;
  subjectLabel: string;
  textbookRef: string;
  worldTitle: string;
  worldSubtitle: string;
  heroName: string;
  heroTitle: string;
  themePalette: {
    primary: string;
    secondary: string;
    accent: string;
    bgGradient: string;
  };
  map: MapConfig;
  units: CurriculumUnit[];
  npcs: NpcConfig[];
  chests: ChestConfig[];
  monsters: MonsterConfig[];
  questions: Question[];
}

export interface MistakeRecord {
  questionId: string;
  unitId: string;
  wrongCount: number;
  correctStreak: number;
  lastWrongAt: number;
  lastReviewedAt?: number;
  nextReviewAt: number;
  mastered: boolean;
}

export interface PlayerSaveData {
  playerId: PlayerId;
  nickname: string;
  level: number;
  exp: number;
  nextLevelExp: number;
  gold: number;
  hp: number;
  maxHp: number;
  inventory: RewardItem[];
  equippedItemId?: string;
  completedQuestionIds: string[];
  openedChestIds: string[];
  defeatedMonsterIds: string[];
  talkedNpcIds: string[];
  mistakes: Record<string, MistakeRecord>;
  totalAnswered: number;
  totalCorrect: number;
  lastPosition: MapPoint;
  updatedAt: number;
}

export interface AppSettings {
  muted: boolean;
  ttsEnabled: boolean;
}

export type ActiveEncounter =
  | { kind: 'npc'; npc: NpcConfig }
  | { kind: 'chest'; chest: ChestConfig }
  | { kind: 'monster'; monster: MonsterConfig }
  | { kind: 'review-monster'; mistakeQuestionIds: string[] };
