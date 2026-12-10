import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { isLocale, LANG_COOKIE, loadMessages, makeT, type Locale, type Part } from "./core";

export const getLocale = cache(async (): Promise<Locale> => {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLocale(v) ? v : "th";
});

/** Locale, its messages (for I18nProvider) and t/tm for server components. Cached per request and part. */
export const getI18n = cache(async (part: Part = "public") => {
  const locale = await getLocale();
  const messages = await loadMessages(locale, part);
  return { locale, messages, ...makeT(messages) };
});
