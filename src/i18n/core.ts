// Translations use the Thai text itself as the key: Thai needs no dictionary, a missing
// translation falls back to Thai, and Thai messages from the API can be translated on the page.
// Keys may hold placeholders like "ขอใหม่ได้ใน {n} วินาที".

export const LOCALES = ["th", "en", "lo", "my"] as const;
export type Locale = (typeof LOCALES)[number];
export const LANG_COOKIE = "smt_lang";
export const LOCALE_LABELS: Record<Locale, string> = { th: "ไทย", en: "EN", lo: "ລາວ", my: "မြန်မာ" };
export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale);

export type Messages = Record<string, string>;
type Vars = Record<string, string | number>;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fill = (s: string, vars?: Vars) => s.replace(/\{(\w+)\}/g, (m, n) => (vars && n in vars ? String(vars[n]) : m));

export function makeT(messages: Messages) {
  const templates = Object.keys(messages)
    .filter((k) => /\{\w+\}/.test(k))
    .map((k) => ({
      k,
      names: [...k.matchAll(/\{(\w+)\}/g)].map((m) => m[1]),
      re: new RegExp(`^${k.split(/\{\w+\}/).map(esc).join("(.+?)")}$`),
      literal: k.replace(/\{\w+\}/g, "").length,
    }))
    // Most specific first: "ลูกค้าให้ {n} ดาว" must win over the shorter "{n} ดาว".
    .sort((x, y) => y.literal - x.literal);

  /** Translate a known key, filling {placeholders}. */
  const t = (key: string, vars?: Vars) => fill(messages[key] ?? key, vars);

  /** Translate any Thai text, including messages with numbers already filled in (e.g. from the API). */
  const tm = (msg: string | undefined) => {
    if (!msg) return msg ?? "";
    if (messages[msg]) return messages[msg];
    for (const { k, names, re } of templates) {
      const m = msg.match(re);
      if (m) return fill(messages[k], Object.fromEntries(names.map((n, i) => [n, m[i + 1]])));
    }
    return msg;
  };
  return { t, tm };
}

/** Dictionaries a page needs: "public" (public and sign-in pages), "app" (signed-in pages), "legal" (terms, privacy), "learn" (topic detail pages). */
export type Part = "public" | "app" | "legal" | "learn";

const BASE = { en: () => import("./messages/en"), lo: () => import("./messages/lo"), my: () => import("./messages/my") };
const EXTRA = {
  en: { app: () => import("./messages/en.app"), legal: () => import("./messages/en.legal"), learn: () => import("./messages/en.learn") },
  lo: { app: () => import("./messages/lo.app"), legal: () => import("./messages/lo.legal"), learn: () => import("./messages/lo.learn") },
  my: { app: () => import("./messages/my.app"), legal: () => import("./messages/my.legal"), learn: () => import("./messages/my.learn") },
};

/** Thai needs no dictionary. Other languages get the public dictionary plus the part the page needs. */
export async function loadMessages(locale: Locale, part: Part = "public"): Promise<Messages> {
  if (locale === "th") return {};
  const base = (await BASE[locale]()).default;
  if (part === "public") return base;
  return { ...base, ...(await EXTRA[locale][part]()).default };
}

// Dates in the reader's language with Latin digits. Thai keeps the Buddhist year.
const TAGS: Record<Locale, string> = {
  th: "th-TH-u-nu-latn",
  en: "en-GB-u-nu-latn",
  lo: "lo-LA-u-ca-gregory-nu-latn",
  my: "my-MM-u-ca-gregory-nu-latn",
};
export const formatDate = (d: Date | string | number, locale: Locale, opts: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) =>
  new Date(d).toLocaleDateString(TAGS[locale], opts);
export const formatDateTime = (
  d: Date | string | number,
  locale: Locale,
  opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" },
) => new Date(d).toLocaleString(TAGS[locale], opts);
