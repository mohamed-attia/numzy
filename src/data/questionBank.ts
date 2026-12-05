import type { Difficulty, GradeId, Operation, SkillId } from "../types/domain";

export interface BankTemplate {
  id: string;
  grades: GradeId[];
  skill: SkillId;
  operation: Operation;
  difficulties?: Difficulty[];
}

const allGrades = {
  kg: ["KG3"] as GradeId[],
  g1: ["GRADE_1"] as GradeId[],
  g2: ["GRADE_2"] as GradeId[],
  g3: ["GRADE_3"] as GradeId[],
  g4: ["GRADE_4"] as GradeId[],
  g5: ["GRADE_5"] as GradeId[],
};

export const questionBank: BankTemplate[] = [
  { id: "kg-count", grades: allGrades.kg, skill: "counting", operation: "counting" },
  { id: "kg-compare", grades: allGrades.kg, skill: "comparison", operation: "comparison" },
  { id: "kg-add", grades: allGrades.kg, skill: "addition", operation: "addition" },
  { id: "kg-sub", grades: allGrades.kg, skill: "subtraction", operation: "subtraction" },
  { id: "g1-add", grades: allGrades.g1, skill: "addition", operation: "addition" },
  {
    id: "g1-missing",
    grades: allGrades.g1,
    skill: "addition",
    operation: "missing-add",
    difficulties: ["medium", "hard"],
  },
  { id: "g1-sub", grades: allGrades.g1, skill: "subtraction", operation: "subtraction" },
  { id: "g2-add", grades: allGrades.g2, skill: "addition", operation: "addition" },
  { id: "g2-sub", grades: allGrades.g2, skill: "subtraction", operation: "subtraction" },
  { id: "g2-mul", grades: allGrades.g2, skill: "multiplication", operation: "multiplication" },
  { id: "g3-add", grades: allGrades.g3, skill: "addition", operation: "addition" },
  { id: "g3-sub", grades: allGrades.g3, skill: "subtraction", operation: "subtraction" },
  { id: "g3-mul", grades: allGrades.g3, skill: "multiplication", operation: "multiplication" },
  { id: "g3-div", grades: allGrades.g3, skill: "division", operation: "division" },
  { id: "g4-mul", grades: allGrades.g4, skill: "multiplication", operation: "multiplication" },
  {
    id: "g4-div",
    grades: allGrades.g4,
    skill: "division",
    operation: "division",
    difficulties: ["easy"],
  },
  {
    id: "g4-rem",
    grades: allGrades.g4,
    skill: "division",
    operation: "division-remainder",
    difficulties: ["medium", "hard"],
  },
  { id: "g5-frac", grades: allGrades.g5, skill: "fractions", operation: "fraction-add" },
  { id: "g5-dec-add", grades: allGrades.g5, skill: "decimals", operation: "decimal-add" },
  {
    id: "g5-dec-sub",
    grades: allGrades.g5,
    skill: "decimals",
    operation: "decimal-sub",
    difficulties: ["medium", "hard"],
  },
];

export const fallbackOperation: Record<SkillId, Operation> = {
  counting: "counting",
  comparison: "comparison",
  addition: "addition",
  subtraction: "subtraction",
  multiplication: "multiplication",
  division: "division",
  fractions: "fraction-add",
  decimals: "decimal-add",
};
