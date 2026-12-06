import { PasswordSection } from "@/components/account/password-section";
import { PageHeader } from "@/components/ui/page-header";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Account" };
export const dynamic = "force-dynamic";

/** FR03-02 for admins. */
export default async function AdminAccountPage() {
  const user = await requireRole(["ADMIN"]);
  return (
    <div className="max-w-2xl">
      <PageHeader title="Account" description={user.email} />
      <PasswordSection userId={user.id} />
    </div>
  );
}
