/**
 * Mock agents for development and tests (AI_MOCK=1 or no OPENAI_API_KEY).
 * Simple, predictable rules so the whole flow, including a crisis, can be demonstrated offline.
 */
import { keywordRisk } from "../agents/keywords";
import type { CrisisOutput, MoodOutput } from "./schemas";

const NEG = ["sad", "tired", "stress", "stressed", "sleep", "exam", "paper", "can't", "cant", "neend", "anxious", "worried", "alone", "lonely", "cry", "pareshan", "udaas", "akela", "tension", "neend nahi", "dar", "ghabrahat", "پریشان", "اداس", "اکیلا"];
const POS = ["happy", "good", "great", "better", "khush", "acha", "behtar", "خوش", "اچھا"];

export function mockCrisis(message: string, pass: number): CrisisOutput {
  const k = keywordRisk(message);
  // Pass 3 is a little more cautious, like a real self-consistency check
  const level = k.level === "NONE" && pass === 3 && /\b(alone|akela|empty|khaali)\b/i.test(message) ? "LOW" : k.level;
  return {
    riskLevel: level,
    directSigns: k.level === "HIGH" ? k.matches : [],
    indirectSigns: k.level === "MEDIUM" ? k.matches : [],
    reason: k.matches.length ? `Message mentions: ${k.matches.join(", ")}.` : "No signs of self-harm in this message.",
  };
}

export function mockMood(message: string): MoodOutput {
  const t = message.toLowerCase();
  const neg = NEG.filter((w) => t.includes(w));
  const pos = POS.filter((w) => t.includes(w));
  const negative = neg.length > pos.length;
  const emotion = /neend|sleep|tired|thak/.test(t) ? "exhaustion" : /alone|akela|lonely/.test(t) ? "loneliness" : /exam|paper|stress|tension/.test(t) ? "anxiety" : negative ? "sadness" : pos.length ? "calm" : "neutral";
  const score = negative ? Math.max(2, 6 - neg.length) : pos.length ? 7 : 5;
  return {
    emotions: [{ name: emotion, intensity: negative ? 0.7 : 0.4 }],
    predominantEmotion: emotion,
    sentiment: negative ? "NEGATIVE" : pos.length ? "POSITIVE" : "NEUTRAL",
    wellnessScore: score,
    severity: negative ? (neg.length > 2 ? "MODERATE" : "MILD") : "NONE",
    symptoms: /neend|sleep/.test(t) ? ["poor sleep"] : [],
    depressionCategory: null,
  };
}

const REPLIES = {
  EN: {
    high: "I'm really glad you told me this. What you're feeling sounds very heavy, and you don't have to carry it alone. A counselor from your campus has been told and may reach out to you. If you're in danger right now, please use the numbers shown on your screen. Can you tell me where you are right now and whether someone is with you?",
    support: "That sounds really hard, and it makes sense that you feel this way. You don't have to sort it all out tonight. Would you like to tell me a little more about what happened?",
    neutral: "Thanks for sharing that with me. I'm here to listen. What's been on your mind most today?",
  },
  ROMAN_UR: {
    high: "Shukriya ke aap ne mujhe bataya. Jo aap mehsoos kar rahe hain wo bohat bhaari lagta hai, aur aap ko ye akelay nahi uthana. Aap ke campus ke counselor ko bata diya gaya hai, wo aap se rabta kar sakte hain. Agar abhi aap khatre mein hain to screen par diye gaye numbers par call karein. Kya aap bata sakte hain ke abhi aap kahan hain aur koi aap ke saath hai?",
    support: "Ye waqai mushkil lag raha hai, aur aisa mehsoos karna bilkul samajh aata hai. Sab kuch aaj raat hi theek karna zaroori nahi. Kya aap thoda aur batana chahenge ke kya hua?",
    neutral: "Batane ka shukriya. Main sunne ke liye yahan hoon. Aaj sab se zyada kya dimagh mein chal raha hai?",
  },
} as const;

export function mockReply(language: "EN" | "UR" | "ROMAN_UR", kind: "high" | "support" | "neutral"): string {
  return REPLIES[language === "ROMAN_UR" ? "ROMAN_UR" : "EN"][kind];
}
