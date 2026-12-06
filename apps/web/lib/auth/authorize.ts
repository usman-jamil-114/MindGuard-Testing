import "server-only";
import type { Role } from "@mindguard/shared";
import type { CurrentUser } from "./session";

/**
 * Server-side permission check. Every server action and route handler calls this.
 * Row-level rules (own campus, open case or risk flag) are added to each Prisma query by the caller.
 */
export const PERMISSIONS = {
  "case:update": ["COUNSELOR"],
  "oncall:self": ["COUNSELOR"],
  "oncall:assign": ["ADMIN"],
  "counselor:approve": ["ADMIN"],
  "content:manage": ["ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export class ForbiddenError extends Error {
  constructor(permission: Permission) {
    super(`Not allowed: ${permission}`);
    this.name = "ForbiddenError";
  }
}

export function can(user: Pick<CurrentUser, "role" | "status">, permission: Permission): boolean {
  return user.status === "ACTIVE" && (PERMISSIONS[permission] as readonly Role[]).includes(user.role);
}

export function authorize(user: Pick<CurrentUser, "role" | "status">, permission: Permission): void {
  if (!can(user, permission)) throw new ForbiddenError(permission);
}
