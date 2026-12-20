import { ShieldAlert } from "lucide-react";

export function AiDisclaimer() {
  return (
    <aside
      aria-label="Responsible AI notice"
      className="flex items-start gap-3 rounded-xl border border-warning-border bg-warning px-4 py-3 text-sm text-warning-foreground"
    >
      <ShieldAlert className="mt-0.5 size-4 shrink-0" />
      <p>
        <span className="font-semibold">AI-generated content may contain errors.</span> Review everything before
        professional use, and do not enter confidential company or employee information.
      </p>
    </aside>
  );
}
