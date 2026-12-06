import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "./language-switcher";

/** Header for public pages (landing, auth, help). */
export async function SiteHeader({ right, className = "" }: { right?: React.ReactNode; className?: string }) {
  const tc = await getTranslations("common");
  return (
    <header className={`relative z-30 ${className}`}>
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5">
        <Link href="/" className="shrink-0 rounded-md">
          <Logo />
        </Link>
        <nav className="flex min-w-0 items-center gap-0.5 sm:gap-2">
          <Link
            href="/help"
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-secondary sm:px-3 font-semibold text-signal transition-colors hover:bg-signal-soft"
          >
            <LifeBuoy size={16} aria-hidden />
            <span className="hidden sm:inline">{tc("getHelp")}</span>
            <span className="sr-only sm:hidden">{tc("help")}</span>
          </Link>
          <LanguageSwitcher />
          {right}
        </nav>
      </div>
    </header>
  );
}
