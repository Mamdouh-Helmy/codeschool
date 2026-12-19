// app/(site)/curriculum/page.tsx
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { ChevronLeft, ChevronRight } from "lucide-react";
import CurriculumTimeline from "@/components/Curriculum/CurriculumTimeline";
import TicketSection from "@/components/Home/TicketSection";
import { buildLocalizedMetadata, getServerLocale } from "@/lib/seo";
import { connectDB } from "@/lib/mongodb";
import CurriculumStage from "@/app/models/CurriculumStage";
import CurriculumCategory from "@/app/models/CurriculumCategory";
import AgeCategory from "@/app/models/AgeCategory";

/**
 * ليه الصفحة كانت بطيئة؟
 * getServerLocale() بيقرا الكوكيز → الصفحة بقت dynamic → `revalidate` بيتتجاهل
 * → كل زيارة كانت بتفتح اتصال Mongo وتعمل 3 queries.
 * الحل: نكاشّي الداتا نفسها (مش الصفحة) بـ unstable_cache، فالزيارات بتقرا من الكاش لحد ما يعدّي الوقت
 * أو نمسحه بـ revalidateTag("curriculum") من الـ admin routes بعد أي تعديل.
 */
const CURRICULUM_REVALIDATE_SECONDS = 300;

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

const getCachedCurriculumData = unstable_cache(
  async () => {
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

    // ObjectId / Date → نصوص عشان تتخزن في الكاش وتتبعت للـ Client Component
    return JSON.parse(JSON.stringify({ stages, categories, ageCategories }));
  },
  ["curriculum-initial-data-v1"],
  { revalidate: CURRICULUM_REVALIDATE_SECONDS, tags: ["curriculum"] },
);

async function getInitialCurriculumData() {
  try {
    return await getCachedCurriculumData();
  } catch (err) {
    console.error("CurriculumPage SSR fetch error:", err);
    // الكومبوننت عنده fetch احتياطي من /api/curriculum/all
    return undefined;
  }
}

// نفس لون خلفية السكشن (variant="tickets") عشان الصفحة كلها تبقى لون واحد من فوق لتحت
const PAGE_BG = "bg-[#FBF3E1] dark:bg-darkmode";

export default async function CurriculumPage() {
  const [locale, initialData] = await Promise.all([
    getServerLocale(),
    getInitialCurriculumData(),
  ]);
  const isAr = locale === "ar";
  const Chevron = isAr ? ChevronLeft : ChevronRight;

  const title = isAr ? "المناهج التعليمية" : "Curriculum";
  const description = isAr
    ? "اختر المسار التعليمي أولاً ثم الفئة العمرية لاستعراض المنهج الدراسي الكامل خطوة بخطوة."
    : "Choose a learning track first, then select your age group to explore the step-by-step syllabus.";

  return (
    <main className={PAGE_BG}>
      {/* Hero بنفس خلفية الصفحة: من غير شريط أبيض فوق وبيج تحت.
          لو الـ Navbar عندك fixed وغطّى العنوان، زوّد pt-* هنا. */}
      <header dir={isAr ? "rtl" : "ltr"} className="container mx-auto max-w-6xl px-4 pb-2 pt-28 sm:pt-32">
        <nav aria-label={isAr ? "مسار التنقل" : "Breadcrumb"}>
          <ol className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#00303A]/65 dark:text-darkmuted">
            <li>
              <Link href="/" className="transition hover:text-[#FF6700]">
                {isAr ? "الرئيسية" : "Home"}
              </Link>
            </li>
            <li aria-hidden className="flex items-center">
              <Chevron className="h-4 w-4" />
            </li>
            <li aria-current="page" className="font-extrabold text-[#00303A] dark:text-white">
              {isAr ? "المناهج" : "Curriculum"}
            </li>
          </ol>
        </nav>

        <h1 className="mt-4 text-4xl font-black leading-tight text-[#00303A] sm:text-5xl dark:text-white">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-base font-medium leading-relaxed text-[#00303A]/70 dark:text-darkmuted">
          {description}
        </p>
      </header>

      {/* variant: "tickets" (C) | "polaroid" (A) | "bento" (B) */}
      <CurriculumTimeline initialData={initialData} variant="tickets" />
      <TicketSection />
    </main>
  );
}