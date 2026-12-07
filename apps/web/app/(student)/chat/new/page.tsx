import { ChatThread } from "@/components/chat/chat-thread";
import { activeCaseCounselor, activeCaseState, bannerDismissCookie, lastRiskAt, hasChatConsent, helplinesFor } from "@/lib/chat/queries";
import { cookies } from "next/headers";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Chat" };
export const dynamic = "force-dynamic";

/** A blank conversation. Nothing is stored until the first message is sent; then the thread moves to /chat/<id>. */
export default async function NewConversationPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireRole(["STUDENT"]);
  const { q } = await searchParams;
  const [caseState, counselor, consentOk, riskAt, jar] = await Promise.all([activeCaseState(user.id), activeCaseCounselor(user.id), hasChatConsent(user.id), lastRiskAt(user.id), cookies()]);
  const helplines = riskAt || caseState !== "NONE" ? await helplinesFor(user.campusId) : [];
  const dismissedAt = Number(jar.get(bannerDismissCookie(user.id))?.value) || null;

  return (
    <ChatThread
      key="new"
      conversationId="new"
      title="New conversation"
      initialMessages={[]}
      userId={user.id}
      initialLastRiskAt={riskAt}
      initialDismissedAt={dismissedAt}
      initialFlagged={false}
      initialCaseState={caseState}
      initialCounselor={counselor}
      initialHelplines={helplines}
      consentOk={consentOk}
      initialQuery={q}
    />
  );
}
