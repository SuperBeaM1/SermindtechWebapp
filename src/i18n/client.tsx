"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { makeT, type Locale, type Messages } from "./core";

type Ctx = { locale: Locale } & ReturnType<typeof makeT>;
const I18nContext = createContext<Ctx>({ locale: "th", ...makeT({}) });

/** Gives client components the current language. Without a provider they show Thai. */
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, ...makeT(messages) }), [locale, messages]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useT = () => useContext(I18nContext);
