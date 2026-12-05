import { useState } from "react";
import type { ReactNode } from "react";
import { en } from "../../i18n/en";
import { playSound } from "../../services/soundService";

const toys = [
  { id: "star", label: en.toyStar, glyph: <Star /> },
  { id: "apple", label: en.toyApple, glyph: <Apple /> },
  { id: "spark", label: en.toySpark, glyph: <Spark /> },
  { id: "plus", label: en.toyPlus, glyph: <Plus /> },
] as const;

export function WelcomeToys() {
  return (
    <>
      {toys.map((toy) => (
        <Toy key={toy.id} id={toy.id} label={toy.label}>
          {toy.glyph}
        </Toy>
      ))}
    </>
  );
}

function Toy({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  const [pop, setPop] = useState(0);

  return (
    <button
      type="button"
      className={`toy toy-${id}`}
      aria-label={label}
      onClick={() => {
        playSound("tap");
        setPop((count) => count + 1);
      }}
    >
      <span key={pop} className={pop > 0 ? "toy-pop" : "toy-glyph"}>
        {children}
      </span>
    </button>
  );
}

function Star() {
  return (
    <svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">
      <path fill="#FFCA55" d="M32 6l7.2 16.4L57 25.2 42.2 36.2 46.8 54 32 44.8 17.2 54l4.6-17.8L7 25.2l17.8-2.8z" />
    </svg>
  );
}

function Apple() {
  return (
    <svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">
      <path fill="#7d4a22" d="M34 8c2-4 8-5 11-3-3 4-7 5-11 3z" />
      <path fill="#FF8298" d="M32 16c10-1 20 6 18 18-2 14-12 22-18 22S14 48 12 34C10 22 22 15 32 16z" />
      <path fill="#20C9A7" d="M30 14c-7 2-9 8-6 11 4-3 8-5 6-11z" />
    </svg>
  );
}

function Spark() {
  return (
    <svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">
      <path fill="#9382F5" d="M32 4l6 18 18 6-18 6-6 18-6-18-18-6 18-6z" />
    </svg>
  );
}

function Plus() {
  return (
    <svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">
      <rect x="26" y="8" width="12" height="48" rx="6" fill="#20C9A7" />
      <rect x="8" y="26" width="48" height="12" rx="6" fill="#20C9A7" />
    </svg>
  );
}
