import { ChatThread } from "@/components/chat/chat-thread";
import { activeCaseState, crisisSupportActive, hasChatConsent, helplinesFor } from "@/lib/chat/queries";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Chat" };
export const dynamic = "force-dynamic";

/** A blank conversation. Nothing is stored until the first message is sent; then the thread moves to /chat/<id>. */
export default async function NewConversationPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireRole(["STUDENT"]);
  const { q } = await searchParams;
  const [caseState, consentOk, flagged] = await Promise.all([activeCaseState(user.id), hasChatConsent(user.id), crisisSupportActive(user.id)]);
  const helplines = flagged ? await helplinesFor(user.campusId) : [];

  return (
    <ChatThread
      key="new"
      conversationId="new"
      title="New conversation"
      initialMessages={[]}
      initialFlagged={flagged}
      initialCaseState={caseState}
      initialHelplines={helplines}
      consentOk={consentOk}
      initialQuery={q}
    />
  );
}
