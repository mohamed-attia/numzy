import { en } from "../i18n/en";
import { playSound } from "../services/soundService";
import { NumzyProvider, useNumzy } from "./NumzyProvider";
import { Button } from "../components/ui";
import { SoundToggle } from "../components/SoundToggle";
import { AppNotice } from "../features/notifications/AppNotice";
import { OnboardingPage } from "../features/onboarding/OnboardingPage";
import { WelcomeScene } from "../features/onboarding/WelcomeScene";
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
      <OnboardingPage
        notice={notice !== "none" ? noticeCopy[notice] : null}
        onDismissNotice={dismissNotice}
        onComplete={completeOnboarding}
      />
    );
  }

  return (
    <div className="platform">
      <div className="platform-scene">
        <WelcomeScene />
      </div>
      <div className="app-shell">
        <header className="topbar">
          <button
            type="button"
            className="brand"
            onClick={() => {
              playSound("tap");
              openDashboard();
            }}
          >
            <span className="brand-mark" aria-hidden="true">N</span>
            <span>
              <strong>Numzy</strong>
              <small>{en.slogan}</small>
            </span>
          </button>
          <nav className="nav" aria-label="Main">
            <Button variant="secondary" aria-current={screen === "dashboard" ? "page" : undefined} onClick={openDashboard}>
              {en.home}
            </Button>
            <Button variant="secondary" aria-current={screen === "profile" ? "page" : undefined} onClick={openProfile}>
              {en.profile}
            </Button>
            <SoundToggle />
          </nav>
        </header>
        <div className="content-modal">
          {notice !== "none" ? <AppNotice message={noticeCopy[notice]} onDismiss={dismissNotice} /> : null}
          <main id="main">
            {screen === "dashboard" ? <DashboardPage /> : null}
            {screen === "challenge" ? <ChallengePage /> : null}
            {screen === "profile" ? <ProfilePage /> : null}
          </main>
        </div>
      </div>
    </div>
  );
}
