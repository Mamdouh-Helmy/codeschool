"use client";

import { useLocale } from "@/app/context/LocaleContext";
import { ABOUT_CONTENT, type AboutContent, type AboutLocale } from "./aboutContent";
import { useAboutContext } from "./AboutContext";

export function useAbout(): { locale: AboutLocale; content: AboutContent } {
  const { locale } = useLocale();
  const safeLocale: AboutLocale = locale === "ar" ? "ar" : "en";
  const dbData = useAboutContext();
  const content = dbData?.[safeLocale] || ABOUT_CONTENT[safeLocale];
  return { locale: safeLocale, content };
}
