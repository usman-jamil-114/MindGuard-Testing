import { after } from "next/server";
import { assessMessage, refreshMemory, safeReply, sanitizeReply, saveRuns, streamReply, type AssessmentState } from "@mindguard/ai";
import { prisma } from "@mindguard/db";
import { encrypt } from "@mindguard/shared/crypto";
import { showsCrisisBanner } from "@mindguard/shared";
import { auth } from "@/lib/auth/server";
import { activeCaseState, crisisSupportActive, hasChatConsent, helplinesFor } from "@/lib/chat/queries";
import { escalate } from "@/lib/crisis/escalation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_LEN = 2000;
const RATE = { count: 30, minutes: 10 };

function json(status: number, body: unknown) {
  return Response.json(body, { status });
}

/**
 * POST /api/chat/:id/messages  { text }
 * Streams newline-delimited JSON events:
 *   {t:"meta", risk, flagged, caseState, helplines}                 after the assessment
 *   {t:"delta", v}                                                  reply text as it is written
 *   {t:"replace", v}                                                if the reply guard changed the text
 *   {t:"done", messageId, studentMessageId, conversationId}         reply saved (conversationId: set when id is "new", the row is created with the first message)
 *   {t:"helplines", helplines}                                      the reply failed on a low-risk message: show the support numbers anyway
 *   {t:"error", message, helplines}
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: routeId } = await params;
  const isNew = routeId === "new"; // a conversation is only stored once its first message is sent
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) return json(401, { error: "Log in again." });
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, role: true, status: true, campusId: true } });
  if (!user || user.role !== "STUDENT" || user.status !== "ACTIVE") return json(403, { error: "Not allowed." });

  const existing = isNew ? null : await prisma.conversation.findFirst({ where: { id: routeId, studentId: user.id, deletedAt: null }, select: { id: true, title: true } });
  if (!isNew && !existing) return json(404, { error: "Conversation not found." });
  if (!(await hasChatConsent(user.id))) return json(403, { error: "consent", message: "Chat is not available until the required consents are given." });

  const body = (await req.json().catch(() => null)) as { text?: string } | null;
  const text = String(body?.text ?? "").trim();
  if (!text) return json(400, { error: "Write a message first." });
  if (text.length > MAX_LEN) return json(400, { error: `Messages can be up to ${MAX_LEN} characters.` });

  const since = new Date(Date.now() - RATE.minutes * 60_000);
  const recent = await prisma.message.count({ where: { sender: "STUDENT", createdAt: { gte: since }, conversation: { studentId: user.id } } });
  if (recent >= RATE.count) {
    // NFR04-07: show the campus helplines when the limit is reached
    return json(429, { error: "You're sending messages very quickly. Take a breath and try again in a few minutes.", helplines: await helplinesFor(user.campusId) });
  }

  const convo = existing ?? (await prisma.conversation.create({ data: { studentId: user.id, type: "CHAT" }, select: { id: true, title: true } }));
  const id = convo.id;
  const studentMsg = await prisma.message.create({ data: { conversationId: id, sender: "STUDENT", content: encrypt(text) }, select: { id: true } });
  await prisma.conversation.update({
    where: { id },
    data: { lastMessageAt: new Date(), ...(convo.title ? {} : { title: text.length > 60 ? `${text.slice(0, 57)}…` : text }) },
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: Record<string, unknown>) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      let state: AssessmentState | null = null;
      try {
        // 1. Assess: crisis agent and mood agent (LangGraph)
        try {
          state = await assessMessage({ studentId: user.id, conversationId: id, messageId: studentMsg.id, message: text });
        } catch (e) {
          // FR07-07 / FR06-07: if the check itself fails, treat as at least MEDIUM and keep helplines visible
          console.error("[chat] assessment failed", e);
          await prisma.message.update({ where: { id: studentMsg.id }, data: { riskLevel: "MEDIUM" } });
          await prisma.conversation.update({ where: { id }, data: { currentRisk: "MEDIUM", riskFlagged: true } });
        }
        const risk = state?.risk ?? "MEDIUM";

        // 2. Escalate HIGH risk (FR08)
        if (state && risk === "HIGH") {
          const { deliver } = await escalate(state);
          after(deliver);
        }

        const caseState = await activeCaseState(user.id);
        const bannerOn = showsCrisisBanner(risk) || caseState !== "NONE" || (await crisisSupportActive(user.id));
        send({
          t: "meta",
          conversationId: id,
          risk,
          flagged: bannerOn,
          caseState,
          helplines: bannerOn ? await helplinesFor(user.campusId) : [],
        });

        // 3. Reply, streamed (FR12)
        let raw = "";
        let usage: Parameters<Parameters<typeof streamReply>[1]>[1] | null = null;
        if (state) {
          try {
            for await (const piece of streamReply(state, (full, u) => ((raw = full), (usage = u)))) send({ t: "delta", v: piece });
          } catch (e) {
            console.error("[chat] reply failed", e);
            raw = "";
          }
        }
        const fallback = !raw;
        const finalText = fallback ? safeReply(state?.context.language ?? "EN", risk === "HIGH") : sanitizeReply(raw, state?.context.helplines.map((h) => h.phone) ?? []);
        if (fallback || finalText !== raw) send({ t: "replace", v: finalText });
        // FR06-07: when the reply could not be written, the support numbers are shown even for a low-risk message
        if (fallback && !bannerOn) send({ t: "helplines", helplines: await helplinesFor(user.campusId) });

        const reply = await prisma.message.create({ data: { conversationId: id, sender: "ASSISTANT", content: encrypt(finalText), riskLevel: risk }, select: { id: true } });
        await prisma.conversation.update({ where: { id }, data: { lastMessageAt: new Date() } });
        const u = usage as { model: string; tokensIn: number; tokensOut: number; latencyMs: number; promptVersionId: string | null } | null;
        await saveRuns(reply.id, [
          {
            agent: "CONVERSATION",
            pass: 1,
            promptVersionId: u?.promptVersionId ?? null,
            model: u?.model ?? null,
            output: { length: finalText.length, sanitized: finalText !== raw, fallback },
            status: fallback ? "FAILED" : "SUCCESS",
            tokensIn: u?.tokensIn ?? 0,
            tokensOut: u?.tokensOut ?? 0,
            latencyMs: u?.latencyMs ?? 0,
          },
        ]);
        send({ t: "done", messageId: reply.id, studentMessageId: studentMsg.id, conversationId: id });
        after(() => refreshMemory(user.id).catch(() => undefined));
      } catch (e) {
        console.error("[chat] stream failed", e);
        const helplines = await helplinesFor(user.campusId).catch(() => []);
        send({ t: "error", message: "Something went wrong. Your message was saved. If you feel unsafe, open Get help now.", helplines });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
