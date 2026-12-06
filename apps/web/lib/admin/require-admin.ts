import "server-only";
import { authorize } from "@/lib/auth/authorize";
import { requireRole } from "@/lib/auth/session";

export async function requireAdmin(permission: Parameters<typeof authorize>[1]) {
  const user = await requireRole(["ADMIN"]);
  authorize(user, permission);
  return user;
}
