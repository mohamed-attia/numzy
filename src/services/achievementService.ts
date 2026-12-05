import { achievementRules } from "../data/achievements";
import type { AchievementId, Progress } from "../types/domain";

export function grantAchievements(
  progress: Progress,
  justCompletedPerfect: boolean,
): { progress: Progress; unlocked: AchievementId[] } {
  const unlocked: AchievementId[] = [];
  const owned = new Set(progress.achievements);
  const grant = (id: AchievementId, earned: boolean) => {
    if (!earned || owned.has(id)) return;
    owned.add(id);
    unlocked.push(id);
  };

  const answered = progress.correctAnswers + progress.wrongAnswers;
  grant("FIRST_CHALLENGE", progress.completedChallenges >= 1);
  grant("MATH_EXPLORER", answered >= achievementRules.explorerQuestions);
  grant("PERFECT_SCORE", justCompletedPerfect);
  grant("SEVEN_DAY_STREAK", progress.streak.current >= achievementRules.streakDays);

  return {
    progress: { ...progress, achievements: [...owned] },
    unlocked,
  };
}
