import { useState } from "react";
import type { FormEvent } from "react";
import { curriculum } from "../../data/curriculum";
import { adaptiveRules } from "../../data/adaptiveRules";
import { en } from "../../i18n/en";
import { GRADE_IDS, SKILL_IDS, type GradeId, type SkillId, type SkillStat } from "../../types/domain";
import { accuracyOf, skillHighlights } from "../../services/progressService";
import { normalizeName } from "../../services/profileService";
import { playSound } from "../../services/soundService";
import { Button, Card } from "../../components/ui";
import { useNumzy } from "../../app/NumzyProvider";
import { AchievementList } from "../achievements/AchievementList";

export function ProfilePage() {
  const { state, updateProfile } = useNumzy();
  const student = state.student;
  const [name, setName] = useState(student?.name ?? "");
  const [grade, setGrade] = useState<GradeId>(student?.grade ?? "GRADE_1");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  if (!student) return null;

  const answered = state.progress.correctAnswers + state.progress.wrongAnswers;
  const accuracy = answered === 0 ? null : Math.round((state.progress.correctAnswers / answered) * 100);
  const highlights = skillHighlights(state.progress);
  const gradeSkills = curriculum[student.grade].skills;
  const extra = SKILL_IDS.filter(
    (skill) => state.progress.skillStats[skill].attempted > 0 && !gradeSkills.includes(skill),
  );
  const skills = [...gradeSkills, ...extra];
  const gradeChanged = state.dailyChallenge !== null && grade !== state.dailyChallenge.grade && saved;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!normalizeName(name)) {
      setSaved(false);
      setError(en.nameError);
      return;
    }
    const ok = updateProfile(name, grade);
    setSaved(ok);
    setError(ok ? "" : en.nameError);
  };

  return (
    <div className="stack">
      <Card className="hero-card">
        <p className="eyebrow">{en.profile}</p>
        <h1>{en.progressTitle(student.name)}</h1>
      </Card>
      <div className="stats">
        <article className="stat"><span>{en.totalPoints}</span><strong>{state.progress.totalPoints}</strong></article>
        <article className="stat"><span>{en.questionsSolved}</span><strong>{answered}</strong></article>
        <article className="stat"><span>{en.accuracy}</span><strong>{accuracy === null ? en.emptyValue : en.percent(accuracy)}</strong></article>
        <article className="stat"><span>{en.challengesCompleted}</span><strong>{state.progress.completedChallenges}</strong></article>
      </div>
      <Card>
        <h2>{en.mathSkills}</h2>
        <p>{en.strongestSkills}: {labelList(highlights.strongest.map((item) => item.skill))}</p>
        <p>{en.needsWork}: {labelList(highlights.needsWork.map((item) => item.skill))}</p>
        {highlights.strongest.length === 0 ? <p className="muted">{en.notEnoughYet}</p> : null}
        <div className="skill-list">
          {skills.map((skill) => (
            <SkillMeter key={skill} skill={skill} stat={state.progress.skillStats[skill]} />
          ))}
        </div>
      </Card>
      <Card>
        <h2>{en.achievements}</h2>
        <AchievementList ids={state.progress.achievements} />
      </Card>
      <Card>
        <h2>{en.editProfile}</h2>
        <form className="stack" onSubmit={submit}>
          <label className="field">
            {en.firstName}
            <input className="text-field" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} />
          </label>
          <div className="grades" role="radiogroup" aria-label={en.chooseGrade}>
            {GRADE_IDS.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={grade === id}
                className="grade"
                onClick={() => {
                  setGrade(id);
                  playSound("select");
                }}
              >
                {en.grades[id]}
              </button>
            ))}
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          {gradeChanged ? <p>{en.gradeAppliesTomorrow}</p> : null}
          {saved && !error ? <p className="saved">{en.profileSaved}</p> : null}
          <Button type="submit">{en.saveProfile}</Button>
        </form>
      </Card>
    </div>
  );
}

function labelList(skills: SkillId[]): string {
  if (skills.length === 0) return en.emptyValue;
  return skills.map((skill) => en.skills[skill]).join(", ");
}

function SkillMeter({ skill, stat }: { skill: SkillId; stat: SkillStat }) {
  const accuracy = accuracyOf(stat);
  const percent = accuracy === null ? 0 : Math.round(accuracy * 100);
  const tone =
    accuracy === null
      ? "empty"
      : accuracy < adaptiveRules.lowAccuracy
        ? "low"
        : accuracy > adaptiveRules.highAccuracy
          ? "high"
          : "mid";
  return (
    <div className="skill">
      <div className="skill-label">
        <span>{en.skills[skill]}</span>
        <span>{accuracy === null ? en.notPracticed : en.percent(percent)}</span>
      </div>
      <div className="meter" aria-hidden="true">
        <span className={`meter-fill meter-${tone}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
