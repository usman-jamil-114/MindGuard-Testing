import { getTranslations } from "next-intl/server";
import { prisma } from "@mindguard/db";
import { PasswordForm } from "@/components/account/password-form";
import { Panel } from "@/components/ui/page-header";

/** FR03-02: change password, only for accounts with email and password. Google accounts have none, so nothing is shown. */
export async function PasswordSection({ userId }: { userId: string }) {
  const credential = await prisma.account.findFirst({ where: { userId, providerId: "credential" }, select: { id: true } });
  if (!credential) return null;
  const t = await getTranslations("account");
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-body font-bold text-ink">{t("password")}</h2>
      <Panel>
        <PasswordForm />
      </Panel>
    </section>
  );
}
