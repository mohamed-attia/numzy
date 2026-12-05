import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { playSound, type SoundName } from "../services/soundService";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  sound?: SoundName | "none";
}

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  sound = "tap",
  onClick,
  ...props
}: ButtonProps) {
  const click = (event: MouseEvent<HTMLButtonElement>) => {
    if (sound !== "none") playSound(sound);
    onClick?.(event);
  };

  return <button type={type} className={`button button-${variant} ${className}`.trim()} onClick={click} {...props} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`.trim()}>{children}</section>;
}
