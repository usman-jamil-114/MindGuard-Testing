/** Model settings. OPENAI_MODEL is the fallback for every agent; per-role overrides are optional. */
export function modelConfig(env: NodeJS.ProcessEnv = process.env) {
  const base = env.OPENAI_MODEL || "gpt-4o-mini";
  return {
    chat: env.OPENAI_MODEL_CHAT || base, // reply agent
    fast: env.OPENAI_MODEL_FAST || base, // mood agent
    crisis: env.OPENAI_MODEL_CRISIS || env.OPENAI_MODEL_CHAT || base, // crisis agent: use your strongest model here
  };
}

/**
 * Output token caps. OpenRouter reserves credit for the largest possible answer of every request that is in flight, and
 * the agents run side by side, so with no cap a small balance gets "402 ... exceed your available credits".
 * LLM_MAX_TOKENS: structured agents (crisis, mood). LLM_MAX_TOKENS_CHAT: the reply. Reasoning models (gpt-oss) spend
 * part of the cap on thinking, so keep these generous enough.
 */
export function tokenLimits(env: NodeJS.ProcessEnv = process.env) {
  const n = (v: string | undefined, d: number) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : d);
  return { structured: n(env.LLM_MAX_TOKENS, 1500), chat: n(env.LLM_MAX_TOKENS_CHAT, 1000) };
}

/**
 * Crisis check settings.
 * CRISIS_PASSES: number of independent LLM assessments (1-3, default 3). Use 1 for free/rate-limited models.
 * CRISIS_TIMEOUT_MS: timeout per assessment in ms (default 6000).
 */
export function crisisConfig(env: NodeJS.ProcessEnv = process.env) {
  const passes = Math.round(Number(env.CRISIS_PASSES));
  const timeout = Number(env.CRISIS_TIMEOUT_MS);
  return {
    passes: Number.isFinite(passes) && passes >= 1 ? Math.min(passes, 3) : 3,
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : 6_000,
  };
}

/**
 * USD per 1M tokens, saved with every agent run. Defaults are gpt-4o-mini list prices
 * ($0.15 in / $0.60 out); set OPENAI_PRICE_IN / OPENAI_PRICE_OUT if you use another model.
 */
export function costUsd(tokensIn: number, tokensOut: number, env: NodeJS.ProcessEnv = process.env): number {
  const pin = Number(env.OPENAI_PRICE_IN ?? 0.15);
  const pout = Number(env.OPENAI_PRICE_OUT ?? 0.6);
  return Math.round(((tokensIn * pin + tokensOut * pout) / 1_000_000) * 1e6) / 1e6;
}
