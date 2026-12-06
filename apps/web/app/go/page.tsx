import { redirect } from "next/navigation";
import { BLOCKED_LOGIN_STATUSES, ROLE_HOME } from "@mindguard/shared";
import { getCurrentUser } from "@/lib/auth/session";

/** After login: send each user to the right place for their role and status. */
export default async function Go() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "PENDING_VERIFICATION") redirect("/onboarding");
  if (BLOCKED_LOGIN_STATUSES.includes(user.status)) redirect(`/pending?status=${user.status}`);
  redirect(ROLE_HOME[user.role]);
}
