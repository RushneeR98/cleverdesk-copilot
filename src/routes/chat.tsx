import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Pencil, RotateCcw, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton } from "@/components/copy-button";
import { ErrorNote, PageHeader } from "@/components/page-header";
import { sendChat } from "@/lib/ai.functions";
import { useSession, type ChatMessage } from "@/lib/session";

const TITLE = "AI Assistant Chat | AI Workplace Productivity Assistant";
const DESCRIPTION = "Ask workplace questions or run custom prompts and get AI answers you can edit and copy.";

export const Route = createFileRoute("/chat")({
  validateSearch: (search: Record<string, unknown>): { prompt?: string } => {
    const prompt = search["prompt"];
    return typeof prompt === "string" && prompt ? { prompt: prompt.slice(0, 500) } : {};
  },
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
  component: ChatPage,
});

const starters = [
  "How do I push back on an unrealistic deadline without damaging the relationship?",
  "Give me a structure for a quarterly update to senior leadership",
  "Rewrite this to sound more confident: I think maybe we could try a different approach",
  "What questions should I ask in a one-to-one with a new manager?",
];

function AssistantMessage({ message, onChange }: { message: ChatMessage; onChange: (content: string) => void }) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="max-w-full rounded-2xl rounded-tl-md border bg-card p-4 shadow-soft sm:max-w-[85%]">
      {editing ? (
        <Textarea aria-label="Edit answer" value={message.content} onChange={(e) => onChange(e.target.value)} rows={Math.min(18, message.content.split("\n").length + 3)} className="leading-relaxed" />
      ) : (
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">{message.content}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton text={message.content} />
        <Button type="button" variant="outline" size="sm" onClick={() => setEditing((v) => !v)}>
          {editing ? <Check className="size-4" /> : <Pencil className="size-4" />}
          {editing ? "Done" : "Edit"}
        </Button>
      </div>
    </div>
  );
}

function ChatPage() {
  const { prompt } = Route.useSearch();
  const { messages, setMessages, settings, logActivity } = useSession();
  const [input, setInput] = useState(prompt ?? "");
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const run = useServerFn(sendChat);
  const mutation = useMutation({
    mutationFn: (history: ChatMessage[]) =>
      run({
        data: {
          messages: history.slice(-40).map((m) => ({ role: m.role, content: m.content.slice(0, 8000) })),
          replyLength: settings.replyLength,
          userName: settings.name,
          userRole: settings.role,
        },
      }),
    onMutate: () => setError(""),
    onSuccess: (result, history) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", content: result.data.reply }]);
      const last = history[history.length - 1];
      if (last) logActivity("chat", last.content.slice(0, 90));
    },
    onError: () => setError("We couldn't reach the AI. Check your connection and try again."),
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages.length, mutation.isPending]);

  const send = (text: string) => {
    const content = text.trim();
    if (!content || mutation.isPending) return;
    const next: ChatMessage[] = [...messages, { id: crypto.randomUUID(), role: "user", content }];
    setMessages(() => next);
    setInput("");
    mutation.mutate(next);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };
  const awaitingReply = messages[messages.length - 1]?.role === "user" && !mutation.isPending;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Assistant Chat"
        description="Ask a workplace question or enter your own prompt. The conversation is kept for this session."
        action={
          <Button type="button" variant="outline" onClick={() => { setMessages(() => []); setError(""); }} disabled={messages.length === 0 || mutation.isPending}>
            <RotateCcw className="size-4" /> New chat
          </Button>
        }
      />

      <section className="flex min-h-[60vh] flex-col rounded-2xl border bg-muted/50 shadow-soft">
        <div className="flex-1 space-y-4 p-4 sm:p-6" aria-live="polite">
          {messages.length === 0 && (
            <div className="mx-auto max-w-2xl py-8 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-accent-foreground">
                <Sparkles className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-foreground">What can I help you with?</h2>
              <p className="mt-1 text-sm text-muted-foreground">Pick a starting point or type your own question below.</p>
              <div className="mt-6 grid gap-2 text-left sm:grid-cols-2">
                {starters.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)} className="rounded-xl border bg-card px-4 py-3 text-sm text-foreground transition-colors hover:border-primary/50 hover:bg-accent">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-md bg-primary px-4 py-3 text-sm leading-relaxed text-primary-foreground">
                  {m.content}
                </p>
              </div>
            ) : (
              <AssistantMessage
                key={m.id}
                message={m}
                onChange={(content) => setMessages((prev) => prev.map((p) => (p.id === m.id ? { ...p, content } : p)))}
              />
            ),
          )}
          {mutation.isPending && (
            <p className="inline-flex items-center gap-2 rounded-2xl rounded-tl-md border bg-card px-4 py-3 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" /> Thinking
            </p>
          )}
          {error && (
            <div className="space-y-2">
              <ErrorNote message={error} />
              {awaitingReply && (
                <Button type="button" variant="outline" size="sm" onClick={() => mutation.mutate(messages)}>
                  <RotateCcw className="size-4" /> Try again
                </Button>
              )}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={submit} className="sticky bottom-0 rounded-b-2xl border-t bg-card p-3 sm:p-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
            <Textarea
              aria-label="Your message"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              maxLength={8000}
              rows={2}
              placeholder="Ask a workplace question or enter a prompt"
              className="min-h-0 resize-none"
            />
            <Button type="submit" disabled={!input.trim() || mutation.isPending} aria-label="Send message">
              <Send className="size-4" /> <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Press Enter to send, Shift and Enter for a new line.</p>
        </form>
      </section>
    </div>
  );
}
