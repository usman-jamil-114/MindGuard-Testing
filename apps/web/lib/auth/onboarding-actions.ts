"use server";

import { redirect } from "next/navigation";
import { prisma } from "@mindguard/db";
import { onboardingSchema, REQUIRED_CONSENTS, ROLE_HOME } from "@mindguard/shared";
import { activateIfReady } from "./account";
import { getCurrentUser } from "./session";

export type OnboardingState = { ok: boolean; error?: string };

/** Finishes accounts created through Google (or missing details): role, academic details, consents. */
export async function completeOnboarding(_prev: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status !== "PENDING_VERIFICATION") redirect(ROLE_HOME[user.role]);

  const parsed = onboardingSchema.safeParse({
    role: formData.get("role"),
    term: formData.get("term") || undefined,
    year: formData.get("year") || undefined,
    program: formData.get("program") || undefined,
    rollNo: formData.get("rollNo") || undefined,
    consents: formData.getAll("consents"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const d = parsed.data;

  if (d.role === "STUDENT") {
    if (!REQUIRED_CONSENTS.every((c) => d.consents.includes(c))) {
      return { ok: false, error: "Please accept the three required consents to continue." };
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { role: "STUDENT" } }),
      prisma.studentProfile.upsert({
        where: { userId: user.id },
        update: { term: d.term, year: d.year, program: d.program, rollNo: d.rollNo },
        create: { userId: user.id, term: d.term, year: d.year, program: d.program, rollNo: d.rollNo },
      }),
      prisma.consent.createMany({
        data: (["TERMS", "DATA_PROCESSING", "CRISIS_ESCALATION", "RESEARCH"] as const).map((type) => ({
          userId: user.id,
          type,
          granted: d.consents.includes(type),
        })),
      }),
    ]);
  } else {
    await prisma.user.update({ where: { id: user.id }, data: { role: "COUNSELOR" } });
  }

  await activateIfReady(user.id);
  const after = await prisma.user.findUnique({ where: { id: user.id }, select: { status: true, role: true } });
  if (after?.status === "PENDING_APPROVAL") redirect("/pending?status=PENDING_APPROVAL");
  redirect(ROLE_HOME[after?.role ?? "STUDENT"]);
}
