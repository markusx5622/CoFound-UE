"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { es } from "@/lib/i18n/es";
import { en } from "@/lib/i18n/en";

type Language = "es" | "en";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => any;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("es");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const savedLang = localStorage.getItem("cofoundue_lang") as Language;
    if (savedLang && (savedLang === "es" || savedLang === "en")) {
      setLanguageState(savedLang);
      document.documentElement.lang = savedLang;
    } else {
      const browserLang = navigator.language.startsWith("en") ? "en" : "es";
      setLanguageState(browserLang);
      localStorage.setItem("cofoundue_lang", browserLang);
      document.documentElement.lang = browserLang;
    }
    setMounted(true);
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("cofoundue_lang", lang);
    document.documentElement.lang = lang;
  }, []);

  // Mantener "es" en el primer render cliente para evitar hydration mismatch;
  // si el idioma guardado ya es "es", effectiveLanguage no cambia y t conserva su referencia.
  const effectiveLanguage: Language = mounted ? language : "es";

  const t = useCallback((key: string, params?: Record<string, string | number>): any => {
    const keys = key.split(".");
    let current: unknown = effectiveLanguage === "en" ? en : es;
    const fallbackCurrent: unknown = es;

    for (const k of keys) {
      if (current && typeof current === "object" && k in (current as Record<string, unknown>)) {
        current = (current as Record<string, unknown>)[k];
      } else {
        current = undefined;
        break;
      }
    }

    if (current === undefined && effectiveLanguage === "en") {
      current = fallbackCurrent;
      for (const k of keys) {
        if (current && typeof current === "object" && k in (current as Record<string, unknown>)) {
          current = (current as Record<string, unknown>)[k];
        } else {
          return key;
        }
      }
    }

    if (current === undefined) {
      return key;
    }

    if (typeof current !== "string") {
      return current;
    }

    let result = current;
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        result = result.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
      });
    }
    return result;
  }, [effectiveLanguage]);

  const contextValue = useMemo(
    () => ({ language: effectiveLanguage, setLanguage, t }),
    [effectiveLanguage, setLanguage, t]
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
