import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mail, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton } from "@/components/copy-button";
import { ErrorNote, PageHeader, Panel } from "@/components/page-header";
import { generateEmail } from "@/lib/ai.functions";
import { TONES, type EmailDraft, type Tone } from "@/lib/ai-types";
import { useSession } from "@/lib/session";

const TITLE = "Smart Email Generator | AI Workplace Productivity Assistant";
const DESCRIPTION = "Generate polished professional emails from a recipient, subject, key message and purpose, in the tone you choose.";

export const Route = createFileRoute("/email")({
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
  component: EmailPage,
});

const toneHints: Record<Tone, string> = {
  Formal: "Precise and courteous",
  Friendly: "Warm and approachable",
  Persuasive: "Confident, with a clear ask",
};

const SAMPLE = {
  recipient: "Dana Whitfield, Procurement Lead",
  subject: "Renewal terms for the analytics platform",
  purpose: "Request a meeting to renegotiate the contract before it auto-renews",
  keyMessage:
    "Our contract renews on 1 March. Usage dropped by about 30% after the team restructure, so we want to move from 120 to 85 seats and ask for a multi-year discount. I'm free Tuesday or Thursday afternoon next week.",
};

function EmailPage() {
  const { settings, logActivity } = useSession();
  const [form, setForm] = useState({ recipient: "", subject: "", purpose: "", keyMessage: "" });
  const [tone, setTone] = useState<Tone>(settings.defaultTone);
  const [draft, setDraft] = useState<EmailDraft | null>(null);
  const [error, setError] = useState("");

  const run = useServerFn(generateEmail);
  const mutation = useMutation({
    mutationFn: (variation: boolean) =>
      run({ data: { ...form, tone, senderName: settings.name, senderRole: settings.role, variation } }),
    onMutate: () => setError(""),
    onSuccess: (result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDraft(result.data);
      logActivity("email", `${tone} email: ${result.data.subject}`);
      toast.success("Email ready to review");
    },
    onError: () => setError("We couldn't reach the AI. Check your connection and try again."),
  });

  const complete = Object.values(form).every((v) => v.trim().length > 0);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (complete) mutation.mutate(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Email Generator"
        description="Describe what you need to say. The assistant writes a complete, context-specific email you can edit, copy or regenerate."
        action={
          <Button type="button" variant="outline" onClick={() => setForm(SAMPLE)}>
            Fill with an example
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="recipient">Recipient</Label>
                <Input id="recipient" value={form.recipient} onChange={set("recipient")} maxLength={200} placeholder="Name and role, e.g. Sam Lee, Finance Director" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input id="subject" value={form.subject} onChange={set("subject")} maxLength={200} placeholder="What the email is about" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="purpose">Purpose</Label>
              <Input id="purpose" value={form.purpose} onChange={set("purpose")} maxLength={500} placeholder="What should happen after they read it?" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="keyMessage">Key message</Label>
              <Textarea id="keyMessage" value={form.keyMessage} onChange={set("keyMessage")} maxLength={4000} rows={6} placeholder="The facts, context and details the email must include" />
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">Tone</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={tone === t}
                    onClick={() => setTone(t)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      tone === t ? "border-primary bg-accent text-accent-foreground" : "bg-background hover:bg-muted"
                    }`}
                  >
                    <span className="block text-sm font-semibold">{t}</span>
                    <span className="block text-xs text-muted-foreground">{toneHints[t]}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <Button type="submit" className="w-full" disabled={!complete || mutation.isPending}>
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {mutation.isPending ? "Writing your email" : "Generate email"}
            </Button>
            {!complete && <p className="text-xs text-muted-foreground">Fill in all four fields to generate an email.</p>}
          </form>
        </Panel>

        <Panel className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-foreground">Generated email</h2>
            {draft && (
              <div className="flex flex-wrap gap-2">
                <CopyButton text={`Subject: ${draft.subject}\n\n${draft.body}`} label="Copy email" />
                <Button type="button" variant="outline" size="sm" onClick={() => mutation.mutate(true)} disabled={!complete || mutation.isPending}>
                  <RefreshCw className={`size-4 ${mutation.isPending ? "animate-spin" : ""}`} /> Regenerate
                </Button>
              </div>
            )}
          </div>
          {error && <div className="mt-4"><ErrorNote message={error} /></div>}
          {draft ? (
            <div className="mt-4 flex flex-1 flex-col gap-4">
              <div className="space-y-2">
                <Label htmlFor="draft-subject">Subject line</Label>
                <Input id="draft-subject" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
              </div>
              <div className="flex flex-1 flex-col space-y-2">
                <Label htmlFor="draft-body">Email body</Label>
                <Textarea id="draft-body" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} className="min-h-80 flex-1 leading-relaxed" />
              </div>
              <p className="text-xs text-muted-foreground">Edit the text directly. Details the AI could not know appear in [square brackets].</p>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed px-6 py-16 text-center">
              {mutation.isPending ? <Loader2 className="size-6 animate-spin text-primary" /> : <Mail className="size-6 text-muted-foreground" />}
              <p className="mt-3 text-sm text-muted-foreground">
                {mutation.isPending ? "The assistant is writing your email." : "Your email will appear here, ready to edit and copy."}
              </p>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
