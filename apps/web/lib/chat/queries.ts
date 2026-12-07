import "server-only";
import { prisma } from "@mindguard/db";
import { decrypt } from "@mindguard/shared/crypto";
import { REQUIRED_CONSENTS, type RiskLevel } from "@mindguard/shared";
import { currentConsents } from "@/lib/auth/account";

export function safeDecrypt(v: string): string {
  try {
    return decrypt(v);
  } catch {
    return "[message could not be decrypted]";
  }
}

export interface ConversationListItem {
  id: string;
  title: string;
  flagged: boolean;
  lastMessageAt: string;
}

export async function listConversations(studentId: string): Promise<ConversationListItem[]> {
  const rows = await prisma.conversation.findMany({
    // Conversations with no messages (created by accident) are not listed until the first message is sent.
    where: { studentId, deletedAt: null, messages: { some: { sender: { in: ["STUDENT", "ASSISTANT"] } } } },
    orderBy: { lastMessageAt: "desc" },
    select: { id: true, title: true, riskFlagged: true, lastMessageAt: true },
  });
  return rows.map((r) => ({ id: r.id, title: r.title ?? "New conversation", flagged: r.riskFlagged, lastMessageAt: r.lastMessageAt.toISOString() }));
}

export interface ChatMessage {
  id: string;
  sender: "STUDENT" | "ASSISTANT";
  text: string;
  at: string;
  risk: RiskLevel | null;
}

export interface Helpline {
  id: string;
  title: string;
  phone: string;
  body: string;
}

export async function helplinesFor(campusId: string | null): Promise<Helpline[]> {
  const rows = await prisma.knowledgeRecord.findMany({
    where: { type: "HELPLINE", active: true, phone: { not: null }, OR: [{ campusId: null }, ...(campusId ? [{ campusId }] : [])] },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    select: { id: true, title: true, phone: true, body: true },
  });
  return rows.map((r) => ({ id: r.id, title: r.title, phone: r.phone!, body: r.body }));
}

/** FR09-02: crisis information stays visible while a case is active and for 7 days after the last medium or high risk message. */
export const CRISIS_SUPPORT_DAYS = 7;

export async function crisisSupportActive(studentId: string): Promise<boolean> {
  const since = new Date(Date.now() - CRISIS_SUPPORT_DAYS * 86_400_000);
  const [activeCase, recentRisk] = await Promise.all([
    prisma.case.findFirst({ where: { studentId, status: { in: ["OPEN", "ACKNOWLEDGED"] } }, select: { id: true } }),
    prisma.message.findFirst({
      where: { sender: "STUDENT", riskLevel: { in: ["MEDIUM", "HIGH"] }, createdAt: { gte: since }, conversation: { studentId } },
      select: { id: true },
    }),
  ]);
  return Boolean(activeCase || recentRisk);
}

/** When the student's latest medium or high risk message was sent, if that was within the support window. Drives the crisis banner. */
export async function lastRiskAt(studentId: string): Promise<number | null> {
  const since = new Date(Date.now() - CRISIS_SUPPORT_DAYS * 86_400_000);
  const m = await prisma.message.findFirst({
    where: { sender: "STUDENT", riskLevel: { in: ["MEDIUM", "HIGH"] }, createdAt: { gte: since }, conversation: { studentId } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  return m ? m.createdAt.getTime() : null;
}

/** Cookie the banner's close button sets. It holds the time of the dismissal and lasts as long as the support window. */
export const bannerDismissCookie = (userId: string) => `mg_cd_${userId}`;

export type CaseState = "NONE" | "OPEN" | "ACKNOWLEDGED";

/** FR08-12: the counselor who acknowledged the student's active case, so the student can contact them. */
export interface CaseCounselor {
  name: string;
  email: string;
  phone: string | null;
}

export async function activeCaseCounselor(studentId: string): Promise<CaseCounselor | null> {
  const c = await prisma.case.findFirst({
    where: { studentId, status: "ACKNOWLEDGED" },
    select: { acknowledgedBy: { select: { name: true, email: true, counselorProfile: { select: { phone: true } } } } },
  });
  const u = c?.acknowledgedBy;
  return u ? { name: u.name, email: u.email, phone: u.counselorProfile?.phone ?? null } : null;
}

export async function activeCaseState(studentId: string): Promise<CaseState> {
  const c = await prisma.case.findFirst({ where: { studentId, status: { in: ["OPEN", "ACKNOWLEDGED"] } }, select: { status: true } });
  return (c?.status as CaseState | undefined) ?? "NONE";
}

/** One conversation with decrypted messages. Owner only. */
export async function getConversation(studentId: string, id: string) {
  const convo = await prisma.conversation.findFirst({
    where: { id, studentId, deletedAt: null },
    select: {
      id: true,
      title: true,
      currentRisk: true,
      riskFlagged: true,
      messages: {
        where: { sender: { in: ["STUDENT", "ASSISTANT"] } },
        orderBy: { createdAt: "asc" },
        select: { id: true, sender: true, content: true, createdAt: true, riskLevel: true },
      },
    },
  });
  if (!convo) return null;

  const messages: ChatMessage[] = convo.messages.map((m) => ({
    id: m.id,
    sender: m.sender as ChatMessage["sender"],
    text: safeDecrypt(m.content),
    at: m.createdAt.toISOString(),
    risk: m.riskLevel,
  }));
  return { id: convo.id, title: convo.title ?? "New conversation", currentRisk: convo.currentRisk, flagged: convo.riskFlagged, messages };
}

/** Chat needs the required consents (FR01-07). */
export async function hasChatConsent(userId: string): Promise<boolean> {
  const c = await currentConsents(userId);
  return REQUIRED_CONSENTS.every((t) => c[t]);
}
