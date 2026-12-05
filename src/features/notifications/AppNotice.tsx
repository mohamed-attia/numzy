import { en } from "../../i18n/en";

export function AppNotice({
  message,
  onDismiss,
  tone = "info",
}: {
  message: string;
  onDismiss: () => void;
  tone?: "info" | "reminder";
}) {
  return (
    <div className={`notice${tone === "reminder" ? " reminder" : ""}`} role="status">
      <p>{message}</p>
      <button type="button" className="button button-ghost" onClick={onDismiss}>
        {en.dismiss}
      </button>
    </div>
  );
}
