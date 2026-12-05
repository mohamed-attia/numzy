import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { en } from "../../i18n/en";
import { GRADE_IDS, type GradeId } from "../../types/domain";
import { normalizeName } from "../../services/profileService";
import { playSound } from "../../services/soundService";
import { Button } from "../../components/ui";
import { SoundToggle } from "../../components/SoundToggle";
import { AppNotice } from "../notifications/AppNotice";
import { WelcomeScene } from "./WelcomeScene";
import { WelcomeToys } from "./WelcomeToys";

const gradeSet = new Set<string>(GRADE_IDS);

function isGrade(value: string): value is GradeId {
  return gradeSet.has(value);
}

export function OnboardingPage({
  notice,
  onDismissNotice,
  onComplete,
}: {
  notice: string | null;
  onDismissNotice: () => void;
  onComplete: (name: string, grade: GradeId) => void;
}) {
  const [name, setName] = useState("");
  const [grade, setGrade] = useState<GradeId | "">("");
  const [error, setError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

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
    <div className="welcome-backdrop">
      <WelcomeScene />
      <div className="welcome-stage">
        <main id="main" className="welcome-dialog" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
          {notice ? <AppNotice message={notice} onDismiss={onDismissNotice} /> : null}
          <form className="stack" onSubmit={submit}>
            <div className="welcome-head">
              <p className="eyebrow">Numzy</p>
              <SoundToggle />
            </div>
            <h1 id="welcome-title">{en.welcome}</h1>
            <p className="lede">{en.slogan}</p>
            <p className="lede">{en.intro}</p>
            <label className="field">
              {en.firstName}
              <input
                ref={nameRef}
                className="text-field"
                value={name}
                maxLength={24}
                autoComplete="given-name"
                placeholder={en.namePlaceholder}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="field">
              {en.chooseGrade}
              <select
                className="select-field"
                value={grade}
                onChange={(event) => {
                  const next = event.target.value;
                  if (!isGrade(next)) {
                    setGrade("");
                    return;
                  }
                  setGrade(next);
                  playSound("select");
                }}
              >
                <option value="">{en.gradePlaceholder}</option>
                {GRADE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {en.grades[id]}
                  </option>
                ))}
              </select>
            </label>
            {error ? <p className="form-error">{error}</p> : null}
            <Button type="submit">{en.continue}</Button>
          </form>
        </main>
        <WelcomeToys />
      </div>
    </div>
  );
}
