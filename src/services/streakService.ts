import type { Streak } from "../types/domain";
import { addDays } from "./dates";

export function normalizeStreak(streak: Streak, today: string): Streak {
  if (!streak.lastCompletedDate) {
    return streak.current === 0 ? streak : { ...streak, current: 0 };
  }
  const yesterday = addDays(today, -1);
  if (streak.lastCompletedDate === today || streak.lastCompletedDate === yesterday) {
    return streak;
  }
  return streak.current === 0 ? streak : { ...streak, current: 0 };
}

export function nextStreak(streak: Streak, today: string): Streak {
  const yesterday = addDays(today, -1);
  let current = 1;
  if (streak.lastCompletedDate === today) current = streak.current;
  else if (streak.lastCompletedDate === yesterday) current = streak.current + 1;
  return {
    current,
    best: Math.max(streak.best, current),
    lastCompletedDate: today,
  };
}
