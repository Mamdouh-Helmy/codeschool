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
  Trophy,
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
  cover_image?: string; // لم يعد يُستخدم في العرض
  description?: string; // اختياري: لو أضفته في الموديل والـ select هيظهر تحت اسم المسار
  color?: string;
  order?: number;
}

interface InitialData {
  stages: CurriculumStage[];
  categories: CurriculumCategory[];
  ageCategories: AgeCategory[];
}

const GENERAL_FOLDER_ID = "__general__";

// ─── Design tokens ────────────────────────────────────────────────────────────
// Light: حواف teal غامقة + ظل صلب (sticker)
// Dark : حواف رمادية هادية بدل الأبيض (ده اللي كان بيزغلل) + ظل teal بدل البرتقالي

const PALETTE = ["#FFB9A0", "#FEAF00", "#FF6700", "#8FD1C9"];

const LINE = "border-secondary dark:border-[#3b4551]"; // أسطح عادية (كروت بيضاء/داكنة)
const LINE_INK = "border-secondary dark:border-[#05080d]"; // أسطح ملونة

const STICKER = `rounded-2xl border-2 ${LINE} shadow-sticker dark:shadow-[5px_5px_0_0_#0d5f6e]`;
const STICKER_FILL = `rounded-2xl border-2 ${LINE_INK} shadow-sticker dark:shadow-[5px_5px_0_0_#0d5f6e]`;
const STICKER_SM = `border-2 ${LINE_INK} shadow-sticker-sm dark:shadow-[3px_3px_0_0_#0d5f6e]`;

// حركة "الاستيكر": يطلع لفوق عند الهوفر ويتضغط عند الضغط
const PRESS =
  "transition-all duration-150 hover:-translate-y-1 hover:shadow-[8px_8px_0_0_#004d59] dark:hover:shadow-[8px_8px_0_0_#0d5f6e] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none";

const TAG_BASE = "inline-block rounded-full border-2 px-3 text-[13px] font-extrabold";
// تاج فوق لون
const TAG_FILL = `${TAG_BASE} border-secondary bg-white text-secondary dark:border-[#05080d] dark:bg-[#05080d] dark:text-white`;
// تاج فوق كارت أبيض/داكن
const TAG_NEUTRAL = `${TAG_BASE} border-secondary bg-white text-secondary dark:border-[#3b4551] dark:bg-darkmode dark:text-white`;

const pill = (active: boolean) =>
  `${TAG_BASE} cursor-pointer py-0.5 transition ${
    active
      ? "border-secondary bg-secondary text-white dark:border-[#FEAF00] dark:bg-[#FEAF00] dark:text-secondary"
      : "border-secondary bg-white text-secondary hover:bg-[#FEAF00] dark:border-[#3b4551] dark:bg-darkmode dark:text-white dark:hover:bg-darklight"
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

/** "6–8 سنة" → { num: "6–8", unit: "سنة" } */
function splitAge(s: string): { num: string; unit: string } {
  const m = s.match(/^\s*([\d٠-٩][\d٠-٩\s–—\-+]*)\s*(.*)$/);
  return m ? { num: m[1].trim(), unit: m[2].trim() } : { num: s, unit: "" };
}

/** الأرقام دايماً LTR عشان "6–8" ما تتعكسش جوه سياق عربي */
function AgeNum({ value }: { value: string }) {
  return (
    <bdi dir="ltr" className="inline-block">
      {value}
    </bdi>
  );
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

/**
 * Layout ذكي لأي عدد مسارات:
 *  3 أو 4  → bento (كارت أول كبير زي التصميم)
 *  5+      → شبكة 3 أعمدة، والصف الأخير بيتمد عشان ما يفضلش فراغ
 */
function cardLayout(idx: number, n: number): string {
  const last = idx === n - 1;
  if (n <= 2) return "";

  if (n === 3) {
    if (idx === 0) return "lg:row-span-2";
    if (idx === 1) return "lg:col-span-2";
    return "md:col-span-2 lg:col-span-2";
  }
  if (n === 4) {
    if (idx === 0) return "lg:row-span-2";
    if (idx === 3) return "lg:col-span-2";
    return "";
  }

  if (!last) return "";
  const rem = n % 3;
  const oddMd = n % 2 === 1 ? "md:col-span-2" : "";
  if (rem === 1) return `${oddMd} lg:col-span-3`;
  if (rem === 2) return `${oddMd} lg:col-span-2`;
  return `${oddMd} ${oddMd ? "lg:col-span-1" : ""}`;
}

// ─── Small UI pieces ──────────────────────────────────────────────────────────

/** عنوان بكلمة متعلّمة بالماركر (بدل عنوان + سطر وصف تقليدي) */
function Heading({
  before = "",
  mark,
  after = "",
}: {
  before?: string;
  mark?: string;
  after?: string;
}) {
  return (
    <h2 className="text-3xl font-black leading-[1.4] text-secondary dark:text-white md:text-5xl md:leading-[1.35]">
      {before}
      {mark && (
        <span
          className={`mx-1 inline-block -rotate-1 rounded-lg border-2 bg-[#FEAF00] px-3 text-secondary ${LINE_INK}`}
        >
          {mark}
        </span>
      )}
      {after}
    </h2>
  );
}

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

  const items: {
    num: number;
    text: React.ReactNode;
    active: boolean;
    done: boolean;
    clickable: boolean;
    onClick: () => void;
  }[] = [
    {
      num: 1,
      text: (
        <>
          {tr("المسار", "Track")}
          {selectedFolder ? `: ${selectedFolder.name}` : ""}
        </>
      ),
      active: step === 1,
      done: step > 1,
      clickable: step > 1,
      onClick: onGoFolder,
    },
    {
      num: 2,
      text: (
        <>
          {tr("الفئة العمرية", "Age group")}
          {selectedAge && (
            <>
              : <AgeNum value={splitAge(getAgeDisplay(selectedAge.age_range, locale)).num} />
            </>
          )}
        </>
      ),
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
          ? `${LINE_INK} bg-[#FEAF00] font-extrabold text-secondary shadow-sticker-sm dark:shadow-[3px_3px_0_0_#0d5f6e]`
          : s.done
            ? "border-secondary bg-secondary text-white dark:border-[#3b4551] dark:bg-darklight"
            : "border-dashed border-slate-400 text-slate-500 dark:border-[#3b4551] dark:text-darkmuted";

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const n = folders.length;
  const bento = n === 3 || n === 4;
  const gridCols =
    n === 1
      ? "max-w-2xl grid-cols-1"
      : n === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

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
            <Heading
              before={tr("اختار ", "Pick the ")}
              mark={tr("المسار", "track")}
              after={tr(" اللي هتبدأ بيه", " to start with")}
            />
            <p className="mt-3 max-w-xl text-base leading-relaxed text-secondary/80 dark:text-darkmuted">
              {tr(
                "كل مسار فيه مراحل مرتبة من الأسهل للأصعب. اختار واحد وكمّل.",
                "Every track runs from easiest to hardest. Pick one and keep going.",
              )}
            </p>

            {n === 0 ? (
              <div className={`mt-8 bg-white p-12 text-center dark:bg-darklight ${STICKER}`}>
                <FolderOpen className="mx-auto mb-3 h-10 w-10 text-secondary dark:text-white" />
                <p className="text-base font-extrabold text-secondary dark:text-white">
                  {tr("لسه مفيش مسارات مضافة", "No tracks yet")}
                </p>
              </div>
            ) : (
              <div
                className={`mt-9 grid gap-6 ${gridCols} ${
                  bento ? "lg:auto-rows-[minmax(230px,auto)]" : ""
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
                  const hero = bento && idx === 0;

                  return (
                    <button
                      key={folder._id}
                      type="button"
                      onClick={() => handleSelectFolder(folder)}
                      style={{ backgroundColor: fill, color: ink }}
                      className={`group relative flex min-h-[220px] flex-col overflow-hidden p-6 text-start ${STICKER_FILL} ${PRESS} ${cardLayout(idx, n)}`}
                    >
                      {/* نقط ديكور بدل صورة الفولدر */}
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 opacity-[0.18]"
                        style={{
                          backgroundImage:
                            "radial-gradient(currentColor 1.5px, transparent 1.5px)",
                          backgroundSize: "16px 16px",
                          WebkitMaskImage:
                            "radial-gradient(circle at 100% 0%, #000, transparent 65%)",
                          maskImage: "radial-gradient(circle at 100% 0%, #000, transparent 65%)",
                        }}
                      />

                      <div className="relative flex flex-1 flex-col">
                        <span className="self-start rounded-lg bg-secondary px-3 py-0.5 text-sm font-extrabold text-white dark:bg-[#05080d]">
                          {tr("مسار", "Track")} {String(idx + 1).padStart(2, "0")}
                        </span>

                        <h3
                          className={`mt-4 font-black leading-[1.3] ${
                            hero ? "text-3xl lg:text-5xl" : "text-2xl"
                          }`}
                        >
                          {folder.name}
                        </h3>

                        {folder.description && (
                          <p
                            className={`mt-2 max-w-md font-semibold leading-relaxed opacity-85 ${
                              hero ? "text-base" : "line-clamp-2 text-[15px]"
                            }`}
                          >
                            {folder.description}
                          </p>
                        )}

                        <div className="mt-auto pt-6">
                          {matchingAges.length > 0 && (
                            <div className="mb-3 flex flex-wrap gap-1.5">
                              {matchingAges.slice(0, 4).map((age) => (
                                <span key={age._id} className={TAG_FILL}>
                                  <AgeNum
                                    value={splitAge(getAgeDisplay(age.age_range, locale)).num}
                                  />
                                </span>
                              ))}
                              {matchingAges.length > 4 && (
                                <span className={TAG_FILL}>+{matchingAges.length - 4}</span>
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
                <Heading
                  before={tr("عمر الطالب ", "How ")}
                  mark={tr("كام؟", "old")}
                  after={tr("", " is the student?")}
                />
                <p className="mt-3 max-w-xl text-base leading-relaxed text-secondary/80 dark:text-darkmuted">
                  {tr(
                    `هنعرضلك المراحل المناسبة لسنه جوه مسار "${selectedFolder.name}".`,
                    `We'll show the stages that fit their age inside "${selectedFolder.name}".`,
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={resetToFolders}
                className={`${TAG_NEUTRAL} inline-flex items-center gap-1.5 py-1.5 text-sm transition hover:bg-[#FEAF00] dark:hover:bg-darklight`}
              >
                <BackArrow className="h-4 w-4" />
                {tr("غيّر المسار", "Change track")}
              </button>
            </div>

            <div className="mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {ageOptionsForFolder.map(({ age, count, platforms }, i) => {
                const disabled = count === 0;
                const fill = PALETTE[i % PALETTE.length];
                const { num, unit } = splitAge(getAgeDisplay(age.age_range, locale));

                return (
                  <button
                    key={age._id}
                    type="button"
                    disabled={disabled}
                    onClick={() => !disabled && handleSelectAge(age)}
                    className={`flex min-h-[320px] flex-col overflow-hidden text-start ${STICKER} ${
                      disabled
                        ? "cursor-not-allowed !shadow-none bg-[repeating-linear-gradient(45deg,#fff,#fff_10px,#EFE6D6_10px,#EFE6D6_20px)] dark:bg-[repeating-linear-gradient(45deg,#11161d,#11161d_10px,#181e26_10px,#181e26_20px)]"
                        : `bg-white dark:bg-darklight ${PRESS}`
                    }`}
                  >
                    <div
                      className={`relative border-b-2 px-6 pb-4 pt-6 ${LINE_INK}`}
                      style={disabled ? undefined : { backgroundColor: fill, color: inkOn(fill) }}
                    >
                      <div
                        className={`text-4xl font-black leading-none xl:text-5xl ${
                          disabled ? "text-secondary dark:text-white" : ""
                        }`}
                      >
                        <AgeNum value={num} />
                      </div>
                      <div
                        className={`mt-1.5 text-sm font-extrabold ${
                          disabled ? "text-secondary/70 dark:text-darkmuted" : ""
                        }`}
                      >
                        {unit || tr("سنة", "years")}
                      </div>

                      {!disabled && (
                        <span
                          className={`absolute end-4 top-4 flex h-14 w-14 rotate-6 flex-col items-center justify-center rounded-full border-2 bg-white leading-none text-secondary dark:bg-[#05080d] dark:text-white ${LINE_INK}`}
                        >
                          <span className="text-xl font-black tabular-nums">{count}</span>
                          <span className="mt-0.5 text-[10px] font-extrabold">
                            {tr("مراحل", "stages")}
                          </span>
                        </span>
                      )}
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

                      <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                        <div className="flex flex-wrap gap-1.5">
                          {platforms.slice(0, 2).map((p) => (
                            <span key={p} className={TAG_NEUTRAL}>
                              {p}
                            </span>
                          ))}
                        </div>
                        {disabled ? (
                          <span className="text-sm font-extrabold text-secondary dark:text-white">
                            {tr("غير متاح", "Unavailable")}
                          </span>
                        ) : (
                          <ForwardArrow className="h-5 w-5 shrink-0 text-secondary dark:text-white" />
                        )}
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
                <Heading before={isAr ? selectedAge.name_ar : selectedAge.name_en} />
                <p className="mt-3 max-w-xl text-base leading-relaxed text-secondary/80 dark:text-darkmuted">
                  {selectedFolder.name} ·{" "}
                  <AgeNum value={splitAge(getAgeDisplay(selectedAge.age_range, locale)).num} />.{" "}
                  {isAr ? selectedAge.description_ar : selectedAge.description_en}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                {[
                  { v: summaryStats.stagesCount, l: tr("مراحل", "stages"), bg: "#FEAF00", rot: -2 },
                  { v: summaryStats.lessonsTotal, l: tr("درس", "lessons"), bg: "#8FD1C9", rot: 1.5 },
                  { v: summaryStats.projectsTotal, l: tr("مشاريع", "projects"), bg: "#FFB9A0", rot: -1 },
                ].map((s) => (
                  <span
                    key={s.l}
                    style={{ backgroundColor: s.bg, transform: `rotate(${s.rot}deg)` }}
                    className={`flex items-baseline gap-1.5 rounded-2xl px-4 py-2 text-secondary ${STICKER_SM}`}
                  >
                    <b className="text-2xl font-black tabular-nums">{s.v}</b>
                    <span className="text-sm font-extrabold">{s.l}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Controls */}
            <div className="my-8 flex flex-wrap items-center justify-between gap-4 text-sm font-extrabold text-secondary dark:text-white">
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
                      <AgeNum value={splitAge(getAgeDisplay(age.age_range, locale)).num} />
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

            {/* Stages — خريطة طريق: محطات متوصلة بخط متقطع */}
            {activeStages.length === 0 ? (
              <div className={`bg-white p-10 text-center dark:bg-darklight ${STICKER}`}>
                <Code2 className="mx-auto mb-3 h-10 w-10 text-secondary dark:text-white" />
                <p className="text-base font-extrabold text-secondary dark:text-white">
                  {tr("مفيش مراحل بالفلتر ده. جرّب نوع تاني.", "No stages match. Try another type.")}
                </p>
              </div>
            ) : (
              <ol>
                {activeStages.map((stage, idx) => {
                  const fill = PALETTE[idx % PALETTE.length];
                  const block = isBlockTrack(stage.language_type);
                  const open = () => setSelectedStage(stage);

                  return (
                    <li key={stage._id || idx} className="flex gap-4 sm:gap-6">
                      {/* المحطة */}
                      <div className="flex flex-col items-center">
                        <span
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl font-black sm:h-14 sm:w-14 sm:text-3xl ${STICKER_SM}`}
                          style={{ backgroundColor: fill, color: inkOn(fill) }}
                        >
                          {idx + 1}
                        </span>
                        <span className="my-2 w-0 flex-1 border-s-2 border-dashed border-secondary/40 dark:border-white/20" />
                      </div>

                      <article
                        role="button"
                        tabIndex={0}
                        onClick={open}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            open();
                          }
                        }}
                        className={`group mb-6 min-w-0 flex-1 cursor-pointer bg-white p-5 dark:bg-darklight sm:p-6 ${STICKER} ${PRESS} focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary`}
                      >
                        <div className="mb-2.5 flex flex-wrap items-center gap-2">
                          <span
                            className={`${TAG_BASE} inline-flex items-center gap-1.5 text-secondary ${LINE_INK} ${
                              block ? "bg-[#FEAF00]" : "bg-[#8FD1C9]"
                            }`}
                          >
                            <PlatformIcon platform={stage.platform} className="h-3.5 w-3.5" />
                            {stage.platform}
                          </span>
                          <span className="text-[13px] font-semibold text-secondary/80 dark:text-darkmuted">
                            {getLanguageLabel(stage.language_type, locale)}
                          </span>
                        </div>

                        <h3 className="text-xl font-black leading-snug text-secondary dark:text-white sm:text-2xl">
                          {isAr ? stage.title_ar : stage.title_en}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-secondary/80 dark:text-darkmuted">
                          {isAr ? stage.description_ar : stage.description_en}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t-2 border-dashed border-slate-300 pt-3.5 text-sm font-extrabold text-secondary dark:border-[#2b333d] dark:text-white">
                          <span className="inline-flex items-center gap-1.5">
                            <BookOpen className="h-4 w-4 text-primary" />
                            {stage.lessons_count} {tr("درس", "lessons")}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Layers className="h-4 w-4 text-primary" />
                            {stage.projects_count} {tr("مشروع", "projects")}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-primary" />
                            {stage.duration}
                          </span>
                          <span className="ms-auto inline-flex items-center gap-1.5 text-primary">
                            {tr("تفاصيل المرحلة", "Stage details")}
                            <ForwardArrow className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                          </span>
                        </div>
                      </article>
                    </li>
                  );
                })}

                {/* آخر محطة */}
                <li className="flex gap-4 sm:gap-6">
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-white sm:h-14 sm:w-14 dark:bg-darklight ${STICKER_SM}`}
                  >
                    <Trophy className="h-6 w-6 text-[#FEAF00]" />
                  </span>
                  <div className="flex min-h-12 flex-1 items-center rounded-2xl border-2 border-dashed border-secondary px-5 py-3 text-base font-black text-secondary dark:border-[#3b4551] dark:text-white sm:min-h-14 sm:text-lg">
                    {tr(
                      "آخر المحطة: مشروع التخرج وشهادة الإتمام",
                      "Final stop: graduation project and completion certificate",
                    )}
                  </div>
                </li>
              </ol>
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