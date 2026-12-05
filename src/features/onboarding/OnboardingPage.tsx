import { useState } from "react";
import type { FormEvent } from "react";
import { en } from "../../i18n/en";
import { GRADE_IDS, type GradeId } from "../../types/domain";
import { normalizeName } from "../../services/profileService";
import { Button, Card } from "../../components/ui";

export function OnboardingPage({ onComplete }: { onComplete: (name: string, grade: GradeId) => void }) {
  const [name, setName] = useState("");
  const [grade, setGrade] = useState<GradeId | null>(null);
  const [error, setError] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!normalizeName(name)) {
      setError(en.nameError);
      return;
    }
    if (!grade) {
      setError(en.selectGrade);
      return;
    }
    setError("");
    onComplete(name, grade);
  };

  return (
    <main className="onboarding" id="main">
      <div className="brand-lockup">
        <span className="brand-mark" aria-hidden="true">N</span>
        <span>
          <strong>Numzy</strong>
          <small>{en.slogan}</small>
        </span>
      </div>
      <form className="stack" onSubmit={submit}>
        <Card className="hero-card">
          <p className="eyebrow">Numzy</p>
          <h1>{en.welcome}</h1>
          <p className="lede">{en.intro}</p>
        </Card>
        <Card>
          <label className="field">
            {en.firstName}
            <input
              className="text-field"
              value={name}
              maxLength={24}
              autoComplete="given-name"
              placeholder={en.namePlaceholder}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
        </Card>
        <Card>
          <h2>{en.chooseGrade}</h2>
          <div className="grades" role="radiogroup" aria-label={en.chooseGrade}>
            {GRADE_IDS.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={grade === id}
                className="grade"
                onClick={() => setGrade(id)}
              >
                {en.grades[id]}
              </button>
            ))}
          </div>
        </Card>
        {error ? <p className="form-error">{error}</p> : null}
        <Button type="submit">{en.continue}</Button>
      </form>
    </main>
  );
}
