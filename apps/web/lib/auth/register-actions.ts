"use server";

import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { prisma } from "@mindguard/db";
import { emailDomain, parseStudentEmail, REQUIRED_CONSENTS, registerSchema } from "@mindguard/shared";
import { auth } from "./server";

export type RegisterState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; email?: string };

/** Looks up the campus for an email and parses student details (used by the register form's review step). */
export async function previewEmail(email: string) {
  const domain = await prisma.emailDomain.findUnique({
    where: { domain: emailDomain(email) },
    include: { campus: { select: { name: true } } },
  });
  return { allowed: !!domain, campus: domain?.campus.name ?? null, parsed: parseStudentEmail(email) };
}

/**
 * FR01: email + password registration.
 * Creates the account (unverified), the student profile and consents, then Better Auth emails a 6-digit code.
 */
export async function registerAction(input: unknown): Promise<RegisterState> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
  }
  const data = parsed.data;

  if (data.role === "STUDENT" && !REQUIRED_CONSENTS.every((c) => data.consents.includes(c))) {
    return { ok: false, error: "Please accept the three required consents to continue." };
  }

  const existing = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } });
  if (existing) return { ok: false, error: "An account with this email already exists. Log in instead.", fieldErrors: { email: "Already registered" } };

  let userId: string;
  try {
    const res = await auth.api.signUpEmail({
      body: { email: data.email, password: data.password, name: data.name },
      headers: await headers(),
    });
    userId = res.user.id;
  } catch (e) {
    if (e instanceof APIError) return { ok: false, error: e.message };
    throw e;
  }

  if (data.role === "STUDENT") {
    await prisma.$transaction([
      prisma.studentProfile.create({
        data: { userId, term: data.term, year: data.year, program: data.program, rollNo: data.rollNo },
      }),
      prisma.consent.createMany({
        data: (["TERMS", "DATA_PROCESSING", "CRISIS_ESCALATION", "RESEARCH"] as const).map((type) => ({
          userId,
          type,
          granted: data.consents.includes(type),
        })),
      }),
    ]);
  } else {
    await prisma.user.update({ where: { id: userId }, data: { role: "COUNSELOR" } });
  }

  return { ok: true, email: data.email };
}
