/**
 * MindGuard message graph, built with LangGraph.js:
 *
 *   START → loadContext ─┬─ crisis agent (3 assessments + keywords) ─┬─ END
 *                        └─ mood agent ──────────────────────────────┘
 *
 * The crisis check and the mood analysis run at the same time (Chapter 3, steps 3a and 3b), and the mood of
 * every message is analysed, whatever its risk level (FR10-01).
 *
 * The caller escalates when the risk is HIGH, then the reply agent streams the answer from this state.
 */
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import type { RiskLevel } from "@mindguard/shared";
import { crisisAgent } from "../agents/crisis";
import type { KeywordResult } from "../agents/keywords";
import { moodAgent } from "../agents/mood";
import type { AssessmentState, CrisisPass, RunRecord } from "../agents/types";
import type { MoodOutput } from "../llm/schemas";
import { loadContext, type StudentContext } from "./context";

const State = Annotation.Root({
  studentId: Annotation<string>(),
  conversationId: Annotation<string>(),
  messageId: Annotation<string>(),
  message: Annotation<string>(),
  context: Annotation<StudentContext>(),
  passes: Annotation<CrisisPass[]>(),
  keyword: Annotation<KeywordResult>(),
  risk: Annotation<RiskLevel>(),
  mood: Annotation<MoodOutput | null>(),
  runs: Annotation<RunRecord[]>({ reducer: (a, b) => a.concat(b), default: () => [] }),
});

async function loadContextNode(s: AssessmentState) {
  return { context: await loadContext(s.studentId, s.conversationId, s.messageId) };
}

export const assessmentGraph = new StateGraph(State)
  .addNode("loadContext", loadContextNode)
  .addNode("assessCrisis", crisisAgent)
  .addNode("analyseMood", moodAgent)
  .addEdge(START, "loadContext")
  .addEdge("loadContext", "assessCrisis")
  .addEdge("loadContext", "analyseMood")
  .addEdge("assessCrisis", END)
  .addEdge("analyseMood", END)
  .compile();
