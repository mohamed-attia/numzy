export const GRADE_IDS = [
  "KG3",
  "GRADE_1",
  "GRADE_2",
  "GRADE_3",
  "GRADE_4",
  "GRADE_5",
] as const;

export const SKILL_IDS = [
  "counting",
  "comparison",
  "addition",
  "subtraction",
  "multiplication",
  "division",
  "fractions",
  "decimals",
] as const;

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;

export const ACHIEVEMENT_IDS = [
  "FIRST_CHALLENGE",
  "MATH_EXPLORER",
  "PERFECT_SCORE",
  "SEVEN_DAY_STREAK",
] as const;

export const OPERATIONS = [
  "counting",
  "comparison",
  "addition",
  "subtraction",
  "missing-add",
  "multiplication",
  "division",
  "division-remainder",
  "fraction-add",
  "decimal-add",
  "decimal-sub",
] as const;

export type GradeId = (typeof GRADE_IDS)[number];
export type SkillId = (typeof SKILL_IDS)[number];
export type Difficulty = (typeof DIFFICULTIES)[number];
export type AchievementId = (typeof ACHIEVEMENT_IDS)[number];
export type Operation = (typeof OPERATIONS)[number];

export interface SkillStat {
  correct: number;
  attempted: number;
}

export interface Streak {
  current: number;
  best: number;
  lastCompletedDate: string | null;
}

export interface Progress {
  totalPoints: number;
  completedChallenges: number;
  correctAnswers: number;
  wrongAnswers: number;
  skillStats: Record<SkillId, SkillStat>;
  streak: Streak;
  achievements: AchievementId[];
}

export interface Question {
  id: string;
  grade: GradeId;
  skill: SkillId;
  difficulty: Difficulty;
  prompt: string;
  choices: [string, string, string, string];
  correctChoiceIndex: number;
  points: number;
  operation: Operation;
  operands: number[];
}

export interface Answer {
  questionId: string;
  choiceIndex: number;
  correct: boolean;
  pointsAwarded: number;
  answeredAt: string;
}

export interface DailyChallenge {
  date: string;
  grade: GradeId;
  seed: string;
  questions: Question[];
  answers: Answer[];
  completed: boolean;
}

export interface Student {
  id: string;
  name: string;
  grade: GradeId;
  createdAt: string;
}

export interface NumzyState {
  schemaVersion: 1;
  student: Student | null;
  progress: Progress;
  dailyChallenge: DailyChallenge | null;
  extraChallenge: DailyChallenge | null;
}

export function emptySkillStats(): Record<SkillId, SkillStat> {
  return {
    counting: { correct: 0, attempted: 0 },
    comparison: { correct: 0, attempted: 0 },
    addition: { correct: 0, attempted: 0 },
    subtraction: { correct: 0, attempted: 0 },
    multiplication: { correct: 0, attempted: 0 },
    division: { correct: 0, attempted: 0 },
    fractions: { correct: 0, attempted: 0 },
    decimals: { correct: 0, attempted: 0 },
  };
}

export function createEmptyProgress(): Progress {
  return {
    totalPoints: 0,
    completedChallenges: 0,
    correctAnswers: 0,
    wrongAnswers: 0,
    skillStats: emptySkillStats(),
    streak: { current: 0, best: 0, lastCompletedDate: null },
    achievements: [],
  };
}

export function createEmptyState(): NumzyState {
  return {
    schemaVersion: 1,
    student: null,
    progress: createEmptyProgress(),
    dailyChallenge: null,
    extraChallenge: null,
  };
}
