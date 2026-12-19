// app/(site)/curriculum/page.tsx
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { ChevronLeft, ChevronRight } from "lucide-react";
import CurriculumTimeline from "@/components/Curriculum/CurriculumTimeline";
import TicketSection from "@/components/Home/TicketSection";
import { buildLocalizedMetadata, getServerLocale } from "@/lib/seo";
import { fetchCurriculumList } from "@/lib/curriculumData";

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

// الـ key اتغيّر (v2) عشان أي كاش قديم ضخم يتجاهل
const getCachedCurriculumData = unstable_cache(
  fetchCurriculumList,
  ["curriculum-list-v2"],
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

      <CurriculumTimeline initialData={initialData} variant="tickets" />
      <TicketSection />
    </main>
  );
}