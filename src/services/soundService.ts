import { createMemoryStore, type KeyValueStore } from "./storageService";

export const SOUND_KEY = "numzy.sound";

export type SoundName = "tap" | "select" | "correct" | "wrong" | "badge" | "finish";

interface Tone {
  frequency: number;
  start: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
  slideTo?: number;
}

const patterns: Record<SoundName, Tone[]> = {
  tap: [{ frequency: 740, start: 0, duration: 0.07, gain: 0.08 }],
  select: [
    { frequency: 523, start: 0, duration: 0.08, gain: 0.07 },
    { frequency: 659, start: 0.08, duration: 0.1, gain: 0.07 },
  ],
  correct: [
    { frequency: 523, start: 0, duration: 0.16, type: "triangle", gain: 0.07 },
    { frequency: 659, start: 0.12, duration: 0.16, type: "triangle", gain: 0.07 },
    { frequency: 784, start: 0.24, duration: 0.18, type: "triangle", gain: 0.08 },
    { frequency: 1047, start: 0.38, duration: 0.32, type: "sine", gain: 0.08 },
    { frequency: 1568, start: 0.5, duration: 0.18, type: "triangle", gain: 0.04 },
  ],
  wrong: [
    { frequency: 466, start: 0, duration: 0.32, type: "triangle", gain: 0.07, slideTo: 277 },
    { frequency: 233, start: 0.06, duration: 0.36, type: "sine", gain: 0.05, slideTo: 175 },
  ],
  badge: [
    { frequency: 659, start: 0, duration: 0.1, type: "triangle", gain: 0.07 },
    { frequency: 784, start: 0.1, duration: 0.1, type: "triangle", gain: 0.07 },
    { frequency: 988, start: 0.2, duration: 0.22, type: "sine", gain: 0.08 },
  ],
  finish: [
    { frequency: 262, start: 0, duration: 1.05, type: "triangle", gain: 0.04 },
    { frequency: 523, start: 0, duration: 0.16, type: "triangle", gain: 0.07 },
    { frequency: 659, start: 0.16, duration: 0.16, type: "triangle", gain: 0.07 },
    { frequency: 784, start: 0.32, duration: 0.16, type: "triangle", gain: 0.08 },
    { frequency: 1047, start: 0.48, duration: 0.2, type: "sine", gain: 0.08 },
    { frequency: 784, start: 0.68, duration: 0.14, type: "triangle", gain: 0.06 },
    { frequency: 1175, start: 0.82, duration: 0.36, type: "sine", gain: 0.08 },
    { frequency: 1568, start: 0.96, duration: 0.22, type: "triangle", gain: 0.035 },
  ],
};

const listeners = new Set<() => void>();
let store: KeyValueStore = createMemoryStore();
let enabled = true;
let bound = false;
let context: AudioContext | null = null;

export function readSoundEnabled(source: KeyValueStore): boolean {
  return source.getItem(SOUND_KEY) !== "off";
}

export function writeSoundEnabled(target: KeyValueStore, next: boolean): void {
  try {
    target.setItem(SOUND_KEY, next ? "on" : "off");
  } catch {
    // The preference stays in memory when the browser refuses storage.
  }
}

export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSoundEnabled(): boolean {
  return enabled;
}

export function bindSoundStore(next: KeyValueStore): void {
  store = next;
  enabled = readSoundEnabled(store);
  bound = true;
  listeners.forEach((listener) => listener());
}

export function ensureSoundStore(): void {
  if (bound || typeof window === "undefined") return;
  try {
    const testKey = "__numzy_sound__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    bindSoundStore(window.localStorage);
  } catch {
    bindSoundStore(createMemoryStore());
  }
}

export function setSoundEnabled(next: boolean): void {
  ensureSoundStore();
  enabled = next;
  writeSoundEnabled(store, next);
  listeners.forEach((listener) => listener());
}

export function playSound(name: SoundName): void {
  if (!enabled || typeof window === "undefined") return;
  const audio = audioContext();
  if (!audio) return;
  if (audio.state === "suspended") void audio.resume();
  const now = audio.currentTime;
  for (const tone of patterns[name]) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const start = now + tone.start;
    const end = start + tone.duration;
    oscillator.type = tone.type ?? "sine";
    if (tone.slideTo) {
      oscillator.frequency.setValueAtTime(tone.frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(tone.slideTo, end);
    } else {
      oscillator.frequency.value = tone.frequency;
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(tone.gain ?? 0.08, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }
}

export function playResult(correct: boolean, badge: boolean): void {
  playSound(correct ? "correct" : "wrong");
  if (badge) window.setTimeout(() => playSound("badge"), correct ? 760 : 520);
}

function audioContext(): AudioContext | null {
  const Ctx = window.AudioContext;
  if (!Ctx) return null;
  context ??= new Ctx();
  return context;
}
