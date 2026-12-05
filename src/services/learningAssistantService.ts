import type { GradeId, Question } from "../types/domain";
import { expectedAnswer, formatTenths } from "./answers";
import { generateSingleQuestion } from "./questionGeneratorService";

export interface Explanation {
  yourAnswer: string;
  correctAnswer: string;
  steps: string[];
}

export function explainQuestion(question: Question, choiceIndex: number): Explanation {
  return {
    yourAnswer: question.choices[choiceIndex] ?? "",
    correctAnswer: expectedAnswer(question.operation, question.operands),
    steps: stepsFor(question),
  };
}

export function createPracticeQuestion(source: Question): Question {
  let practice = makePractice(source, 0);
  for (let attempt = 1; attempt < 8 && sameQuestion(practice, source); attempt += 1) {
    practice = makePractice(source, attempt);
  }
  return practice;
}

function makePractice(source: Question, attempt: number): Question {
  const generated = generateSingleQuestion({
    grade: source.grade,
    skill: source.skill,
    difficulty: source.difficulty,
    seed: `${source.id}:practice:${attempt}`,
    id: `${source.id}:practice`,
  });
  return { ...generated, points: 0 };
}

function sameQuestion(left: Question, right: Question): boolean {
  return left.prompt === right.prompt && left.choices.join("|") === right.choices.join("|");
}

function stepsFor(question: Question): string[] {
  const [a = 0, b = 0, c = 0, d = 0] = question.operands;
  const young = question.grade === "KG3" || question.grade === "GRADE_1";
  switch (question.operation) {
    case "counting":
      return [`Count each apple once.`, `There are ${a} apples.`];
    case "comparison":
      return [`${Math.max(...question.operands)} is greater than the other numbers.`];
    case "addition":
      return additionSteps(a, b, question.grade);
    case "subtraction":
      return subtractionSteps(a, b, young);
    case "missing-add":
      return [`We need a number that reaches ${b}.`, `${a} + ${b - a} = ${b}.`];
    case "multiplication":
      return multiplicationSteps(a, b, young);
    case "division":
      return [`${b} × ${a / b} = ${a}.`, `${a} ÷ ${b} = ${a / b}.`];
    case "division-remainder": {
      const quotient = Math.floor(a / b);
      const remainder = a % b;
      return [
        `${b} × ${quotient} = ${b * quotient}.`,
        `${b * quotient} + ${remainder} = ${a}.`,
        `${a} ÷ ${b} = ${quotient} R ${remainder}.`,
      ];
    }
    case "fraction-add":
      return fractionSteps(a, b, c, d);
    case "decimal-add":
      return [
        `${formatTenths(a)} is ${a} tenths.`,
        `${formatTenths(b)} is ${b} tenths.`,
        `${a} + ${b} = ${a + b} tenths = ${formatTenths(a + b)}.`,
      ];
    case "decimal-sub":
      return [
        `${formatTenths(a)} is ${a} tenths.`,
        `${formatTenths(b)} is ${b} tenths.`,
        `${a} - ${b} = ${a - b} tenths = ${formatTenths(a - b)}.`,
      ];
    default: {
      const neverOperation: never = question.operation;
      return [neverOperation];
    }
  }
}

function additionSteps(a: number, b: number, grade: GradeId): string[] {
  const sum = a + b;
  const tens = Math.floor(b / 10) * 10;
  const ones = b % 10;
  if (grade === "KG3" || (grade === "GRADE_1" && b < 10)) {
    return [`Start at ${a} and count up ${b}.`, `${a} + ${b} = ${sum}.`];
  }
  if (tens > 0 && ones > 0) {
    return [`${a} + ${tens} = ${a + tens}.`, `${a + tens} + ${ones} = ${sum}.`];
  }
  return [`${a} + ${b} = ${sum}.`];
}

function subtractionSteps(a: number, b: number, young: boolean): string[] {
  const difference = a - b;
  const tens = Math.floor(b / 10) * 10;
  const ones = b % 10;
  if (!young && tens > 0 && ones > 0) {
    return [`${a} - ${tens} = ${a - tens}.`, `${a - tens} - ${ones} = ${difference}.`];
  }
  return [`${a} - ${b} = ${difference}.`];
}

function multiplicationSteps(a: number, b: number, young: boolean): string[] {
  const product = a * b;
  if (young && a <= 6 && b <= 6) {
    return [`${a} groups of ${b}.`, `${Array.from({ length: a }, () => String(b)).join(" + ")} = ${product}.`];
  }
  return [`${a} × ${b} = ${product}.`];
}

function fractionSteps(a: number, b: number, c: number, d: number): string[] {
  const correct = expectedAnswer("fraction-add", [a, b, c, d]);
  if (b === d) {
    const unsimplified = `${a + c}/${b}`;
    return unsimplified === correct
      ? [`${a}/${b} + ${c}/${d} = ${correct}.`]
      : [`${a}/${b} + ${c}/${d} = ${unsimplified}.`, `Simplify to ${correct}.`];
  }
  const common = b * d;
  return [
    `${a}/${b} = ${(a * d)}/${common}.`,
    `${c}/${d} = ${(c * b)}/${common}.`,
    `${a * d + c * b}/${common} simplifies to ${correct}.`,
  ];
}
