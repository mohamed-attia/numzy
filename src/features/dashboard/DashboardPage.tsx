import { en } from "../../i18n/en";
import { todayDateString } from "../../services/dates";
import { Button, Card } from "../../components/ui";
import { useNumzy } from "../../app/NumzyProvider";
import { AchievementList } from "../achievements/AchievementList";
import { AppNotice } from "../notifications/AppNotice";

export function DashboardPage() {
  const { state, reminderVisible, dismissReminder, openChallenge } = useNumzy();
  const student = state.student;
  const challenge = state.dailyChallenge;
  if (!student) return null;

  const answered = state.progress.correctAnswers + state.progress.wrongAnswers;
  const accuracy = answered === 0 ? null : Math.round((state.progress.correctAnswers / answered) * 100);
  const today = challenge;
  const done = today?.answers.length ?? 0;
  const completed = Boolean(today?.completed);
  const extraOpen = Boolean(
    state.extraChallenge && state.extraChallenge.date === todayDateString() && !state.extraChallenge.completed,
  );
  const recent = [...state.progress.achievements].reverse().slice(0, 3);
  const gradeChanged = Boolean(today && today.grade !== student.grade);

  return (
    <div className="stack">
      {reminderVisible ? <AppNotice message={en.reminder} onDismiss={dismissReminder} tone="reminder" /> : null}
      <Card className="hero-card">
        <p className="eyebrow">{en.todayChallenge}</p>
        <h1>{en.welcomeBack(student.name)}</h1>
        <p className="lede">{completed ? en.challengeDone : en.challengeReady}</p>
        {today && !completed ? <p>{en.challengeProgress(done, today.questions.length)}</p> : null}
        {completed ? <p>{en.comeBack}</p> : null}
        {gradeChanged ? <p>{en.gradeAppliesTomorrow}</p> : null}
        <div className="actions">
          <Button onClick={openChallenge}>
            {extraOpen ? en.continueExtra : completed ? en.seeResult : done > 0 ? en.continueChallenge : en.startChallenge}
          </Button>
        </div>
      </Card>
      <div className="stats">
        <article className="stat">
          <span>{en.totalPoints}</span>
          <strong>{state.progress.totalPoints}</strong>
        </article>
        <article className="stat">
          <span>{en.dailyStreak}</span>
          <strong>{en.streakDays(state.progress.streak.current)}</strong>
        </article>
        <article className="stat">
          <span>{en.accuracy}</span>
          <strong>{accuracy === null ? en.emptyValue : en.percent(accuracy)}</strong>
        </article>
        <article className="stat">
          <span>{en.challengesCompleted}</span>
          <strong>{state.progress.completedChallenges}</strong>
        </article>
      </div>
      <Card>
        <h2>{en.learningProgress}</h2>
        <p>
          {en.questionsSolved}: {answered} · {en.correctAnswers}: {state.progress.correctAnswers}
        </p>
        <p className="muted">{accuracyOfLabel(accuracy)}</p>
      </Card>
      <Card>
        <h2>{en.recentBadges}</h2>
        <AchievementList ids={recent} />
      </Card>
    </div>
  );
}

function accuracyOfLabel(accuracy: number | null): string {
  if (accuracy === null) return en.notEnoughYet;
  return en.percent(accuracy);
}
