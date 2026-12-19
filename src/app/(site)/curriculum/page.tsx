// app/(site)/curriculum/page.tsx
import React from "react";
import type { Metadata } from "next";
import CurriculumTimeline from "@/components/Curriculum/CurriculumTimeline";
import HeroSub from "@/components/SharedComponent/HeroSub";
import TicketSection from "@/components/Home/TicketSection";
import { buildLocalizedMetadata, getServerLocale } from "@/lib/seo";
import { connectDB } from "@/lib/mongodb";
import CurriculumStage from "@/app/models/CurriculumStage";
import CurriculumCategory from "@/app/models/CurriculumCategory";
import AgeCategory from "@/app/models/AgeCategory";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale();
  return buildLocalizedMetadata({
    path: "/curriculum",
    locale,
    titleAr: "المناهج التعليمية | كود سكول - Code School",
    titleEn: "Curriculum | Code School",
    descriptionAr:
      "استكشف مناهج كود سكول ومسارات تعلم البرمجة للأطفال والناشئين حسب المسار والفئة العمرية.",
    descriptionEn:
      "Explore Code School coding curriculum tracks and learning stages by age group.",
  });
}

async function getInitialCurriculumData() {
  try {
    await connectDB();
    const [stages, categories, ageCategories] = await Promise.all([
      CurriculumStage.find({})
        .select(
          "title_en title_ar platform duration lessons_count projects_count description_en description_ar order_index age_category_id category_id age_range language_type media_url outcomes_en outcomes_ar",
        )
        .sort({ order_index: 1 })
        .lean(),
      CurriculumCategory.find({})
        .select("name slug description cover_image color order")
        .sort({ order: 1, createdAt: 1 })
        .lean(),
      AgeCategory.find({ is_active: true })
        .select("age_range name_en name_ar description_en description_ar order icon")
        .sort({ order: 1 })
        .lean(),
    ]);

    return JSON.parse(
      JSON.stringify({
        stages,
        categories,
        ageCategories,
      }),
    );
  } catch (err) {
    console.error("CurriculumPage SSR fetch error:", err);
    return undefined;
  }
}

export default async function CurriculumPage() {
  const [locale, initialData] = await Promise.all([
    getServerLocale(),
    getInitialCurriculumData(),
  ]);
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
            ? "اختر المسار التعليمي أولاً ثم الفئة العمرية لاستعراض المنهج الدراسي الكامل خطوة بخطوة."
            : "Choose a learning track first, then select your age group to explore the step-by-step syllabus."
        }
        breadcrumbLinks={breadcrumbLinks}
      />
      {/* variant: "tickets" (C) | "polaroid" (A) | "bento" (B) */}
      <CurriculumTimeline initialData={initialData} variant="tickets" />
      <TicketSection />
    </>
  );
}