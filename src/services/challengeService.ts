import type { DailyChallenge, NumzyState, Question } from "../types/domain";
import { grantAchievements } from "./achievementService";
import { createPracticeQuestion, explainQuestion, type Explanation } from "./learningAssistantService";
import { applyAnswer } from "./progressService";
import { generateDailyQuestions } from "./questionGeneratorService";
import { scoreAnswer } from "./scoringService";
import { nextStreak } from "./streakService";
import type { AchievementId } from "../types/domain";

export interface SubmitResult {
  accepted: boolean;
  correct: boolean;
  pointsAwarded: number;
  explanation: Explanation | null;
  practice: Question | null;
  unlocked: AchievementId[];
  completedChallenge: boolean;
}

export type ExtraCount = 5 | 10;

export function startTodayChallenge(state: NumzyState, today: string): NumzyState {
  if (!state.student) return state;
  const current = state.dailyChallenge;
  if (current && current.date >= today) return state;

  const grade = state.student.grade;
  const seed = `${state.student.id}|${today}|${grade}`;
  return {
    ...state,
    extraChallenge: null,
    dailyChallenge: {
      date: today,
      grade,
      seed,
      questions: generateDailyQuestions({
        grade,
        seed,
        skillStats: state.progress.skillStats,
      }),
      answers: [],
      completed: false,
    },
  };
}

export function startExtraChallenge(
  state: NumzyState,
  today: string,
  count: ExtraCount,
  nonce: string,
): NumzyState {
  if (!state.student) return state;
  const daily = state.dailyChallenge;
  if (!daily?.completed || daily.date !== today) return state;
  const current = state.extraChallenge;
  if (current && current.date === today && !current.completed) return state;

  const grade = state.student.grade;
  const seed = `${state.student.id}|${today}|${grade}|extra|${nonce}`;
  return {
    ...state,
    extraChallenge: {
      date: today,
      grade,
      seed,
      questions: generateDailyQuestions({
        grade,
        seed,
        skillStats: state.progress.skillStats,
        count,
      }),
      answers: [],
      completed: false,
    },
  };
}

export function submitChallengeAnswer(
  state: NumzyState,
  questionId: string,
  choiceIndex: number,
  today: string,
  answeredAt: string,
): { state: NumzyState; result: SubmitResult } {
  const located = findChallenge(state, questionId);
  if (!located) return { state, result: emptyResult(false) };
  const { challenge, key } = located;
  const question = challenge.questions.find((item) => item.id === questionId);
  if (!question) return { state, result: emptyResult(false) };

  const existing = challenge.answers.find((answer) => answer.questionId === questionId);
  const scored = scoreAnswer(question, choiceIndex, existing, answeredAt);
  if (!scored.accepted) {
    return {
      state,
      result: {
        accepted: false,
        correct: scored.correct,
        pointsAwarded: 0,
        explanation: null,
        practice: null,
        unlocked: [],
        completedChallenge: false,
      },
    };
  }

  const answers = [...challenge.answers, scored.answer];
  let progress = applyAnswer(state.progress, question.skill, scored.correct, scored.pointsAwarded);
  const completedChallenge = !challenge.completed && answers.length === challenge.questions.length;
  if (completedChallenge) {
    progress = {
      ...progress,
      completedChallenges: progress.completedChallenges + 1,
      streak: key === "dailyChallenge" ? nextStreak(progress.streak, today) : progress.streak,
    };
  }
  const perfect = key === "dailyChallenge" && completedChallenge && answers.every((answer) => answer.correct);
  const granted = grantAchievements(progress, perfect);
  const nextState: NumzyState = {
    ...state,
    progress: granted.progress,
    [key]: { ...challenge, answers, completed: challenge.completed || completedChallenge },
  };

  return {
    state: nextState,
    result: {
      accepted: true,
      correct: scored.correct,
      pointsAwarded: scored.pointsAwarded,
      explanation: scored.correct ? null : explainQuestion(question, choiceIndex),
      practice: scored.correct ? null : createPracticeQuestion(question),
      unlocked: granted.unlocked,
      completedChallenge,
    },
  };
}

function findChallenge(
  state: NumzyState,
  questionId: string,
): { key: "dailyChallenge" | "extraChallenge"; challenge: DailyChallenge } | null {
  if (state.extraChallenge?.questions.some((question) => question.id === questionId)) {
    return { key: "extraChallenge", challenge: state.extraChallenge };
  }
  if (state.dailyChallenge?.questions.some((question) => question.id === questionId)) {
    return { key: "dailyChallenge", challenge: state.dailyChallenge };
  }
  return null;
}

function emptyResult(correct: boolean): SubmitResult {
  return {
    accepted: false,
    correct,
    pointsAwarded: 0,
    explanation: null,
    practice: null,
    unlocked: [],
    completedChallenge: false,
  };
}
