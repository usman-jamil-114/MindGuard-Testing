"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@mindguard/db";
import { requireRole } from "@/lib/auth/session";

/**
 * The language MindGuard replies in (FR04-04, FR12-04). It is saved on the student's profile and only
 * affects the agent's replies, whatever language the student types in. The screens stay in English.
 */
export async function setReplyLanguage(language: string): Promise<{ ok: boolean }> {
  if (language !== "EN" && language !== "ROMAN_UR") return { ok: false };
  const user = await requireRole(["STUDENT"]);
  const r = await prisma.studentProfile.updateMany({ where: { userId: user.id }, data: { language } });
  revalidatePath("/account");
  return { ok: r.count > 0 };
}
