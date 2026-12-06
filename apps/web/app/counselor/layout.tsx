import type { ReactNode } from "react";
import { Inbox, LayoutDashboard, PhoneCall } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { prisma } from "@mindguard/db";
import { LiveAlerts } from "@/components/counselor/live-alerts";
import { StaffShell } from "@/components/shell/staff-shell";
import { requireRole } from "@/lib/auth/session";

export default async function CounselorLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(["COUNSELOR"]);
  const t = await getTranslations("nav");
  const openCases = user.campusId ? await prisma.case.count({ where: { campusId: user.campusId, status: { in: ["OPEN", "ACKNOWLEDGED"] } } }) : 0;

  return (
    <StaffShell
      roleLabel="Counselor"
      user={user}
      groups={[
        {
          items: [
            { href: "/counselor", label: t("dashboard"), icon: <LayoutDashboard size={18} />, exact: true },
            { href: "/counselor/cases", label: t("cases"), icon: <Inbox size={18} />, count: openCases, urgent: true },
          ],
        },
        { label: "You", items: [{ href: "/counselor/settings", label: t("settings"), icon: <PhoneCall size={18} /> }] },
      ]}
    >
      <LiveAlerts />
      {children}
    </StaffShell>
  );
}
