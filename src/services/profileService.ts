import type { GradeId } from "../types/domain";

const NAME_PATTERN = /^[\p{L}][\p{L} ]{0,19}$/u;

export function normalizeName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!NAME_PATTERN.test(name)) return null;
  return name;
}

export function createStudent(name: string, grade: GradeId, now = new Date()) {
  return {
    id: crypto.randomUUID(),
    name,
    grade,
    createdAt: now.toISOString(),
  };
}
