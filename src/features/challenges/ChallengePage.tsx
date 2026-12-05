import { useEffect, useRef, useState } from "react";
import { en } from "../../i18n/en";
import type { AchievementId } from "../../types/domain";
import { todayDateString } from "../../services/dates";
import { createPracticeQuestion, explainQuestion } from "../../services/learningAssistantService";
import { playResult, playSound } from "../../services/soundService";
import { Button, Card } from "../../components/ui";
import { useNumzy } from "../../app/NumzyProvider";
import type { ExtraCount } from "../../services/challengeService";
import { AchievementList } from "../achievements/AchievementList";
import { LearningPanel } from "../learning-assistant/LearningPanel";
import { ChoiceList } from "../questions/ChoiceList";

export function ChallengePage() {
  const { state, submitAnswer, openDashboard, startExtra } = useNumzy();
  const today = todayDateString();
  const extra = state.extraChallenge?.date === today ? state.extraChallenge : null;
  const challenge = extra ?? state.dailyChallenge;
  const [holdId, setHoldId] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [sessionUnlocks, setSessionUnlocks] = useState<AchievementId[]>([]);
  const cheerOnResult = useRef(false);
  const openIndex = challenge
    ? challenge.questions.findIndex((question) => !challenge.answers.some((answer) => answer.questionId === question.id))
    : -1;
  const holdIndex = holdId && challenge ? challenge.questions.findIndex((question) => question.id === holdId) : -1;
  const showingResult = Boolean(challenge) && openIndex === -1 && holdIndex === -1;

  useEffect(() => {
    if (!showingResult || !cheerOnResult.current) return;
    cheerOnResult.current = false;
    playSound("finish");
  }, [showingResult]);

  const beginExtra = (count: ExtraCount) => {
    startExtra(count);
    setHoldId(null);
    setSelected(null);
  };

  if (!challenge) return null;

  if (showingResult) {
    const correct = challenge.answers.filter((answer) => answer.correct).length;
    const points = challenge.answers.reduce((sum, answer) => sum + answer.pointsAwarded, 0);
    return (
      <div className="stack">
        <Card className="hero-card">
          <p className="eyebrow">{extra ? en.extraChallenge : en.todayChallenge}</p>
          <h1>{extra ? en.extraDone : en.challengeDone}</h1>
          <p className="lede">{en.scoreSummary(correct, challenge.questions.length, points)}</p>
          <p>{extra ? en.extraAgain : en.comeBack}</p>
          <h2>{en.moreQuestions}</h2>
          <p>{en.chooseExtra}</p>
          <div className="actions">
            <Button variant="secondary" sound="select" onClick={() => beginExtra(5)}>{en.fiveQuestions}</Button>
            <Button sound="select" onClick={() => beginExtra(10)}>{en.tenQuestions}</Button>
            <Button variant="secondary" onClick={openDashboard}>{en.backHome}</Button>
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
    playResult(outcome.correct, outcome.unlocked.length > 0 && !outcome.completedChallenge);
    if (outcome.completedChallenge) cheerOnResult.current = true;
    setHoldId(question.id);
    if (outcome.unlocked.length > 0) {
      setSessionUnlocks((current) => [...current, ...outcome.unlocked]);
    }
  };

  return (
    <Card>
      <div className="challenge-meta">
        <p className="eyebrow">{extra?.questions.some((item) => item.id === question.id) ? en.extraChallenge : en.todayChallenge}</p>
        <span className="pill">{en.pointsLabel(question.points)}</span>
      </div>
      <p>{en.questionProgress(index + 1, challenge.questions.length)}</p>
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
          <Button sound="none" onClick={check} disabled={selected === null}>{en.checkAnswer}</Button>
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
