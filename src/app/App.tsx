import { en } from "../i18n/en";
import { NumzyProvider, useNumzy } from "./NumzyProvider";
import { AppNotice } from "../features/notifications/AppNotice";
import { OnboardingPage } from "../features/onboarding/OnboardingPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { ChallengePage } from "../features/challenges/ChallengePage";
import { ProfilePage } from "../features/profile/ProfilePage";

const noticeCopy = {
  none: "",
  reset: en.storageReset,
  "challenge-dropped": en.challengeDropped,
  memory: en.storageMemory,
};

export function App() {
  return (
    <NumzyProvider>
      <a className="skip-link" href="#main">{en.skipToContent}</a>
      <Shell />
    </NumzyProvider>
  );
}

function Shell() {
  const { state, screen, notice, dismissNotice, completeOnboarding, openDashboard, openProfile } = useNumzy();
  if (!state.student) {
    return (
      <>
        {notice !== "none" ? (
          <div className="onboarding">
            <AppNotice message={noticeCopy[notice]} onDismiss={dismissNotice} />
          </div>
        ) : null}
        <OnboardingPage onComplete={completeOnboarding} />
      </>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={openDashboard}>
          <span className="brand-mark" aria-hidden="true">N</span>
          <span>
            <strong>Numzy</strong>
            <small>{en.slogan}</small>
          </span>
        </button>
        <nav className="nav" aria-label="Main">
          <button type="button" className="button button-secondary" aria-current={screen === "dashboard" ? "page" : undefined} onClick={openDashboard}>
            {en.home}
          </button>
          <button type="button" className="button button-secondary" aria-current={screen === "profile" ? "page" : undefined} onClick={openProfile}>
            {en.profile}
          </button>
        </nav>
      </header>
      {notice !== "none" ? <AppNotice message={noticeCopy[notice]} onDismiss={dismissNotice} /> : null}
      <main id="main">
        {screen === "dashboard" ? <DashboardPage /> : null}
        {screen === "challenge" ? <ChallengePage /> : null}
        {screen === "profile" ? <ProfilePage /> : null}
      </main>
    </div>
  );
}
