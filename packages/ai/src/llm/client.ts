import { ChatOpenAI } from "@langchain/openai";
import type { z } from "zod";
import { modelConfig, tokenLimits } from "./config";

/** Mock mode: no network, deterministic answers. On when AI_MOCK=1 or no OPENAI_API_KEY. */
export function isMock(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.AI_MOCK === "1" || !env.OPENAI_API_KEY;
}

export interface Usage {
  model: string;
  tokensIn: number;
  tokensOut: number;
  latencyMs: number;
}

export function chatModel(kind: "chat" | "fast" | "crisis", temperature: number, streaming = false) {
  const model = modelConfig()[kind];
  const limits = tokenLimits();
  return new ChatOpenAI({ model, temperature, maxRetries: 1, timeout: 20_000, streaming, streamUsage: true, maxTokens: kind === "chat" ? limits.chat : limits.structured });
}

export function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms);
    p.then((v) => (clearTimeout(t), resolve(v)), (e) => (clearTimeout(t), reject(e)));
  });
}

/**
 * Errors that go away on their own: 402 "in-flight requests" (other calls still hold the credit), 429, and 5xx.
 * The OpenAI client already retries 429 and 5xx, but not 402.
 */
export function isTransient(e: unknown): boolean {
  return /(402|429|500|502|503|504)|in-flight|rate.?limit|overloaded/i.test(String((e as Error)?.message ?? e));
}

/** Retry a call that failed for a transient reason, waiting a little longer each time (700 ms, then 1.4 s). */
export async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= attempts || !isTransient(e)) throw e;
      await new Promise((r) => setTimeout(r, 700 * i));
    }
  }
}

/** One structured call: system + user text in, validated object + token usage out. */
export async function structured<T extends Record<string, unknown>>(
  kind: "fast" | "crisis" | "chat",
  schema: z.ZodType<T>,
  name: string,
  system: string,
  user: string,
  temperature: number,
  timeoutMs: number,
): Promise<{ output: T; usage: Usage }> {
  const started = Date.now();
  const llm = chatModel(kind, temperature).withStructuredOutput(schema, { name, includeRaw: true });
  const res = (await withRetry(() =>
    withTimeout(
      llm.invoke([
        { role: "system", content: system },
        { role: "user", content: user },
      ]),
      timeoutMs,
      name,
    ),
  )) as { raw: { usage_metadata?: { input_tokens?: number; output_tokens?: number } }; parsed: T | null };
  if (!res.parsed) throw new Error(`${name}: model returned no valid output`);
  return {
    output: schema.parse(res.parsed),
    usage: {
      model: modelConfig()[kind],
      tokensIn: res.raw.usage_metadata?.input_tokens ?? 0,
      tokensOut: res.raw.usage_metadata?.output_tokens ?? 0,
      latencyMs: Date.now() - started,
    },
  };
}
