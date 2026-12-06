import "server-only";
import { prisma, type AuditAction, type Prisma } from "@mindguard/db";

/** Append-only audit record (FR21-01). Never update or delete AuditLog rows. */
export async function audit(entry: {
  actorId: string | null;
  action: AuditAction;
  targetType: string;
  targetId: string;
  studentId?: string | null;
  meta?: Prisma.InputJsonValue;
}) {
  await prisma.auditLog.create({ data: { ...entry, studentId: entry.studentId ?? null } });
}
