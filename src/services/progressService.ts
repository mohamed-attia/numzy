import { adaptiveRules } from "../data/adaptiveRules";
import { SKILL_IDS, type Progress, type SkillId, type SkillStat } from "../types/domain";

export function accuracyOf(stat: SkillStat): number | null {
  if (stat.attempted === 0) return null;
  return stat.correct / stat.attempted;
}

export function applyAnswer(
  progress: Progress,
  skill: SkillId,
  correct: boolean,
  pointsAwarded: number,
): Progress {
  const current = progress.skillStats[skill];
  return {
    ...progress,
    totalPoints: progress.totalPoints + pointsAwarded,
    correctAnswers: progress.correctAnswers + (correct ? 1 : 0),
    wrongAnswers: progress.wrongAnswers + (correct ? 0 : 1),
    skillStats: {
      ...progress.skillStats,
      [skill]: {
        correct: current.correct + (correct ? 1 : 0),
        attempted: current.attempted + 1,
      },
    },
  };
}

export interface SkillHighlight {
  skill: SkillId;
  accuracy: number;
}

export function skillHighlights(progress: Progress): {
  strongest: SkillHighlight[];
  needsWork: SkillHighlight[];
} {
  const ranked = SKILL_IDS.map((skill) => {
    const stat = progress.skillStats[skill];
    return { skill, stat, accuracy: accuracyOf(stat) };
  })
    .filter(
      (item): item is { skill: SkillId; stat: SkillStat; accuracy: number } =>
        item.accuracy !== null && item.stat.attempted >= adaptiveRules.minAttempts,
    )
    .sort((left, right) => right.accuracy - left.accuracy || left.skill.localeCompare(right.skill));

  if (ranked.length === 0) return { strongest: [], needsWork: [] };
  const best = ranked[0]?.accuracy ?? 0;
  const worst = ranked[ranked.length - 1]?.accuracy ?? best;
  const strongest = ranked
    .filter((item) => item.accuracy === best)
    .map((item) => ({ skill: item.skill, accuracy: item.accuracy }));
  const needsWork =
    worst === best
      ? []
      : ranked
          .filter((item) => item.accuracy === worst)
          .map((item) => ({ skill: item.skill, accuracy: item.accuracy }));
  return { strongest, needsWork };
}
