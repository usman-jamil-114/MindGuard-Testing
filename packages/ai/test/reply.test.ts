import { describe, expect, it } from "vitest";
import { sanitizeReply } from "../src/agents/reply";

describe("sanitizeReply", () => {
  it("removes phone numbers the model wrote", () => {
    expect(sanitizeReply("Please call 0311-7786264 now.")).toBe("Please call the numbers shown on your screen now.");
    expect(sanitizeReply("Ring +92 349 8789189")).not.toMatch(/\d{4}/);
  });
  it("drops diagnosis sentences and keeps the rest", () => {
    expect(sanitizeReply("I hear you. You have depression. Let's breathe together.")).toBe("I hear you. Let's breathe together.");
  });
  it("leaves normal replies alone", () => {
    expect(sanitizeReply("That sounds hard. I'm here.")).toBe("That sounds hard. I'm here.");
  });
  it("keeps a number that is one of the stored helplines, in any common format", () => {
    expect(sanitizeReply("You can call Dr. Khan on +92 300 0000001.", ["+923000000001"])).toContain("+92 300 0000001");
    expect(sanitizeReply("Call 0300-0000001 today.", ["+923000000001"])).toContain("0300-0000001");
  });
  it("still removes a number that is not in the stored helplines", () => {
    expect(sanitizeReply("Call 0311-7786264 now.", ["+923000000001"])).toBe("Call the numbers shown on your screen now.");
  });
});
