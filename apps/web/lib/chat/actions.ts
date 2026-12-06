"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { refreshMemory } from "@mindguard/ai";
import { prisma, Prisma } from "@mindguard/db";
import { decideDeletion, type DeletionMode } from "@mindguard/shared";
import { requireRole } from "@/lib/auth/session";
import { audit } from "@/lib/shared/audit";

/** FR06-02: open a blank conversation. An optional starter text is sent as the first message by the client. */
export async function newConversation(formData: FormData) {
  await requireRole(["STUDENT"]);
  const starter = String(formData.get("starter") ?? "").trim().slice(0, 500);
  // Nothing is stored yet: the conversation row is created with its first message (see /api/chat/new/messages).
  redirect(`/chat/new${starter ? `?q=${encodeURIComponent(starter)}` : ""}`);
}

/**
 * Student deletes one of their conversations (hybrid):
 *  - empty or ordinary conversations are hard-deleted, with the data derived from their messages;
 *  - flagged, case-linked or still-in-flight conversations are soft-deleted (`deletedAt`):
 *    hidden from the student everywhere, kept in the database for safety records.
 * Everything runs in one transaction that locks the conversation and its messages, so a concurrent
 * escalation cannot slip in between the check and the delete. Cases, alerts and audit rows are never touched.
 * Idempotent: an unknown or already-deleted id still reports ok.
 */
export async function deleteConversation(id: string): Promise<{ ok: boolean; mode?: DeletionMode; error?: string }> {
  const user = await requireRole(["STUDENT"]);
  let mode: DeletionMode | null = null;
  try {
    mode = await prisma.$transaction(async (tx) => {
      // Lock the (owned, not yet deleted) conversation and its messages; writers of new messages / cases wait for us.
      const locked = await tx.$queryRaw<Array<{ id: string }>>`SELECT id FROM "Conversation" WHERE id = ${id} AND "studentId" = ${user.id} AND "deletedAt" IS NULL FOR UPDATE`;
      if (locked.length === 0) return null;
      await tx.$queryRaw`SELECT id FROM "Message" WHERE "conversationId" = ${id} FOR UPDATE`;

      const convo = await tx.conversation.findUniqueOrThrow({ where: { id }, select: { riskFlagged: true, currentRisk: true } });
      const messages = await tx.message.findMany({ where: { conversationId: id }, select: { id: true, sender: true, riskLevel: true, createdAt: true } });
      const visible = messages.filter((m) => m.sender !== "SYSTEM");
      const studentMsgs = messages.filter((m) => m.sender === "STUDENT");
      const [caseCount, readCount] = await Promise.all([
        tx.case.count({ where: { triggerMessage: { conversationId: id } } }),
        tx.auditLog.count({ where: { action: "CONVERSATION_READ", targetType: "Conversation", targetId: id } }),
      ]);

      const decision = decideDeletion({
        messageCount: visible.length,
        riskFlagged: convo.riskFlagged,
        currentRisk: convo.currentRisk,
        hasElevatedMessage: messages.some((m) => m.riskLevel === "MEDIUM" || m.riskLevel === "HIGH"),
        hasCase: caseCount > 0,
        readByCounselor: readCount > 0,
        hasUnassessedStudentMessage: studentMsgs.some((m) => m.riskLevel === null),
        lastStudentMessageAt: studentMsgs.reduce<Date | null>((a, m) => (a === null || m.createdAt > a ? m.createdAt : a), null),
      });

      if (decision === "soft") {
        await tx.conversation.update({ where: { id }, data: { deletedAt: new Date() } });
        return "soft";
      }

      // Hard delete, step by step instead of relying on cascades.
      const ids = messages.map((m) => m.id);
      // Agent runs carry token/cost numbers used for usage reporting: keep the numbers, drop the message link and its derived output.
      await tx.agentRun.updateMany({ where: { messageId: { in: ids } }, data: { messageId: null, output: Prisma.DbNull } });
      // Mood readings are derived from the message text.
      await tx.moodRecord.deleteMany({ where: { messageId: { in: ids } } });
      await tx.message.deleteMany({ where: { conversationId: id } });
      await tx.conversation.delete({ where: { id } });
      return "hard";
    });
  } catch (e) {
    console.error("[chat] delete conversation failed", e);
    return { ok: false, error: "Could not delete the conversation. Try again." };
  }

  if (mode) {
    await audit({ actorId: user.id, action: "CONVERSATION_DELETED", targetType: "Conversation", targetId: id, studentId: user.id, meta: { mode } }).catch(() => undefined);
    // Rebuild the context card without the deleted conversation's mood readings.
    after(() => refreshMemory(user.id).catch(() => undefined));
  }
  revalidatePath("/chat", "layout");
  return { ok: true, mode: mode ?? undefined };
}
