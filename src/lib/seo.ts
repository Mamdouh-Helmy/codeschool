import type { Metadata } from "next";
import { cookies, headers } from "next/headers";

export const SITE_URL = "https://codeschool.online";

export async function getServerLocale(): Promise<"ar" | "en"> {
  try {
    const h = await headers();
    const headerLocale = h.get("x-locale");
    if (headerLocale === "ar" || headerLocale === "en") return headerLocale;
  } catch {
    // headers() unavailable during static generation
  }

  try {
    const c = await cookies();
    const cookieLocale = c.get("app_locale")?.value;
    if (cookieLocale === "ar" || cookieLocale === "en") return cookieLocale;
  } catch {
    // cookies() unavailable during static generation
  }

  return "en";
}

export function buildLocalizedMetadata({
  path,
  titleAr,
  titleEn,
  descriptionAr,
  descriptionEn,
  locale,
}: {
  path: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  locale: "ar" | "en";
}): Metadata {
  const cleanPath = path === "/" ? "" : path;
  const baseUrl = `${SITE_URL}${cleanPath || "/"}`;
  const arUrl = `${SITE_URL}${cleanPath || "/"}?lang=ar`;
  const enUrl = `${SITE_URL}${cleanPath || "/"}?lang=en`;

  return {
    title: locale === "ar" ? titleAr : titleEn,
    description: locale === "ar" ? descriptionAr : descriptionEn,
    alternates: {
      canonical: locale === "ar" ? arUrl : baseUrl,
      languages: {
        ar: arUrl,
        en: enUrl,
        "x-default": baseUrl,
      },
    },
  };
}
