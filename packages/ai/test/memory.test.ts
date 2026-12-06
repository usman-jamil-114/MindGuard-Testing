import { describe, expect, it } from "vitest";
import { moodTrend, pktDay } from "../src/agents/memory";

const day = (n: number, score: number) => ({ wellnessScore: score, createdAt: new Date(Date.UTC(2026, 10, n, 8)) });

describe("moodTrend", () => {
  it("calls a steady drop declining and counts the days", () => {
    const r = moodTrend([day(1, 7), day(2, 6), day(3, 5), day(4, 4)]);
    expect(r.trend).toBe("DECLINING");
    expect(r.decliningDays).toBe(3);
  });
  it("calls a rise improving", () => {
    expect(moodTrend([day(1, 3), day(2, 4), day(3, 6), day(4, 7)]).trend).toBe("IMPROVING");
  });
  it("needs three days before calling a trend", () => {
    expect(moodTrend([day(1, 8), day(2, 2)]).trend).toBe("STABLE");
  });
  it("averages several readings on one day", () => {
    const r = moodTrend([day(1, 4), day(1, 6), day(2, 5)]);
    expect(r.daily[0]).toEqual({ day: "2026-11-01", avg: 5 });
  });
  it("uses the Pakistan calendar day", () => {
    expect(pktDay(new Date(Date.UTC(2026, 10, 1, 20)))).toBe("2026-11-02");
  });
});
