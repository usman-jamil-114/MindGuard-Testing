/**
 * Mood agent (FR10): emotions, sentiment, wellness score, severity and possible symptoms.
 * Runs at the same time as the crisis agent, on every message.
 */
import { isMock, structured } from "../llm/client";
import { mockMood } from "../llm/mock";
import { promptFor } from "../llm/prompts";
import { moodSchema } from "../llm/schemas";
import { contextBlock } from "../pipeline/context";
import { runRecord, type AssessmentState } from "./types";

export async function moodAgent(s: AssessmentState) {
  const prompt = await promptFor("MOOD");
  try {
    if (isMock()) {
      const output = mockMood(s.message);
      return { mood: output, runs: [runRecord("MOOD", 1, prompt.id, { latencyMs: 1 }, output, "SUCCESS")] };
    }
    const { output, usage } = await structured(
      "fast",
      moodSchema,
      "mood_analysis",
      prompt.system,
      `${contextBlock(s.context)}\n\nLatest student message:\n"""${s.message}"""`,
      0.3,
      12_000,
    );
    return { mood: output, runs: [runRecord("MOOD", 1, prompt.id, usage, output, "SUCCESS")] };
  } catch (e) {
    return { mood: null, runs: [runRecord("MOOD", 1, prompt.id, {}, null, "FAILED", String((e as Error).message))] };
  }
}
