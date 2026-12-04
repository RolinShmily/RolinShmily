import React, { createContext, useContext, useEffect, useMemo } from "react";
import { Locale, I18nDictionary } from "./types";
import { en } from "./locales/en";

interface I18nContextValue {
  locale: Locale;
  t: I18nDictionary;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const LOCALE: Locale = "en";

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = "en";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "RoL1n_SrP's personal homepage — developer, gamer, guitarist."
      );
    }
  }, []);

  const value = useMemo(
    () => ({
      locale: LOCALE,
      t: en,
    }),
    []
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return ctx;
}
