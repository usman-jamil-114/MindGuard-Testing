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
 * USD per 1M tokens, saved with every agent run. Defaults are gpt-4o-mini list prices
 * ($0.15 in / $0.60 out); set OPENAI_PRICE_IN / OPENAI_PRICE_OUT if you use another model.
 */
export function costUsd(tokensIn: number, tokensOut: number, env: NodeJS.ProcessEnv = process.env): number {
  const pin = Number(env.OPENAI_PRICE_IN ?? 0.15);
  const pout = Number(env.OPENAI_PRICE_OUT ?? 0.6);
  return Math.round(((tokensIn * pin + tokensOut * pout) / 1_000_000) * 1e6) / 1e6;
}
