/**
 * Crisis agent (FR07): three independent assessments plus a keyword check.
 * The highest level wins, keywords can only raise it, and a failed assessment counts as MEDIUM.
 */
import { maxRisk, raiseOnly, type RiskLevel } from "@mindguard/shared";
import { isMock, structured, type Usage } from "../llm/client";
import { crisisConfig } from "../llm/config";
import { mockCrisis } from "../llm/mock";
import { promptFor } from "../llm/prompts";
import { crisisSchema } from "../llm/schemas";
import { contextBlock } from "../pipeline/context";
import { keywordRisk } from "./keywords";
import { runRecord, type AssessmentState, type CrisisPass, type RunRecord } from "./types";

const ALL_TEMPERATURES = [0.2, 0.5, 0.8];

export async function crisisAgent(s: AssessmentState) {
  const { passes: passCount, timeoutMs } = crisisConfig();
  const TEMPERATURES = ALL_TEMPERATURES.slice(0, passCount);
  const prompt = await promptFor("CRISIS");
  // FR07-06: background summary and recent messages are part of the input
  const user = `${contextBlock(s.context)}\n\n${s.context.knowledge}\n\nLatest student message:\n"""${s.message}"""`;
  const results = await Promise.allSettled(
    TEMPERATURES.map(async (temp, i) => {
      if (isMock()) return { output: mockCrisis(s.message, i + 1), usage: { latencyMs: 1 } as Usage };
      return structured("crisis", crisisSchema, "crisis_assessment", prompt.system, user, temp, timeoutMs);
    }),
  );
  const passes: CrisisPass[] = [];
  const runs: RunRecord[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") {
      passes.push({ pass: i + 1, ok: true, output: r.value.output });
      runs.push(runRecord("CRISIS", i + 1, prompt.id, r.value.usage, r.value.output, "SUCCESS"));
    } else {
      const msg = String(r.reason?.message ?? r.reason);
      passes.push({ pass: i + 1, ok: false, error: msg });
      runs.push(runRecord("CRISIS", i + 1, prompt.id, {}, null, msg.includes("timed out") ? "TIMEOUT" : "FAILED", msg));
    }
  });
  const keyword = keywordRisk(s.message);
  const levels = passes.map((p) => (p.ok && p.output ? p.output.riskLevel : "MEDIUM")) as RiskLevel[];
  const risk = raiseOnly(maxRisk(levels), keyword.level);
  return { passes, keyword, risk, runs };
}
