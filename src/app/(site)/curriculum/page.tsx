//app/(site)/curriculum/page.tsx
import CurriculumTimeline from "@/components/Curriculum/CurriculumTimeline";
import CurriculumFoldersExplorer, {
  type PublicCategory,
  type PublicStage,
} from "@/components/Curriculum/CurriculumFoldersExplorer";
import HeroSub from "@/components/SharedComponent/HeroSub";
import React from "react";
import { Metadata } from "next";
import TicketSection from "@/components/Home/TicketSection";
import { connectDB } from "@/lib/mongodb";
import CurriculumCategory from "@/app/models/CurriculumCategory";
import CurriculumStage from "@/app/models/CurriculumStage";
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
  const breadcrumbLinks = [
    { href: "/", text: "Home" },
    { href: "/curriculum", text: "Curriculum" },
  ];

  let categories: PublicCategory[] = [];
  let stages: PublicStage[] = [];

  try {
    await connectDB();
    const [rawCats, rawStages] = await Promise.all([
      CurriculumCategory.find({})
        .select("name slug cover_image color order")
        .sort({ order: 1, createdAt: 1 })
        .lean(),
      CurriculumStage.find({})
        .select(
          "category_id title_en title_ar platform duration lessons_count projects_count description_en description_ar order_index",
        )
        .sort({ order_index: 1 })
        .lean(),
    ]);

    categories = rawCats.map((c: any) => ({
      _id: c._id.toString(),
      name: c.name || "",
      slug: c.slug || "",
      cover_image: c.cover_image || "",
      color: c.color || "#ff6700",
      order: c.order ?? 0,
    }));

    stages = rawStages.map((s: any) => ({
      _id: s._id.toString(),
      category_id: s.category_id ? s.category_id.toString() : null,
      title_en: s.title_en || "",
      title_ar: s.title_ar || "",
      platform: s.platform || "",
      duration: s.duration || "",
      lessons_count: Number(s.lessons_count) || 0,
      projects_count: Number(s.projects_count) || 0,
      description_en: s.description_en || "",
      description_ar: s.description_ar || "",
    }));
  } catch (e) {
    console.error("Failed to load curriculum categories:", e);
  }

  return (
    <>
      <HeroSub
        title="Curriculum"
        description="Discover a wealth of insightful materials meticulously crafted to provide you with a comprehensive understanding of the subject matter."
        breadcrumbLinks={breadcrumbLinks}
      />

      <CurriculumFoldersExplorer categories={categories} stages={stages} />
      <CurriculumTimeline />
      <TicketSection />
    </>
  );
}
