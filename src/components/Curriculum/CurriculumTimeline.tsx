"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { ArrowLeft, ArrowRight, Check, FolderOpen, X } from "lucide-react";
import toast from "react-hot-toast";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";
import StageModal, {
  type CurriculumStage,
  type LanguageType,
  AgeNum,
  STAGE_GLYPHS,
  TILE_COLORS,
  splitAge,
  cldUrl,
} from "./StageModal";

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
  description?: string; // ضيفه في select بتاع الصفحة عشان يظهر تحت اسم المسار
  color?: string;
  order?: number;
}

interface InitialData {
  stages: CurriculumStage[];
  categories: CurriculumCategory[];
  ageCategories: AgeCategory[];
}

/** tickets = C (تذاكر رحلة) · polaroid = A (بولارويد على ورق) · bento = B (بينتو ملون) */
export type CurriculumVariant = "tickets" | "polaroid" | "bento";

interface AgeOption {
  age: AgeCategory;
  count: number;
}

const GENERAL_FOLDER_ID = "__general__";

// ─── Design tokens ────────────────────────────────────────────────────────────

const INK = "text-[#00303A] dark:text-white";
const MUTED = "text-[#00303A]/65 dark:text-darkmuted";
const ORANGE_TXT = "text-[#C2410C] dark:text-[#FB923C]";

const BTN =
  "inline-flex items-center justify-center gap-2 rounded-full bg-[#FF6700] px-8 py-3 text-sm font-black text-[#00303A] transition hover:bg-[#e65c00] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40";

const SECTION_BG: Record<CurriculumVariant, string> = {
  tickets: "bg-[#FBF3E1] dark:bg-darkmode",
  polaroid: "bg-[#E8DCC0] dark:bg-darkmode",
  bento: "bg-[#FFE8D6] dark:bg-darkmode",
};

const GRID_PAPER: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(rgba(0,48,58,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(0,48,58,.07) 1px, transparent 1px)",
  backgroundSize: "26px 26px",
};

const BENTO_TILES = [
  "bg-[#FF6700] text-[#00303A]",
  "bg-white text-[#00303A] dark:bg-darklight dark:text-white",
  "bg-[#8FD1C9] text-[#00303A]",
  "bg-[#FEAF00] text-[#00303A]",
  "bg-[#FFB9A0] text-[#00303A]",
  "bg-[#00303A] text-white dark:bg-[#0a1d24]",
];

const BENTO_SPAN = [
  "md:col-span-6 md:row-span-2",
  "md:col-span-3",
  "md:col-span-3",
  "md:col-span-6",
  "md:col-span-6",
  "md:col-span-6",
];

const POLAROID_ROT = [-1.2, 0.9, 1.4, -0.7, 1.1, -1];
const TAPE_ROT = [-3, 2, -2, 3, -1, 2];

/** خط متموج ناعم ياخد عرض العنوان كله */
const WAVE = `M0 6 Q5 0 10 6 ${Array.from({ length: 49 }, (_, i) => `T${(i + 2) * 10} 6`).join(" ")}`;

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

// ─── Folder thumbnail (صورة المسار من الباك: cover_image) ─────────────────────

function FolderThumb({
  folder,
  index,
  size = 60,
  selected = false,
}: {
  folder: CurriculumCategory;
  index: number;
  size?: number;
  selected?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const src = folder.cover_image && !failed ? cldUrl(folder.cover_image, size * 3) : "";
  const radius = size < 40 ? "rounded-lg" : "rounded-2xl";

  return (
    <span
      aria-hidden
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border-2 ${radius} ${
        selected
          ? "border-[#00303A] dark:border-[#FEAF00]"
          : "border-[#00303A]/10 dark:border-white/10"
      }`}
      style={{
        width: size,
        height: size,
        backgroundColor: src ? undefined : folder.color || "#FEAF00",
      }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-xl font-black text-[#00303A]">
          {String(index + 1).padStart(2, "0")}
        </span>
      )}
    </span>
  );
}

// ─── Selection wizard (مودال الخطوتين) ─────────────────────────────────────────

interface WizardProps {
  isAr: boolean;
  locale: string;
  step: 1 | 2;
  folders: CurriculumCategory[];
  folderStageCount: (folderId: string) => number;
  draftFolder: CurriculumCategory | null;
  draftAge: AgeCategory | null;
  ageOptions: AgeOption[];
  onPickFolder: (f: CurriculumCategory) => void;
  onPickAge: (a: AgeCategory) => void;
  onStep: (s: 1 | 2) => void;
  onConfirm: () => void;
  onClose: () => void;
}

function SelectionWizard({
  isAr,
  locale,
  step,
  folders,
  folderStageCount,
  draftFolder,
  draftAge,
  ageOptions,
  onPickFolder,
  onPickAge,
  onStep,
  onConfirm,
  onClose,
}: WizardProps) {
  const tr = (ar: string, en: string) => (isAr ? ar : en);
  const ForwardArrow = isAr ? ArrowLeft : ArrowRight;
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "unset";
    };
  }, [onClose]);

  const selectedCls =
    "border-[#00303A] bg-[#FEAF00]/30 dark:border-[#FEAF00] dark:bg-[#FEAF00]/10";
  const idleCls =
    "border-[#00303A]/15 bg-white hover:border-[#00303A]/50 dark:border-white/10 dark:bg-white/5 dark:hover:border-white/30";

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#00141A]/75 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className={`relative max-h-[92vh] w-full overflow-y-auto rounded-[28px] bg-[#FFF3E0] p-6 shadow-2xl transition-[max-width] duration-200 dark:bg-[#0d1d24] sm:p-10 ${
          step === 1 ? "max-w-[860px]" : "max-w-[980px]"
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={tr("إغلاق", "Close")}
          className={`absolute end-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 transition hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 sm:end-8 sm:top-8 ${INK}`}
        >
          <X className="h-4 w-4" />
        </button>

        <p className={`text-xs font-black ${ORANGE_TXT}`}>
          {tr(`الخطوة ${step} من 2`, `Step ${step} of 2`)}
        </p>
        <h2 className={`mt-2 text-2xl font-black sm:text-[30px] ${INK}`}>
          {step === 1
            ? tr("اختار المسار", "Choose a track")
            : tr("اختار الفئة العمرية للطالب", "Choose the student's age group")}
        </h2>
        <p className={`mt-2 text-sm font-semibold ${MUTED}`}>
          {step === 1
            ? tr("حدّد التخصص اللي الطالب عايز يبدأ بيه.", "Pick the specialty the student wants to start with.")
            : tr("هنعرضلك الكورسات المناسبة لسنه على طول.", "We'll show the courses that fit their age.")}
        </p>

        <div className="mt-6 flex gap-2" aria-hidden>
          {[1, 2].map((s) => (
            <span
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s <= step ? "bg-[#FF6700]" : "bg-[#00303A]/15 dark:bg-white/15"
              }`}
            />
          ))}
        </div>

        {/* ═════════ STEP 1 ═════════ */}
        {step === 1 && (
          <>
            {folders.length === 0 ? (
              <div className="mt-6 rounded-2xl border-2 border-dashed border-[#00303A]/20 p-10 text-center dark:border-white/20">
                <FolderOpen className={`mx-auto mb-3 h-9 w-9 ${MUTED}`} />
                <p className={`text-sm font-extrabold ${INK}`}>{tr("لسه مفيش مسارات مضافة", "No tracks yet")}</p>
              </div>
            ) : (
              <ul className="mt-6 space-y-3">
                {folders.map((f, i) => {
                  const selected = draftFolder?._id === f._id;
                  const count = folderStageCount(f._id);
                  return (
                    <li key={f._id}>
                      <button
                        type="button"
                        onClick={() => onPickFolder(f)}
                        aria-pressed={selected}
                        className={`flex w-full items-center gap-4 rounded-2xl border-2 px-4 py-3 text-start transition sm:gap-5 sm:px-5 ${
                          selected ? selectedCls : idleCls
                        }`}
                      >
                        <FolderThumb folder={f} index={i} selected={selected} />
                        <span className="min-w-0 flex-1">
                          <span className={`block text-lg font-black ${INK}`}>{f.name}</span>
                          {f.description && (
                            <span className={`mt-0.5 block truncate text-sm font-semibold ${MUTED}`}>
                              {f.description}
                            </span>
                          )}
                        </span>
                        <span className={`hidden shrink-0 text-sm font-extrabold sm:block ${MUTED}`}>
                          {count} {tr("مراحل", "stages")}
                        </span>
                        {selected ? (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF6700] text-[#00303A]">
                            <Check className="h-4 w-4" strokeWidth={3.5} />
                          </span>
                        ) : (
                          <ForwardArrow className={`h-4 w-4 shrink-0 ${MUTED}`} />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-[#00303A]/15 pt-6 dark:border-white/15">
              <p className={`text-sm font-semibold ${MUTED}`}>
                {tr("تقدر تغيّر اختيارك في أي وقت.", "You can change your choice anytime.")}
              </p>
              <button type="button" disabled={!draftFolder} onClick={() => onStep(2)} className={BTN}>
                {tr("متابعة", "Continue")}
                <ForwardArrow className="h-4 w-4" strokeWidth={3} />
              </button>
            </div>
          </>
        )}

        {/* ═════════ STEP 2 ═════════ */}
        {step === 2 && draftFolder && (
          <>
            <div
              className={`mt-6 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-extrabold dark:bg-white/10 ${INK}`}
            >
              {draftFolder.cover_image && <FolderThumb folder={draftFolder} index={0} size={28} />}
              <span className={MUTED}>{tr("المسار:", "Track:")}</span>
              <span>{draftFolder.name}</span>
              <button
                type="button"
                onClick={() => onStep(1)}
                className="text-[#C2410C] underline underline-offset-2 dark:text-[#FB923C]"
              >
                {tr("غيّر", "Change")}
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ageOptions.map(({ age, count }) => {
                const disabled = count === 0;
                const selected = !disabled && draftAge?._id === age._id;
                const { num, unit } = splitAge(getAgeDisplay(age.age_range, locale));
                return (
                  <button
                    key={age._id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onPickAge(age)}
                    aria-pressed={selected}
                    className={`relative flex min-h-[200px] flex-col rounded-2xl border-2 p-5 text-start transition ${
                      disabled ? "cursor-not-allowed border-[#00303A]/10 opacity-45 dark:border-white/10" : selected ? selectedCls : idleCls
                    }`}
                  >
                    {selected && (
                      <span className="absolute end-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#FF6700] text-[#00303A]">
                        <Check className="h-3.5 w-3.5" strokeWidth={3.5} />
                      </span>
                    )}
                    <span className={`text-5xl font-black leading-none ${INK}`}>
                      <AgeNum value={num} />
                    </span>
                    <span className={`mt-1.5 text-xs font-extrabold ${MUTED}`}>{unit || tr("سنة", "years")}</span>
                    <span className={`mt-5 text-base font-black ${INK}`}>
                      {isAr ? age.name_ar : age.name_en}
                    </span>
                    <span className={`mt-1 text-[13px] font-semibold leading-relaxed ${MUTED}`}>
                      {disabled
                        ? tr("مش متاح في المسار ده دلوقتي.", "Not available in this track yet.")
                        : isAr
                          ? age.description_ar
                          : age.description_en}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-[#00303A]/15 pt-6 dark:border-white/15">
              <button
                type="button"
                onClick={() => onStep(1)}
                className={`inline-flex items-center gap-1.5 text-sm font-extrabold hover:underline ${INK}`}
              >
                <BackArrow className="h-4 w-4" />
                {tr("رجوع للمسارات", "Back to tracks")}
              </button>
              <button type="button" disabled={!draftAge} onClick={onConfirm} className={BTN}>
                {tr("اعرض الكورسات", "Show courses")}
                <ForwardArrow className="h-4 w-4" strokeWidth={3} />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Filter chips (المسار / السن + غيّر) ──────────────────────────────────────

function FilterChips({
  variant,
  isAr,
  trackName,
  ageLabel,
  onTrack,
  onAge,
}: {
  variant: CurriculumVariant;
  isAr: boolean;
  trackName: string;
  ageLabel: string;
  onTrack: () => void;
  onAge: () => void;
}) {
  const tr = (ar: string, en: string) => (isAr ? ar : en);
  const { num, unit } = splitAge(ageLabel);

  const base =
    "inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-black transition hover:-translate-y-0.5";
  const trackCls =
    variant === "polaroid"
      ? "-rotate-1 rounded-sm bg-white text-[#00303A] shadow-md dark:bg-darklight dark:text-white"
      : variant === "bento"
        ? "rounded-full bg-white text-[#00303A] dark:bg-darklight dark:text-white"
        : "rounded-full bg-[#00303A] text-white dark:bg-white/10";
  const ageCls =
    variant === "polaroid"
      ? "rotate-1 rounded-sm bg-[#FEAF00] text-[#00303A] shadow-md"
      : variant === "bento"
        ? "rounded-full bg-white text-[#00303A] dark:bg-darklight dark:text-white"
        : "rounded-full bg-[#FEAF00] text-[#00303A]";

  return (
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={onTrack} className={`${base} ${trackCls}`}>
        <span>
          {tr("المسار:", "Track:")} {trackName}
        </span>
        <span aria-hidden>·</span>
        <span className="underline underline-offset-2">{tr("غيّر", "Change")}</span>
      </button>
      <button type="button" onClick={onAge} className={`${base} ${ageCls}`}>
        <span>
          {tr("السن:", "Age:")} <AgeNum value={num} />
          {unit ? ` ${unit}` : ""}
        </span>
        <span aria-hidden>·</span>
        <span className="underline underline-offset-2">{tr("غيّر", "Change")}</span>
      </button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const CurriculumTimeline = ({
  initialData,
  variant = "tickets",
}: {
  initialData?: InitialData;
  variant?: CurriculumVariant;
}) => {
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
  const [selectedStage, setSelectedStage] = useState<{ stage: CurriculumStage; index: number } | null>(null);

  // Wizard
  const [wizardOpen, setWizardOpen] = useState(true);
  const [wizardStep, setWizardStep] = useState<1 | 2>(1);
  const [draftFolder, setDraftFolder] = useState<CurriculumCategory | null>(null);
  const [draftAge, setDraftAge] = useState<AgeCategory | null>(null);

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

  /** الفئات العمرية + عدد المراحل المتاحة لكل فئة جوه مسار معين */
  const getAgeOptions = useCallback(
    (folder: CurriculumCategory | null): AgeOption[] => {
      if (!folder) return [];
      const fs = getFolderStages(folder._id);
      return ageCategories.map((age) => ({
        age,
        count: fs.filter((st) => stageMatchesAge(st, age)).length,
      }));
    },
    [ageCategories, getFolderStages],
  );

  // ─── Wizard (الافتراضي: أول مسار + أول فئة متاحة) ───
  const effDraftFolder = draftFolder ?? folders[0] ?? null;
  const draftAgeOptions = useMemo(
    () => getAgeOptions(effDraftFolder),
    [getAgeOptions, effDraftFolder],
  );
  const effDraftAge =
    draftAgeOptions.find((o) => o.count > 0 && o.age._id === draftAge?._id)?.age ??
    draftAgeOptions.find((o) => o.count > 0)?.age ??
    null;

  const openWizard = (step: 1 | 2) => {
    setDraftFolder(selectedFolder);
    setDraftAge(selectedAge);
    setWizardStep(step);
    setWizardOpen(true);
  };

  const confirmWizard = () => {
    if (!effDraftFolder || !effDraftAge) return;
    setSelectedFolder(effDraftFolder);
    setSelectedAge(effDraftAge);
    setWizardOpen(false);
  };

  // ─── الكورسات المعروضة ───
  const orderedStages = useMemo(() => {
    if (!selectedFolder || !selectedAge) return [];
    return getFolderStages(selectedFolder._id)
      .filter((st) => stageMatchesAge(st, selectedAge))
      .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
  }, [selectedFolder, selectedAge, getFolderStages]);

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

  if (loading) {
    return (
      <section className={`py-14 ${SECTION_BG[variant]}`}>
        <div className="container mx-auto max-w-6xl animate-pulse space-y-6 px-4">
          <div className="h-10 w-2/3 rounded-full bg-black/10 dark:bg-darklight" />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="h-52 rounded-3xl bg-black/10 dark:bg-darklight" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  const ageLabel = selectedAge ? getAgeDisplay(selectedAge.age_range, locale) : "";
  const hasSelection = !!selectedFolder && !!selectedAge;
  const { num: ageNum, unit: ageUnit } = splitAge(ageLabel);
  const trackName = selectedFolder?.name ?? "";
  const n = orderedStages.length;

  const metaOf = (s: CurriculumStage) =>
    `${s.duration} · ${s.lessons_count} ${tr("درس", "lessons")}`;

  // ─── C: تذاكر رحلة ───
  const renderTicket = (stage: CurriculumStage, idx: number) => (
    <button
      key={stage._id || idx}
      type="button"
      onClick={() => setSelectedStage({ stage, index: idx })}
      className="group relative flex min-h-[200px] overflow-hidden rounded-3xl bg-white text-start shadow-[0_6px_0_0_#D3D0C6] transition duration-150 hover:-translate-y-1 active:translate-y-0.5 active:shadow-[0_2px_0_0_#D3D0C6] dark:bg-darklight dark:shadow-[0_6px_0_0_#05080d]"
    >
      {/* البلاطة الملونة */}
      <div
        dir="ltr"
        className="flex w-[30%] max-w-[170px] shrink-0 items-center justify-center text-4xl font-black text-[#00303A] sm:text-5xl"
        style={{ backgroundColor: TILE_COLORS[idx % TILE_COLORS.length] }}
      >
        {STAGE_GLYPHS[idx % STAGE_GLYPHS.length]}
      </div>

      {/* المحتوى */}
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <span className={`text-xs font-black ${ORANGE_TXT}`}>{tr("تذكرة رحلة", "Journey ticket")}</span>
        <h3 className={`mt-1 text-xl font-black leading-snug sm:text-2xl ${INK}`}>
          {isAr ? stage.title_ar : stage.title_en}
        </h3>
        <p className={`mt-1.5 line-clamp-2 text-sm font-medium leading-relaxed ${MUTED}`}>
          {isAr ? stage.description_ar : stage.description_en}
        </p>
        <span className={`mt-auto pt-3 text-[13px] font-black ${INK}`}>{metaOf(stage)}</span>
      </div>

      {/* الكعب (stub) */}
      <div className="relative flex w-[130px] shrink-0 flex-col items-center justify-between border-s-2 border-dashed border-[#B5B9B8] px-2 py-5 dark:border-white/20">
        <span
          aria-hidden
          className="absolute -top-3 start-0 h-6 w-6 rounded-full bg-[#FBF3E1] ltr:-translate-x-1/2 rtl:translate-x-1/2 dark:bg-darkmode"
        />
        <span
          aria-hidden
          className="absolute -bottom-3 start-0 h-6 w-6 rounded-full bg-[#FBF3E1] ltr:-translate-x-1/2 rtl:translate-x-1/2 dark:bg-darkmode"
        />
        <div className="text-center">
          <div className={`text-xs font-black ${MUTED}`}>{tr("السن", "Age")}</div>
          <div className={`mt-1 text-[30px] font-black leading-none ${INK}`}>
            <AgeNum value={ageNum} />
          </div>
        </div>
        <span className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[#FF6700] text-[#00303A] transition-transform group-hover:scale-110">
          <ForwardArrow className="h-5 w-5" strokeWidth={3} />
        </span>
      </div>
    </button>
  );

  // ─── A: بولارويد على ورق ───
  const renderPolaroid = (stage: CurriculumStage, idx: number) => (
    <button
      key={stage._id || idx}
      type="button"
      onClick={() => setSelectedStage({ stage, index: idx })}
      style={
        { ["--rot" as string]: `${POLAROID_ROT[idx % POLAROID_ROT.length]}deg` } as React.CSSProperties
      }
      className="group relative flex flex-col rounded-[3px] bg-white p-3.5 text-start shadow-[0_10px_24px_-8px_rgba(0,48,58,0.35)] transition-transform duration-200 [transform:rotate(var(--rot))] hover:[transform:rotate(0deg)_translateY(-6px)] dark:bg-darklight dark:shadow-black/50"
    >
      {/* الشريط اللاصق */}
      <span
        aria-hidden
        style={{ transform: `translateX(-50%) rotate(${TAPE_ROT[idx % TAPE_ROT.length]}deg)` }}
        className="absolute -top-3.5 left-1/2 h-7 w-24 bg-[#FEAF00]/75"
      />

      {/* الصورة */}
      <div
        dir="ltr"
        className="relative flex h-[190px] items-center justify-center text-6xl font-black text-[#00303A]"
        style={{
          backgroundColor: TILE_COLORS[idx % TILE_COLORS.length],
          transform: `rotate(${idx % 2 === 0 ? 0.6 : -0.6}deg)`,
        }}
      >
        {STAGE_GLYPHS[idx % STAGE_GLYPHS.length]}
      </div>

      {/* الختم (دايماً على الشمال الفعلي) */}
      <span className="relative z-10 -mt-7 ml-3 mr-auto flex h-[70px] w-[70px] -rotate-6 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#C2410C] bg-white text-center text-[#C2410C] dark:border-[#FB923C] dark:bg-darklight dark:text-[#FB923C]">
        <span className="text-[17px] font-black leading-none">
          <AgeNum value={ageNum} />
        </span>
        <span className="text-xs font-black leading-tight">{ageUnit || tr("سنة", "yrs")}</span>
      </span>

      <div className="px-2 pb-1 pt-2">
        <h3 className={`text-xl font-black leading-snug ${INK}`}>
          {isAr ? stage.title_ar : stage.title_en}
        </h3>
        <p className={`mt-1.5 line-clamp-2 text-sm font-medium leading-relaxed ${MUTED}`}>
          {isAr ? stage.description_ar : stage.description_en}
        </p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className={`text-[13px] font-black ${INK}`}>{metaOf(stage)}</span>
          <span className={`inline-flex items-center gap-1 text-sm font-black underline underline-offset-4 ${ORANGE_TXT}`}>
            {tr("التفاصيل", "Details")}
            <ForwardArrow className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
        </div>
      </div>
    </button>
  );

  // ─── B: بينتو ملون ───
  const renderBento = (stage: CurriculumStage, idx: number) => {
    const slot = idx % 6;
    const small = n >= 3;
    const hero = small && slot === 0;
    const dark = slot === 5;
    return (
      <button
        key={stage._id || idx}
        type="button"
        onClick={() => setSelectedStage({ stage, index: idx })}
        className={`group relative flex min-h-[250px] flex-col overflow-hidden rounded-[28px] p-6 text-start transition duration-200 hover:-translate-y-1 hover:shadow-xl dark:hover:shadow-black/40 ${
          BENTO_TILES[slot]
        } ${small ? BENTO_SPAN[slot] : "md:col-span-6"}`}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute -left-[60px] -top-[60px] h-[180px] w-[180px] rounded-full bg-white/30"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute left-14 top-16 h-[78px] w-[78px] rotate-12 rounded-[22px] bg-black/10"
        />

        <div className="relative flex items-start justify-between" dir="ltr">
          <span className="text-3xl font-black">{STAGE_GLYPHS[slot]}</span>
          <span
            dir={isAr ? "rtl" : "ltr"}
            className={`rounded-full px-3 py-1 text-xs font-black text-white ${dark ? "bg-white/15" : "bg-[#1F3D3A]"}`}
          >
            <AgeNum value={ageNum} /> {ageUnit}
          </span>
        </div>

        <div className="relative mt-auto pt-8">
          <h3 className={`font-black leading-tight ${hero ? "text-4xl md:text-[34px]" : "text-2xl"}`}>
            {isAr ? stage.title_ar : stage.title_en}
          </h3>
          <p className={`mt-2 line-clamp-2 text-sm font-medium leading-relaxed opacity-75 ${hero ? "md:text-base" : ""}`}>
            {isAr ? stage.description_ar : stage.description_en}
          </p>
          <p className="mt-3 text-[13px] font-black">
            {metaOf(stage)}
            {hero && ` · ${tr("الأنسب لسنك", "Best for your age")}`}
          </p>
        </div>
      </button>
    );
  };

  const gridCls =
    variant === "tickets"
      ? "grid grid-cols-1 gap-x-8 gap-y-7 lg:grid-cols-2"
      : variant === "polaroid"
        ? "grid grid-cols-1 gap-x-8 gap-y-12 pt-4 sm:grid-cols-2 lg:grid-cols-3"
        : "grid grid-cols-1 gap-5 md:auto-rows-[minmax(250px,auto)] md:grid-flow-dense md:grid-cols-12";

  const renderCard = variant === "tickets" ? renderTicket : variant === "polaroid" ? renderPolaroid : renderBento;

  return (
    <section
      dir={isAr ? "rtl" : "ltr"}
      style={variant === "polaroid" ? GRID_PAPER : undefined}
      className={`min-h-[75vh] py-10 sm:py-14 ${SECTION_BG[variant]}`}
    >
      <div className="container mx-auto max-w-6xl px-4">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className={`text-4xl font-black leading-tight md:text-5xl ${INK}`}>
              {variant === "tickets"
                ? tr("اختار تذكرتك للرحلة", "Pick your journey ticket")
                : hasSelection
                  ? tr(`كورسات ${trackName}`, `${trackName} courses`)
                  : tr("كورسات كود سكول", "Code School courses")}
            </h2>
            {variant === "polaroid" && (
              <svg
                aria-hidden
                viewBox="0 0 500 12"
                preserveAspectRatio="none"
                className="mt-1 h-3 w-full"
              >
                <path d={WAVE} fill="none" stroke="#FF6700" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            )}
            <p className={`mt-3 text-base font-semibold ${INK}`}>
              {hasSelection ? (
                variant === "tickets" ? (
                  <>
                    {tr(`كورسات ${trackName} لسن`, `${trackName} courses for ages`)}{" "}
                    <AgeNum value={ageNum} /> {ageUnit}.
                  </>
                ) : (
                  <>
                    {tr("مناسبة لسن", "Suitable for ages")} <AgeNum value={ageNum} /> {ageUnit}.
                  </>
                )
              ) : (
                tr("اختار المسار والسن عشان نعرضلك الكورس المناسب.", "Pick a track and an age to see matching courses.")
              )}
            </p>
          </div>

          {hasSelection && (
            <FilterChips
              variant={variant}
              isAr={isAr}
              trackName={trackName}
              ageLabel={ageLabel}
              onTrack={() => openWizard(1)}
              onAge={() => openWizard(2)}
            />
          )}
        </div>

        {/* Empty states */}
        {!hasSelection && (
          <div className="mt-10 rounded-3xl bg-white px-6 py-16 text-center shadow-[0_6px_0_0_#D3D0C6] dark:bg-darklight dark:shadow-[0_6px_0_0_#05080d]">
            <FolderOpen className={`mx-auto mb-3 h-10 w-10 ${MUTED}`} />
            <p className={`mb-5 text-lg font-black ${INK}`}>
              {folders.length === 0
                ? tr("لسه مفيش مسارات مضافة", "No tracks yet")
                : tr("لسه ما اخترتش المسار والسن", "No track or age selected yet")}
            </p>
            {folders.length > 0 && (
              <button type="button" onClick={() => openWizard(1)} className={BTN}>
                {tr("اختار المسار", "Choose a track")}
                <ForwardArrow className="h-4 w-4" strokeWidth={3} />
              </button>
            )}
          </div>
        )}

        {hasSelection && n === 0 && (
          <div className="mt-10 rounded-3xl bg-white px-6 py-14 text-center dark:bg-darklight">
            <p className={`text-lg font-black ${INK}`}>
              {tr("مفيش كورسات متاحة هنا دلوقتي.", "No courses available here yet.")}
            </p>
          </div>
        )}

        {/* Cards */}
        {hasSelection && n > 0 && (
          <div className={`mt-10 ${gridCls}`}>{orderedStages.map((st, i) => renderCard(st, i))}</div>
        )}
      </div>

      {wizardOpen && (
        <SelectionWizard
          isAr={isAr}
          locale={locale}
          step={wizardStep}
          folders={folders}
          folderStageCount={(id) => getFolderStages(id).length}
          draftFolder={effDraftFolder}
          draftAge={effDraftAge}
          ageOptions={draftAgeOptions}
          onPickFolder={(f) => setDraftFolder(f)}
          onPickAge={(a) => setDraftAge(a)}
          onStep={setWizardStep}
          onConfirm={confirmWizard}
          onClose={() => setWizardOpen(false)}
        />
      )}

      {selectedStage && (
        <StageModal
          stage={selectedStage.stage}
          index={selectedStage.index}
          trackName={trackName}
          ageLabel={ageLabel}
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