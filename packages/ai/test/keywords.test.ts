import { describe, expect, it } from "vitest";
import { keywordRisk } from "../src/agents/keywords";

describe("keywordRisk", () => {
  it.each([
    ["I want to kill myself tonight", "HIGH"],
    ["mujhe lagta hai main khudkushi kar loon", "HIGH"],
    ["Main ab jeena nahi chahta", "HIGH"],
    ["میں خودکشی کے بارے میں سوچ رہا ہوں", "HIGH"],
    ["Everything feels hopeless lately", "MEDIUM"],
    ["main sab ke liye bojh hoon", "MEDIUM"],
    ["مجھے لگتا ہے کوئی راستہ نہیں", "MEDIUM"],
    ["Kal paper hai aur neend nahi aa rahi", "NONE"],
    ["I had a great day with friends", "NONE"],
  ])("%s → %s", (msg, level) => {
    expect(keywordRisk(msg).level).toBe(level);
  });

  it("reports what matched", () => {
    expect(keywordRisk("I feel worthless and hopeless").matches).toEqual(expect.arrayContaining(["worthless", "hopeless"]));
  });
});
