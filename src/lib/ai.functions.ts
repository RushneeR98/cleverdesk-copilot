import { createServerFn } from "@tanstack/react-start";
import { chatInputSchema, emailInputSchema, meetingInputSchema } from "./ai-types";
import { answerChat, draftEmail, summarizeMeetingNotes } from "./ai.server";

export const generateEmail = createServerFn({ method: "POST" })
  .inputValidator((d) => emailInputSchema.parse(d))
  .handler(async ({ data }) => draftEmail(data));

export const summarizeMeeting = createServerFn({ method: "POST" })
  .inputValidator((d) => meetingInputSchema.parse(d))
  .handler(async ({ data }) => summarizeMeetingNotes(data.notes));

export const sendChat = createServerFn({ method: "POST" })
  .inputValidator((d) => chatInputSchema.parse(d))
  .handler(async ({ data }) => answerChat(data));
