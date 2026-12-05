import { playSound } from "../../services/soundService";

interface ChoiceListProps {
  choices: readonly string[];
  selected: number | null;
  revealed: boolean;
  correctIndex?: number;
  label: string;
  onSelect: (index: number) => void;
}

export function ChoiceList({ choices, selected, revealed, correctIndex, label, onSelect }: ChoiceListProps) {
  const choose = (index: number) => {
    if (revealed) return;
    playSound("tap");
    onSelect(index);
  };

  return (
    <div
      className="choices"
      role="listbox"
      aria-label={label}
      onKeyDown={(event) => {
        if (revealed) return;
        const number = Number(event.key);
        if (number >= 1 && number <= choices.length) choose(number - 1);
      }}
    >
      {choices.map((choice, index) => {
        const state = revealed
          ? index === correctIndex
            ? "correct"
            : index === selected
              ? "wrong"
              : "idle"
          : index === selected
            ? "selected"
            : "idle";
        return (
          <button
            key={`${choice}-${index}`}
            type="button"
            role="option"
            aria-selected={selected === index}
            className={`choice choice-${state}`}
            disabled={revealed}
            onClick={() => choose(index)}
          >
            <span>{choice}</span>
          </button>
        );
      })}
    </div>
  );
}
