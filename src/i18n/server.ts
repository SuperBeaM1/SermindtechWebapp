import "server-only";
import { cookies } from "next/headers";
import { isLocale, LANG_COOKIE, loadMessages, makeT, type Locale } from "./core";

export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLocale(v) ? v : "th";
}

/** Locale, its messages (for I18nProvider) and t/tm for server components. */
export async function getI18n() {
  const locale = await getLocale();
  const messages = await loadMessages(locale);
  return { locale, messages, ...makeT(messages) };
}
