import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@mindguard/db";
import { BLOCKED_LOGIN_STATUSES, ROLE_HOME, type Role } from "@mindguard/shared";
import { auth } from "./server";

/** The signed-in user, read fresh from the database (role and status are never trusted from the cookie). */
export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, status: true, campusId: true, emailVerified: true },
  });
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/**
 * Guards a page or layout. Sends the visitor to login, onboarding, the pending page,
 * or their own role's home when they do not belong here.
 */
export async function requireRole(roles: readonly Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "PENDING_VERIFICATION") redirect("/onboarding");
  if (BLOCKED_LOGIN_STATUSES.includes(user.status)) redirect(`/pending?status=${user.status}`);
  if (!roles.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}
