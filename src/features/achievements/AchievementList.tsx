import { achievementOrder } from "../../data/achievements";
import { en } from "../../i18n/en";
import type { AchievementId } from "../../types/domain";

export function AchievementList({ ids, empty }: { ids: AchievementId[]; empty?: string }) {
  if (ids.length === 0) return <p className="muted">{empty ?? en.emptyBadges}</p>;
  const ordered = achievementOrder.filter((id) => ids.includes(id));
  return (
    <div className="badges">
      {ordered.map((id) => (
        <article key={id} className="badge">
          <span className="badge-mark" aria-hidden="true">★</span>
          <div className="badge-copy">
            <strong>{en.badges[id].title}</strong>
            <span className="muted">{en.badges[id].description}</span>
          </div>
        </article>
      ))}
    </div>
  );
}
