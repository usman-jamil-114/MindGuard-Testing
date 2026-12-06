import "server-only";
import { prisma, Prisma } from "@mindguard/db";
import type { AssessmentState } from "@mindguard/ai";
import { sendEmail } from "@/lib/shared/mailer";

const APP_URL = () => process.env.APP_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export interface EscalationResult {
  caseId: string;
  created: boolean;
  counselorsAlerted: number;
}

async function notifyAdmins(title: string, body: string, link: string) {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN", status: "ACTIVE" }, select: { id: true, email: true } });
  if (!admins.length) return;
  await prisma.notification.createMany({ data: admins.map((a) => ({ userId: a.id, type: "ADMIN_WARNING", title, body, link })) });
  await Promise.allSettled(admins.map((a) => sendEmail({ to: a.email, subject: `MindGuard: ${title}`, text: `${body}\n\n${APP_URL()}${link}` })));
}

/**
 * FR08: turns a HIGH-risk message into a case and alerts every on-call counselor of the student's campus.
 * One active case per student (FR08-03) is enforced by a partial unique index; a second high-risk message
 * reuses the open case and alerts the on-call counselors again (FR08-13). Emails are returned as a promise so
 * the caller can run them after the response.
 */
export async function escalate(state: AssessmentState): Promise<{ result: EscalationResult; deliver: () => Promise<void> }> {
  const passes = state.passes.map((p) => ({ pass: p.pass, ok: p.ok, level: p.output?.riskLevel ?? "MEDIUM", reason: p.output?.reason ?? p.error ?? "" }));
  const warningSigns = [
    ...new Set([...state.passes.flatMap((p) => [...(p.output?.directSigns ?? []), ...(p.output?.indirectSigns ?? [])]), ...state.keyword.matches]),
  ].slice(0, 12);
  return openCase({
    studentId: state.studentId,
    triggerMessageId: state.messageId,
    warningSigns,
    summary: { contextCard: state.context.contextCard, passes, keywordMatches: state.keyword.matches },
  });
}

/**
 * Opens (or reuses) the student's active case and alerts on-call counselors. Used by the chat pipeline.
 */
export async function openCase(input: {
  studentId: string;
  triggerMessageId: string | null;
  warningSigns: string[];
  summary: Record<string, unknown>;
}): Promise<{ result: EscalationResult; deliver: () => Promise<void> }> {
  const { warningSigns } = input;
  const student = await prisma.user.findUniqueOrThrow({
    where: { id: input.studentId },
    select: { id: true, name: true, campusId: true, campus: { select: { name: true } }, studentProfile: { select: { term: true, year: true, program: true, rollNo: true } } },
  });
  const campusId = student.campusId!;
  const reg = student.studentProfile?.term && student.studentProfile.year
    ? `${student.studentProfile.term}${String(student.studentProfile.year).slice(2)}-${student.studentProfile.program}-${student.studentProfile.rollNo}`
    : "registration not set";

  if (!("contextCard" in input.summary)) {
    const card = await prisma.contextCard.findFirst({ where: { studentId: input.studentId }, orderBy: { version: "desc" }, select: { content: true } });
    input.summary.contextCard = card?.content ?? null;
  }

  const existing = await prisma.case.findFirst({ where: { studentId: student.id, status: { in: ["OPEN", "ACKNOWLEDGED"] } }, select: { id: true } });
  if (existing) {
    return alertOnCall(existing.id, false);
  }

  let caseId: string;
  try {
    const created = await prisma.case.create({
      data: {
        studentId: student.id,
        campusId,
        riskLevel: "HIGH",
        warningSigns,
        triggerMessageId: input.triggerMessageId,
        summary: { riskLevel: "HIGH", warningSigns, ...input.summary } as Prisma.InputJsonValue,
      },
      select: { id: true },
    });
    caseId = created.id;
  } catch (e) {
    // Another request opened the case a moment earlier (partial unique index)
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const again = await prisma.case.findFirstOrThrow({ where: { studentId: student.id, status: { in: ["OPEN", "ACKNOWLEDGED"] } }, select: { id: true } });
      return alertOnCall(again.id, false);
    }
    throw e;
  }

  return alertOnCall(caseId, true);

  /** Alerts every on-call counselor of the campus: in app now, by email afterwards (FR08-06, FR08-07, FR08-13). */
  async function alertOnCall(id: string, created: boolean): Promise<{ result: EscalationResult; deliver: () => Promise<void> }> {
    const counselors = await prisma.user.findMany({
      where: { role: "COUNSELOR", status: "ACTIVE", campusId, counselorProfile: { isOnCall: true } },
      select: { id: true, email: true, name: true },
    });
    const link = `/counselor/cases/${id}`;
    const campusName = student.campus?.name ?? "your campus";
    const title = created ? "High-risk case" : "New high-risk message in an active case";

    if (counselors.length === 0) {
      return {
        result: { caseId: id, created, counselorsAlerted: 0 },
        deliver: () =>
          notifyAdmins(
            "No counselor on call for a high-risk case",
            `A high-risk ${created ? "case opened" : "message arrived in an active case"} at ${campusName}, but no counselor is on call there.`,
            "/admin/on-call",
          ),
      };
    }

    // In-app alert: delivered as soon as the row exists
    const now = new Date();
    const alertRows = await prisma.$transaction([
      prisma.notification.createMany({
        data: counselors.map((c) => ({ userId: c.id, type: "CASE_ALERT", title, body: `${student.name} (${reg}) needs attention.`, link })),
      }),
      prisma.alert.createManyAndReturn({
        data: counselors.flatMap((c) => [
          { caseId: id, counselorId: c.id, channel: "IN_APP" as const, status: "DELIVERED" as const, attempts: 1, sentAt: now, deliveredAt: now },
          { caseId: id, counselorId: c.id, channel: "EMAIL" as const, status: "QUEUED" as const },
        ]),
        select: { id: true, channel: true },
      }),
    ]);
    const emailIds = alertRows[1].filter((a) => a.channel === "EMAIL").map((a) => a.id);

    const deliver = async () => {
      // Only the alerts created by this message, so an older failed alert is not sent twice
      const emailAlerts = await prisma.alert.findMany({ where: { id: { in: emailIds }, status: "QUEUED" }, include: { counselor: { select: { email: true, name: true } } } });
      for (const a of emailAlerts) {
        let lastError = "";
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            await sendEmail({
              to: a.counselor.email,
              subject: created ? "MindGuard: high-risk case on your campus" : "MindGuard: another high-risk message in an active case",
              text: `Hi ${a.counselor.name},

${student.name} (${reg}) at ${campusName} ${created ? "may be at high risk" : "sent another high-risk message while their case is active"}.
Warning signs: ${warningSigns.join(", ") || "see case"}.

Open the case: ${APP_URL()}${link}

You are receiving this because you are on call.`,
            });
            await prisma.alert.update({ where: { id: a.id }, data: { status: "SENT", attempts: attempt, sentAt: new Date(), lastError: null } });
            lastError = "";
            break;
          } catch (e) {
            lastError = (e as Error).message;
            await prisma.alert.update({ where: { id: a.id }, data: { attempts: attempt, lastError } });
            await new Promise((r) => setTimeout(r, 500 * attempt));
          }
        }
        if (lastError) {
          await prisma.alert.update({ where: { id: a.id }, data: { status: "FAILED" } });
          await notifyAdmins("An alert failed to send", `The email alert to ${a.counselor.name} for a high-risk case failed: ${lastError}`, "/admin");
        }
      }
    };

    return { result: { caseId: id, created, counselorsAlerted: counselors.length }, deliver };
  }
}
