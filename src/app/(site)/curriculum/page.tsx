//app/(site)/curriculum/page.tsx
import CurriculumTimeline from "@/components/Curriculum/CurriculumTimeline";
import HeroSub from "@/components/SharedComponent/HeroSub";
import React from "react";
import type { Metadata } from "next";
import TicketSection from "@/components/Home/TicketSection";
import { buildLocalizedMetadata, getServerLocale } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return buildLocalizedMetadata({
    path: "/curriculum",
    locale,
    titleAr: "المناهج التعليمية | كود سكول - Code School",
    titleEn: "Curriculum | Code School",
    descriptionAr:
      "استكشف مناهج كود سكول ومسارات تعلم البرمجة للأطفال والناشئين حسب الفئة العمرية.",
    descriptionEn:
      "Explore Code School coding curriculum categories and learning stages.",
  });
}

export default async function CurriculumPage() {
  const locale = await getServerLocale();
  const isAr = locale === "ar";

  const breadcrumbLinks = [
    { href: "/", text: isAr ? "الرئيسية" : "Home" },
    { href: "/curriculum", text: isAr ? "المناهج" : "Curriculum" },
  ];

  return (
    <>
      <HeroSub
        title={isAr ? "المناهج التعليمية" : "Curriculum"}
        description={
          isAr
            ? "استكشف مساراتنا التعليمية المصممة بعناية لتطوير مهارات البرمجة والتفكير المنطقي لدى الطلاب."
            : "Discover a wealth of insightful materials meticulously crafted to provide you with a comprehensive understanding of the subject matter."
        }
        breadcrumbLinks={breadcrumbLinks}
      />
      <CurriculumTimeline />
      <TicketSection />
    </>
  );
}
