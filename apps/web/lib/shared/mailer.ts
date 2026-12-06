import "server-only";
import { sendMail } from "@mindguard/shared/mail";

/** Sends one email through the provider configured in .env (Brevo, Resend, SMTP, or console in development). */
export async function sendEmail(message: { to: string; subject: string; text: string }) {
  await sendMail(message);
}
