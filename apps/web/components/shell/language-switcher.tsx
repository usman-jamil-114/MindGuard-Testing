"use client";

import { Check, ChevronDown, Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { setLocale } from "@/lib/shared/locale-actions";
import { LOCALE_LABEL, LOCALES } from "@/lib/shared/locale";
import { cn } from "@/lib/shared/utils";

/** Language picker: a button that opens a small menu. `placement` says which way the menu opens. */
export function LanguageSwitcher({ className, placement = "bottom" }: { className?: string; placement?: "top" | "bottom" }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  function choose(next: string) {
    setOpen(false);
    if (next === locale) return;
    start(async () => {
      await setLocale(next);
      router.refresh();
    });
  }

  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("language")}
        disabled={pending}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-3.5 text-secondary font-semibold text-ink-soft transition-colors hover:border-ink-faint hover:bg-surface-2 hover:text-ink focus-visible:ring-1 focus-visible:ring-marigold disabled:opacity-60 md:h-10"
      >
        <Languages size={16} aria-hidden className="text-marigold" />
        <span className="whitespace-nowrap">{LOCALE_LABEL[locale as keyof typeof LOCALE_LABEL] ?? locale}</span>
        <ChevronDown size={14} aria-hidden className={cn("text-ink-faint transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && (
        <ul
          id={menuId}
          role="listbox"
          aria-label={t("language")}
          className={cn(
            "absolute end-0 z-50 min-w-44 rounded-[var(--radius-control)] border border-line bg-paper p-1 shadow-lg",
            placement === "top" ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]",
          )}
        >
          {LOCALES.map((l) => (
            <li key={l} role="option" aria-selected={l === locale}>
              <button
                type="button"
                autoFocus={l === locale}
                onClick={() => choose(l)}
                className={cn(
                  "flex h-11 w-full items-center justify-between gap-3 rounded-[var(--radius-control)] px-3 text-secondary transition-colors hover:bg-surface-2",
                  l === locale ? "font-semibold text-ink" : "font-medium text-ink-soft",
                )}
              >
                {LOCALE_LABEL[l]}
                {l === locale && <Check size={15} aria-hidden className="text-marigold" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
