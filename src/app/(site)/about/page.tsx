// src/app/(site)/about/page.tsx
import type { Metadata } from "next";
import { Baloo_Bhaijaan_2 } from "next/font/google";
import AboutHero from "@/components/About/AboutHero";
import AboutStory from "@/components/About/AboutStory";
import AboutStats from "@/components/About/AboutStats";
import AboutPrinciples from "@/components/About/AboutPrinciples";
import AboutJourney from "@/components/About/AboutJourney";
import AboutCta from "@/components/About/AboutCta";
import { AboutProvider } from "@/components/About/AboutContext";
import { ABOUT_CONTENT } from "@/components/About/aboutContent";
import "@/components/About/about.css";
import { connectDB } from "@/lib/mongodb";
import AboutSettings from "@/app/models/AboutSettings";
import { buildLocalizedMetadata, getServerLocale } from "@/lib/seo";

export const revalidate = 60;

const display = Baloo_Bhaijaan_2({
  subsets: ["arabic", "latin"],
  weight: ["600", "800"],
  variable: "--font-about-display",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return buildLocalizedMetadata({
    path: "/about",
    locale,
    titleAr: "عن الأكاديمية | كود سكول - CodeSchool",
    titleEn: "About Us | CodeSchool",
    descriptionAr:
      "تعرّف على قصة كود سكول ورسالتنا ورؤيتنا في تعليم البرمجة للأطفال والمبتدئين.",
    descriptionEn:
      "Learn about CodeSchool's story, mission, vision, and approach to teaching kids coding.",
  });
}

export default async function AboutPage() {
  let initialData = ABOUT_CONTENT;
  try {
    await connectDB();
    const doc: any = await AboutSettings.findOne({ key: "main" }).lean();
    if (doc) {
      initialData = {
        ar: doc.ar || ABOUT_CONTENT.ar,
        en: doc.en || ABOUT_CONTENT.en,
      };
    }
  } catch (e) {
    console.error("AboutPage DB fetch error:", e);
  }

  return (
    <AboutProvider initialData={initialData}>
      <main className={display.variable}>
        <AboutHero />
        <AboutStory />
        <AboutStats />
        <AboutPrinciples />
        <AboutJourney />
        <AboutCta />
      </main>
    </AboutProvider>
  );
}
