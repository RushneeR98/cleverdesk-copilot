import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Mail, MessageSquareText, NotebookPen, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Panel } from "@/components/page-header";
import { useRecentActivity, useSession, type ToolKind } from "@/lib/session";

const TITLE = "Dashboard | AI Workplace Productivity Assistant";
const DESCRIPTION =
  "Your workspace for AI-drafted emails, structured meeting summaries and answers to everyday workplace questions.";

export const Route = createFileRoute("/")({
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
  component: Dashboard,
});

const tools = [
  {
    to: "/email",
    icon: Mail,
    title: "Smart Email Generator",
    text: "Turn a few notes into a polished email in a formal, friendly or persuasive tone.",
    cta: "Write an email",
  },
  {
    to: "/meetings",
    icon: NotebookPen,
    title: "Meeting Notes Summarizer",
    text: "Get decisions, action items, owners and deadlines, with uncertain details flagged for review.",
    cta: "Summarise notes",
  },
  {
    to: "/chat",
    icon: MessageSquareText,
    title: "AI Assistant Chat",
    text: "Ask workplace questions or run your own prompts, then edit and copy the answers.",
    cta: "Start a chat",
  },
] as const;

const quickPrompts = [
  "Help me prioritise my week when everything feels urgent",
  "Write an agenda for a 30-minute project kickoff",
  "How do I give constructive feedback to a peer?",
  "Draft talking points for a salary review conversation",
];

const toolMeta: Record<ToolKind, { icon: typeof Mail; label: string }> = {
  email: { icon: Mail, label: "Email" },
  meeting: { icon: NotebookPen, label: "Meeting summary" },
  chat: { icon: MessageSquareText, label: "Chat" },
};

function Dashboard() {
  const { settings, activity } = useSession();
  const recent = useRecentActivity();
  const count = (tool: ToolKind) => activity.filter((a) => a.tool === tool).length;
  const emails = count("email");
  const meetings = count("meeting");
  const chats = count("chat");
  const minutes = emails * 8 + meetings * 15 + chats * 3;
  const stats = [
    { label: "Emails drafted", value: String(emails) },
    { label: "Meetings summarised", value: String(meetings) },
    { label: "Questions answered", value: String(chats) },
    { label: "Estimated time saved", value: `${minutes} min` },
  ];

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-primary px-6 py-8 text-primary-foreground shadow-soft sm:px-10 sm:py-10">
        <p className="flex items-center gap-2 text-sm font-medium opacity-85">
          <Sparkles className="size-4" /> Your AI workspace
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Welcome back{settings.name ? `, ${settings.name}` : ""}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed opacity-90 sm:text-base">
          Draft clear emails, turn messy meeting notes into organised summaries and get practical answers to workplace
          questions. Every result is written by AI for your input, and stays editable.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <Link to="/email">
              <Mail className="size-4" /> New email
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/meetings">
              <NotebookPen className="size-4" /> Summarise a meeting
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/chat">
              <MessageSquareText className="size-4" /> Ask the assistant
            </Link>
          </Button>
        </div>
      </section>

      <section aria-label="AI tools" className="grid gap-4 md:grid-cols-3">
        {tools.map((tool) => (
          <Link
            key={tool.to}
            to={tool.to}
            className="group flex flex-col rounded-2xl border bg-card p-6 shadow-soft transition-colors hover:border-primary/50"
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-accent-foreground">
              <tool.icon className="size-5" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-foreground">{tool.title}</h2>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">{tool.text}</p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
              {tool.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel className="lg:col-span-3">
          <h2 className="text-lg font-semibold text-foreground">Productivity overview</h2>
          <p className="mt-1 text-sm text-muted-foreground">What you have done in this session.</p>
          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl bg-muted px-4 py-4">
                <dd className="text-2xl font-semibold tracking-tight text-foreground">{s.value}</dd>
                <dt className="mt-1 text-xs text-muted-foreground">{s.label}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            Time saved is a rough estimate: 8 minutes per email, 15 per meeting summary and 3 per answer.
          </p>

          <h3 className="mt-7 text-sm font-semibold text-foreground">Quick questions for the assistant</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <Link
                key={prompt}
                to="/chat"
                search={{ prompt }}
                className="rounded-full border bg-background px-3.5 py-2 text-sm text-foreground transition-colors hover:border-primary/50 hover:bg-accent"
              >
                {prompt}
              </Link>
            ))}
          </div>
        </Panel>

        <Panel className="lg:col-span-2">
          <h2 className="text-lg font-semibold text-foreground">Recent activity</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {activity.length > 0 ? "Your latest work in this session." : "Examples of what will appear here as you work."}
          </p>
          <ul className="mt-4 space-y-1">
            {recent.slice(0, 6).map((item) => {
              const meta = toolMeta[item.tool];
              return (
                <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl px-2 py-2.5">
                  <span className="mt-0.5 flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <meta.icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                      {meta.label}
                      {item.sample ? (
                        <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                          Example
                        </Badge>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" /> {item.when}
                        </span>
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
