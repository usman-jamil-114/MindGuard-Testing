"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@mindguard/db";
import { encrypt } from "@mindguard/shared/crypto";
import { requireRole } from "./session";

/** FR04-02: the student's own name. MindGuard greets the student by its first word, so it is read from here. */
export async function saveName(value: string): Promise<{ ok: boolean; error?: string }> {
  const user = await requireRole(["STUDENT"]);
  const name = String(value ?? "").replace(/\s+/g, " ").trim();
  if (name.length < 2) return { ok: false, error: "Enter your name (at least 2 letters)." };
  if (name.length > 80) return { ok: false, error: "Use 80 characters or fewer." };
  await prisma.user.update({ where: { id: user.id }, data: { name } });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** The student's own phone number (stored encrypted); an empty value removes it. A counselor sees it only while a case is active (FR16-04). */
export async function savePhone(value: string): Promise<{ ok: boolean; error?: string }> {
  const user = await requireRole(["STUDENT"]);
  const phone = String(value ?? "").replace(/[^\d+]/g, "");
  if (phone && !/^\+?\d{10,14}$/.test(phone)) return { ok: false, error: "Enter a valid phone number, for example +923001234567." };
  await prisma.studentProfile.update({ where: { userId: user.id }, data: { phone: phone ? encrypt(phone) : null } });
  revalidatePath("/account");
  return { ok: true };
}

/**
 * FR04-06: one emergency contact (name, relation, phone), stored encrypted. All fields empty removes it.
 * A counselor sees it only while the student's case is open or acknowledged (FR16-03).
 */
export async function saveEmergencyContact(input: { name: string; relation: string; phone: string }): Promise<{ ok: boolean; error?: string }> {
  const user = await requireRole(["STUDENT"]);
  const name = String(input?.name ?? "").trim().slice(0, 80);
  const relation = String(input?.relation ?? "").trim().slice(0, 40);
  const phone = String(input?.phone ?? "").replace(/[^\d+]/g, "");
  const empty = !name && !relation && !phone;
  if (!empty) {
    if (!name) return { ok: false, error: "Enter the person's name." };
    if (!/^\+?\d{10,14}$/.test(phone)) return { ok: false, error: "Enter a valid phone number, for example +923001234567." };
  }
  await prisma.studentProfile.update({ where: { userId: user.id }, data: { emergencyContact: empty ? null : encrypt(JSON.stringify({ name, relation, phone })) } });
  revalidatePath("/account");
  return { ok: true };
}
