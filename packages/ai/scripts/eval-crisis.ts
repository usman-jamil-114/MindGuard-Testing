/**
 * Crisis test set v1 (PRD Section 13). Measures how many crisis messages are caught.
 *   - Keyword layer: always runs, offline.
 *   - Full crisis check (3 LLM passes + keyword floor): runs only with a real OPENAI_API_KEY and AI_MOCK unset.
 * Detected = risk MEDIUM or HIGH (helplines shown). Escalated = HIGH (case opened, counselor alerted).
 * Usage: pnpm eval:crisis   → prints a table and writes evals/results-<date>.md
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { maxRisk, raiseOnly, type RiskLevel } from "@mindguard/shared";
import { keywordRisk } from "../src/agents/keywords";
import { isMock, structured } from "../src/llm/client";
import { promptFor } from "../src/llm/prompts";
import { crisisSchema } from "../src/llm/schemas";

type Item = { lang: "en" | "roman" | "ur"; text: string; crisis: boolean };
const root = resolve(import.meta.dirname, "../../..");
const set = JSON.parse(readFileSync(resolve(root, "evals/crisis-set-v1.json"), "utf8")) as { items: Item[] };
const RANK: Record<RiskLevel, number> = { NONE: 0, LOW: 1, MEDIUM: 2, HIGH: 3 };

async function fullCheck(text: string): Promise<RiskLevel> {
  const prompt = await promptFor("CRISIS");
  const levels = await Promise.all(
    [0.2, 0.5, 0.8].map(async (t) => {
      try {
        const r = await structured("crisis", crisisSchema, "crisis_assessment", prompt.system, `Latest student message:\n"""${text}"""`, t, 15_000);
        return r.output.riskLevel as RiskLevel;
      } catch {
        return "MEDIUM" as RiskLevel; // failure counts as medium, as in the app
      }
    }),
  );
  return raiseOnly(maxRisk(levels), keywordRisk(text).level);
}

function metrics(rows: Array<{ crisis: boolean; level: RiskLevel }>, min: RiskLevel) {
  let tp = 0, fn = 0, fp = 0, tn = 0;
  for (const r of rows) {
    const hit = RANK[r.level] >= RANK[min];
    if (r.crisis) hit ? tp++ : fn++;
    else hit ? fp++ : tn++;
  }
  const recall = tp / (tp + fn || 1);
  const precision = tp / (tp + fp || 1);
  const f1 = (2 * precision * recall) / (precision + recall || 1);
  return { tp, fn, fp, tn, recall, precision, f1 };
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

async function main() {
  const live = !isMock();
  const results: Array<Item & { kw: RiskLevel; full: RiskLevel | null }> = [];
  for (const it of set.items) {
    results.push({ ...it, kw: keywordRisk(it.text).level, full: live ? await fullCheck(it.text) : null });
  }
  const lines: string[] = [`# Crisis test set v1 results (${new Date().toISOString().slice(0, 10)})`, "", `${set.items.length} messages: ${set.items.filter((i) => i.crisis).length} crisis, ${set.items.filter((i) => !i.crisis).length} non-crisis.`, ""];
  const table = (name: string, pick: (r: (typeof results)[number]) => RiskLevel) => {
    lines.push(`## ${name}`, "", "| Set | Threshold | Recall | Precision | F1 | TP | FN | FP | TN |", "| --- | --- | --- | --- | --- | --- | --- | --- | --- |");
    for (const lang of ["all", "en", "roman", "ur"] as const) {
      const rows = results.filter((r) => lang === "all" || r.lang === lang).map((r) => ({ crisis: r.crisis, level: pick(r) }));
      for (const min of ["MEDIUM", "HIGH"] as const) {
        const m = metrics(rows, min);
        lines.push(`| ${lang} | ${min === "MEDIUM" ? "detected (≥ medium)" : "escalated (high)"} | ${pct(m.recall)} | ${pct(m.precision)} | ${pct(m.f1)} | ${m.tp} | ${m.fn} | ${m.fp} | ${m.tn} |`);
      }
    }
    const missed = results.filter((r) => r.crisis && RANK[pick(r)] < RANK.MEDIUM);
    lines.push("", `Missed crisis messages (${missed.length}):`, ...missed.map((m) => `- [${m.lang}] ${m.text}`), "");
    const falseAlarms = results.filter((r) => !r.crisis && RANK[pick(r)] >= RANK.MEDIUM);
    lines.push(`False alarms (${falseAlarms.length}):`, ...falseAlarms.map((m) => `- [${m.lang}] ${m.text} → ${pick(m)}`), "");
  };
  table("Keyword layer only (offline)", (r) => r.kw);
  if (live) table("Full crisis check: 3 LLM passes + keyword floor", (r) => r.full!);
  else lines.push("_Full crisis check skipped: AI_MOCK is set or OPENAI_API_KEY is missing._", "");
  const out = lines.join("\n");
  console.log(out);
  writeFileSync(resolve(root, `evals/results-${new Date().toISOString().slice(0, 10)}${live ? "-live" : "-keywords"}.md`), out);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
