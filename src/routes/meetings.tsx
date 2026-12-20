import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Check, Loader2, NotebookPen, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton } from "@/components/copy-button";
import { ErrorNote, PageHeader, Panel } from "@/components/page-header";
import { summarizeMeeting } from "@/lib/ai.functions";
import type { MeetingSummary } from "@/lib/ai-types";
import { useSession } from "@/lib/session";

const TITLE = "Meeting Notes Summarizer | AI Workplace Productivity Assistant";
const DESCRIPTION =
  "Turn raw meeting notes into a structured summary with decisions, action items, owners and deadlines, and uncertain details flagged.";

export const Route = createFileRoute("/meetings")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MeetingsPage,
});

const SAMPLE_NOTES = `Product sync - Tuesday
Attendees: Priya Raman, Marcus Oyelaran, Jen (design), Tomas

- Priya opened with launch readiness for the client portal. QA found 14 open bugs, 3 are blockers. Prya says blockers must be closed before we commit to a date.
- Marcus: budget for the launch campaign is 45k. Later he said we have 54k approved if we include the webinar. Need to confirm with finance.
- Jen showed the new onboarding flow, everyone liked version B. Agreed to go with version B.
- Tomas raised that the API rate limmit docs are out of date, customers are confused.
- Launch date: aiming for Friday 31 June, but Marcus thinks mid July is more realistic.
- Jen to send final designs to engineering by Thursday.
- Tomas will update the API docs by end of next week.
- Someone needs to book the customer webinar, no owner yet.
- Markus to get written budget confirmation from finance.`;

const MIN_LENGTH = 20;

function toText(s: MeetingSummary) {
  const list = (items: string[]) => (items.length ? items.map((i) => `- ${i}`).join("\n") : "- None recorded");
  const actions = s.actionItems.length
    ? s.actionItems.map((a) => `- ${a.task} | Owner: ${a.owner} | Deadline: ${a.deadline}`).join("\n")
    : "- None recorded";
  const flags = s.flags.length ? `\n\nTO VERIFY\n${s.flags.map((f) => `- "${f.excerpt}": ${f.reason}`).join("\n")}` : "";
  return `SUMMARY\n${s.summary}\n\nKEY DISCUSSION POINTS\n${list(s.discussionPoints)}\n\nDECISIONS\n${list(s.decisions)}\n\nACTION ITEMS\n${actions}${flags}`;
}

function EditableList({ label, items, onChange }: { label: string; items: string[]; onChange: (items: string[]) => void }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-foreground">{label}</h3>
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange([...items, ""])}>
          <Plus className="size-4" /> Add
        </Button>
      </div>
      {items.length === 0 && <p className="mt-2 text-sm text-muted-foreground">None recorded in the notes.</p>}
      <ul className="mt-2 space-y-2">
        {items.map((item, i) => (
          <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <Textarea
              aria-label={`${label} ${i + 1}`}
              value={item}
              rows={2}
              onChange={(e) => onChange(items.map((v, j) => (j === i ? e.target.value : v)))}
              className="min-h-0 resize-y"
            />
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${label.toLowerCase()} ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))}>
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MeetingsPage() {
  const { logActivity } = useSession();
  const [notes, setNotes] = useState("");
  const [result, setResult] = useState<MeetingSummary | null>(null);
  const [error, setError] = useState("");

  const run = useServerFn(summarizeMeeting);
  const mutation = useMutation({
    mutationFn: () => run({ data: { notes } }),
    onMutate: () => setError(""),
    onSuccess: (res) => {
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setResult(res.data);
      const flagNote = res.data.flags.length ? `, ${res.data.flags.length} flagged to verify` : "";
      logActivity("meeting", `Meeting summary: ${res.data.actionItems.length} action items${flagNote}`);
      toast.success("Summary ready to review");
    },
    onError: () => setError("We couldn't reach the AI. Check your connection and try again."),
  });

  const ready = notes.trim().length >= MIN_LENGTH;
  const patch = (p: Partial<MeetingSummary>) => setResult((r) => (r ? { ...r, ...p } : r));
  const setAction = (i: number, key: "task" | "owner" | "deadline", value: string) =>
    patch({ actionItems: (result?.actionItems ?? []).map((a, j) => (j === i ? { ...a, [key]: value } : a)) });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meeting Notes Summarizer"
        description="Paste raw notes or a rough transcript. The assistant organises them and flags anything it is unsure about instead of quietly correcting it."
        action={
          <Button type="button" variant="outline" onClick={() => setNotes(SAMPLE_NOTES)}>
            Use example notes
          </Button>
        }
      />

      <Panel>
        <Label htmlFor="notes">Meeting notes</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={20000}
          rows={12}
          placeholder="Paste your meeting notes or transcript here"
          className="mt-2 leading-relaxed"
        />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">{notes.length.toLocaleString()} / 20,000 characters</p>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={() => setNotes("")} disabled={!notes}>
              Clear
            </Button>
            <Button type="button" onClick={() => mutation.mutate()} disabled={!ready || mutation.isPending}>
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {mutation.isPending ? "Summarising" : result ? "Summarise again" : "Summarise notes"}
            </Button>
          </div>
        </div>
        {error && <div className="mt-4"><ErrorNote message={error} /></div>}
      </Panel>

      {!result && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-14 text-center">
          {mutation.isPending ? <Loader2 className="size-6 animate-spin text-primary" /> : <NotebookPen className="size-6 text-muted-foreground" />}
          <p className="mt-3 text-sm text-muted-foreground">
            {mutation.isPending ? "Reading your notes and organising the summary." : "Your structured summary will appear here in editable sections."}
          </p>
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-foreground">Summary</h2>
            <CopyButton text={toText(result)} label="Copy full summary" />
          </div>

          <section aria-label="Items to verify" className="rounded-2xl border border-warning-border bg-warning p-5 text-warning-foreground sm:p-6">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <AlertTriangle className="size-4" /> Items to verify ({result.flags.length})
            </h3>
            {result.flags.length === 0 ? (
              <p className="mt-2 text-sm">Nothing was flagged as uncertain. Still check names, numbers and dates against your notes.</p>
            ) : (
              <>
                <p className="mt-1 text-sm">These were kept as written in your notes. Check each one and correct the sections below yourself.</p>
                <ul className="mt-4 space-y-2">
                  {result.flags.map((flag, i) => (
                    <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-xl bg-card px-4 py-3 text-foreground">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                          <Badge variant="outline" className="capitalize">{flag.type}</Badge>
                          <span className="break-words">"{flag.excerpt}"</span>
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">{flag.reason}</p>
                      </div>
                      <Button type="button" variant="ghost" size="sm" onClick={() => patch({ flags: result.flags.filter((_, j) => j !== i) })}>
                        <Check className="size-4" /> Checked
                      </Button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <Panel>
            <Label htmlFor="overview" className="text-sm font-semibold">Overview</Label>
            <Textarea id="overview" value={result.summary} onChange={(e) => patch({ summary: e.target.value })} rows={4} className="mt-2 leading-relaxed" />
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel>
              <EditableList label="Key discussion points" items={result.discussionPoints} onChange={(discussionPoints) => patch({ discussionPoints })} />
            </Panel>
            <Panel>
              <EditableList label="Decisions" items={result.decisions} onChange={(decisions) => patch({ decisions })} />
            </Panel>
          </div>

          <Panel>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-foreground">Action items</h3>
              <Button type="button" variant="ghost" size="sm" onClick={() => patch({ actionItems: [...result.actionItems, { task: "", owner: "", deadline: "" }] })}>
                <Plus className="size-4" /> Add
              </Button>
            </div>
            {result.actionItems.length === 0 && <p className="mt-2 text-sm text-muted-foreground">No action items were recorded in the notes.</p>}
            <ul className="mt-3 space-y-3">
              {result.actionItems.map((item, i) => (
                <li key={i} className="grid gap-2 rounded-xl bg-muted p-3 md:grid-cols-[minmax(0,1fr)_11rem_11rem_auto] md:items-end">
                  <div className="space-y-1">
                    <Label htmlFor={`task-${i}`} className="text-xs text-muted-foreground">Task</Label>
                    <Input id={`task-${i}`} value={item.task} onChange={(e) => setAction(i, "task", e.target.value)} className="bg-card" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`owner-${i}`} className="text-xs text-muted-foreground">Responsible</Label>
                    <Input id={`owner-${i}`} value={item.owner} onChange={(e) => setAction(i, "owner", e.target.value)} className="bg-card" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`deadline-${i}`} className="text-xs text-muted-foreground">Deadline</Label>
                    <Input id={`deadline-${i}`} value={item.deadline} onChange={(e) => setAction(i, "deadline", e.target.value)} className="bg-card" />
                  </div>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remove action item ${i + 1}`} onClick={() => patch({ actionItems: result.actionItems.filter((_, j) => j !== i) })}>
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </div>
  );
}
