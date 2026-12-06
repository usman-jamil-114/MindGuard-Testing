import { riskRank, type RiskLevel } from "./risk";

/** Facts about one conversation, read inside the delete transaction (after it is locked). */
export interface DeletionFacts {
  /** Messages the student can see: STUDENT and ASSISTANT. */
  messageCount: number;
  riskFlagged: boolean;
  currentRisk: RiskLevel;
  /** Any message assessed MEDIUM or HIGH. */
  hasElevatedMessage: boolean;
  /** A counselor case was opened from a message in this conversation. */
  hasCase: boolean;
  /** A counselor has read it (CONVERSATION_READ in the audit log). */
  readByCounselor: boolean;
  /** A student message has no risk assessment yet: the pipeline may still be running. */
  hasUnassessedStudentMessage: boolean;
  lastStudentMessageAt: Date | null;
}

/** A student message younger than this may still have a stream, escalation or memory job in flight. */
export const IN_FLIGHT_WINDOW_MS = 120_000;

export type DeletionMode = "hard" | "soft";

/**
 * How a student-initiated delete is carried out.
 *  - soft: keeps everything for authorized counselors (flagged, case-linked, read by a counselor, or possibly still being processed)
 *  - hard: erases messages and message-derived data (empty or ordinary conversations)
 */
export function decideDeletion(f: DeletionFacts, now: Date = new Date()): DeletionMode {
  const retain =
    f.riskFlagged || riskRank(f.currentRisk) >= riskRank("MEDIUM") || f.hasElevatedMessage || f.hasCase || f.readByCounselor;
  if (retain) return "soft";

  const inFlight =
    f.hasUnassessedStudentMessage || (f.lastStudentMessageAt !== null && now.getTime() - f.lastStudentMessageAt.getTime() < IN_FLIGHT_WINDOW_MS);
  if (inFlight) return "soft";

  return "hard";
}
