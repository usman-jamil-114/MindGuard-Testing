/** Error code our sign-up hook puts on a refused (non-university) Google or password sign-up. */
export const DOMAIN_ERROR_CODE = "NOT_UNIVERSITY_EMAIL";

/**
 * Better Auth sends a failed Google sign-in back to /login?error=<code>.
 * Maps that code to a message key in the "auth" translations.
 */
export function googleErrorKey(code: string): string {
  const c = code.toLowerCase();
  if (code === DOMAIN_ERROR_CODE) return "googleDomain";
  if (c === "access_denied") return "googleCancelled";
  if (c === "account_not_linked") return "googleNotLinked";
  if (c.includes("state") || c.includes("restart") || c === "invalid_code" || c === "no_code") return "googleExpired";
  return "googleFailed";
}

/**
 * Sign-in only needs to know who the person is, so Google access, refresh and id tokens are
 * never stored (they would be a second copy of a credential in the database).
 */
export function withoutOAuthTokens<T extends Record<string, unknown>>(account: T): T {
  const out: Record<string, unknown> = { ...account };
  for (const key of ["accessToken", "refreshToken", "idToken"]) if (key in out) out[key] = null;
  return out as T;
}
