"use server";

import { cookies } from "next/headers";
import { prisma } from "@mindguard/db";
import { getCurrentUser } from "@/lib/auth/session";
import { isLocale, LOCALE_COOKIE, type Locale } from "./locale";

const PROFILE_LANGUAGE = { en: "EN", "ur-Latn": "ROMAN_UR" } as const satisfies Record<Locale, "EN" | "ROMAN_UR">;

/** Sets the language of the screens. For a signed-in student it is also saved to the profile, so replies follow it (FR04-04, FR12-04). */
export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  try {
    const user = await getCurrentUser();
    if (user?.role === "STUDENT") {
      await prisma.studentProfile.updateMany({ where: { userId: user.id }, data: { language: PROFILE_LANGUAGE[locale] } });
    }
  } catch {
    // Not signed in (public pages): the cookie is enough.
  }
}
