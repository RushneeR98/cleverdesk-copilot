import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { ReplyLength, Tone } from "./ai-types";

// Everything here lives in memory for the current visit only; nothing is saved.
export type ToolKind = "email" | "meeting" | "chat";
export type Activity = { id: string; tool: ToolKind; title: string; when: string; sample?: boolean };
export type ChatMessage = { id: string; role: "user" | "assistant"; content: string };
export type Settings = { name: string; role: string; defaultTone: Tone; replyLength: ReplyLength };

const SAMPLE_ACTIVITY: Activity[] = [
  { id: "s1", tool: "email", title: "Follow-up to Dana Whitfield on the Q3 vendor renewal", when: "Example", sample: true },
  { id: "s2", tool: "meeting", title: "Weekly product sync: 5 action items, 2 items flagged", when: "Example", sample: true },
  { id: "s3", tool: "chat", title: "How do I push back on an unrealistic deadline?", when: "Example", sample: true },
];

type SessionValue = {
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  activity: Activity[];
  logActivity: (tool: ToolKind, title: string) => void;
  messages: ChatMessage[];
  setMessages: (update: (prev: ChatMessage[]) => ChatMessage[]) => void;
  clearSession: () => void;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>({ name: "", role: "", defaultTone: "Formal", replyLength: "Concise" });
  const [activity, setActivity] = useState<Activity[]>([]);
  const [messages, setMessagesState] = useState<ChatMessage[]>([]);

  const updateSettings = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const logActivity = useCallback((tool: ToolKind, title: string) => {
    const when = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setActivity((a) => [{ id: crypto.randomUUID(), tool, title, when }, ...a].slice(0, 30));
  }, []);
  const setMessages = useCallback((update: (prev: ChatMessage[]) => ChatMessage[]) => setMessagesState(update), []);
  const clearSession = useCallback(() => {
    setActivity([]);
    setMessagesState([]);
  }, []);

  const value = useMemo(
    () => ({ settings, updateSettings, activity, logActivity, messages, setMessages, clearSession }),
    [settings, updateSettings, activity, logActivity, messages, setMessages, clearSession],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}

/** Recent activity to show: this session's items, or labelled examples before any exist. */
export function useRecentActivity() {
  const { activity } = useSession();
  return activity.length > 0 ? activity : SAMPLE_ACTIVITY;
}
