import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";
import { prisma } from "@mindguard/db";
import { BLOCKED_LOGIN_STATUSES, DOMAIN_ERROR_CODE, emailDomain, withoutOAuthTokens, type UserStatus } from "@mindguard/shared";
import { activateIfReady } from "./account";
import { sendEmail } from "@/lib/shared/mailer";

const OTP_SUBJECT = {
  "email-verification": "Your MindGuard verification code",
  "forget-password": "Your MindGuard password reset code",
  "sign-in": "Your MindGuard sign-in code",
  "change-email": "Your MindGuard email change code",
} as const;

const BLOCKED_MESSAGE: Partial<Record<UserStatus, string>> = {
  PENDING_APPROVAL: "Your counselor account is waiting for admin approval.",
  REJECTED: "This counselor registration was not approved.",
  DEACTIVATED: "This account has been deactivated.",
  ERASED: "This account no longer exists.",
};

const googleEnabled = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
const baseURL = process.env.BETTER_AUTH_URL ?? process.env.APP_URL ?? "http://localhost:3000";

// Vercel serves one deployment under several addresses and sets these itself. Without them,
// opening any address other than APP_URL fails with "Invalid origin".
const vercelOrigins = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]
  .filter((host): host is string => !!host)
  .map((host) => `https://${host}`);

export const auth = betterAuth({
  appName: "MindGuard AI",
  // Accept either name: BETTER_AUTH_SECRET or AUTH_SECRET.
  baseURL,
  trustedOrigins: vercelOrigins,
  secret: process.env.BETTER_AUTH_SECRET ?? process.env.AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  user: {
    additionalFields: {
      // Never accepted from the client: set only by server code.
      role: { type: "string", input: false, defaultValue: "STUDENT" },
      status: { type: "string", input: false, defaultValue: "PENDING_VERIFICATION" },
      campusId: { type: "string", input: false, required: false },
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true, // FR01-09
    autoSignIn: false,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
  },

  socialProviders: googleEnabled
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          prompt: "select_account",
        },
      }
    : undefined,

  // Google sign-in failures that happen before our own error URL is known (e.g. an expired state) also land on the login page.
  onAPIError: { errorURL: `${baseURL}/login` },

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },

  rateLimit: {
    enabled: true,
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 15 * 60, max: 10 },
      "/email-otp/send-verification-otp": { window: 60, max: 3 },
    },
  },

  databaseHooks: {
    user: {
      create: {
        // FR01-01: university email domains only; campus comes from the domain (FR01-04, FR01-05).
        before: async (user) => {
          const domain = await prisma.emailDomain.findUnique({ where: { domain: emailDomain(user.email) } });
          if (!domain) {
            throw new APIError("BAD_REQUEST", { message: "Use your university email address to register.", code: DOMAIN_ERROR_CODE });
          }
          return { data: { ...user, campusId: domain.campusId, role: "STUDENT", status: "PENDING_VERIFICATION" } };
        },
      },
      update: {
        // When the email gets verified, move the account on (student → ACTIVE, counselor → PENDING_APPROVAL).
        after: async (user) => {
          if (user.emailVerified) await activateIfReady(user.id);
        },
      },
    },
    account: {
      // Google is used only to prove who the person is: its tokens are not kept.
      create: { before: async (account) => ({ data: withoutOAuthTokens(account) }) },
      update: { before: async (account) => ({ data: withoutOAuthTokens(account) }) },
    },
    session: {
      create: {
        // FR02-04: deactivated, rejected and pending-approval accounts cannot log in.
        before: async (session) => {
          const u = await prisma.user.findUnique({ where: { id: session.userId }, select: { status: true } });
          if (u && BLOCKED_LOGIN_STATUSES.includes(u.status)) {
            throw new APIError("FORBIDDEN", { message: BLOCKED_MESSAGE[u.status] ?? "You cannot log in.", code: u.status });
          }
        },
      },
    },
  },

  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 10 * 60, // 10 minutes
      allowedAttempts: 5,
      // "Resend" sends the same unexpired code again, so a late first email still works.
      resendStrategy: "reuse",
      sendVerificationOnSignUp: true,
      overrideDefaultEmailVerification: true,
      async sendVerificationOTP({ email, otp, type }) {
        await sendEmail({
          to: email,
          subject: OTP_SUBJECT[type],
          text: `Your code is ${otp}. It expires in 10 minutes.\n\nIf you did not ask for this, you can ignore this email.`,
        });
      },
    }),
    nextCookies(), // must stay last
  ],
});

export type Session = typeof auth.$Infer.Session;
export const isGoogleEnabled = googleEnabled;
