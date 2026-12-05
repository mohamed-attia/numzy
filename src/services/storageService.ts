import { adaptiveRules } from "../data/adaptiveRules";
import { expectedAnswer } from "./answers";
import { isDateString } from "./dates";
import { normalizeName } from "./profileService";
import {
  ACHIEVEMENT_IDS,
  DIFFICULTIES,
  GRADE_IDS,
  OPERATIONS,
  SKILL_IDS,
  createEmptyProgress,
  createEmptyState,
  type AchievementId,
  type Answer,
  type DailyChallenge,
  type Difficulty,
  type GradeId,
  type NumzyState,
  type Operation,
  type Progress,
  type Question,
  type SkillId,
  type Student,
} from "../types/domain";

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type StorageNotice = "none" | "reset" | "challenge-dropped";

export interface LoadResult {
  state: NumzyState;
  notice: StorageNotice;
}

const STORAGE_KEY = "numzy.state";

export function createMemoryStore(): KeyValueStore {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

export function createStorageService(store: KeyValueStore) {
  return {
    load(): LoadResult {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return { state: createEmptyState(), notice: "none" };
      try {
        return parseState(JSON.parse(raw));
      } catch {
        return { state: createEmptyState(), notice: "reset" };
      }
    },
    save(state: NumzyState): boolean {
      try {
        store.setItem(STORAGE_KEY, JSON.stringify(state));
        return true;
      } catch {
        return false;
      }
    },
  };
}

export function probeBrowserStore(): { store: KeyValueStore; persistence: "local" | "memory" } {
  try {
    const testKey = "__numzy__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    return { store: window.localStorage, persistence: "local" };
  } catch {
    return { store: createMemoryStore(), persistence: "memory" };
  }
}

function parseState(value: unknown): LoadResult {
  if (!isRecord(value) || value.schemaVersion !== 1) {
    return { state: createEmptyState(), notice: "reset" };
  }
  const student = parseStudent(value.student);
  const progress = parseProgress(value.progress);
  if (student === undefined || !progress) return { state: createEmptyState(), notice: "reset" };
  const challenge = parseChallenge(value.dailyChallenge, [adaptiveRules.questionCount]);
  const extra = value.extraChallenge === undefined ? null : parseChallenge(value.extraChallenge, [5, 10]);
  const extraChallenge = extra === undefined ? null : extra;
  if (challenge === undefined) {
    return {
      state: { schemaVersion: 1, student, progress, dailyChallenge: null, extraChallenge },
      notice: "challenge-dropped",
    };
  }
  return {
    state: { schemaVersion: 1, student, progress, dailyChallenge: challenge, extraChallenge },
    notice: "none",
  };
}

function parseStudent(value: unknown): Student | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  if (typeof value.id !== "string" || value.id.length === 0) return undefined;
  if (typeof value.name !== "string" || !normalizeName(value.name) || normalizeName(value.name) !== value.name) {
    return undefined;
  }
  if (!isGrade(value.grade) || typeof value.createdAt !== "string") return undefined;
  return { id: value.id, name: value.name, grade: value.grade, createdAt: value.createdAt };
}

function parseProgress(value: unknown): Progress | null {
  if (!isRecord(value)) return null;
  if (
    !isNonNegInt(value.totalPoints) ||
    !isNonNegInt(value.completedChallenges) ||
    !isNonNegInt(value.correctAnswers) ||
    !isNonNegInt(value.wrongAnswers)
  ) {
    return null;
  }
  const skillStats = parseSkillStats(value.skillStats);
  const streak = parseStreak(value.streak);
  const achievements = parseAchievements(value.achievements);
  if (!skillStats || !streak || !achievements) return null;
  return {
    totalPoints: value.totalPoints,
    completedChallenges: value.completedChallenges,
    correctAnswers: value.correctAnswers,
    wrongAnswers: value.wrongAnswers,
    skillStats,
    streak,
    achievements,
  };
}

function parseSkillStats(value: unknown): Progress["skillStats"] | null {
  if (!isRecord(value)) return null;
  const stats = createEmptyProgress().skillStats;
  for (const skill of SKILL_IDS) {
    const raw = value[skill];
    if (raw === undefined) continue;
    if (!isRecord(raw) || !isNonNegInt(raw.correct) || !isNonNegInt(raw.attempted) || raw.correct > raw.attempted) {
      return null;
    }
    stats[skill] = { correct: raw.correct, attempted: raw.attempted };
  }
  return stats;
}

function parseStreak(value: unknown): Progress["streak"] | null {
  if (!isRecord(value) || !isNonNegInt(value.current) || !isNonNegInt(value.best)) return null;
  if (value.lastCompletedDate !== null && (typeof value.lastCompletedDate !== "string" || !isDateString(value.lastCompletedDate))) {
    return null;
  }
  return {
    current: value.current,
    best: Math.max(value.best, value.current),
    lastCompletedDate: value.lastCompletedDate,
  };
}

function parseAchievements(value: unknown): AchievementId[] | null {
  if (!Array.isArray(value)) return null;
  const ids: AchievementId[] = [];
  for (const item of value) {
    if (!isAchievement(item) || ids.includes(item)) return null;
    ids.push(item);
  }
  return ids;
}

function parseChallenge(value: unknown, counts: readonly number[]): DailyChallenge | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  if (typeof value.date !== "string" || !isDateString(value.date)) return undefined;
  if (!isGrade(value.grade) || typeof value.seed !== "string" || typeof value.completed !== "boolean") return undefined;
  if (!Array.isArray(value.questions) || !counts.includes(value.questions.length)) return undefined;
  const questions: Question[] = [];
  for (const item of value.questions) {
    const question = parseQuestion(item);
    if (!question) return undefined;
    questions.push(question);
  }
  if (!Array.isArray(value.answers)) return undefined;
  const answers: Answer[] = [];
  const seen = new Set<string>();
  for (const item of value.answers) {
    const answer = parseAnswer(item, questions);
    if (!answer || seen.has(answer.questionId)) return undefined;
    seen.add(answer.questionId);
    answers.push(answer);
  }
  return {
    date: value.date,
    grade: value.grade,
    seed: value.seed,
    questions,
    answers,
    completed: value.completed,
  };
}

function parseQuestion(value: unknown): Question | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== "string" || typeof value.prompt !== "string") return null;
  if (!isGrade(value.grade) || !isSkill(value.skill) || !isDifficulty(value.difficulty) || !isOperation(value.operation)) {
    return null;
  }
  if (!Array.isArray(value.choices) || value.choices.length !== 4 || value.choices.some((choice) => typeof choice !== "string")) {
    return null;
  }
  if (!isNonNegInt(value.correctChoiceIndex) || value.correctChoiceIndex > 3 || !isNonNegInt(value.points)) return null;
  if (!Array.isArray(value.operands) || value.operands.some((item) => typeof item !== "number" || !Number.isFinite(item))) {
    return null;
  }
  const choices = value.choices as [string, string, string, string];
  const question: Question = {
    id: value.id,
    grade: value.grade,
    skill: value.skill,
    difficulty: value.difficulty,
    prompt: value.prompt,
    choices,
    correctChoiceIndex: value.correctChoiceIndex,
    points: value.points,
    operation: value.operation,
    operands: value.operands as number[],
  };
  try {
    if (question.choices[question.correctChoiceIndex] !== expectedAnswer(question.operation, question.operands)) return null;
  } catch {
    return null;
  }
  return question;
}

function parseAnswer(value: unknown, questions: Question[]): Answer | null {
  if (!isRecord(value)) return null;
  if (typeof value.questionId !== "string" || !questions.some((question) => question.id === value.questionId)) return null;
  if (!isNonNegInt(value.choiceIndex) || value.choiceIndex > 3) return null;
  if (typeof value.correct !== "boolean" || !isNonNegInt(value.pointsAwarded) || typeof value.answeredAt !== "string") {
    return null;
  }
  const question = questions.find((item) => item.id === value.questionId);
  if (!question) return null;
  const actuallyCorrect = value.choiceIndex === question.correctChoiceIndex;
  if (value.correct !== actuallyCorrect) return null;
  return {
    questionId: value.questionId,
    choiceIndex: value.choiceIndex,
    correct: value.correct,
    pointsAwarded: value.pointsAwarded,
    answeredAt: value.answeredAt,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonNegInt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isGrade(value: unknown): value is GradeId {
  return typeof value === "string" && GRADE_IDS.includes(value as GradeId);
}

function isSkill(value: unknown): value is SkillId {
  return typeof value === "string" && SKILL_IDS.includes(value as SkillId);
}

function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === "string" && DIFFICULTIES.includes(value as Difficulty);
}

function isOperation(value: unknown): value is Operation {
  return typeof value === "string" && OPERATIONS.includes(value as Operation);
}

function isAchievement(value: unknown): value is AchievementId {
  return typeof value === "string" && ACHIEVEMENT_IDS.includes(value as AchievementId);
}
