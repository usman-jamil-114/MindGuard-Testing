import { notFound } from "next/navigation";
import { ChatThread } from "@/components/chat/chat-thread";
import { activeCaseState, crisisSupportActive, getConversation, hasChatConsent, helplinesFor } from "@/lib/chat/queries";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Chat" };
export const dynamic = "force-dynamic";

/** A conversation (FR06-01, FR06-03). Only its owner can open it. */
export default async function ConversationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string }> }) {
  const user = await requireRole(["STUDENT"]);
  const [{ id }, { q }] = await Promise.all([params, searchParams]);
  const convo = await getConversation(user.id, id);
  if (!convo) notFound();
  const [caseState, consentOk, flagged] = await Promise.all([activeCaseState(user.id), hasChatConsent(user.id), crisisSupportActive(user.id)]);
  const helplines = flagged ? await helplinesFor(user.campusId) : [];

  return (
    <ChatThread
      key={convo.id}
      conversationId={convo.id}
      title={convo.title}
      initialMessages={convo.messages}
      initialFlagged={flagged}
      initialCaseState={caseState}
      initialHelplines={helplines}
      consentOk={consentOk}
      initialQuery={q}
    />
  );
}
