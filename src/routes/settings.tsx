import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, Panel } from "@/components/page-header";
import { REPLY_LENGTHS, TONES, type ReplyLength, type Tone } from "@/lib/ai-types";
import { useSession } from "@/lib/session";

const TITLE = "Settings | AI Workplace Productivity Assistant";
const DESCRIPTION = "Set your name, role, default email tone and answer length for this session.";

export const Route = createFileRoute("/settings")({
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
  component: SettingsPage,
});

function SettingsPage() {
  const { settings, updateSettings, activity, messages, clearSession } = useSession();

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Changes apply straight away and last until you close or reload this tab." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <h2 className="text-lg font-semibold text-foreground">About you</h2>
          <p className="mt-1 text-sm text-muted-foreground">Used for your greeting, email sign-offs and more relevant answers.</p>
          <div className="mt-5 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name">Your name</Label>
              <Input id="name" value={settings.name} maxLength={100} onChange={(e) => updateSettings({ name: e.target.value })} placeholder="e.g. Jordan Blake" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Job title</Label>
              <Input id="role" value={settings.role} maxLength={100} onChange={(e) => updateSettings({ role: e.target.value })} placeholder="e.g. Operations Manager" />
            </div>
          </div>
        </Panel>

        <Panel>
          <h2 className="text-lg font-semibold text-foreground">AI preferences</h2>
          <p className="mt-1 text-sm text-muted-foreground">Defaults for the email generator and the assistant chat.</p>
          <div className="mt-5 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="default-tone">Default email tone</Label>
              <Select value={settings.defaultTone} onValueChange={(v) => updateSettings({ defaultTone: v as Tone })}>
                <SelectTrigger id="default-tone" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TONES.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reply-length">Chat answer length</Label>
              <Select value={settings.replyLength} onValueChange={(v) => updateSettings({ replyLength: v as ReplyLength })}>
                <SelectTrigger id="reply-length" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPLY_LENGTHS.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Panel>

        <Panel>
          <h2 className="text-lg font-semibold text-foreground">Session data</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            This session holds {activity.length} activity {activity.length === 1 ? "entry" : "entries"} and {messages.length} chat{" "}
            {messages.length === 1 ? "message" : "messages"}. Nothing is stored after you close the tab.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-5"
            disabled={activity.length === 0 && messages.length === 0}
            onClick={() => {
              clearSession();
              toast.success("Session activity and chat cleared");
            }}
          >
            Clear activity and chat
          </Button>
        </Panel>

        <Panel>
          <h2 className="text-lg font-semibold text-foreground">Responsible use</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>AI-generated content may contain errors. Review and edit every result before you use it professionally.</li>
            <li>Do not enter confidential company information or personal details about employees.</li>
            <li>The meeting summarizer flags uncertain names, spellings, numbers and dates rather than correcting them. Verify them yourself.</li>
            <li>Your text is sent to an AI service to generate each result.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
