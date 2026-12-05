import { adaptiveRules, type DifficultyMix } from "../data/adaptiveRules";
import { curriculum } from "../data/curriculum";
import { fallbackOperation, questionBank } from "../data/questionBank";
import type { Difficulty, GradeId, Operation, Question, SkillId, SkillStat } from "../types/domain";
import { buildPrompt, expectedAnswer } from "./answers";
import { createRng, pick, rngInt, shuffle, type Rng } from "./random";

export interface GenerateInput {
  grade: GradeId;
  seed: string;
  skillStats: Record<SkillId, SkillStat>;
  count?: 5 | 10;
}

const shortMix: Record<"default" | "weak" | "strong", DifficultyMix> = {
  default: { easy: 2, medium: 2, hard: 1 },
  weak: { easy: 3, medium: 2, hard: 0 },
  strong: { easy: 1, medium: 2, hard: 2 },
};

const difficultyRank: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

export function generateDailyQuestions(input: GenerateInput): Question[] {
  const rng = createRng(input.seed);
  const skills = curriculum[input.grade].skills;
  const { weak, strong } = classifySkills(skills, input.skillStats);
  const count = input.count ?? 10;
  const mix = count === 10 ? selectMix(skills, input.skillStats) : shortMix[mixName(selectMix(skills, input.skillStats))];
  const difficulties = difficultiesFromMix(mix);
  const assigned = assignSkills(difficulties, skills, weak, strong, rng);

  return assigned.map((skill, index) =>
    generateSingleQuestion({
      grade: input.grade,
      skill,
      difficulty: difficulties[index] ?? "easy",
      seed: `${input.seed}#${index}`,
      id: `${input.seed}#${index}`,
    }),
  );
}

export function generateSingleQuestion(input: {
  grade: GradeId;
  skill: SkillId;
  difficulty: Difficulty;
  seed: string;
  id: string;
}): Question {
  const rng = createRng(input.seed);
  const operation = operationFor(input.grade, input.skill, input.difficulty, rng);
  const operands = buildOperands(operation, input.grade, input.difficulty, rng);
  const answer = expectedAnswer(operation, operands);
  const choices = choicesFor(operation, operands, answer, rng);
  const correctChoiceIndex = choices.indexOf(answer);
  if (correctChoiceIndex < 0) throw new Error(`Missing correct choice for ${input.id}`);

  return {
    id: input.id,
    grade: input.grade,
    skill: input.skill,
    difficulty: input.difficulty,
    prompt: buildPrompt(operation, operands),
    choices,
    correctChoiceIndex,
    points: adaptiveRules.points[input.difficulty],
    operation,
    operands,
  };
}

function classifySkills(skills: SkillId[], stats: Record<SkillId, SkillStat>) {
  const weak: SkillId[] = [];
  const strong: SkillId[] = [];
  for (const skill of skills) {
    const stat = stats[skill];
    if (stat.attempted < adaptiveRules.minAttempts) continue;
    const accuracy = stat.correct / stat.attempted;
    if (accuracy < adaptiveRules.lowAccuracy) weak.push(skill);
    else if (accuracy > adaptiveRules.highAccuracy) strong.push(skill);
  }
  return { weak, strong };
}

function selectMix(skills: SkillId[], stats: Record<SkillId, SkillStat>): DifficultyMix {
  const { weak, strong } = classifySkills(skills, stats);
  if (weak.length > 0) return adaptiveRules.weakMix;
  if (strong.length === skills.length) return adaptiveRules.strongMix;
  return adaptiveRules.defaultMix;
}

function mixName(mix: DifficultyMix): "default" | "weak" | "strong" {
  if (mix === adaptiveRules.weakMix) return "weak";
  if (mix === adaptiveRules.strongMix) return "strong";
  return "default";
}

function difficultiesFromMix(mix: DifficultyMix): Difficulty[] {
  const total = mix.easy + mix.medium + mix.hard;
  if (total !== 5 && total !== adaptiveRules.questionCount) {
    throw new Error("Difficulty mix must contain 5 or 10 questions");
  }
  return [
    ...Array<Difficulty>(mix.easy).fill("easy"),
    ...Array<Difficulty>(mix.medium).fill("medium"),
    ...Array<Difficulty>(mix.hard).fill("hard"),
  ];
}

function assignSkills(
  difficulties: Difficulty[],
  skills: SkillId[],
  weak: SkillId[],
  strong: SkillId[],
  rng: Rng,
): SkillId[] {
  const assigned: Array<SkillId | undefined> = Array.from({ length: difficulties.length });
  const easyFirst = difficulties
    .map((difficulty, index) => ({ difficulty, index }))
    .sort((left, right) => difficultyRank[left.difficulty] - difficultyRank[right.difficulty])
    .map((item) => item.index);

  let cursor = 0;
  for (const skill of weak) {
    const index = easyFirst[cursor];
    if (index === undefined) break;
    assigned[index] = skill;
    cursor += 1;
  }

  const open = easyFirst.filter((index) => !assigned[index]);
  const hardFirst = [...open].reverse();
  strong.forEach((skill, position) => {
    const index = hardFirst[position];
    if (index !== undefined) assigned[index] = skill;
  });

  for (let index = 0; index < assigned.length; index += 1) {
    if (!assigned[index]) assigned[index] = pickWeighted(skills, weak, rng);
  }
  return assigned.map((skill) => skill ?? skills[0] ?? "addition");
}

function pickWeighted(skills: SkillId[], weak: SkillId[], rng: Rng): SkillId {
  const bag = skills.flatMap((skill) => Array<SkillId>(weak.includes(skill) ? 3 : 1).fill(skill));
  return pick(rng, bag);
}

function operationFor(grade: GradeId, skill: SkillId, difficulty: Difficulty, rng: Rng): Operation {
  const matches = questionBank.filter(
    (template) =>
      template.grades.includes(grade) &&
      template.skill === skill &&
      (!template.difficulties || template.difficulties.includes(difficulty)),
  );
  if (matches.length === 0) return fallbackOperation[skill];
  return pick(rng, matches).operation;
}

function buildOperands(
  operation: Operation,
  grade: GradeId,
  difficulty: Difficulty,
  rng: Rng,
): number[] {
  const bound = curriculum[grade].bounds[difficulty];
  switch (operation) {
    case "counting":
      return [rngInt(rng, Math.max(1, bound.min), Math.max(1, bound.max))];
    case "comparison":
      return distinctInts(rng, 4, bound.min, Math.max(bound.max, bound.min + 3));
    case "addition":
    case "missing-add": {
      const sum = rngInt(rng, Math.min(1, bound.max), bound.max);
      const left = rngInt(rng, 0, sum);
      return operation === "addition" ? [left, sum - left] : [left, sum];
    }
    case "subtraction": {
      const minuend = rngInt(rng, bound.min, bound.max);
      return [minuend, rngInt(rng, 0, minuend)];
    }
    case "multiplication":
      return multiplicationOperands(grade, difficulty, rng);
    case "division":
    case "division-remainder":
      return divisionOperands(grade, difficulty, operation === "division-remainder", rng);
    case "fraction-add":
      return fractionOperands(difficulty, rng);
    case "decimal-add":
    case "decimal-sub":
      return decimalOperands(difficulty, operation === "decimal-sub", rng);
    default: {
      const neverOperation: never = operation;
      return neverOperation;
    }
  }
}

function multiplicationOperands(grade: GradeId, difficulty: Difficulty, rng: Rng): number[] {
  if (grade === "GRADE_2") {
    const factor = difficulty === "easy" ? 2 : difficulty === "medium" ? 5 : 10;
    const other = rngInt(rng, 1, 10);
    return rng() > 0.5 ? [other, factor] : [factor, other];
  }
  if (grade === "GRADE_4") {
    if (difficulty === "easy") return [rngInt(rng, 10, 20), rngInt(rng, 2, 9)];
    if (difficulty === "medium") return [rngInt(rng, 12, 40), rngInt(rng, 3, 12)];
    return [rngInt(rng, 12, 35), rngInt(rng, 12, 28)];
  }
  if (difficulty === "easy") return [rngInt(rng, 1, 5), rngInt(rng, 1, 5)];
  if (difficulty === "medium") return [rngInt(rng, 2, 10), rngInt(rng, 2, 10)];
  return [rngInt(rng, 6, 10), rngInt(rng, 6, 10)];
}

function divisionOperands(
  grade: GradeId,
  difficulty: Difficulty,
  remainder: boolean,
  rng: Rng,
): number[] {
  let divisor = 2;
  let quotient = 2;
  if (grade === "GRADE_4") {
    divisor = rngInt(rng, 2, difficulty === "hard" ? 12 : 9);
    quotient = rngInt(rng, 2, difficulty === "hard" ? 20 : 12);
  } else if (difficulty === "easy") {
    divisor = rngInt(rng, 1, 5);
    quotient = rngInt(rng, 1, 5);
  } else if (difficulty === "medium") {
    divisor = rngInt(rng, 2, 10);
    quotient = rngInt(rng, 2, 10);
  } else {
    divisor = rngInt(rng, 2, 10);
    quotient = rngInt(rng, 6, 10);
  }
  if (divisor === 0) divisor = 2;
  if (!remainder) return [divisor * quotient, divisor];
  const extra = rngInt(rng, 1, divisor - 1);
  return [divisor * quotient + extra, divisor];
}

function fractionOperands(difficulty: Difficulty, rng: Rng): number[] {
  if (difficulty === "easy") {
    const denominator = pick(rng, [2, 4, 5, 10]);
    return [rngInt(rng, 1, denominator - 1), denominator, rngInt(rng, 1, denominator - 1), denominator];
  }
  const pairs =
    difficulty === "medium"
      ? [
          [1, 2, 1, 4],
          [1, 2, 3, 4],
          [1, 5, 1, 10],
          [3, 10, 1, 2],
          [1, 4, 1, 2],
          [1, 2, 1, 10],
          [3, 5, 1, 10],
        ]
      : [
          [1, 2, 1, 5],
          [1, 4, 1, 5],
          [3, 4, 1, 5],
          [2, 5, 1, 2],
          [1, 4, 3, 10],
          [3, 5, 1, 2],
          [1, 2, 3, 5],
        ];
  return pick(rng, pairs);
}

function decimalOperands(difficulty: Difficulty, subtraction: boolean, rng: Rng): number[] {
  let left = rngInt(rng, 1, 9);
  let right = rngInt(rng, 1, 9);
  if (difficulty === "medium") {
    left = rngInt(rng, 10, 50);
    right = rngInt(rng, 1, 20);
  } else if (difficulty === "hard") {
    left = rngInt(rng, 20, 90);
    right = rngInt(rng, 10, 40);
  }
  if (subtraction && right > left) return [right, left];
  return [left, right];
}

function distinctInts(rng: Rng, count: number, min: number, max: number): number[] {
  const values: number[] = [];
  let guard = 0;
  while (values.length < count && guard < 40) {
    const next = rngInt(rng, min, max);
    if (!values.includes(next)) values.push(next);
    guard += 1;
  }
  while (values.length < count) values.push((values[values.length - 1] ?? min) + values.length + 1);
  return values;
}

function choicesFor(operation: Operation, operands: number[], answer: string, rng: Rng): [string, string, string, string] {
  if (operation === "comparison") return toChoices(shuffle(rng, operands.map(String)));
  if (operation === "fraction-add") return textChoices(answer, fractionDistractors(operands), rng);
  if (operation === "decimal-add" || operation === "decimal-sub") {
    return textChoices(answer, decimalDistractors(operands, operation === "decimal-sub"), rng);
  }
  if (operation === "division-remainder") return textChoices(answer, remainderDistractors(operands), rng);
  return numericChoices(Number(answer), numericDistractors(operation, operands), rng);
}

function numericDistractors(operation: Operation, operands: number[]): number[] {
  const [a = 0, b = 0] = operands;
  if (operation === "addition") {
    const sum = a + b;
    return [a + (b % 10), a + Math.floor(b / 10) * 10, sum + 1, sum - 1, sum + 10, sum - 10];
  }
  if (operation === "subtraction") {
    const difference = a - b;
    return [a - (b % 10), difference + 1, difference - 1, difference + 10, a + b];
  }
  if (operation === "missing-add") {
    const missing = b - a;
    return [missing + 1, missing - 1, a, b, missing + 10];
  }
  if (operation === "multiplication") {
    const product = a * b;
    return [product + a, product - a, a + b, product + 1, product - 1];
  }
  if (operation === "division") {
    const quotient = b === 0 ? 0 : a / b;
    return [quotient + 1, quotient - 1, a - b, quotient + b];
  }
  if (operation === "counting" || operation === "comparison") {
    const correct = Number(expectedAnswer(operation, operands));
    return [correct + 1, correct - 1, correct + 2, correct - 2];
  }
  return [];
}

function fractionDistractors(operands: number[]): string[] {
  const [a = 0, b = 1, c = 0] = operands;
  const correct = expectedAnswer("fraction-add", operands);
  const [topText, bottomText] = correct.split("/");
  const top = Number(topText);
  const bottom = Number(bottomText ?? "1");
  return [
    formatSafe(top + 1, bottom || b),
    formatSafe(Math.max(top - 1, 0), bottom || b),
    formatSafe(a + c, b),
    formatSafe(top, (bottom || b) + 1),
  ];
}

function formatSafe(numerator: number, denominator: number): string {
  if (denominator === 0) return String(numerator);
  return expectedAnswer("fraction-add", [numerator, denominator, 0, 1]);
}

function decimalDistractors(operands: number[], subtraction: boolean): string[] {
  const [left = 0, right = 0] = operands;
  const result = subtraction ? left - right : left + right;
  return [1, -1, 10, -10].map((delta) => expectedAnswer(subtraction ? "decimal-sub" : "decimal-add", [result + delta, 0]));
}

function remainderDistractors(operands: number[]): string[] {
  const [dividend = 0, divisor = 1] = operands;
  const quotient = Math.floor(dividend / divisor);
  const remainder = dividend % divisor;
  return [
    `${quotient + 1} R ${remainder}`,
    `${quotient} R ${Math.max(remainder - 1, 0)}`,
    `${Math.max(quotient - 1, 0)} R ${remainder}`,
    String(quotient),
  ];
}

function numericChoices(answer: number, preferred: number[], rng: Rng): [string, string, string, string] {
  const values = new Set<number>([answer]);
  for (const candidate of preferred) {
    if (Number.isInteger(candidate) && candidate >= 0 && candidate !== answer) values.add(candidate);
  }
  let step = 1;
  while (values.size < 4 && step < 40) {
    values.add(answer + step);
    if (answer - step >= 0) values.add(answer - step);
    step += 1;
  }
  return toChoices(shuffle(rng, [...values].slice(0, 4).map(String)));
}

function textChoices(answer: string, preferred: string[], rng: Rng): [string, string, string, string] {
  const values = [answer];
  for (const candidate of preferred) {
    if (candidate !== answer && !values.includes(candidate)) values.push(candidate);
  }
  let extra = 1;
  while (values.length < 4) {
    const candidate = `${answer}+${extra}`;
    if (!values.includes(candidate)) values.push(candidate);
    extra += 1;
  }
  return toChoices(shuffle(rng, values.slice(0, 4)));
}

function toChoices(values: string[]): [string, string, string, string] {
  const [first, second, third, fourth] = values;
  if (first === undefined || second === undefined || third === undefined || fourth === undefined) {
    throw new Error("A question needs 4 choices");
  }
  return [first, second, third, fourth];
}
