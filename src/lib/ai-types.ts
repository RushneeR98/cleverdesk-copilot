import { z } from "zod";

// Shapes shared by the screens and the server-side AI calls.
export const TONES = ["Formal", "Friendly", "Persuasive"] as const;
export type Tone = (typeof TONES)[number];

export const REPLY_LENGTHS = ["Concise", "Detailed"] as const;
export type ReplyLength = (typeof REPLY_LENGTHS)[number];

export const emailInputSchema = z.object({
  recipient: z.string().trim().min(1).max(200),
  subject: z.string().trim().min(1).max(200),
  keyMessage: z.string().trim().min(1).max(4000),
  purpose: z.string().trim().min(1).max(500),
  tone: z.enum(TONES),
  senderName: z.string().trim().max(100),
  senderRole: z.string().trim().max(100),
  variation: z.boolean(),
});
export type EmailInput = z.infer<typeof emailInputSchema>;

export const emailDraftSchema = z.object({ subject: z.string(), body: z.string() });
export type EmailDraft = z.infer<typeof emailDraftSchema>;

export const meetingInputSchema = z.object({ notes: z.string().trim().min(20).max(20000) });

export const FLAG_TYPES = ["name", "spelling", "number", "date", "other"] as const;
export const meetingSummarySchema = z.object({
  summary: z.string(),
  discussionPoints: z.array(z.string()),
  decisions: z.array(z.string()),
  actionItems: z.array(z.object({ task: z.string(), owner: z.string(), deadline: z.string() })),
  flags: z.array(z.object({ excerpt: z.string(), type: z.enum(FLAG_TYPES), reason: z.string() })),
});
export type MeetingSummary = z.infer<typeof meetingSummarySchema>;

export const chatInputSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(8000) }))
    .min(1)
    .max(60),
  replyLength: z.enum(REPLY_LENGTHS),
  userName: z.string().trim().max(100),
  userRole: z.string().trim().max(100),
});
export type ChatInput = z.infer<typeof chatInputSchema>;

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };
