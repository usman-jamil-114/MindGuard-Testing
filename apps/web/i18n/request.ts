import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE } from "@/lib/shared/locale";

// The screens are always in English. The student's language choice (Account → Reply language) only decides
// what language the MindGuard agent replies in; it does not translate the app.
export default getRequestConfig(async () => ({
  locale: DEFAULT_LOCALE,
  messages: (await import(`../messages/${DEFAULT_LOCALE}.json`)).default,
  timeZone: "Asia/Karachi",
}));
