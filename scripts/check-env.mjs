// pnpm env:check — checks .env without printing any secret values.
import fs from "node:fs";
import path from "node:path";

const file = path.resolve(import.meta.dirname, "..", ".env");
if (!fs.existsSync(file)) {
  console.error("✗ No .env file in the project root. Copy .env.example to .env and fill it in.");
  process.exit(1);
}
const env = {};
for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
}
const has = (k) => !!env[k];
let errors = 0;
const ok = (msg) => console.log(`✓ ${msg}`);
const warn = (msg) => console.log(`! ${msg}`);
const fail = (msg) => { errors++; console.log(`✗ ${msg}`); };

// Required
if (!has("DATABASE_URL")) fail("DATABASE_URL is missing");
else {
  const u = new URL(env.DATABASE_URL);
  ok(`DATABASE_URL → ${u.hostname}${u.pathname}`);
  if (u.hostname.includes("-pooler")) warn("DATABASE_URL uses a Neon pooler host. Use the direct host for `pnpm db:deploy`.");
  if (u.searchParams.get("sslmode") === "require") warn("sslmode=require prints a pg SSL warning; sslmode=verify-full is the same check without the warning.");
}
const secret = env.BETTER_AUTH_SECRET || env.AUTH_SECRET;
if (!secret) fail("AUTH_SECRET (or BETTER_AUTH_SECRET) is missing");
else if (secret.length < 32) fail("AUTH_SECRET should be at least 32 characters");
else ok("AUTH_SECRET is set");
if (env.AI_MOCK === "1") warn("AI_MOCK=1: the AI pipeline uses offline mock answers");
if (!has("OPENAI_API_KEY")) warn("OPENAI_API_KEY is missing: the AI pipeline will use mock answers");
else ok(`OpenAI key set, model ${env.OPENAI_MODEL || "gpt-4o-mini (default)"}`);

// Email
if (has("BREVO_API_KEY") && has("BREVO_FROM_EMAIL")) ok(`Email via Brevo from ${env.BREVO_FROM_EMAIL}`);
else if (has("RESEND_API_KEY") && has("RESEND_FROM_EMAIL")) {
  ok(`Email via Resend from ${env.RESEND_FROM_EMAIL}`);
  if (env.RESEND_FROM_EMAIL.endsWith("@resend.dev")) warn("resend.dev sender only delivers to your own Resend account email. Students will not get codes.");
} else if (has("SMTP_HOST")) ok(`Email via SMTP ${env.SMTP_HOST}`);
else warn("No email provider set: verification codes will be printed in the terminal.");

// Encryption
if (!has("FIELD_ENCRYPTION_KEY")) fail("FIELD_ENCRYPTION_KEY is missing: chat cannot save messages without it");
else if (Buffer.from(env.FIELD_ENCRYPTION_KEY, "base64").length !== 32) fail("FIELD_ENCRYPTION_KEY must be 32 bytes in base64");
else ok("FIELD_ENCRYPTION_KEY is valid");
if (!has("GOOGLE_CLIENT_ID") || !has("GOOGLE_CLIENT_SECRET")) warn("Google sign-in is off (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET not set)");
if (!has("SEED_ADMIN_PASSWORD")) warn("SEED_ADMIN_PASSWORD not set: seed uses the default admin password. Change it after first login.");

console.log(errors ? `\n${errors} problem(s) to fix.` : "\n.env looks ready.");
process.exit(errors ? 1 : 0);
