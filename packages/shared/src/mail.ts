/**
 * Server-only email sender used by the web app.
 * Provider order: Brevo → Resend → SMTP → console (local development).
 *
 * Env:
 *   BREVO_API_KEY, BREVO_FROM_EMAIL, BREVO_FROM_NAME
 *   RESEND_API_KEY, RESEND_FROM_EMAIL
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM
 */
export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export type MailProvider = "brevo" | "resend" | "smtp" | "console";

export function activeMailProvider(env: NodeJS.ProcessEnv = process.env): MailProvider {
  if (env.BREVO_API_KEY && env.BREVO_FROM_EMAIL) return "brevo";
  if (env.RESEND_API_KEY && env.RESEND_FROM_EMAIL) return "resend";
  if (env.SMTP_HOST) return "smtp";
  return "console";
}

const appName = () => process.env.BREVO_FROM_NAME || "MindGuard AI";

async function viaBrevo(m: MailMessage) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY!, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { email: process.env.BREVO_FROM_EMAIL, name: appName() },
      to: [{ email: m.to }],
      subject: m.subject,
      textContent: m.text,
      ...(m.html ? { htmlContent: m.html } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
}

async function viaResend(m: MailMessage) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: `${appName()} <${process.env.RESEND_FROM_EMAIL}>`,
      to: [m.to],
      subject: m.subject,
      text: m.text,
      ...(m.html ? { html: m.html } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

async function viaSmtp(m: MailMessage) {
  const nodemailer = await import("nodemailer");
  const port = Number(process.env.SMTP_PORT ?? 587);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transport.sendMail({ from: process.env.EMAIL_FROM ?? `${appName()} <no-reply@mindguard.local>`, ...m });
}

export async function sendMail(m: MailMessage): Promise<MailProvider> {
  const provider = activeMailProvider();
  switch (provider) {
    case "brevo":
      await viaBrevo(m);
      break;
    case "resend":
      await viaResend(m);
      break;
    case "smtp":
      await viaSmtp(m);
      break;
    default:
      console.info(`\n[email:dev] To: ${m.to}\nSubject: ${m.subject}\n${m.text}\n`);
  }
  return provider;
}
