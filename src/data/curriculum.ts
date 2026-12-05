import type { Difficulty, GradeId, SkillId } from "../types/domain";

export interface NumberBound {
  min: number;
  max: number;
}

export interface GradeCurriculum {
  skills: SkillId[];
  bounds: Record<Difficulty, NumberBound>;
}

export const curriculum: Record<GradeId, GradeCurriculum> = {
  KG3: {
    skills: ["counting", "comparison", "addition", "subtraction"],
    bounds: {
      easy: { min: 1, max: 5 },
      medium: { min: 1, max: 8 },
      hard: { min: 1, max: 10 },
    },
  },
  GRADE_1: {
    skills: ["addition", "subtraction"],
    bounds: {
      easy: { min: 0, max: 10 },
      medium: { min: 0, max: 15 },
      hard: { min: 0, max: 20 },
    },
  },
  GRADE_2: {
    skills: ["addition", "subtraction", "multiplication"],
    bounds: {
      easy: { min: 0, max: 30 },
      medium: { min: 0, max: 60 },
      hard: { min: 0, max: 100 },
    },
  },
  GRADE_3: {
    skills: ["addition", "subtraction", "multiplication", "division"],
    bounds: {
      easy: { min: 0, max: 40 },
      medium: { min: 0, max: 70 },
      hard: { min: 0, max: 100 },
    },
  },
  GRADE_4: {
    skills: ["multiplication", "division"],
    bounds: {
      easy: { min: 2, max: 20 },
      medium: { min: 2, max: 40 },
      hard: { min: 2, max: 50 },
    },
  },
  GRADE_5: {
    skills: ["fractions", "decimals"],
    bounds: {
      easy: { min: 1, max: 9 },
      medium: { min: 1, max: 50 },
      hard: { min: 10, max: 90 },
    },
  },
};
