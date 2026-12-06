export const LOCALES = ["en", "ur-Latn"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "mg_locale";

export const LOCALE_LABEL: Record<Locale, string> = {
  en: "English",
  "ur-Latn": "Roman Urdu",
};

export function isLocale(v: string | undefined): v is Locale {
  return !!v && (LOCALES as readonly string[]).includes(v);
}
