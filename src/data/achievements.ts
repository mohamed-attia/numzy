import type { AchievementId } from "../types/domain";

export const achievementRules = {
  explorerQuestions: 50,
  streakDays: 7,
} as const;

export const achievementOrder: AchievementId[] = [
  "FIRST_CHALLENGE",
  "MATH_EXPLORER",
  "PERFECT_SCORE",
  "SEVEN_DAY_STREAK",
];
