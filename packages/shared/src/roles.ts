/** Mirrors the Prisma enums so client code can import them without the database package. */
export const ROLES = ["STUDENT", "COUNSELOR", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const USER_STATUSES = [
  "PENDING_VERIFICATION",
  "PENDING_APPROVAL",
  "ACTIVE",
  "REJECTED",
  "DEACTIVATED",
  "ERASED",
] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** Statuses that may never hold a session (FR02-04). */
export const BLOCKED_LOGIN_STATUSES: readonly UserStatus[] = [
  "PENDING_APPROVAL",
  "REJECTED",
  "DEACTIVATED",
  "ERASED",
];

/** Home page for each role after login. */
export const ROLE_HOME: Record<Role, string> = {
  STUDENT: "/chat",
  COUNSELOR: "/counselor",
  ADMIN: "/admin",
};

export const LANGUAGES = ["EN", "ROMAN_UR"] as const;
export type Language = (typeof LANGUAGES)[number];

/** UI locale code used by next-intl for each stored language. */
export const LANGUAGE_LOCALE: Record<Language, string> = {
  EN: "en",
  ROMAN_UR: "ur-Latn",
};
