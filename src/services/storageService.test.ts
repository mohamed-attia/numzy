import { describe, expect, it } from "vitest";
import { createEmptyState } from "../types/domain";
import { generateDailyQuestions } from "./questionGeneratorService";
import { createMemoryStore, createStorageService } from "./storageService";

describe("storage", () => {
  it("round-trips a saved profile and challenge", () => {
    const service = createStorageService(createMemoryStore());
    const state = {
      ...createEmptyState(),
      student: { id: "adam", name: "Adam", grade: "GRADE_3" as const, createdAt: "2026-12-01T00:00:00.000Z" },
    };
    const started = {
      ...state,
      dailyChallenge: {
        date: "2026-12-05",
        grade: "GRADE_3" as const,
        seed: "adam|2026-12-05|GRADE_3",
        questions: generateDailyQuestions({
          grade: "GRADE_3",
          seed: "adam|2026-12-05|GRADE_3",
          skillStats: state.progress.skillStats,
        }),
        answers: [],
        completed: false,
      },
    };
    expect(service.save(started)).toBe(true);
    expect(service.load()).toEqual({ state: started, notice: "none" });
  });

  it("resets corrupted and unknown data", () => {
    const store = createMemoryStore();
    const service = createStorageService(store);
    store.setItem("numzy.state", "{");
    expect(service.load().notice).toBe("reset");
    store.setItem("numzy.state", JSON.stringify({ schemaVersion: 2 }));
    expect(service.load().notice).toBe("reset");
    expect(service.load().state.student).toBeNull();
  });

  it("drops an inconsistent challenge and keeps the student", () => {
    const service = createStorageService(createMemoryStore());
    const broken = {
      ...createEmptyState(),
      student: { id: "adam", name: "Adam", grade: "GRADE_1" as const, createdAt: "2026-12-01T00:00:00.000Z" },
      dailyChallenge: { date: "2026-12-05", grade: "GRADE_1" as const, seed: "x", questions: [], answers: [], completed: false },
    };
    service.save(broken);
    const loaded = service.load();
    expect(loaded.notice).toBe("challenge-dropped");
    expect(loaded.state.student?.name).toBe("Adam");
    expect(loaded.state.dailyChallenge).toBeNull();
  });
});
