import { useState } from "react";
import { en } from "../../i18n/en";
import type { Question } from "../../types/domain";
import { expectedAnswer } from "../../services/answers";
import { playResult } from "../../services/soundService";
import { ChoiceList } from "../questions/ChoiceList";

export function LearningPanel({
  yourAnswer,
  correctAnswer,
  steps,
  practice,
}: {
  yourAnswer: string;
  correctAnswer: string;
  steps: string[];
  practice: Question;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const practiceCorrect = picked === practice.correctChoiceIndex;
  const revealedAnswer = expectedAnswer(practice.operation, practice.operands);

  return (
    <div className="feedback feedback-learn" tabIndex={-1}>
      <h3>{en.tryAgain}</h3>
      <p>{en.learnFromMistakes}</p>
      <p>{en.yourAnswer(yourAnswer)}</p>
      <p>{en.correctAnswerWas(correctAnswer)}</p>
      <p>{en.breakItDown}</p>
      <ol className="steps">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <h3>{en.trySimilar}</h3>
      <p className="prompt">{practice.prompt}</p>
      <ChoiceList
        choices={practice.choices}
        selected={picked}
        revealed={checked}
        correctIndex={practice.correctChoiceIndex}
        label={en.trySimilar}
        onSelect={setPicked}
      />
      <p className="muted">{en.practiceNote}</p>
      {!checked ? (
        <div className="actions">
          <button
            type="button"
            className="button button-secondary"
            disabled={picked === null}
            onClick={() => {
              if (picked === null) return;
              setChecked(true);
              playResult(picked === practice.correctChoiceIndex, false);
            }}
          >
            {en.checkPractice}
          </button>
        </div>
      ) : (
        <p>{practiceCorrect ? en.practiceCorrect : en.practiceReveal(revealedAnswer)}</p>
      )}
    </div>
  );
}
