import { en } from "../../i18n/en";
import { Button } from "../../components/ui";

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
      <Button variant="ghost" onClick={onDismiss}>
        {en.dismiss}
      </Button>
    </div>
  );
}
