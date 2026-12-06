import { prisma, type Prisma } from "@mindguard/db";
import type { AssessmentState, RunRecord } from "../agents/types";
import { costUsd } from "../llm/config";
import { assessmentGraph } from "./graph";

export interface AssessInput {
  studentId: string;
  conversationId: string;
  messageId: string;
  message: string;
}

export async function saveRuns(messageId: string, runs: RunRecord[]) {
  if (!runs.length) return;
  await prisma.agentRun.createMany({
    data: runs.map((r) => ({
      messageId,
      agent: r.agent,
      pass: r.pass,
      promptVersionId: r.promptVersionId,
      model: r.model,
      output: (r.output ?? undefined) as Prisma.InputJsonValue | undefined,
      status: r.status,
      error: r.error,
      tokensIn: r.tokensIn,
      tokensOut: r.tokensOut,
      latencyMs: r.latencyMs,
      costUsd: costUsd(r.tokensIn, r.tokensOut),
    })),
  });
}

/**
 * Runs the graph for one student message and stores everything it produced (FR06-06):
 * agent runs, the message's risk, the conversation's current risk and the mood record of every message (FR10-01).
 */
export async function assessMessage(input: AssessInput): Promise<AssessmentState> {
  const state = (await assessmentGraph.invoke(input)) as AssessmentState;
  const flagged = state.risk === "MEDIUM" || state.risk === "HIGH";

  await Promise.all([
    saveRuns(input.messageId, state.runs),
    prisma.message.update({ where: { id: input.messageId }, data: { riskLevel: state.risk } }),
    prisma.conversation.update({
      where: { id: input.conversationId },
      data: { currentRisk: state.risk, ...(flagged ? { riskFlagged: true } : {}) },
    }),
    state.mood
      ? prisma.moodRecord.create({
          data: {
            messageId: input.messageId,
            studentId: input.studentId,
            emotions: state.mood.emotions,
            predominantEmotion: state.mood.predominantEmotion,
            sentiment: state.mood.sentiment,
            wellnessScore: state.mood.wellnessScore,
            severity: state.mood.severity,
            symptoms: state.mood.symptoms,
            depressionCategory: state.mood.depressionCategory,
          },
        })
      : null,
  ]);
  return state;
}
