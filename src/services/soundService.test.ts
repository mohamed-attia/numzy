import { describe, expect, it } from "vitest";
import { createMemoryStore } from "./storageService";
import {
  SOUND_KEY,
  bindSoundStore,
  getSoundEnabled,
  readSoundEnabled,
  setSoundEnabled,
  writeSoundEnabled,
} from "./soundService";

describe("sound preference", () => {
  it("stays on until muted, and remembers the choice", () => {
    const store = createMemoryStore();
    expect(readSoundEnabled(store)).toBe(true);
    writeSoundEnabled(store, false);
    expect(store.getItem(SOUND_KEY)).toBe("off");
    expect(readSoundEnabled(store)).toBe(false);
    writeSoundEnabled(store, true);
    expect(readSoundEnabled(store)).toBe(true);
  });

  it("treats an unknown value as on", () => {
    const store = createMemoryStore();
    store.setItem(SOUND_KEY, "maybe");
    expect(readSoundEnabled(store)).toBe(true);
  });

  it("saves mute through the bound store", () => {
    const store = createMemoryStore();
    bindSoundStore(store);
    setSoundEnabled(false);
    expect(getSoundEnabled()).toBe(false);
    expect(store.getItem(SOUND_KEY)).toBe("off");
    setSoundEnabled(true);
    expect(getSoundEnabled()).toBe(true);
    expect(readSoundEnabled(store)).toBe(true);
  });
});
