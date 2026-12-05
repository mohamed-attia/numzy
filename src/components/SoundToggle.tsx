import { useSyncExternalStore } from "react";
import { en } from "../i18n/en";
import { getSoundEnabled, playSound, setSoundEnabled, subscribeSound } from "../services/soundService";

export function SoundToggle() {
  const enabled = useSyncExternalStore(subscribeSound, getSoundEnabled, () => true);

  return (
    <button
      type="button"
      className="button button-secondary sound-toggle"
      aria-label={enabled ? en.soundOn : en.soundOff}
      aria-pressed={enabled}
      onClick={() => {
        const next = !getSoundEnabled();
        setSoundEnabled(next);
        if (next) playSound("tap");
      }}
    >
      <BellIcon muted={!enabled} />
    </button>
  );
}

function BellIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path
        d="M6.2 9.2a5.8 5.8 0 0 1 11.6 0c0 2.7.7 4.3 1.4 5.3.4.6 0 1.5-.7 1.5H5.5c-.7 0-1.1-.9-.7-1.5.7-1 1.4-2.6 1.4-5.3Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M10 17.6a2 2 0 0 0 4 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M12 3.4v1.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {muted ? (
        <>
          <path d="M5 19 19 5" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" />
          <path d="M5 19 19 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : null}
    </svg>
  );
}
