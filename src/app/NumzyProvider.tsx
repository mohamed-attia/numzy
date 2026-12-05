import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { GradeId, NumzyState } from "../types/domain";
import { todayDateString } from "../services/dates";
import { createStudent, normalizeName } from "../services/profileService";
import { normalizeStreak } from "../services/streakService";
import { startExtraChallenge, startTodayChallenge, submitChallengeAnswer, type ExtraCount, type SubmitResult } from "../services/challengeService";
import {
  createStorageService,
  probeBrowserStore,
  type StorageNotice,
} from "../services/storageService";

type Screen = "dashboard" | "challenge" | "profile";
type Notice = StorageNotice | "memory";

interface NumzyContextValue {
  state: NumzyState;
  screen: Screen;
  notice: Notice;
  reminderVisible: boolean;
  dismissNotice: () => void;
  dismissReminder: () => void;
  completeOnboarding: (name: string, grade: GradeId) => boolean;
  updateProfile: (name: string, grade: GradeId) => boolean;
  openDashboard: () => void;
  openProfile: () => void;
  openChallenge: () => void;
  startExtra: (count: ExtraCount) => void;
  submitAnswer: (questionId: string, choiceIndex: number) => SubmitResult;
}

const NumzyContext = createContext<NumzyContextValue | null>(null);

function boot() {
  const probed = probeBrowserStore();
  const service = createStorageService(probed.store);
  const loaded = service.load();
  const progress = {
    ...loaded.state.progress,
    streak: normalizeStreak(loaded.state.progress.streak, todayDateString()),
  };
  const state = { ...loaded.state, progress };
  return {
    service,
    state,
    dirty: progress.streak.current !== loaded.state.progress.streak.current,
    notice: (probed.persistence === "memory" ? "memory" : loaded.notice) as Notice,
  };
}

export function NumzyProvider({ children }: { children: ReactNode }) {
  const [runtime] = useState(boot);
  const [state, setState] = useState(runtime.state);
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [notice, setNotice] = useState<Notice>(runtime.notice);
  const [reminderDismissed, setReminderDismissed] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (runtime.dirty) runtime.service.save(runtime.state);
  }, [runtime]);

  const persist = (next: NumzyState) => {
    if (!runtime.service.save(next)) setNotice("memory");
  };

  const replace = (next: NumzyState) => {
    stateRef.current = next;
    setState(next);
    persist(next);
  };

  const todayChallenge = state.dailyChallenge;
  const today = todayDateString();
  const reminderVisible =
    !reminderDismissed &&
    (!todayChallenge || todayChallenge.date < today || (todayChallenge.date === today && !todayChallenge.completed));

  const value: NumzyContextValue = {
    state,
    screen,
    notice,
    reminderVisible,
    dismissNotice: () => setNotice("none"),
    dismissReminder: () => setReminderDismissed(true),
    completeOnboarding: (name, grade) => {
      const clean = normalizeName(name);
      if (!clean) return false;
      replace({ ...stateRef.current, student: createStudent(clean, grade) });
      setScreen("dashboard");
      return true;
    },
    updateProfile: (name, grade) => {
      const clean = normalizeName(name);
      const student = stateRef.current.student;
      if (!clean || !student) return false;
      replace({ ...stateRef.current, student: { ...student, name: clean, grade } });
      return true;
    },
    openDashboard: () => setScreen("dashboard"),
    openProfile: () => setScreen("profile"),
    openChallenge: () => {
      replace(startTodayChallenge(stateRef.current, todayDateString()));
      setScreen("challenge");
    },
    startExtra: (count) => {
      replace(startExtraChallenge(stateRef.current, todayDateString(), count, String(Date.now())));
    },
    submitAnswer: (questionId, choiceIndex) => {
      const outcome = submitChallengeAnswer(
        stateRef.current,
        questionId,
        choiceIndex,
        todayDateString(),
        new Date().toISOString(),
      );
      if (outcome.result.accepted) replace(outcome.state);
      return outcome.result;
    },
  };

  return <NumzyContext.Provider value={value}>{children}</NumzyContext.Provider>;
}

export function useNumzy(): NumzyContextValue {
  const value = useContext(NumzyContext);
  if (!value) throw new Error("useNumzy must be used inside NumzyProvider");
  return value;
}
