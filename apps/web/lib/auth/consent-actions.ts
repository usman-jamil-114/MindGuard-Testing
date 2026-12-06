"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@mindguard/db";
import { CONSENT_TYPES, type ConsentType } from "@mindguard/shared";
import { requireRole } from "./session";

/**
 * FR05-02: a student withdraws or gives back one consent. The Consent table is append-only, so each change is a new row.
 * Withdrawing a required consent pauses the chat (FR05-03): hasChatConsent reads the latest row of every required type.
 */
export async function setConsent(type: string, granted: boolean): Promise<{ ok: boolean }> {
  const user = await requireRole(["STUDENT"]);
  if (!(CONSENT_TYPES as readonly string[]).includes(type)) return { ok: false };
  await prisma.consent.create({ data: { userId: user.id, type: type as ConsentType, granted: Boolean(granted) } });
  revalidatePath("/account");
  revalidatePath("/chat", "layout");
  return { ok: true };
}
