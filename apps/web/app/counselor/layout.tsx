import type { ReactNode } from "react";
import Link from "next/link";
import { Inbox, LayoutDashboard, PhoneCall } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { prisma } from "@mindguard/db";
import { LiveAlerts } from "@/components/counselor/live-alerts";
import { StaffShell } from "@/components/shell/staff-shell";
import { requireRole } from "@/lib/auth/session";

export default async function CounselorLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(["COUNSELOR"]);
  const t = await getTranslations("nav");
  const [profile, openCases, campus] = await Promise.all([
    prisma.counselorProfile.findUnique({ where: { userId: user.id }, select: { isOnCall: true } }),
    user.campusId ? prisma.case.count({ where: { campusId: user.campusId, status: { in: ["OPEN", "ACKNOWLEDGED"] } } }) : 0,
    user.campusId ? prisma.campus.findUnique({ where: { id: user.campusId }, select: { name: true } }) : null,
  ]);
  const onCall = !!profile?.isOnCall;

  const status = (
    <Link
      href="/counselor/settings"
      className={`flex items-center justify-between rounded-[var(--radius-control)] border px-3 py-2.5 text-secondary ${onCall ? "border-ok/40 bg-ok-soft" : "border-line bg-surface-2"}`}
    >
      <span className="flex items-center gap-2 font-semibold text-ink">
        <span className={`h-2 w-2 rounded-full ${onCall ? "bg-ok" : "bg-ink-faint"}`} aria-hidden />
        {onCall ? "On call" : "Off call"}
      </span>
      <span className="truncate ps-2 text-caption text-ink-soft">{campus?.name.replace(/^COMSATS University Islamabad, /, "") ?? ""}</span>
    </Link>
  );

  return (
    <StaffShell
      roleLabel="Counselor"
      user={user}
      status={status}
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
