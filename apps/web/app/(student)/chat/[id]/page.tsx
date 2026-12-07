import { notFound } from "next/navigation";
import { ChatThread } from "@/components/chat/chat-thread";
import { activeCaseCounselor, activeCaseState, bannerDismissCookie, lastRiskAt, getConversation, hasChatConsent, helplinesFor } from "@/lib/chat/queries";
import { cookies } from "next/headers";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Chat" };
export const dynamic = "force-dynamic";

/** A conversation (FR06-01, FR06-03). Only its owner can open it. */
export default async function ConversationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string }> }) {
  const user = await requireRole(["STUDENT"]);
  const [{ id }, { q }] = await Promise.all([params, searchParams]);
  const convo = await getConversation(user.id, id);
  if (!convo) notFound();
  const [caseState, counselor, consentOk, riskAt, jar] = await Promise.all([activeCaseState(user.id), activeCaseCounselor(user.id), hasChatConsent(user.id), lastRiskAt(user.id), cookies()]);
  const helplines = riskAt || caseState !== "NONE" ? await helplinesFor(user.campusId) : [];
  const dismissedAt = Number(jar.get(bannerDismissCookie(user.id))?.value) || null;

  return (
    <ChatThread
      key={convo.id}
      conversationId={convo.id}
      title={convo.title}
      initialMessages={convo.messages}
      userId={user.id}
      initialLastRiskAt={riskAt}
      initialDismissedAt={dismissedAt}
      initialFlagged={convo.flagged}
      initialCaseState={caseState}
      initialCounselor={counselor}
      initialHelplines={helplines}
      consentOk={consentOk}
      initialQuery={q}
    />
  );
}
