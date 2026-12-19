"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  FolderOpen,
  Clock,
  BookOpen,
  Layers,
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
} from "lucide-react";
import toast from "react-hot-toast";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";
import StageModal, {
  type CurriculumStage,
  type LanguageType,
} from "./StageModal";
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

interface InitialData {
  stages: CurriculumStage[];
  categories: CurriculumCategory[];
  ageCategories: AgeCategory[];
}

const GENERAL_FOLDER_ID = "__general__";

// ─── Design tokens (sticker style) ────────────────────────────────────────────

// Fills used when a track has no color, and for age cards / stage numbers.
const PALETTE = ["#FFB9A0", "#FEAF00", "#FF6700", "#8FD1C9"];

const STICKER =
  "border-2 border-secondary rounded-2xl shadow-sticker dark:border-white/80 dark:shadow-sticker-dark";

const TAG_BASE =
  "inline-block rounded-full border-2 border-secondary px-3 text-[13px] font-extrabold dark:border-white/80";
const TAG = `${TAG_BASE} bg-white text-secondary dark:bg-darkmode dark:text-white`;

const pill = (active: boolean) =>
  `${TAG_BASE} cursor-pointer py-0.5 transition ${
    active
      ? "bg-secondary text-white dark:bg-white dark:text-secondary"
      : "bg-white text-secondary hover:bg-[#FEAF00] dark:bg-darkmode dark:text-white dark:hover:bg-darklight"
  }`;

// ─── Pure Helpers ─────────────────────────────────────────────────────────────

/** Picks dark ink or white text depending on the fill color brightness. */
function inkOn(hex: string): string {
  try {
    let h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const n = parseInt(h, 16);
    if (Number.isNaN(n) || h.length !== 6) return "#00303A";
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.55 ? "#00303A" : "#FFFFFF";
  } catch {
    return "#00303A";
  }
}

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

// ─── Stepper ──────────────────────────────────────────────────────────────────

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

  const items = [
    {
      num: 1,
      text: `${tr("المسار", "Track")}${selectedFolder ? `: ${selectedFolder.name}` : ""}`,
      active: step === 1,
      done: step > 1,
      clickable: step > 1,
      onClick: onGoFolder,
    },
    {
      num: 2,
      text: `${tr("الفئة العمرية", "Age group")}${
        selectedAge ? `: ${getAgeDisplay(selectedAge.age_range, locale)}` : ""
      }`,
      active: step === 2,
      done: step > 2,
      clickable: step > 2,
      onClick: onGoAge,
    },
    {
      num: 3,
      text: tr("المنهج", "Curriculum"),
      active: step === 3,
      done: false,
      clickable: false,
      onClick: () => {},
    },
  ];

  return (
    <nav aria-label="Curriculum steps" className="mb-9 flex flex-wrap gap-3">
      {items.map((s) => {
        const Tag = s.clickable ? "button" : "div";
        const tone = s.active
          ? "border-secondary bg-[#FEAF00] font-extrabold text-secondary shadow-sticker-sm dark:border-white/80"
          : s.done
            ? "border-secondary bg-secondary text-white dark:border-white/80 dark:bg-darklight"
            : "border-dashed border-slate-400 text-slate-500 dark:border-dark_border dark:text-darkmuted";

        return (
          <Tag
            key={s.num}
            type={s.clickable ? "button" : undefined}
            onClick={s.clickable ? s.onClick : undefined}
            aria-current={s.active ? "step" : undefined}
            className={`flex items-center gap-2.5 rounded-full border-2 py-2 pe-5 ps-2.5 text-[15px] font-semibold transition ${tone} ${
              s.clickable ? "cursor-pointer hover:-translate-y-0.5" : ""
            }`}
          >
            <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border-2 border-current text-sm font-extrabold">
              {s.done ? <Check className="h-4 w-4" /> : s.num}
            </span>
            <span className="max-w-[220px] truncate">{s.text}</span>
          </Tag>
        );
      })}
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
        color: "#8FD1C9",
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

  const folderStages = useMemo(
    () => (selectedFolder ? getFolderStages(selectedFolder._id) : []),
    [selectedFolder, getFolderStages],
  );

  const ageOptionsForFolder = useMemo(() => {
    return ageCategories.map((age) => {
      const matching = folderStages.filter((st) => stageMatchesAge(st, age));
      const platforms = Array.from(new Set(matching.map((m) => m.platform).filter(Boolean)));
      return { age, stages: matching, count: matching.length, platforms };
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
    };
  }, [selectedFolder, selectedAge, folderStages]);

  const currentStep: 1 | 2 | 3 = !selectedFolder ? 1 : !selectedAge ? 2 : 3;

  const resetToFolders = () => {
    setSelectedFolder(null);
    setSelectedAge(null);
    setLanguageFilter("all");
  };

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
      <section className="bg-[#FFF4E3] py-14 dark:bg-darkmode">
        <div className="container mx-auto max-w-6xl animate-pulse space-y-6 px-4">
          <div className="h-10 w-2/3 rounded-full bg-slate-200 dark:bg-darklight" />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-60 rounded-2xl bg-slate-200 dark:bg-darklight" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  const bigLayout = folders.length > 2;

  return (
    <section
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-[75vh] bg-[#FFF4E3] py-12 dark:bg-darkmode sm:py-16"
    >
      <div className="container mx-auto max-w-6xl px-4">
        <PathStepper
          step={currentStep}
          selectedFolder={selectedFolder}
          selectedAge={selectedAge}
          onGoFolder={resetToFolders}
          onGoAge={() => {
            setSelectedAge(null);
            setLanguageFilter("all");
          }}
          isAr={isAr}
          locale={locale}
        />

        {/* ═══════════════ STEP 1: TRACKS ═══════════════ */}
        {currentStep === 1 && (
          <div>
            <h2 className="text-3xl font-black leading-tight text-secondary dark:text-white md:text-5xl">
              {tr("اختار المسار اللي هتبدأ بيه", "Pick the track to start with")}
            </h2>
            <p className="mt-2 max-w-xl text-base leading-relaxed text-secondary/80 dark:text-darkmuted">
              {tr(
                "كل مسار فيه مراحل مرتبة من الأسهل للأصعب. اختار واحد وكمّل.",
                "Every track runs from easiest to hardest. Pick one and keep going.",
              )}
            </p>

            {folders.length === 0 ? (
              <div className={`mt-8 bg-white p-12 text-center dark:bg-darklight ${STICKER}`}>
                <FolderOpen className="mx-auto mb-3 h-10 w-10 text-secondary dark:text-white" />
                <p className="text-base font-extrabold text-secondary dark:text-white">
                  {tr("لسه مفيش مسارات مضافة", "No tracks yet")}
                </p>
              </div>
            ) : (
              <div
                className={`mt-8 grid grid-cols-1 gap-6 ${
                  bigLayout ? "md:grid-cols-3 md:auto-rows-[minmax(230px,auto)]" : "md:grid-cols-2"
                }`}
              >
                {folders.map((folder, idx) => {
                  const fStages = getFolderStages(folder._id);
                  const fill = folder.color || PALETTE[idx % PALETTE.length];
                  const ink = inkOn(fill);
                  const totalLessons = fStages.reduce((s, st) => s + (st.lessons_count || 0), 0);
                  const matchingAges = ageCategories.filter((a) =>
                    fStages.some((st) => stageMatchesAge(st, a)),
                  );
                  const isHero = bigLayout && idx === 0;
                  const isWide =
                    bigLayout && idx === folders.length - 1 && idx > 0 && (folders.length - 1) % 2 === 1;

                  return (
                    <button
                      key={folder._id}
                      type="button"
                      onClick={() => handleSelectFolder(folder)}
                      style={{ backgroundColor: fill, color: ink }}
                      className={`group relative flex flex-col p-6 text-start transition-transform hover:-translate-y-1 ${STICKER} ${
                        isHero ? "md:row-span-2" : ""
                      } ${isWide ? "md:col-span-2" : ""}`}
                    >
                      <span className="self-start rounded-lg bg-secondary px-3 py-0.5 text-sm font-extrabold text-white">
                        {tr("مسار", "Track")} {String(idx + 1).padStart(2, "0")}
                      </span>

                      {folder.cover_image && (
                        <img
                          src={folder.cover_image}
                          alt=""
                          className="absolute end-5 top-5 h-14 w-14 rounded-xl border-2 border-secondary object-cover"
                        />
                      )}

                      <h3
                        className={`mt-3.5 font-black leading-tight ${
                          isHero ? "text-3xl md:text-5xl" : "text-2xl"
                        }`}
                      >
                        {folder.name}
                      </h3>

                      <div className="mt-auto pt-6">
                        {matchingAges.length > 0 && (
                          <div className="mb-3 flex flex-wrap gap-1.5">
                            {matchingAges.slice(0, 4).map((age) => (
                              <span key={age._id} className={TAG}>
                                {getAgeDisplay(age.age_range, locale)}
                              </span>
                            ))}
                            {matchingAges.length > 4 && (
                              <span className={TAG}>+{matchingAges.length - 4}</span>
                            )}
                          </div>
                        )}
                        <div className="flex items-center justify-between border-t-2 border-current pt-2.5 text-sm font-extrabold">
                          <span>
                            {fStages.length} {tr("مراحل", "stages")} · {totalLessons}{" "}
                            {tr("درس", "lessons")}
                          </span>
                          <span className="inline-flex items-center gap-1.5 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
                            {tr("اختر السن", "Pick age")}
                            <ForwardArrow className="h-4 w-4" />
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

        {/* ═══════════════ STEP 2: AGE ═══════════════ */}
        {currentStep === 2 && selectedFolder && (
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-black leading-tight text-secondary dark:text-white md:text-5xl">
                  {tr("عمر الطالب كام؟", "How old is the student?")}
                </h2>
                <p className="mt-2 max-w-xl text-base leading-relaxed text-secondary/80 dark:text-darkmuted">
                  {tr(
                    `هنعرضلك المراحل المناسبة لسنه جوه مسار "${selectedFolder.name}".`,
                    `We'll show the stages that fit their age inside "${selectedFolder.name}".`,
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={resetToFolders}
                className={`${TAG_BASE} inline-flex items-center gap-1.5 bg-white py-1.5 text-sm text-secondary transition hover:bg-[#FEAF00] dark:bg-darkmode dark:text-white`}
              >
                <BackArrow className="h-4 w-4" />
                {tr("غيّر المسار", "Change track")}
              </button>
            </div>

            <div className="mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {ageOptionsForFolder.map(({ age, count, platforms }, i) => {
                const disabled = count === 0;
                const fill = PALETTE[i % PALETTE.length];

                return (
                  <button
                    key={age._id}
                    type="button"
                    disabled={disabled}
                    onClick={() => !disabled && handleSelectAge(age)}
                    className={`flex min-h-[360px] flex-col overflow-hidden text-start transition-transform ${STICKER} ${
                      disabled
                        ? "cursor-not-allowed !shadow-none bg-[repeating-linear-gradient(45deg,#fff,#fff_10px,#EFE6D6_10px,#EFE6D6_20px)] dark:bg-[repeating-linear-gradient(45deg,#161b22,#161b22_10px,#21262d_10px,#21262d_20px)]"
                        : "bg-white hover:-translate-y-1 dark:bg-darklight"
                    }`}
                  >
                    <div
                      className="border-b-2 border-secondary px-6 pb-4 pt-6 dark:border-white/80"
                      style={disabled ? undefined : { backgroundColor: fill, color: inkOn(fill) }}
                    >
                      <div
                        className={`break-words text-5xl font-black leading-none ${
                          disabled ? "text-secondary dark:text-white" : ""
                        }`}
                      >
                        {getAgeDisplay(age.age_range, locale)}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col px-6 py-5">
                      <h3 className="text-xl font-black text-secondary dark:text-white">
                        {isAr ? age.name_ar : age.name_en}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-secondary/80 dark:text-darkmuted">
                        {disabled
                          ? tr("مش متاح في المسار ده دلوقتي.", "Not available in this track yet.")
                          : isAr
                            ? age.description_ar
                            : age.description_en}
                      </p>

                      <div className="mt-auto pt-4">
                        {platforms.length > 0 && (
                          <div className="mb-2.5 flex flex-wrap gap-1.5">
                            {platforms.slice(0, 2).map((p) => (
                              <span key={p} className={TAG}>
                                {p}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center justify-between text-sm font-extrabold text-secondary dark:text-white">
                          <span>
                            {disabled
                              ? tr("غير متاح", "Unavailable")
                              : `${count} ${tr("مراحل", "stages")}`}
                          </span>
                          {!disabled && <ForwardArrow className="h-4 w-4" />}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ═══════════════ STEP 3: CURRICULUM ═══════════════ */}
        {currentStep === 3 && selectedFolder && selectedAge && (
          <div>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="text-3xl font-black leading-tight text-secondary dark:text-white md:text-5xl">
                  {isAr ? selectedAge.name_ar : selectedAge.name_en}
                </h2>
                <p className="mt-2 max-w-xl text-base leading-relaxed text-secondary/80 dark:text-darkmuted">
                  {selectedFolder.name} · {getAgeDisplay(selectedAge.age_range, locale)}.{" "}
                  {isAr ? selectedAge.description_ar : selectedAge.description_en}
                </p>
              </div>

              <div className="flex flex-wrap gap-3 text-lg font-black text-secondary">
                {[
                  { v: summaryStats.stagesCount, l: tr("مراحل", "stages"), bg: "#FEAF00" },
                  { v: summaryStats.lessonsTotal, l: tr("درس", "lessons"), bg: "#8FD1C9" },
                  { v: summaryStats.projectsTotal, l: tr("مشاريع", "projects"), bg: "#FFB9A0" },
                ].map((s) => (
                  <span
                    key={s.l}
                    style={{ backgroundColor: s.bg }}
                    className="rounded-2xl border-2 border-secondary px-4 py-2 shadow-sticker-sm dark:border-white/80"
                  >
                    {s.v} {s.l}
                  </span>
                ))}
              </div>
            </div>

            {/* Controls */}
            <div className="my-7 flex flex-wrap items-center justify-between gap-4 text-sm font-extrabold text-secondary dark:text-white">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="me-1">{tr("السن:", "Age:")}</span>
                {ageOptionsForFolder
                  .filter((o) => o.count > 0)
                  .map(({ age }) => (
                    <button
                      key={age._id}
                      type="button"
                      onClick={() => handleSelectAge(age)}
                      className={pill(String(age._id) === String(selectedAge._id))}
                    >
                      {getAgeDisplay(age.age_range, locale)}
                    </button>
                  ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="me-1">{tr("النوع:", "Type:")}</span>
                {[
                  { id: "all" as const, label: tr("الكل", "All") },
                  { id: "block" as const, label: tr("بلوكات", "Block") },
                  { id: "text" as const, label: tr("نصي", "Text") },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguageFilter(opt.id)}
                    className={pill(languageFilter === opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Stages */}
            {activeStages.length === 0 ? (
              <div className={`bg-white p-10 text-center dark:bg-darklight ${STICKER}`}>
                <Code2 className="mx-auto mb-3 h-10 w-10 text-secondary dark:text-white" />
                <p className="text-base font-extrabold text-secondary dark:text-white">
                  {tr("مفيش مراحل بالفلتر ده. جرّب نوع تاني.", "No stages match. Try another type.")}
                </p>
              </div>
            ) : (
              <div>
                {activeStages.map((stage, idx) => {
                  const fill = PALETTE[idx % PALETTE.length];
                  const block = isBlockTrack(stage.language_type);
                  const open = () => setSelectedStage(stage);

                  return (
                    <article
                      key={stage._id || idx}
                      role="button"
                      tabIndex={0}
                      onClick={open}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          open();
                        }
                      }}
                      className={`group mb-5 grid cursor-pointer overflow-hidden bg-white transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary dark:bg-darklight md:grid-cols-[110px_1fr_230px] ${STICKER}`}
                    >
                      <div
                        className="flex items-center justify-center border-b-2 border-secondary py-4 text-5xl font-black dark:border-white/80 md:border-b-0 md:border-e-2"
                        style={{ backgroundColor: fill, color: inkOn(fill) }}
                      >
                        {idx + 1}
                      </div>

                      <div className="min-w-0 px-6 py-5">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <span
                            className={`${TAG_BASE} inline-flex items-center gap-1.5 text-secondary ${
                              block ? "bg-[#FEAF00]" : "bg-[#8FD1C9]"
                            }`}
                          >
                            <PlatformIcon platform={stage.platform} className="h-3.5 w-3.5" />
                            {stage.platform}
                          </span>
                          <span className="text-[13px] font-semibold text-secondary/80 dark:text-darkmuted">
                            {getLanguageLabel(stage.language_type, locale)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-secondary/80 dark:text-darkmuted">
                            <Clock className="h-3.5 w-3.5" />
                            {stage.duration}
                          </span>
                        </div>
                        <h3 className="text-xl font-black text-secondary dark:text-white sm:text-2xl">
                          {isAr ? stage.title_ar : stage.title_en}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-secondary/80 dark:text-darkmuted">
                          {isAr ? stage.description_ar : stage.description_en}
                        </p>
                      </div>

                      <div className="flex flex-col justify-center gap-2 border-t-2 border-dashed border-slate-400 px-6 py-5 text-sm font-extrabold text-secondary dark:border-dark_border dark:text-white md:border-s-2 md:border-t-0">
                        <span className="inline-flex items-center gap-2">
                          <BookOpen className="h-4 w-4" />
                          {stage.lessons_count} {tr("درس", "lessons")}
                        </span>
                        <span className="inline-flex items-center gap-2">
                          <Layers className="h-4 w-4" />
                          {stage.projects_count} {tr("مشروع", "projects")}
                        </span>
                        <span className="mt-1 inline-flex items-center gap-1.5 text-primary">
                          {tr("تفاصيل المرحلة", "Stage details")}
                          <ForwardArrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                        </span>
                      </div>
                    </article>
                  );
                })}

                <div className="rounded-2xl border-2 border-dashed border-secondary p-4 text-center text-lg font-black text-secondary dark:border-white/80 dark:text-white">
                  {tr(
                    "آخر المحطة: مشروع التخرج وشهادة الإتمام",
                    "Final stop: graduation project and completion certificate",
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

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