import { describe, expect, it } from "vitest";
import { decideDeletion, IN_FLIGHT_WINDOW_MS, type DeletionFacts } from "../src";

const now = new Date("2026-11-29T12:00:00Z");
const old = new Date(now.getTime() - 10 * 60_000);
const base: DeletionFacts = {
  messageCount: 4,
  riskFlagged: false,
  currentRisk: "LOW",
  hasElevatedMessage: false,
  hasCase: false,
  readByCounselor: false,
  hasUnassessedStudentMessage: false,
  lastStudentMessageAt: old,
};

describe("decideDeletion", () => {
  it("hard-deletes an empty conversation", () => {
    expect(decideDeletion({ ...base, messageCount: 0, lastStudentMessageAt: null }, now)).toBe("hard");
  });
  it("hard-deletes an ordinary, settled conversation", () => {
    expect(decideDeletion(base, now)).toBe("hard");
  });
  it.each([
    ["flagged", { riskFlagged: true }],
    ["currently MEDIUM", { currentRisk: "MEDIUM" as const }],
    ["currently HIGH", { currentRisk: "HIGH" as const }],
    ["has an elevated message", { hasElevatedMessage: true }],
    ["case-linked", { hasCase: true }],
    ["read by a counselor", { readByCounselor: true }],
  ])("soft-deletes when %s", (_n, patch) => {
    expect(decideDeletion({ ...base, ...patch }, now)).toBe("soft");
  });
  it("soft-deletes while a student message is unassessed", () => {
    expect(decideDeletion({ ...base, hasUnassessedStudentMessage: true }, now)).toBe("soft");
  });
  it("soft-deletes right after a student message, hard once the window has passed", () => {
    expect(decideDeletion({ ...base, lastStudentMessageAt: new Date(now.getTime() - 5_000) }, now)).toBe("soft");
    expect(decideDeletion({ ...base, lastStudentMessageAt: new Date(now.getTime() - IN_FLIGHT_WINDOW_MS - 1) }, now)).toBe("hard");
  });
});
