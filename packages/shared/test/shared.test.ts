import { describe, expect, it } from "vitest";
import { parseStudentEmail, emailDomain, maxRisk, raiseOnly, hasRequiredConsents } from "../src";
import { encrypt, decrypt } from "../src/crypto";

describe("parseStudentEmail", () => {
  it("parses the COMSATS pattern", () => {
    expect(parseStudentEmail("FA23-BSE-044@cuilahore.edu.pk")).toEqual({
      term: "FA", year: 2023, program: "BSE", rollNo: "044", domain: "cuilahore.edu.pk", registration: "FA23-BSE-044",
    });
  });
  it("returns null for staff-style emails", () => {
    expect(parseStudentEmail("ali.raza@cuilahore.edu.pk")).toBeNull();
  });
  it("reads the domain", () => {
    expect(emailDomain(" Someone@CUILahore.edu.pk ")).toBe("cuilahore.edu.pk");
  });
});

describe("risk", () => {
  it("takes the highest level", () => expect(maxRisk(["LOW", "HIGH", "NONE"])).toBe("HIGH"));
  it("treats no results as medium", () => expect(maxRisk([])).toBe("MEDIUM"));
  it("keywords only raise", () => {
    expect(raiseOnly("HIGH", "MEDIUM")).toBe("HIGH");
    expect(raiseOnly("LOW", "MEDIUM")).toBe("MEDIUM");
  });
});

describe("consents", () => {
  it("requires all three required consents", () => {
    expect(hasRequiredConsents({ TERMS: true, DATA_PROCESSING: true })).toBe(false);
    expect(hasRequiredConsents({ TERMS: true, DATA_PROCESSING: true, CRISIS_ESCALATION: true })).toBe(true);
  });
});

describe("crypto", () => {
  it("round-trips", () => {
    process.env.FIELD_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
    const c = encrypt("main theek nahi hoon");
    expect(c).not.toContain("theek");
    expect(decrypt(c)).toBe("main theek nahi hoon");
  });
});

import { activeMailProvider } from "../src/mail";

describe("mail provider", () => {
  it("prefers Brevo, then Resend, then SMTP, then console", () => {
    expect(activeMailProvider({ BREVO_API_KEY: "x", BREVO_FROM_EMAIL: "a@b.c", RESEND_API_KEY: "y", RESEND_FROM_EMAIL: "d@e.f" })).toBe("brevo");
    expect(activeMailProvider({ RESEND_API_KEY: "y", RESEND_FROM_EMAIL: "d@e.f" })).toBe("resend");
    expect(activeMailProvider({ SMTP_HOST: "smtp" })).toBe("smtp");
    expect(activeMailProvider({})).toBe("console");
  });
});
