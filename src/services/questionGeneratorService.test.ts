import { describe, expect, it } from "vitest";
import { GRADE_IDS, createEmptyProgress, type SkillId } from "../types/domain";
import { expectedAnswer } from "./answers";
import { generateDailyQuestions } from "./questionGeneratorService";

describe("question generator", () => {
  it("repeats the same challenge for the same seed", () => {
    const input = { grade: "GRADE_3" as const, seed: "adam|2026-12-05|GRADE_3", skillStats: createEmptyProgress().skillStats };
    expect(generateDailyQuestions(input)).toEqual(generateDailyQuestions(input));
  });

  it("changes the challenge when the seed changes", () => {
    const stats = createEmptyProgress().skillStats;
    const first = generateDailyQuestions({ grade: "GRADE_3", seed: "alpha", skillStats: stats });
    const second = generateDailyQuestions({ grade: "GRADE_3", seed: "beta", skillStats: stats });
    expect(first.map((question) => question.prompt)).not.toEqual(second.map((question) => question.prompt));
  });

  it("builds a 5-question set with the shorter mix", () => {
    const questions = generateDailyQuestions({
      grade: "GRADE_2",
      seed: "extra-5",
      skillStats: createEmptyProgress().skillStats,
      count: 5,
    });
    expect(questions).toHaveLength(5);
    expect(questions.filter((question) => question.difficulty === "easy")).toHaveLength(2);
    expect(questions.filter((question) => question.difficulty === "medium")).toHaveLength(2);
    expect(questions.filter((question) => question.difficulty === "hard")).toHaveLength(1);
  });

  it("builds a valid 10-question set for every grade", () => {
    for (const grade of GRADE_IDS) {
      const questions = generateDailyQuestions({
        grade,
        seed: `seed-${grade}`,
        skillStats: createEmptyProgress().skillStats,
      });
      expect(questions).toHaveLength(10);
      const counts = { easy: 0, medium: 0, hard: 0 };
      for (const question of questions) {
        counts[question.difficulty] += 1;
        expect(question.grade).toBe(grade);
        expect(new Set(question.choices).size).toBe(4);
        expect(question.choices[question.correctChoiceIndex]).toBe(
          expectedAnswer(question.operation, question.operands),
        );
        if (question.operation === "division" || question.operation === "division-remainder") {
          expect(question.operands[1]).not.toBe(0);
        }
      }
      expect(counts).toEqual({ easy: 4, medium: 4, hard: 2 });
      expect(questions.filter((question) => question.difficulty === "easy").every((question) => question.points === 5)).toBe(true);
      expect(questions.filter((question) => question.difficulty === "medium").every((question) => question.points === 10)).toBe(true);
      expect(questions.filter((question) => question.difficulty === "hard").every((question) => question.points === 15)).toBe(true);
    }
  });

  it("gives a weak skill easier questions and a strong skill a harder one", () => {
    const stats = createEmptyProgress().skillStats;
    stats.multiplication = { correct: 2, attempted: 10 };
    stats.addition = { correct: 10, attempted: 10 };
    const questions = generateDailyQuestions({ grade: "GRADE_3", seed: "adapt", skillStats: stats });
    expect(questions.filter((question) => question.difficulty === "easy")).toHaveLength(6);
    expect(questions.some((question) => question.skill === "multiplication" && question.difficulty === "easy")).toBe(true);
    expect(questions.some((question) => question.skill === "addition" && question.difficulty === "hard")).toBe(true);
  });

  it("raises the mix only after every grade skill is strong", () => {
    const stats = createEmptyProgress().skillStats;
    const strong: SkillId[] = ["addition", "subtraction", "multiplication", "division"];
    for (const skill of strong) stats[skill] = { correct: 10, attempted: 10 };
    const questions = generateDailyQuestions({ grade: "GRADE_3", seed: "strong", skillStats: stats });
    expect(questions.filter((question) => question.difficulty === "hard")).toHaveLength(4);
  });
});
