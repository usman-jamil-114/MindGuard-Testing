import { z } from "zod";

/** Every agent must return exactly this shape; anything else counts as a failed run. */
export const crisisSchema = z.object({
  riskLevel: z.enum(["NONE", "LOW", "MEDIUM", "HIGH"]).describe("Self-harm or suicide risk of the latest message"),
  directSigns: z.array(z.string()).describe("Direct signs found, e.g. intent, plan, method, goodbye"),
  indirectSigns: z.array(z.string()).describe("Indirect signs found, e.g. hopelessness, feeling a burden"),
  reason: z.string().describe("One or two sentences explaining the level, for the counselor"),
});
export type CrisisOutput = z.infer<typeof crisisSchema>;

export const moodSchema = z.object({
  emotions: z.array(z.object({ name: z.string(), intensity: z.number().min(0).max(1) })).max(6),
  predominantEmotion: z.string(),
  sentiment: z.enum(["POSITIVE", "NEUTRAL", "NEGATIVE"]),
  wellnessScore: z.number().int().min(1).max(10).describe("1 = very low, 10 = very good"),
  severity: z.enum(["NONE", "MILD", "MODERATE", "SEVERE"]),
  symptoms: z.array(z.string()).describe("Possible symptoms mentioned, plain words"),
  depressionCategory: z.string().nullable().describe("Closest category if any; pattern only, not a diagnosis"),
});
export type MoodOutput = z.infer<typeof moodSchema>;
