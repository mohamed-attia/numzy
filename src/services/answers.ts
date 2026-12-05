import type { Operation } from "../types/domain";

export function gcd(left: number, right: number): number {
  let a = Math.abs(left);
  let b = Math.abs(right);
  while (b) {
    const next = a % b;
    a = b;
    b = next;
  }
  return a || 1;
}

export function simplify(numerator: number, denominator: number): [number, number] {
  let top = numerator;
  let bottom = denominator;
  if (bottom < 0) {
    top = -top;
    bottom = -bottom;
  }
  const divisor = gcd(top, bottom);
  return [top / divisor, bottom / divisor];
}

export function formatFraction(numerator: number, denominator: number): string {
  const [top, bottom] = simplify(numerator, denominator);
  if (bottom === 1) return String(top);
  return `${top}/${bottom}`;
}

export function formatTenths(tenths: number): string {
  const negative = tenths < 0;
  const absolute = Math.abs(tenths);
  const text = `${Math.floor(absolute / 10)}.${absolute % 10}`;
  return negative ? `-${text}` : text;
}

export function expectedAnswer(operation: Operation, operands: number[]): string {
  const [a = 0, b = 0, c = 0, d = 0] = operands;
  switch (operation) {
    case "counting":
      return String(a);
    case "comparison":
      return String(Math.max(...operands));
    case "addition":
      return String(a + b);
    case "subtraction":
      return String(a - b);
    case "missing-add":
      return String(b - a);
    case "multiplication":
      return String(a * b);
    case "division": {
      if (b === 0 || a % b !== 0) throw new Error("Division question is not exact");
      return String(a / b);
    }
    case "division-remainder": {
      if (b === 0) throw new Error("Division question uses 0");
      return `${Math.floor(a / b)} R ${a % b}`;
    }
    case "fraction-add":
      return formatFraction(a * d + c * b, b * d);
    case "decimal-add":
      return formatTenths(a + b);
    case "decimal-sub":
      return formatTenths(a - b);
    default: {
      const neverOperation: never = operation;
      return neverOperation;
    }
  }
}

export function buildPrompt(operation: Operation, operands: number[]): string {
  const [a = 0, b = 0, c = 0, d = 0] = operands;
  switch (operation) {
    case "counting":
      return `Count the apples: ${"🍎".repeat(Math.max(0, a))}`;
    case "comparison":
      return "Which number is the greatest?";
    case "addition":
      return `${a} + ${b} = ?`;
    case "subtraction":
      return `${a} - ${b} = ?`;
    case "missing-add":
      return `${a} + ? = ${b}`;
    case "multiplication":
      return `${a} × ${b} = ?`;
    case "division":
    case "division-remainder":
      return `${a} ÷ ${b} = ?`;
    case "fraction-add":
      return `${a}/${b} + ${c}/${d} = ?`;
    case "decimal-add":
      return `${formatTenths(a)} + ${formatTenths(b)} = ?`;
    case "decimal-sub":
      return `${formatTenths(a)} - ${formatTenths(b)} = ?`;
    default: {
      const neverOperation: never = operation;
      return neverOperation;
    }
  }
}
