import type { Answer, Question } from "../types/domain";

export interface ScoreResult {
  accepted: boolean;
  correct: boolean;
  pointsAwarded: number;
  answer: Answer;
}

export function scoreAnswer(
  question: Question,
  choiceIndex: number,
  existing: Answer | undefined,
  answeredAt: string,
): ScoreResult {
  if (existing) {
    return { accepted: false, correct: existing.correct, pointsAwarded: 0, answer: existing };
  }
  if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex > 3) {
    return {
      accepted: false,
      correct: false,
      pointsAwarded: 0,
      answer: {
        questionId: question.id,
        choiceIndex: 0,
        correct: false,
        pointsAwarded: 0,
        answeredAt,
      },
    };
  }

  const correct = choiceIndex === question.correctChoiceIndex;
  const pointsAwarded = correct ? question.points : 0;
  return {
    accepted: true,
    correct,
    pointsAwarded,
    answer: {
      questionId: question.id,
      choiceIndex,
      correct,
      pointsAwarded,
      answeredAt,
    },
  };
}
