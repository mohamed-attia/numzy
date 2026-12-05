import type { Difficulty } from "../types/domain";

export interface DifficultyMix {
  easy: number;
  medium: number;
  hard: number;
}

export const adaptiveRules = {
  questionCount: 10,
  highAccuracy: 0.9,
  lowAccuracy: 0.6,
  minAttempts: 5,
  defaultMix: { easy: 4, medium: 4, hard: 2 },
  weakMix: { easy: 6, medium: 3, hard: 1 },
  strongMix: { easy: 2, medium: 4, hard: 4 },
  points: { easy: 5, medium: 10, hard: 15 },
} as const satisfies {
  questionCount: number;
  highAccuracy: number;
  lowAccuracy: number;
  minAttempts: number;
  defaultMix: DifficultyMix;
  weakMix: DifficultyMix;
  strongMix: DifficultyMix;
  points: Record<Difficulty, number>;
};
