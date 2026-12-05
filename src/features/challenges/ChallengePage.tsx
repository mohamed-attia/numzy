import { useState } from "react";
import { en } from "../../i18n/en";
import type { AchievementId } from "../../types/domain";
import { createPracticeQuestion, explainQuestion } from "../../services/learningAssistantService";
import { Button, Card } from "../../components/ui";
import { useNumzy } from "../../app/NumzyProvider";
import { AchievementList } from "../achievements/AchievementList";
import { LearningPanel } from "../learning-assistant/LearningPanel";
import { ChoiceList } from "../questions/ChoiceList";

export function ChallengePage() {
  const { state, submitAnswer, openDashboard } = useNumzy();
  const challenge = state.dailyChallenge;
  const [holdId, setHoldId] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [sessionUnlocks, setSessionUnlocks] = useState<AchievementId[]>([]);

  if (!challenge) return null;

  const openIndex = challenge.questions.findIndex(
    (question) => !challenge.answers.some((answer) => answer.questionId === question.id),
  );
  const holdIndex = holdId ? challenge.questions.findIndex((question) => question.id === holdId) : -1;

  if (openIndex === -1 && holdIndex === -1) {
    const correct = challenge.answers.filter((answer) => answer.correct).length;
    const points = challenge.answers.reduce((sum, answer) => sum + answer.pointsAwarded, 0);
    return (
      <div className="stack">
        <Card className="hero-card">
          <p className="eyebrow">{en.todayChallenge}</p>
          <h1>{en.challengeDone}</h1>
          <p className="lede">{en.scoreSummary(correct, challenge.questions.length, points)}</p>
          <p>{en.comeBack}</p>
          <div className="actions">
            <Button onClick={openDashboard}>{en.backHome}</Button>
          </div>
        </Card>
        {sessionUnlocks.length > 0 ? (
          <Card>
            <h2>{en.newBadges}</h2>
            <AchievementList ids={sessionUnlocks} />
          </Card>
        ) : null}
      </div>
    );
  }

  const index = holdIndex >= 0 ? holdIndex : openIndex;
  const question = challenge.questions[index];
  if (!question) return null;
  const answer = challenge.answers.find((item) => item.questionId === question.id);
  const revealed = Boolean(answer);
  const explanation = revealed && answer && !answer.correct ? explainQuestion(question, answer.choiceIndex) : null;

  const check = () => {
    if (selected === null || revealed) return;
    const outcome = submitAnswer(question.id, selected);
    if (!outcome.accepted) return;
    setHoldId(question.id);
    if (outcome.unlocked.length > 0) {
      setSessionUnlocks((current) => [...current, ...outcome.unlocked]);
    }
  };

  return (
    <Card>
      <div className="challenge-meta">
        <p className="eyebrow">{en.questionProgress(index + 1, challenge.questions.length)}</p>
        <span className="pill">{en.pointsLabel(question.points)}</span>
      </div>
      <p>{en.skillLine(en.grades[question.grade], en.skills[question.skill])}</p>
      <div className="dots" aria-hidden="true">
        {challenge.questions.map((item) => {
          const done = challenge.answers.some((entry) => entry.questionId === item.id);
          const current = item.id === question.id;
          return <span key={item.id} className={`dot${done ? " dot-done" : ""}${current ? " dot-current" : ""}`} />;
        })}
      </div>
      <h1 className="prompt">{question.prompt}</h1>
      <ChoiceList
        choices={question.choices}
        selected={answer ? answer.choiceIndex : selected}
        revealed={revealed}
        correctIndex={question.correctChoiceIndex}
        label={question.prompt}
        onSelect={setSelected}
      />
      {!revealed ? (
        <div className="actions">
          <Button onClick={check} disabled={selected === null}>{en.checkAnswer}</Button>
        </div>
      ) : null}
      {revealed && answer?.correct ? (
        <div className="feedback feedback-correct" tabIndex={-1}>
          <h3>{en.correctAnswer}</h3>
          <p>{en.correctDetail}</p>
          <p>{en.pointsEarned(answer.pointsAwarded)}</p>
        </div>
      ) : null}
      {explanation ? (
        <LearningPanel
          key={question.id}
          yourAnswer={explanation.yourAnswer}
          correctAnswer={explanation.correctAnswer}
          steps={explanation.steps}
          practice={createPracticeQuestion(question)}
        />
      ) : null}
      {revealed ? (
        <div className="actions">
          <Button
            onClick={() => {
              setHoldId(null);
              setSelected(null);
            }}
          >
            {challenge.answers.length === challenge.questions.length ? en.finishChallenge : en.nextQuestion}
          </Button>
          <Button variant="secondary" onClick={openDashboard}>{en.backHome}</Button>
        </div>
      ) : null}
    </Card>
  );
}
