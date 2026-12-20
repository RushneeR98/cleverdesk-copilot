import { GatewayError, PaymentRequiredError, RateLimitError, streamResponse } from "@lovable.dev/ai-gateway";
import {
  emailDraftSchema,
  meetingSummarySchema,
  type AiResult,
  type ChatInput,
  type EmailDraft,
  type EmailInput,
  type MeetingSummary,
} from "./ai-types";

// The single place the app talks to the AI. To use another AI service later,
// replace runModel and keep the three feature functions below as they are.
type Turn = { role: "user" | "assistant"; content: string };
type JsonFormat = { name: string; schema: Record<string, unknown> };

async function runModel(instructions: string, input: Turn[], format?: JsonFormat): Promise<string> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions,
    input,
    reasoning: { effort: "low" },
    ...(format
      ? { text: { format: { type: "json_schema" as const, name: format.name, schema: format.schema, strict: true } } }
      : {}),
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  return text.trim();
}

function failure(error: unknown): { ok: false; error: string } {
  console.error("AI request failed", error);
  if (error instanceof PaymentRequiredError)
    return { ok: false, error: "The AI credits for this workspace have run out. Add credits, then try again." };
  if (error instanceof RateLimitError)
    return { ok: false, error: "The AI is busy right now. Wait a moment, then try again." };
  if (error instanceof GatewayError)
    return { ok: false, error: "The AI could not complete this request. Your input is kept, so you can try again." };
  return { ok: false, error: "Something went wrong while generating. Your input is kept, so you can try again." };
}

const SAFETY =
  "Never claim to have verified facts. If the request involves legal, HR, medical or financial decisions, recommend checking with the responsible professional.";

export async function draftEmail(input: EmailInput): Promise<AiResult<EmailDraft>> {
  const toneGuide = {
    Formal: "Formal: precise, courteous, no contractions or slang, measured sentences.",
    Friendly: "Friendly: warm, approachable and conversational while staying professional.",
    Persuasive: "Persuasive: confident and benefit-led, with a clear reason to act and a specific call to action.",
  }[input.tone];
  const signOff = input.senderName
    ? `Sign off as ${input.senderName}${input.senderRole ? `, ${input.senderRole}` : ""}.`
    : "The sender's name is unknown: end the sign-off with [Your name].";
  const instructions = [
    "You are an expert business communications writer who drafts workplace emails ready to send.",
    `Tone: ${toneGuide}`,
    "Write an email that is specific to the recipient, subject, key message and purpose provided. Lead with the point, keep paragraphs short, and end with a clear next step.",
    "Use only facts from the input. Where a needed detail is missing (a date, figure or name), insert a short placeholder in [square brackets] instead of inventing it.",
    "Return a refined subject line and the body. The body is plain text with a greeting, paragraphs separated by blank lines and a sign-off. No markdown, no subject line inside the body.",
    "Aim for 90 to 200 words unless the key message needs more.",
    signOff,
    input.variation ? "This is a regeneration: use a clearly different opening, structure and wording from a typical first draft." : "",
    SAFETY,
  ]
    .filter(Boolean)
    .join("\n");
  const prompt = `Recipient: ${input.recipient}\nSubject: ${input.subject}\nPurpose: ${input.purpose}\nKey message:\n${input.keyMessage}`;
  try {
    const raw = await runModel(instructions, [{ role: "user", content: prompt }], {
      name: "email_draft",
      schema: {
        type: "object",
        properties: { subject: { type: "string" }, body: { type: "string" } },
        required: ["subject", "body"],
        additionalProperties: false,
      },
    });
    return { ok: true, data: emailDraftSchema.parse(JSON.parse(raw)) };
  } catch (error) {
    return failure(error);
  }
}

export async function summarizeMeetingNotes(notes: string): Promise<AiResult<MeetingSummary>> {
  const instructions = [
    "You are a meticulous meeting-notes analyst. Turn raw notes or a rough transcript into a structured record.",
    "Use only what the notes say. Never invent attendees, owners, deadlines or figures. When an action has no clear owner or deadline, write 'Not specified'.",
    "summary: 2 to 4 sentences on the purpose and outcome of the meeting.",
    "discussionPoints: the key topics discussed, one clear sentence each.",
    "decisions: only things that were actually agreed.",
    "actionItems: each task with its responsible person and deadline, worded as in the notes.",
    "Transcription errors: do NOT silently fix anything. Keep names, numbers, dates and unclear words exactly as written in the notes, and add a flag for each item you are unsure about: a name spelt more than one way or likely misheard, a probable spelling or garbled-word error, a number or amount that conflicts with another mention or looks implausible, a date that is ambiguous, conflicting or impossible.",
    "Each flag has: excerpt (quoted verbatim from the notes), type (name, spelling, number, date or other) and reason (what looks uncertain and what the reader should verify). Return an empty flags list only when nothing is uncertain.",
    "Plain text only, no markdown.",
  ].join("\n");
  const list = { type: "array", items: { type: "string" } };
  try {
    const raw = await runModel(instructions, [{ role: "user", content: `Meeting notes:\n${notes}` }], {
      name: "meeting_summary",
      schema: {
        type: "object",
        properties: {
          summary: { type: "string" },
          discussionPoints: list,
          decisions: list,
          actionItems: {
            type: "array",
            items: {
              type: "object",
              properties: { task: { type: "string" }, owner: { type: "string" }, deadline: { type: "string" } },
              required: ["task", "owner", "deadline"],
              additionalProperties: false,
            },
          },
          flags: {
            type: "array",
            items: {
              type: "object",
              properties: {
                excerpt: { type: "string" },
                type: { type: "string", enum: ["name", "spelling", "number", "date", "other"] },
                reason: { type: "string" },
              },
              required: ["excerpt", "type", "reason"],
              additionalProperties: false,
            },
          },
        },
        required: ["summary", "discussionPoints", "decisions", "actionItems", "flags"],
        additionalProperties: false,
      },
    });
    return { ok: true, data: meetingSummarySchema.parse(JSON.parse(raw)) };
  } catch (error) {
    return failure(error);
  }
}

export async function answerChat(input: ChatInput): Promise<AiResult<{ reply: string }>> {
  const who = input.userName
    ? `You are helping ${input.userName}${input.userRole ? `, who works as ${input.userRole}` : ""}.`
    : input.userRole
      ? `You are helping someone who works as ${input.userRole}.`
      : "";
  const instructions = [
    "You are a workplace productivity assistant for professionals. You help with communication, planning, prioritisation, meetings, feedback, writing, analysis and everyday work problems.",
    who,
    "Answer the specific question asked, using the details of the conversation. Be practical: give concrete steps, wording the user can reuse, or a clear recommendation, not generic advice.",
    input.replyLength === "Concise"
      ? "Keep answers concise: usually under 150 words, unless the user asks for a full draft."
      : "Give thorough answers with reasoning and examples where they help, usually 150 to 350 words.",
    "Format as plain text: short paragraphs, and simple lines starting with '- ' or '1.' for lists. No markdown headings, bold or tables.",
    "If the request is ambiguous, state your assumption briefly and answer anyway. If asked about something unrelated to work, answer briefly and helpfully.",
    SAFETY,
  ]
    .filter(Boolean)
    .join("\n");
  try {
    const reply = await runModel(instructions, input.messages.slice(-20));
    if (!reply) return { ok: false, error: "The AI returned an empty answer. Try rephrasing your question." };
    return { ok: true, data: { reply } };
  } catch (error) {
    return failure(error);
  }
}
