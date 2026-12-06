import type { AgentName, AgentRunStatus } from "@mindguard/db";
import type { RiskLevel } from "@mindguard/shared";
import { isMock, type Usage } from "../llm/client";
import type { CrisisOutput, MoodOutput } from "../llm/schemas";
import type { StudentContext } from "../pipeline/context";
import type { KeywordResult } from "./keywords";

/** One agent call, saved to the AgentRun table (FR06-06). */
export interface RunRecord {
  agent: AgentName;
  pass: number;
  promptVersionId: string | null;
  model: string | null;
  output: unknown;
  status: AgentRunStatus;
  error?: string;
  tokensIn: number;
  tokensOut: number;
  latencyMs: number;
}

export interface CrisisPass {
  pass: number;
  ok: boolean;
  output?: CrisisOutput;
  error?: string;
}

/** What the pipeline knows about one student message. */
export interface AssessmentState {
  studentId: string;
  conversationId: string;
  messageId: string;
  message: string;
  context: StudentContext;
  passes: CrisisPass[];
  keyword: KeywordResult;
  risk: RiskLevel;
  mood: MoodOutput | null;
  runs: RunRecord[];
}

export function runRecord(
  agent: AgentName,
  pass: number,
  promptVersionId: string | null,
  usage: Partial<Usage>,
  output: unknown,
  status: AgentRunStatus,
  error?: string,
): RunRecord {
  return {
    agent,
    pass,
    promptVersionId,
    model: usage.model ?? (isMock() ? "mock" : null),
    output,
    status,
    error,
    tokensIn: usage.tokensIn ?? 0,
    tokensOut: usage.tokensOut ?? 0,
    latencyMs: usage.latencyMs ?? 0,
  };
}
