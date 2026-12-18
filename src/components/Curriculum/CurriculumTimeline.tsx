"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  FolderOpen,
  Users,
  BookOpen,
  Clock,
  Code2,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Layers,
  Check,
  SlidersHorizontal,
} from "lucide-react";
import toast from "react-hot-toast";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";
import StageModal from "./StageModal";
import PlatformIcon from "./PlatformIcon";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AgeRange {
  en: string;
  ar: string;
}

interface AgeCategory {
  _id: string;
  age_range: AgeRange;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  order: number;
  icon?: string;
}

interface CurriculumCategory {
  _id: string;
  name: string;
  slug: string;
  cover_image?: string;
  color?: string;
  order?: number;
}

interface LanguageType {
  value?: string;
  en: string;
  ar: string;
}

interface CurriculumStage {
  _id: string;
  age_range: AgeRange | string;
  title_en: string;
  title_ar: string;
  platform: string;
  language_type: LanguageType | string;
  duration: string;
  lessons_count: number;
  projects_count: number;
  description_en: string;
  description_ar: string;
  order_index: number;
  age_category_id?: { _id?: string } | string;
  category_id?: { _id?: string } | string | null;
  media_url?: string;
  difficulty_level?: string;
}

interface InitialData {
  stages: CurriculumStage[];
  categories: CurriculumCategory[];
  ageCategories: AgeCategory[];
}

const GENERAL_FOLDER_ID = "__general__";

// ─── Pure Helpers ─────────────────────────────────────────────────────────────

function extractId(ref: { _id?: string } | string | null | undefined): string | null {
  if (!ref) return null;
  return typeof ref === "object" ? ref._id || null : String(ref);
}

function getAgeDisplay(ageRange: AgeRange | string | undefined, locale: string): string {
  if (!ageRange) return "";
  if (typeof ageRange === "object") {
    return locale === "ar" ? ageRange.ar || ageRange.en : ageRange.en || ageRange.ar;
  }
  return ageRange;
}

function stageMatchesAge(stage: CurriculumStage, age: AgeCategory): boolean {
  const stageAgeCatId = extractId(stage.age_category_id);
  if (stageAgeCatId && String(age._id) === String(stageAgeCatId)) return true;

  if (typeof stage.age_range === "object" && stage.age_range) {
    return (
      stage.age_range.en === age.age_range?.en ||
      stage.age_range.ar === age.age_range?.ar
    );
  }
  return (
    stage.age_range === age.age_range?.en ||
    stage.age_range === age.age_range?.ar
  );
}

function getLanguageLabel(lt: LanguageType | string | undefined, locale: string): string {
  if (!lt) return "";
  if (typeof lt === "object") {
    return locale === "ar" ? lt.ar || lt.en : lt.en || lt.ar;
  }
  return lt;
}

function isBlockTrack(lt: LanguageType | string | undefined): boolean {
  if (!lt) return false;
  if (typeof lt === "string") return lt.toLowerCase().includes("block");
  return (
    (lt.value || "").toLowerCase() === "block" ||
    (lt.en || "").toLowerCase() === "block"
  );
}

// ─── Stepper Bar ──────────────────────────────────────────────────────────────

function PathStepper({
  step,
  selectedFolder,
  selectedAge,
  onGoFolder,
  onGoAge,
  isAr,
  locale,
}: {
  step: 1 | 2 | 3;
  selectedFolder: CurriculumCategory | null;
  selectedAge: AgeCategory | null;
  onGoFolder: () => void;
  onGoAge: () => void;
  isAr: boolean;
  locale: string;
}) {
  const tr = (ar: string, en: string) => (isAr ? ar : en);
  const Sep = isAr ? ChevronLeft : ChevronRight;

  const steps = [
    {
      num: "01",
      label: tr("المسار", "Track"),
      value: selectedFolder ? selectedFolder.name : tr("اختر المسار", "Select Track"),
      active: step === 1,
      done: step > 1,
      clickable: step > 1,
      onClick: onGoFolder,
    },
    {
      num: "02",
      label: tr("الفئة العمرية", "Age Group"),
      value: selectedAge
        ? getAgeDisplay(selectedAge.age_range, locale)
        : tr("اختر السن", "Choose Age"),
      active: step === 2,
      done: step > 2,
      clickable: step > 2 && !!selectedFolder,
      onClick: onGoAge,
    },
    {
      num: "03",
      label: tr("الخطة الدراسية", "Syllabus"),
      value: step === 3 ? tr("المراحل والمحتوى", "Stages & Projects") : tr("عرض المنهج", "View Stages"),
      active: step === 3,
      done: false,
      clickable: false,
      onClick: () => {},
    },
  ];

  return (
    <nav
      aria-label="Curriculum steps"
      className="mb-10 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-dark_border dark:bg-darklight"
    >
      <div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">
        {steps.map((s, idx) => {
          const Tag = s.clickable ? "button" : "div";
          return (
            <Tag
              key={s.num}
              type={s.clickable ? "button" : undefined}
              onClick={s.clickable ? s.onClick : undefined}
              className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-start transition-all ${
                s.active
                  ? "bg-secondary text-white shadow-sm dark:bg-primary"
                  : s.done
                    ? "bg-slate-50 text-MidnightNavyText hover:bg-IcyBreeze dark:bg-darkmode dark:text-white dark:hover:bg-dark_input"
                    : "text-slate-400 dark:text-darksubtle"
              } ${s.clickable ? "cursor-pointer" : ""}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold tabular-nums ${
                    s.active
                      ? "bg-white/15 text-white"
                      : s.done
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-slate-100 text-slate-400 dark:bg-darkmode"
                  }`}
                >
                  {s.done ? <Check className="h-3.5 w-3.5" /> : s.num}
                </span>
                <div className="min-w-0">
                  <span
                    className={`block text-[10px] font-bold uppercase tracking-wider ${
                      s.active ? "text-white/75" : "text-slate-400 dark:text-darksubtle"
                    }`}
                  >
                    {s.label}
                  </span>
                  <span className="block truncate text-sm font-bold">{s.value}</span>
                </div>
              </div>
              {idx < steps.length - 1 && (
                <Sep
                  className={`hidden h-4 w-4 shrink-0 md:block ${
                    s.active ? "text-white/60" : "text-slate-300 dark:text-dark_border"
                  }`}
                />
              )}
            </Tag>
          );
        })}
      </div>
    </nav>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const CurriculumTimeline = ({ initialData }: { initialData?: InitialData }) => {
  const { t } = useI18n();
  const { locale } = useLocale();
  const isAr = locale === "ar";
  const tr = (ar: string, en: string) => (isAr ? ar : en);

  const [stages, setStages] = useState<CurriculumStage[]>(initialData?.stages || []);
  const [categories, setCategories] = useState<CurriculumCategory[]>(
    initialData?.categories || [],
  );
  const [ageCategories, setAgeCategories] = useState<AgeCategory[]>(
    initialData?.ageCategories || [],
  );
  const [loading, setLoading] = useState(!initialData);

  const [selectedFolder, setSelectedFolder] = useState<CurriculumCategory | null>(null);
  const [selectedAge, setSelectedAge] = useState<AgeCategory | null>(null);
  const [selectedStage, setSelectedStage] = useState<CurriculumStage | null>(null);
  const [languageFilter, setLanguageFilter] = useState<"all" | "block" | "text">("all");

  // Fallback fetch if SSR didn't supply data
  useEffect(() => {
    if (initialData) return;
    let active = true;
    setLoading(true);
    fetch("/api/curriculum/all", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!active || !json.success) return;
        setStages(json.data || []);
        setCategories(json.categories || []);
        setAgeCategories(json.ageCategories || []);
      })
      .catch(() => {
        toast.error(tr("تعذّر تحميل المناهج", "Failed to load curriculum"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialData]);

  // Assemble folders cleanly from DB categories (+ general fallback only if orphaned stages exist)
  const folders = useMemo(() => {
    const validIds = new Set(categories.map((c) => String(c._id)));
    const uncategorized = stages.filter((st) => {
      const cid = extractId(st.category_id);
      return !cid || !validIds.has(String(cid));
    });

    const list: CurriculumCategory[] = [...categories];
    if (uncategorized.length > 0) {
      list.push({
        _id: GENERAL_FOLDER_ID,
        name: tr("مسارات متنوعة", "General Tracks"),
        slug: "general",
        color: "#004d59",
        order: 999,
      });
    }
    return list;
  }, [categories, stages, isAr]);

  const getFolderStages = useCallback(
    (folderId: string) => {
      const validIds = new Set(categories.map((c) => String(c._id)));
      if (folderId === GENERAL_FOLDER_ID) {
        return stages.filter((st) => {
          const cid = extractId(st.category_id);
          return !cid || !validIds.has(String(cid));
        });
      }
      return stages.filter((st) => String(extractId(st.category_id)) === String(folderId));
    },
    [stages, categories],
  );

  // Stages matching both selectedFolder & selectedAge
  const folderStages = useMemo(
    () => (selectedFolder ? getFolderStages(selectedFolder._id) : []),
    [selectedFolder, getFolderStages],
  );

  const ageOptionsForFolder = useMemo(() => {
    return ageCategories.map((age) => {
      const matching = folderStages.filter((st) => stageMatchesAge(st, age));
      const platforms = Array.from(new Set(matching.map((m) => m.platform).filter(Boolean)));
      return {
        age,
        stages: matching,
        count: matching.length,
        platforms,
      };
    });
  }, [ageCategories, folderStages]);

  const activeStages = useMemo(() => {
    if (!selectedFolder || !selectedAge) return [];
    const base = folderStages.filter((st) => stageMatchesAge(st, selectedAge));
    if (languageFilter === "all") return base;
    if (languageFilter === "block") return base.filter((st) => isBlockTrack(st.language_type));
    return base.filter((st) => !isBlockTrack(st.language_type));
  }, [selectedFolder, selectedAge, folderStages, languageFilter]);

  const summaryStats = useMemo(() => {
    const base =
      selectedFolder && selectedAge
        ? folderStages.filter((st) => stageMatchesAge(st, selectedAge))
        : [];
    return {
      stagesCount: base.length,
      lessonsTotal: base.reduce((sum, s) => sum + (s.lessons_count || 0), 0),
      projectsTotal: base.reduce((sum, s) => sum + (s.projects_count || 0), 0),
      platforms: Array.from(new Set(base.map((s) => s.platform).filter(Boolean))),
    };
  }, [selectedFolder, selectedAge, folderStages]);

  const currentStep: 1 | 2 | 3 = !selectedFolder ? 1 : !selectedAge ? 2 : 3;

  const handleSelectFolder = (folder: CurriculumCategory) => {
    setSelectedFolder(folder);
    setSelectedAge(null);
    setLanguageFilter("all");
  };

  const handleSelectAge = (age: AgeCategory) => {
    setSelectedAge(age);
    setLanguageFilter("all");
  };

  const handleEnroll = useCallback(
    async (stage: CurriculumStage) => {
      try {
        const ageRange = getAgeDisplay(stage.age_range, locale);
        const languageType = getLanguageLabel(stage.language_type, locale);
        const stageTitle = isAr ? stage.title_ar : stage.title_en;

        const res = await fetch("/api/enroll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stageId: stage._id,
            stageTitle,
            ageRange,
            platform: stage.platform,
            languageType,
            duration: stage.duration,
            studentName: "طالب جديد",
            phoneNumber: "سيتم تقديمه عبر الواتساب",
            message: `أرغب في التسجيل في مرحلة ${stageTitle} للفئة العمرية ${ageRange}`,
          }),
        });

        const json = await res.json();
        if (json.success && json.data?.whatsappUrl) {
          window.open(json.data.whatsappUrl, "_blank", "noopener,noreferrer");
        } else {
          toast.error(tr("تعذّر إرسال طلب الاشتراك", "Could not start enrollment"));
        }
      } catch {
        toast.error(tr("حدث خطأ أثناء الاتصال", "Connection error"));
      }
    },
    [locale, isAr],
  );

  const ForwardArrow = isAr ? ArrowLeft : ArrowRight;
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  if (loading) {
    return (
      <section className="py-14 bg-[#F9F9FB] dark:bg-darkmode">
        <div className="container mx-auto px-4 max-w-6xl space-y-6 animate-pulse">
          <div className="h-16 rounded-2xl bg-slate-200 dark:bg-darklight" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-slate-200 dark:bg-darklight" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-[75vh] bg-[#F8FAFC] py-12 dark:bg-darkmode sm:py-16"
    >
      <div className="container mx-auto max-w-6xl px-4">
        <PathStepper
          step={currentStep}
          selectedFolder={selectedFolder}
          selectedAge={selectedAge}
          onGoFolder={() => {
            setSelectedFolder(null);
            setSelectedAge(null);
            setLanguageFilter("all");
          }}
          onGoAge={() => {
            setSelectedAge(null);
            setLanguageFilter("all");
          }}
          isAr={isAr}
          locale={locale}
        />

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* STEP 1: CHOOSE FOLDER / TRACK                                       */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {currentStep === 1 && (
          <div className="space-y-8">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  {tr("الخطوة الأولى", "STEP 01")}
                </p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-MidnightNavyText dark:text-white sm:text-3xl">
                  {tr("اختر مسار التعلم المناسب", "Choose a Learning Track")}
                </h2>
                <p className="mt-1.5 max-w-xl text-sm text-slate-600 dark:text-darkmuted">
                  {tr(
                    "ابدأ باختيار التخصص أو المجلد التعليمي، ثم حدد الفئة العمرية لعرض المراحل الدراسية.",
                    "Start by picking a track folder, then choose the student's age group to explore the syllabus.",
                  )}
                </p>
              </div>
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-MidnightNavyText dark:border-dark_border dark:bg-darklight dark:text-white">
                <FolderOpen className="h-3.5 w-3.5 text-primary" />
                {folders.length} {tr("مسارات متاحة", "available tracks")}
              </span>
            </header>

            {folders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-dark_border dark:bg-darklight">
                <FolderOpen className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                <p className="text-sm font-semibold text-slate-500 dark:text-darkmuted">
                  {tr("لا توجد مسارات تعليمية مضافة حالياً", "No curriculum tracks available yet")}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {folders.map((folder) => {
                  const fStages = getFolderStages(folder._id);
                  const folderColor = folder.color || "#ff6700";
                  const totalLessons = fStages.reduce((s, st) => s + (st.lessons_count || 0), 0);
                  const matchingAges = ageCategories.filter((a) =>
                    fStages.some((st) => stageMatchesAge(st, a)),
                  );

                  return (
                    <button
                      key={folder._id}
                      type="button"
                      onClick={() => handleSelectFolder(folder)}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-start shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl dark:border-dark_border dark:bg-darklight dark:hover:border-slate-600"
                    >
                      {/* Top Color Accent Hairline */}
                      <div className="h-1.5 w-full" style={{ backgroundColor: folderColor }} />

                      {/* Cover Media */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-darkmode">
                        {folder.cover_image ? (
                          <img
                            src={folder.cover_image}
                            alt={folder.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div
                            className="flex h-full w-full flex-col items-center justify-center p-6"
                            style={{ backgroundColor: `${folderColor}14` }}
                          >
                            <div
                              className="flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-sm"
                              style={{ backgroundColor: folderColor }}
                            >
                              <FolderOpen className="h-7 w-7" />
                            </div>
                          </div>
                        )}

                        <span className="absolute end-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-extrabold text-MidnightNavyText shadow-sm backdrop-blur-sm dark:bg-darkmode/90 dark:text-white">
                          {fStages.length} {tr("مراحل", "stages")}
                        </span>
                      </div>

                      {/* Card Body */}
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: folderColor }}
                          />
                          <h3 className="truncate text-lg font-extrabold text-MidnightNavyText transition-colors group-hover:text-primary dark:text-white">
                            {folder.name}
                          </h3>
                        </div>

                        {/* Age tags available inside this folder */}
                        {matchingAges.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {matchingAges.slice(0, 4).map((age) => (
                              <span
                                key={age._id}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-dark_border dark:bg-darkmode dark:text-darkmuted"
                              >
                                {getAgeDisplay(age.age_range, locale)}
                              </span>
                            ))}
                            {matchingAges.length > 4 && (
                              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-darkmode">
                                +{matchingAges.length - 4}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-dark_border mt-5">
                          <span className="font-semibold text-slate-500 dark:text-darkmuted">
                            {totalLessons} {tr("درس تطبيقي", "lessons")}
                          </span>
                          <span
                            className="inline-flex items-center gap-1.5 font-extrabold transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                            style={{ color: folderColor }}
                          >
                            {tr("اختر السن", "Select Age")}
                            <ForwardArrow className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* STEP 2: CHOOSE AGE GROUP INSIDE SELECTED FOLDER                     */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {currentStep === 2 && selectedFolder && (
          <div className="space-y-8">
            {/* Selected Folder Context Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-dark_border dark:bg-darklight">
              <div className="flex items-center gap-3.5">
                {selectedFolder.cover_image ? (
                  <img
                    src={selectedFolder.cover_image}
                    alt={selectedFolder.name}
                    className="h-12 w-16 rounded-xl object-cover border border-slate-200 dark:border-dark_border"
                  />
                ) : (
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: selectedFolder.color || "#ff6700" }}
                  >
                    <FolderOpen className="h-5 w-5" />
                  </div>
                )}
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {tr("المسار المختار", "Selected Track")}
                  </span>
                  <h3 className="text-base font-extrabold text-MidnightNavyText dark:text-white">
                    {selectedFolder.name}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedFolder(null);
                  setSelectedAge(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-MidnightNavyText transition hover:border-primary hover:text-primary dark:border-dark_border dark:bg-darkmode dark:text-white"
              >
                <BackArrow className="h-3.5 w-3.5" />
                {tr("تغيير المسار", "Change Track")}
              </button>
            </div>

            <header>
              <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                {tr("الخطوة الثانية", "STEP 02")}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-MidnightNavyText dark:text-white sm:text-3xl">
                {tr("اختر الفئة العمرية المناسبة للطالب", "Select the Student's Age Group")}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-slate-600 dark:text-darkmuted">
                {tr(
                  `اختر عمر الطالب لاستعراض المراحل والأدوات المخصصة له داخل مسار "${selectedFolder.name}".`,
                  `Pick an age bracket to view tailored stages and tools inside "${selectedFolder.name}".`,
                )}
              </p>
            </header>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ageOptionsForFolder.map(({ age, count, platforms }) => {
                const disabled = count === 0;
                const folderColor = selectedFolder.color || "#ff6700";

                return (
                  <button
                    key={age._id}
                    type="button"
                    disabled={disabled}
                    onClick={() => !disabled && handleSelectAge(age)}
                    className={`group flex flex-col justify-between rounded-2xl border p-5 text-start transition-all duration-200 ${
                      disabled
                        ? "cursor-not-allowed border-slate-200/70 bg-slate-50/60 opacity-55 dark:border-dark_border dark:bg-darklight/40"
                        : "border-slate-200 bg-white shadow-sm hover:-translate-y-0.5 hover:border-primary hover:shadow-lg dark:border-dark_border dark:bg-darklight dark:hover:border-primary"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-extrabold"
                          style={
                            disabled
                              ? undefined
                              : {
                                  backgroundColor: `${folderColor}15`,
                                  color: folderColor,
                                }
                          }
                        >
                          <Users className="h-3.5 w-3.5" />
                          {getAgeDisplay(age.age_range, locale)}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                            disabled
                              ? "bg-slate-200/70 text-slate-500 dark:bg-darkmode"
                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                          }`}
                        >
                          {disabled
                            ? tr("غير متاح بهذا المسار", "Not in this track")
                            : `${count} ${tr("مراحل", "stages")}`}
                        </span>
                      </div>

                      <h3 className="mt-4 text-lg font-extrabold text-MidnightNavyText group-hover:text-primary dark:text-white">
                        {isAr ? age.name_ar : age.name_en}
                      </h3>

                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-darkmuted">
                        {isAr ? age.description_ar : age.description_en}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-dark_border">
                      <div className="flex flex-wrap gap-1">
                        {platforms.slice(0, 2).map((p) => (
                          <span
                            key={p}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-darkmode dark:text-darkmuted"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                      {!disabled && (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-primary">
                          {tr("عرض المنهج", "View Syllabus")}
                          <ForwardArrow className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* STEP 3: CURRICULUM STAGES ROADMAP                                   */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {currentStep === 3 && selectedFolder && selectedAge && (
          <div className="space-y-8">
            {/* Editorial Summary & Inline Age Switcher Header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFolder(null);
                        setSelectedAge(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-MidnightNavyText transition hover:border-primary hover:text-primary dark:border-dark_border dark:bg-darkmode dark:text-white"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: selectedFolder.color || "#ff6700" }}
                      />
                      {selectedFolder.name}
                    </button>
                    <span className="text-slate-300 dark:text-dark_border">/</span>
                    <button
                      type="button"
                      onClick={() => setSelectedAge(null)}
                      className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary hover:bg-primary/20 transition"
                    >
                      <Users className="h-3.5 w-3.5" />
                      {getAgeDisplay(selectedAge.age_range, locale)}
                    </button>
                  </div>

                  <h2 className="text-2xl font-extrabold text-MidnightNavyText dark:text-white sm:text-3xl">
                    {selectedFolder.name} — {isAr ? selectedAge.name_ar : selectedAge.name_en}
                  </h2>
                  <p className="max-w-2xl text-sm text-slate-600 dark:text-darkmuted">
                    {isAr ? selectedAge.description_ar : selectedAge.description_en}
                  </p>
                </div>

                {/* Track Metrics */}
                <div className="grid grid-cols-3 gap-2.5 sm:shrink-0">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-center dark:border-dark_border dark:bg-darkmode">
                    <span className="block text-xl font-black tabular-nums text-primary">
                      {summaryStats.stagesCount}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-darkmuted">
                      {tr("مراحل", "Stages")}
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-center dark:border-dark_border dark:bg-darkmode">
                    <span className="block text-xl font-black tabular-nums text-MidnightNavyText dark:text-white">
                      {summaryStats.lessonsTotal}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-darkmuted">
                      {tr("درس", "Lessons")}
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-center dark:border-dark_border dark:bg-darkmode">
                    <span className="block text-xl font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                      {summaryStats.projectsTotal}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-darkmuted">
                      {tr("مشروع", "Projects")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Switcher Row: Other Age Pills inside same Folder + Language Track Filter */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-dark_border">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="me-1 text-[11px] font-bold text-slate-400">
                    {tr("تبديل السن:", "Switch Age:")}
                  </span>
                  {ageOptionsForFolder
                    .filter((o) => o.count > 0)
                    .map(({ age }) => {
                      const active = String(age._id) === String(selectedAge._id);
                      return (
                        <button
                          key={age._id}
                          type="button"
                          onClick={() => handleSelectAge(age)}
                          className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                            active
                              ? "bg-primary text-white shadow-sm"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-darkmode dark:text-darkmuted dark:hover:bg-dark_input"
                          }`}
                        >
                          {getAgeDisplay(age.age_range, locale)}
                        </button>
                      );
                    })}
                </div>

                {/* Coding Track Type Filter */}
                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-dark_border dark:bg-darkmode">
                  <SlidersHorizontal className="mx-1.5 h-3.5 w-3.5 text-slate-400" />
                  {[
                    { id: "all" as const, label: tr("الكل", "All") },
                    { id: "block" as const, label: tr("برمجة بلوكات", "Block") },
                    { id: "text" as const, label: tr("برمجة نصية", "Text") },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLanguageFilter(opt.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        languageFilter === opt.id
                          ? "bg-white text-MidnightNavyText shadow-sm dark:bg-primary dark:text-white"
                          : "text-slate-500 hover:text-MidnightNavyText dark:text-darkmuted dark:hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Numbered Syllabus Stages List */}
            {activeStages.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-dark_border dark:bg-darklight">
                <Code2 className="mx-auto mb-3 h-10 w-10 text-slate-300" />
                <p className="text-sm font-semibold text-slate-500 dark:text-darkmuted">
                  {tr("لا توجد مراحل مطابقة لهذا الفلتر", "No stages match this filter")}
                </p>
              </div>
            ) : (
              <div className="relative space-y-4">
                {activeStages.map((stage, idx) => {
                  const stageNum = String(idx + 1).padStart(2, "0");
                  const langLabel = getLanguageLabel(stage.language_type, locale);
                  const block = isBlockTrack(stage.language_type);
                  const accentColor = selectedFolder.color || "#ff6700";

                  return (
                    <article
                      key={stage._id || idx}
                      onClick={() => setSelectedStage(stage)}
                      className="group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg dark:border-dark_border dark:bg-darklight sm:p-6"
                    >
                      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                        {/* Number + Platform + Copy */}
                        <div className="flex min-w-0 flex-1 items-start gap-4">
                          <div className="flex flex-col items-center gap-2 shrink-0">
                            <span
                              className="flex h-11 w-11 items-center justify-center rounded-xl text-sm font-black text-white shadow-sm"
                              style={{ backgroundColor: accentColor }}
                            >
                              {stageNum}
                            </span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-MidnightNavyText dark:border-dark_border dark:bg-darkmode dark:text-white">
                              <PlatformIcon platform={stage.platform} />
                            </span>
                          </div>

                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-MidnightNavyText dark:bg-darkmode dark:text-white">
                                {stage.platform}
                              </span>
                              <span
                                className={`rounded-md px-2.5 py-0.5 text-[11px] font-bold ${
                                  block
                                    ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                    : "bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300"
                                }`}
                              >
                                {langLabel}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-darkmuted">
                                <Clock className="h-3.5 w-3.5 text-primary" />
                                {stage.duration}
                              </span>
                            </div>

                            <h3 className="text-lg font-extrabold text-MidnightNavyText transition-colors group-hover:text-primary dark:text-white sm:text-xl">
                              {isAr ? stage.title_ar : stage.title_en}
                            </h3>

                            <p className="line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-darkmuted">
                              {isAr ? stage.description_ar : stage.description_en}
                            </p>
                          </div>
                        </div>

                        {/* Metrics + Action */}
                        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-dark_border md:w-64 md:shrink-0 md:flex-col md:items-end md:border-t-0 md:border-s md:ps-6 md:pt-0">
                          <div className="flex items-center gap-4 text-xs">
                            <div className="flex items-center gap-1.5 text-slate-600 dark:text-darkmuted">
                              <BookOpen className="h-4 w-4 text-primary" />
                              <strong className="font-extrabold tabular-nums text-MidnightNavyText dark:text-white">
                                {stage.lessons_count}
                              </strong>
                              <span>{tr("درس", "lessons")}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-600 dark:text-darkmuted">
                              <Layers className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                              <strong className="font-extrabold tabular-nums text-MidnightNavyText dark:text-white">
                                {stage.projects_count}
                              </strong>
                              <span>{tr("مشروع", "projects")}</span>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-xs font-extrabold text-MidnightNavyText transition group-hover:bg-primary group-hover:text-white dark:bg-darkmode dark:text-white">
                            {tr("عرض تفاصيل المرحلة", "Explore Syllabus")}
                            <ForwardArrow className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Stage Syllabus Modal */}
      {selectedStage && (
        <StageModal
          stage={selectedStage}
          onClose={() => setSelectedStage(null)}
          onEnroll={handleEnroll}
          t={t}
          locale={locale}
        />
      )}
    </section>
  );
};

export default CurriculumTimeline;
