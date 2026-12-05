import { describe, expect, it } from "vitest";
import { createEmptyProgress, createEmptyState, type Question } from "../types/domain";
import { explainQuestion, createPracticeQuestion } from "./learningAssistantService";
import { scoreAnswer } from "./scoringService";
import { applyAnswer, skillHighlights } from "./progressService";
import { nextStreak, normalizeStreak } from "./streakService";
import { grantAchievements } from "./achievementService";
import { addDays } from "./dates";
import { startExtraChallenge, startTodayChallenge, submitChallengeAnswer } from "./challengeService";
import { normalizeName } from "./profileService";

const addition: Question = {
  id: "add-1",
  grade: "GRADE_3",
  skill: "addition",
  difficulty: "medium",
  prompt: "24 + 18 = ?",
  choices: ["32", "42", "44", "52"],
  correctChoiceIndex: 1,
  points: 10,
  operation: "addition",
  operands: [24, 18],
};

describe("scoring and progress", () => {
  it("awards points once for the first answer", () => {
    const first = scoreAnswer(addition, 1, undefined, "2026-12-05T10:00:00.000Z");
    expect(first).toMatchObject({ accepted: true, correct: true, pointsAwarded: 10 });
    const second = scoreAnswer(addition, 1, first.answer, "2026-12-05T10:01:00.000Z");
    expect(second.accepted).toBe(false);
    expect(second.pointsAwarded).toBe(0);
  });

  it("counts a wrong answer without points", () => {
    const scored = scoreAnswer(addition, 0, undefined, "2026-12-05T10:00:00.000Z");
    const progress = applyAnswer(createEmptyProgress(), "addition", scored.correct, scored.pointsAwarded);
    expect(progress.wrongAnswers).toBe(1);
    expect(progress.totalPoints).toBe(0);
    expect(progress.skillStats.addition).toEqual({ correct: 0, attempted: 1 });
  });

  it("hides skill highlights before five attempts", () => {
    let progress = createEmptyProgress();
    progress = applyAnswer(progress, "addition", true, 5);
    expect(skillHighlights(progress).strongest).toEqual([]);
  });
});

describe("learning assistant", () => {
  it("explains 24 + 18 from the operands", () => {
    const explanation = explainQuestion(addition, 0);
    expect(explanation.yourAnswer).toBe("32");
    expect(explanation.correctAnswer).toBe("42");
    expect(explanation.steps.join(" ")).toContain("24 + 10 = 34");
    expect(explanation.steps.join(" ")).toContain("34 + 8 = 42");
  });

  it("creates an unscored similar question", () => {
    const practice = createPracticeQuestion(addition);
    expect(practice.points).toBe(0);
    expect(practice.skill).toBe(addition.skill);
    expect(practice.difficulty).toBe(addition.difficulty);
    expect(`${practice.prompt}|${practice.choices.join("|")}`).not.toBe(
      `${addition.prompt}|${addition.choices.join("|")}`,
    );
  });
});

describe("streaks and achievements", () => {
  it("moves the streak across local days", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    const yesterday = nextStreak({ current: 3, best: 3, lastCompletedDate: "2026-12-04" }, "2026-12-05");
    expect(yesterday.current).toBe(4);
    const sameDay = nextStreak(yesterday, "2026-12-05");
    expect(sameDay.current).toBe(4);
    const afterGap = normalizeStreak(
      { current: 4, best: 4, lastCompletedDate: "2026-12-04" },
      "2026-12-06",
    );
    expect(afterGap).toMatchObject({ current: 0, best: 4 });
  });

  it("grants each badge once", () => {
    const progress = {
      ...createEmptyProgress(),
      completedChallenges: 1,
      correctAnswers: 50,
      streak: { current: 7, best: 7, lastCompletedDate: "2026-12-05" },
    };
    const first = grantAchievements(progress, true);
    expect(first.unlocked).toEqual([
      "FIRST_CHALLENGE",
      "MATH_EXPLORER",
      "PERFECT_SCORE",
      "SEVEN_DAY_STREAK",
    ]);
    expect(grantAchievements(first.progress, true).unlocked).toEqual([]);
  });
});

describe("daily challenge flow", () => {
  const base = {
    ...createEmptyState(),
    student: { id: "adam", name: "Adam", grade: "GRADE_3" as const, createdAt: "2026-12-01T00:00:00.000Z" },
  };

  it("keeps today's challenge and opens a new one tomorrow", () => {
    const today = startTodayChallenge(base, "2026-12-05");
    expect(startTodayChallenge(today, "2026-12-05").dailyChallenge).toEqual(today.dailyChallenge);
    const tomorrow = startTodayChallenge(today, "2026-12-06");
    expect(tomorrow.dailyChallenge?.date).toBe("2026-12-06");
    expect(tomorrow.dailyChallenge?.questions[0]?.prompt).not.toBe(today.dailyChallenge?.questions[0]?.prompt);
    const rewound = startTodayChallenge(today, "2026-12-04");
    expect(rewound.dailyChallenge?.date).toBe("2026-12-05");
  });

  it("keeps the generated grade when the profile grade changes", () => {
    const today = startTodayChallenge(base, "2026-12-05");
    const changed = {
      ...today,
      student: { ...base.student, grade: "GRADE_1" as const },
    };
    const again = startTodayChallenge(changed, "2026-12-05");
    expect(again.dailyChallenge?.grade).toBe("GRADE_3");
    expect(again.dailyChallenge?.questions).toEqual(today.dailyChallenge?.questions);
  });

  it("does not score a question twice and completes the challenge once", () => {
    let state = startTodayChallenge(base, "2026-12-05");
    const questions = state.dailyChallenge?.questions ?? [];
    for (const question of questions) {
      const outcome = submitChallengeAnswer(state, question.id, question.correctChoiceIndex, "2026-12-05", "2026-12-05T12:00:00.000Z");
      state = outcome.state;
    }
    expect(state.progress.completedChallenges).toBe(1);
    expect(state.progress.correctAnswers).toBe(10);
    expect(state.progress.totalPoints).toBe(90);
    expect(state.progress.achievements).toContain("FIRST_CHALLENGE");
    expect(state.progress.achievements).toContain("PERFECT_SCORE");
    expect(state.dailyChallenge?.completed).toBe(true);

    const duplicate = submitChallengeAnswer(
      state,
      questions[0]?.id ?? "",
      questions[0]?.correctChoiceIndex ?? 0,
      "2026-12-05",
      "2026-12-05T12:05:00.000Z",
    );
    expect(duplicate.result.accepted).toBe(false);
    expect(duplicate.state.progress.totalPoints).toBe(90);
    expect(duplicate.state.progress.completedChallenges).toBe(1);
    expect(duplicate.state.dailyChallenge?.questions).toHaveLength(10);
  });

  it("keeps a wrong answer's practice question out of the daily set", () => {
    const state = startTodayChallenge(base, "2026-12-05");
    const question = state.dailyChallenge?.questions[0];
    if (!question) throw new Error("missing question");
    const wrongIndex = question.correctChoiceIndex === 0 ? 1 : 0;
    const outcome = submitChallengeAnswer(state, question.id, wrongIndex, "2026-12-05", "2026-12-05T12:00:00.000Z");
    expect(outcome.result.explanation?.correctAnswer).toBe(question.choices[question.correctChoiceIndex]);
    expect(outcome.result.practice?.points).toBe(0);
    expect(outcome.state.dailyChallenge?.questions.some((item) => item.id === outcome.result.practice?.id)).toBe(false);
    expect(outcome.state.progress.wrongAnswers).toBe(1);
    expect(outcome.state.progress.totalPoints).toBe(0);
  });

  it("starts a 5-question challenge after today is finished without adding another streak day", () => {
    let state = startTodayChallenge(base, "2026-12-05");
    const daily = state.dailyChallenge?.questions ?? [];
    for (const question of daily) {
      state = submitChallengeAnswer(
        state,
        question.id,
        question.correctChoiceIndex,
        "2026-12-05",
        "2026-12-05T12:00:00.000Z",
      ).state;
    }
    const streak = state.progress.streak.current;
    expect(startExtraChallenge(startTodayChallenge(base, "2026-12-05"), "2026-12-05", 5, "early").extraChallenge).toBeNull();
    state = startExtraChallenge(state, "2026-12-05", 5, "one");
    expect(state.extraChallenge?.questions).toHaveLength(5);
    expect(startExtraChallenge(state, "2026-12-05", 10, "two").extraChallenge).toEqual(state.extraChallenge);
    const extra = state.extraChallenge?.questions ?? [];
    for (const question of extra) {
      state = submitChallengeAnswer(
        state,
        question.id,
        question.correctChoiceIndex,
        "2026-12-05",
        "2026-12-05T13:00:00.000Z",
      ).state;
    }
    expect(state.extraChallenge?.completed).toBe(true);
    expect(state.extraChallenge?.questions).toHaveLength(5);
    expect(state.progress.completedChallenges).toBe(2);
    expect(state.progress.streak.current).toBe(streak);
    expect(state.progress.correctAnswers).toBe(15);
    expect(state.dailyChallenge?.questions).toHaveLength(10);

    const again = startExtraChallenge(state, "2026-12-05", 10, "three");
    expect(again.extraChallenge?.questions).toHaveLength(10);
    expect(again.extraChallenge?.completed).toBe(false);
  });
});

describe("names", () => {
  it("accepts a first name and rejects digits", () => {
    expect(normalizeName("  Adam  ")).toBe("Adam");
    expect(normalizeName("آدم")).toBe("آدم");
    expect(normalizeName("Adam1")).toBeNull();
    expect(normalizeName("   ")).toBeNull();
  });
});
