import playerACurriculum from './playerA_grade2_english.json';
import playerBCurriculum from './playerB_grade5_math.json';
import { CurriculumData, PlayerId } from '../../types/game';

const CURRICULA_MAP: Record<PlayerId, CurriculumData> = {
  playerA: playerACurriculum as CurriculumData,
  playerB: playerBCurriculum as CurriculumData
};

export function getCurriculum(playerId: PlayerId): CurriculumData {
  return CURRICULA_MAP[playerId];
}

export function getAllCurricula(): CurriculumData[] {
  return [CURRICULA_MAP.playerA, CURRICULA_MAP.playerB];
}
