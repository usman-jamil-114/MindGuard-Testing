import { describe, expect, it } from "vitest";
import { DOMAIN_ERROR_CODE, googleErrorKey, withoutOAuthTokens } from "../src";

describe("googleErrorKey", () => {
  it("maps known codes to a message", () => {
    expect(googleErrorKey(DOMAIN_ERROR_CODE)).toBe("googleDomain");
    expect(googleErrorKey("access_denied")).toBe("googleCancelled");
    expect(googleErrorKey("account_not_linked")).toBe("googleNotLinked");
    expect(googleErrorKey("state_mismatch")).toBe("googleExpired");
    expect(googleErrorKey("please_restart_the_process")).toBe("googleExpired");
    expect(googleErrorKey("invalid_code")).toBe("googleExpired");
  });
  it("falls back to a generic failure", () => {
    expect(googleErrorKey("unable_to_create_user")).toBe("googleFailed");
    expect(googleErrorKey("something_new")).toBe("googleFailed");
  });
});

describe("withoutOAuthTokens", () => {
  it("clears tokens and keeps the rest", () => {
    const out = withoutOAuthTokens({ providerId: "google", accountId: "1", accessToken: "a", refreshToken: "r", idToken: "i", scope: "email" });
    expect(out).toMatchObject({ providerId: "google", accountId: "1", scope: "email", accessToken: null, refreshToken: null, idToken: null });
  });
  it("does not add token fields that were not there", () => {
    expect(withoutOAuthTokens({ providerId: "google" })).toEqual({ providerId: "google" });
  });
});
