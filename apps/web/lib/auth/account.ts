import "server-only";
import { prisma } from "@mindguard/db";
import { REQUIRED_CONSENTS, type ConsentType } from "@mindguard/shared";
import { sendEmail } from "@/lib/shared/mailer";

/** Latest consent value per type (the Consent table is append-only). */
export async function currentConsents(userId: string): Promise<Partial<Record<ConsentType, boolean>>> {
  const rows = await prisma.consent.findMany({
    where: { userId },
    orderBy: { changedAt: "desc" },
    select: { type: true, granted: true },
  });
  const out: Partial<Record<ConsentType, boolean>> = {};
  for (const r of rows) if (!(r.type in out)) out[r.type] = r.granted;
  return out;
}

/**
 * Moves a verified account out of PENDING_VERIFICATION once everything the role needs exists:
 * students need a profile and the three required consents (FR01-07); counselors go to
 * PENDING_APPROVAL and admins are told (FR01-11, FR19-01).
 */
export async function activateIfReady(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { studentProfile: true } });
  if (!user || !user.emailVerified || user.status !== "PENDING_VERIFICATION") return;

  if (user.role === "STUDENT") {
    if (!user.studentProfile) return;
    const consents = await currentConsents(userId);
    if (!REQUIRED_CONSENTS.every((c) => consents[c])) return;
    await prisma.user.update({ where: { id: userId }, data: { status: "ACTIVE" } });
    return;
  }

  if (user.role === "COUNSELOR") {
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { status: "PENDING_APPROVAL" } }),
      prisma.counselorProfile.upsert({ where: { userId }, update: {}, create: { userId } }),
    ]);
    await notifyAdminsOfCounselor(user.name, user.email);
  }
}

async function notifyAdminsOfCounselor(name: string, email: string) {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true, email: true } });
  if (admins.length === 0) return;
  await prisma.notification.createMany({
    data: admins.map((a) => ({
      userId: a.id,
      type: "COUNSELOR_PENDING",
      title: "New counselor waiting for approval",
      body: `${name} (${email}) registered as a counselor.`,
      link: "/admin/approvals",
    })),
  });
  await Promise.allSettled(
    admins.map((a) =>
      sendEmail({
        to: a.email,
        subject: "MindGuard: a counselor is waiting for approval",
        text: `${name} (${email}) registered as a counselor. Review it at ${process.env.APP_URL ?? ""}/admin/approvals`,
      }),
    ),
  );
}
