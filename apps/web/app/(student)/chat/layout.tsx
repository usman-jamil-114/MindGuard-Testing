import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth/session";

export default async function ChatLayout({ children }: { children: ReactNode }) {
  await requireRole(["STUDENT"]);
  return (
    <div className="flex min-h-0 flex-1 lg:h-dvh">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
