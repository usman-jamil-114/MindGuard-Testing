import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { prisma } from "@mindguard/db";
import { getCurrentUser } from "@/lib/auth/session";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "@/lib/shared/locale";

/** With no cookie yet (a new browser), a signed-in student gets the language saved in their profile (FR04-04). */
async function profileLocale(): Promise<Locale | null> {
  try {
    const user = await getCurrentUser();
    if (user?.role !== "STUDENT") return null;
    const p = await prisma.studentProfile.findUnique({ where: { userId: user.id }, select: { language: true } });
    return p?.language === "ROMAN_UR" ? "ur-Latn" : p ? "en" : null;
  } catch {
    return null;
  }
}

// No locale in the URL: the language comes from a cookie, or from the student's profile when there is no cookie.
export default getRequestConfig(async () => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(value) ? value : ((await profileLocale()) ?? DEFAULT_LOCALE);
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
    timeZone: "Asia/Karachi",
  };
});
