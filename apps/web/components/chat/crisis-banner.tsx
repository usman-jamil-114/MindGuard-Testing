"use client";

import { useTranslations } from "next-intl";
import { Phone, ShieldCheck, X } from "lucide-react";
import type { CaseState, Helpline } from "@/lib/chat/queries";

/** FR09-02 (helplines while risk is medium/high), FR08-11 (case status), FR05-05 (who can see). */
export function CrisisBanner({ helplines, caseState, onClose }: { helplines: Helpline[]; caseState: CaseState; onClose: () => void }) {
  const t = useTranslations("chat");
  return (
    <div role="region" aria-label={t("bannerTitle")} className="relative mx-4 mt-3 rounded-[var(--radius-panel)] border border-signal/40 bg-signal-soft px-5 py-4">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close this notice"
        className="absolute end-2 top-2 grid h-9 w-9 place-items-center rounded-full text-ink-soft transition-colors hover:bg-white/60 hover:text-ink"
      >
        <X size={18} aria-hidden />
      </button>
      <div className="mx-auto max-w-5xl pe-8">
        <p className="text-secondary font-bold text-signal">{t("bannerTitle")}</p>
        {helplines.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-secondary text-ink">{t("bannerBody")}</span>
            {helplines.map((h) => (
              <a key={h.id} href={`tel:${h.phone}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-signal px-3.5 text-secondary font-bold text-white transition-colors hover:bg-signal/90">
                <Phone size={14} aria-hidden />
                {h.phone}
                <span className="font-medium opacity-85">{h.title.replace(/\s*\(.*\)$/, "")}</span>
              </a>
            ))}
          </div>
        )}
        {caseState !== "NONE" && (
          <p className="mt-2 flex items-center gap-1.5 text-secondary font-semibold text-ink">
            <ShieldCheck size={16} className="text-green-ink" aria-hidden />
            {caseState === "ACKNOWLEDGED" ? t("caseAck") : t("caseOpen")}
          </p>
        )}
        <p className="mt-1.5 text-caption text-ink-soft">{t("whoCanSee")}</p>
      </div>
    </div>
  );
}
