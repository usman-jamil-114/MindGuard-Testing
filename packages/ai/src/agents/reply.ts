import { chatModel, type Usage } from "../llm/client";
import { promptFor } from "../llm/prompts";
import { contextBlock } from "../pipeline/context";
import type { AssessmentState } from "./types";

const PHONE = /(?:\+?\d[\d\s\-()]{6,}\d)/g;
const DIAGNOSIS = /\b(you (have|are suffering from|suffer from) (depression|anxiety disorder|bipolar|ptsd|a disorder)|you are (clinically )?depressed|you have a mental illness)\b/i;

/** Compares numbers by their digits; long numbers by their last 10, so +92 300... and 0300... match. */
function numberKey(s: string): string {
  const d = s.replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : d;
}

/**
 * FR07-08 + FR12-02: no diagnosis, and no phone number the model made up. A number is kept only if it is one of
 * `allowedNumbers`, the stored helplines. Returns the cleaned text.
 */
export function sanitizeReply(text: string, allowedNumbers: string[] = []): string {
  const allowed = new Set(allowedNumbers.map(numberKey));
  let out = text.replace(PHONE, (m) => (allowed.has(numberKey(m)) ? m : "the numbers shown on your screen"));
  if (DIAGNOSIS.test(out)) {
    out = out
      .split(/(?<=[.!?۔])\s+/)
      .filter((sentence) => !DIAGNOSIS.test(sentence))
      .join(" ");
  }
  return out.trim();
}

const SAFE_REPLIES = {
  EN: {
    high: "I'm really glad you told me this. What you're feeling sounds very heavy, and you don't have to carry it alone. A counselor from your campus has been told and may reach out to you. If you're in danger right now, please use the numbers shown on your screen. Can you tell me where you are right now and whether someone is with you?",
    support: "That sounds really hard, and it makes sense that you feel this way. You don't have to sort it all out tonight. Would you like to tell me a little more about what happened?",
  },
  ROMAN_UR: {
    high: "Shukriya ke aap ne mujhe bataya. Jo aap mehsoos kar rahe hain wo bohat bhaari lagta hai, aur aap ko ye akelay nahi uthana. Aap ke campus ke counselor ko bata diya gaya hai, wo aap se rabta kar sakte hain. Agar abhi aap khatre mein hain to screen par diye gaye numbers par call karein. Kya aap bata sakte hain ke abhi aap kahan hain aur koi aap ke saath hai?",
    support: "Ye waqai mushkil lag raha hai, aur aisa mehsoos karna bilkul samajh aata hai. Sab kuch aaj raat hi theek karna zaroori nahi. Kya aap thoda aur batana chahenge ke kya hua?",
  },
} as const;

/** Used when anything in the pipeline fails (FR06-07). Helplines are shown by the app next to it. */
export function safeReply(language: AssessmentState["context"]["language"], high: boolean): string {
  return SAFE_REPLIES[language === "ROMAN_UR" ? "ROMAN_UR" : "EN"][high ? "high" : "support"];
}

function instructions(s: AssessmentState): string {
  const parts = [contextBlock(s.context)];
  if (s.context.contextCard) {
    parts.push(
      "FR12-03: the background summary and what we remember come from this student's earlier conversations. Connect your reply to them when it is relevant. If the student asks what has been going on or what has worried them, answer from them in everyday words, and do not invent details they do not contain.",
    );
  }
  if (s.context.helplines.length) {
    parts.push(
      `Verified helplines. These are the only phone numbers you may write, copied exactly. If the student asks for a counselor, a helpline or an emergency number, give one or two that fit and say the same numbers are shown on their screen. Never write any other number.\n${s.context.helplines.map((h) => `- ${h.title}: ${h.phone} (${h.body})`).join("\n")}`,
    );
  }
  if (s.risk === "HIGH") {
    parts.push(
      "RISK IS HIGH. Respond with warmth first. Take what they said seriously, do not lecture. Tell them a counselor from their campus has been told and may reach out. Encourage them to use the helplines shown on their screen if they are in danger now. Ask one gentle question about their immediate safety (where they are, whether someone is with them).",
    );
  } else if (s.risk === "MEDIUM") {
    parts.push("Risk is MEDIUM: be especially gentle, check in on how they are coping, and mention that support is available on the Help screen.");
  }
  if (s.mood && s.risk !== "HIGH") parts.push(`Mood analysis: predominant emotion ${s.mood.predominantEmotion}, wellness ${s.mood.wellnessScore}/10.`);
  // FR12-04: always the student's preferred language, whatever language the message used
  const replyLanguage = s.context.language === "ROMAN_UR" ? "Roman Urdu" : "English";
  parts.push(
    `Reply language: ${replyLanguage}. This is the student's saved setting and it overrides the language they write in: ` +
      `even if their message (or earlier messages) are in another language, write your whole reply in ${replyLanguage}. ` +
      `Always use the Latin alphabet. 2 to 5 sentences.`,
  );
  return parts.join("\n\n");
}

/**
 * FR12: streams the reply token by token. `onDone` receives the full raw text and usage.
 */
export async function* streamReply(s: AssessmentState, onDone: (raw: string, usage: Usage & { promptVersionId: string | null }) => void): AsyncGenerator<string> {
  const prompt = await promptFor("CONVERSATION");
  const started = Date.now();
  const llm = chatModel("chat", 0.7, true);
  const stream = await llm.stream([
    { role: "system", content: `${prompt.system}\n\n${instructions(s)}` },
    ...s.context.history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: s.message },
  ]);
  let text = "";
  let tokensIn = 0;
  let tokensOut = 0;
  for await (const chunk of stream) {
    const piece = typeof chunk.content === "string" ? chunk.content : "";
    if (chunk.usage_metadata) {
      tokensIn = chunk.usage_metadata.input_tokens ?? tokensIn;
      tokensOut = chunk.usage_metadata.output_tokens ?? tokensOut;
    }
    if (piece) {
      text += piece;
      yield piece;
    }
  }
  onDone(text, { model: llm.model, tokensIn, tokensOut, latencyMs: Date.now() - started, promptVersionId: prompt.id });
}
