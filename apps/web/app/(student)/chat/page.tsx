import { getTranslations } from "next-intl/server";
import { ConversationList } from "@/components/chat/conversation-list";
import { LogoMark } from "@/components/brand/logo";
import { newConversation } from "@/lib/chat/actions";
import { listConversations } from "@/lib/chat/queries";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Chat" };

/** Chat home: start a conversation (FR06-02). On phones the conversation list sits below (wider screens have it in the sidebar). */
export default async function ChatHome() {
  const user = await requireRole(["STUDENT"]);
  const t = await getTranslations("chat");
  const tc = await getTranslations("common");
  const items = await listConversations(user.id);
  const first = user.name.split(" ")[0] ?? "";
  const starters = [t("starter1"), t("starter2"), t("starter3"), t("starter4")];

  return (
    <div className="flex flex-1 flex-col">
      <section className="flex flex-1 flex-col justify-center px-5 py-10">
        <div className="mx-auto w-full max-w-2xl">
          <span className="mg-rise relative grid h-16 w-16 place-items-center rounded-[22px] bg-marigold-soft ring-8 ring-marigold-soft/50">
            <LogoMark size={38} animate bare />
          </span>
          <h1 className="mt-6 text-display text-ink">{t("greeting", { name: first })}</h1>
          <p className="mt-3 max-w-[56ch] text-body leading-relaxed text-ink-soft">{t("lead")}</p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {starters.map((s) => (
              <li key={s}>
                <form action={newConversation}>
                  <input type="hidden" name="starter" value={s} />
                  <button className="w-full rounded-[var(--radius-panel)] border border-line bg-surface px-5 py-4 text-start text-body font-medium text-ink transition-colors hover:border-marigold/60 hover:bg-surface-2">
                    {s}
                  </button>
                </form>
              </li>
            ))}
          </ul>
          <form action={newConversation} className="mt-4">
            <button className="text-body font-semibold text-marigold underline-offset-4 hover:underline">{t("newChat")}</button>
          </form>
          <p className="mt-10 text-secondary text-ink-soft">{tc("aiNotice")}</p>
        </div>
      </section>
      <section className="border-t border-line md:hidden">
        <ConversationList items={items} />
      </section>
    </div>
  );
}
