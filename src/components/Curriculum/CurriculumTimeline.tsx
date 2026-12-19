"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, FolderOpen, X } from "lucide-react";
import toast from "react-hot-toast";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";
import type { CurriculumStage, LanguageType } from "./StageModal";
import { AgeNum, STAGE_GLYPHS, TILE_COLORS, parseAge } from "./curriculumShared";

// مودال تفاصيل الكورس (فيه gsap التقيل) بيتحمّل بس لما الزائر يفتح كورس.
const StageModal = dynamic(() => import("./StageModal"), { ssr: false });
const preloadStageModal = () => {
  void import("./StageModal");
};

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
  description?: string;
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
const NO_STAGES: CurriculumStage[] = [];

// ─── Design tokens ────────────────────────────────────────────────────────────

// ألوان الصفحة نفسها (بتتغير مع الدارك مود)
const INK = "text-[#00303A] dark:text-white";
const MUTED = "text-[#00303A]/65 dark:text-darkmuted";
const ORANGE_TXT = "text-[#C2410C] dark:text-[#FB923C]";

// ألوان البوب أب: دايماً كريمي (من غير دارك)
const W_INK = "text-[#00303A]";
const W_MUTED = "text-[#00303A]/65";
const W_ORANGE = "text-[#C2410C]";

/**
 * عناوين البوب أب بنثبّت لونها inline، لأن ستايل الـ h1–h6 العام في الدارك مود
 * (dark:text-white) كان بيغلب الكلاسات ويخلّي العنوان أبيض على كريمي.
 */
const WIZARD_HEADING: React.CSSProperties = { color: "#00303A" };

const BTN =
  "inline-flex items-center justify-center gap-2 rounded-full bg-[#FF6700] px-8 py-3 text-sm font-black text-[#00303A] transition hover:bg-[#e65c00] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40";

// لازم يطابق خلفية صفحة /curriculum (page.tsx) عشان ما يبقاش فوق أبيض وتحت بيج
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

/** سكرول بار رفيع وهادي جوه البوب أب */
const WIZARD_SCROLL: React.CSSProperties = {
  scrollbarWidth: "thin",
  scrollbarColor: "rgba(0,48,58,.28) transparent",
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

/** ألوان دواير السن (بتتكرر) */
const WIZ_AGE_COLORS = ["#FFB9A0", "#FEAF00", "#FF6700", "#8FD1C9"];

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

// ─── Selection wizard (مودال الخطوتين: مسار ← سن) ─────────────────────────────

/** شرطتين الخطوات: الغامقة = الخطوة الحالية/اللي عدّت */
function StepDashes({ step }: { step: 1 | 2 }) {
  return (
    <div className="flex gap-1.5" aria-hidden>
      {[1, 2].map((s) => (
        <span
          key={s}
          className={`h-2 w-7 rounded-full transition-colors ${
            s <= step ? "bg-[#00303A]" : "bg-[#00303A]/25"
          }`}
        />
      ))}
    </div>
  );
}

interface WizardProps {
  isAr: boolean;
  locale: string;
  step: 1 | 2;
  folders: CurriculumCategory[];
  folderStageCount: (folderId: string) => number;
  draftFolder: CurriculumCategory | null;
  /** الفئات العمرية الموجودة فعلاً في المسار المختار بس */
  ageOptions: AgeOption[];
  onPickFolder: (f: CurriculumCategory) => void;
  onPickAge: (a: AgeCategory) => void;
  onStep: (s: 1 | 2) => void;
  onClose: () => void;
}

function SelectionWizard({
  isAr,
  locale,
  step,
  folders,
  folderStageCount,
  draftFolder,
  ageOptions,
  onPickFolder,
  onPickAge,
  onStep,
  onClose,
}: WizardProps) {
  const tr = (ar: string, en: string) => (isAr ? ar : en);
  const ForwardArrow = isAr ? ArrowLeft : ArrowRight;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "unset";
    };
  }, [onClose]);

  const closeBtn = (cls: string) => (
    <button
      type="button"
      onClick={onClose}
      aria-label={tr("إغلاق", "Close")}
      className={`absolute z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/70 text-[#00303A] transition hover:bg-white ${cls}`}
    >
      <X className="h-4 w-4" />
    </button>
  );

  // أحجام الدواير: بتكبر مع السن، وبتصغر لو الفئات كتير
  const n = ageOptions.length;
  const maxSize = n <= 4 ? 225 : n <= 6 ? 170 : 130;
  const minSize = n <= 4 ? 150 : n <= 6 ? 110 : 84;
  const sizeOf = (i: number) =>
    n <= 1 ? maxSize : Math.round(minSize + ((maxSize - minSize) * i) / (n - 1));

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#00141A]/80 p-3 sm:p-5"
      onClick={onClose}
    >
      {/* ═════════ STEP 1: اختار المسار ═════════ */}
      {step === 1 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tr("اختار المسار", "Choose a track")}
          onClick={(e) => e.stopPropagation()}
          className="relative flex max-h-[92vh] w-full max-w-[980px] flex-col overflow-hidden rounded-[28px] bg-[#FFF3E0] shadow-2xl md:min-h-[440px] md:flex-row"
        >
          {closeBtn("start-3 top-3 md:hidden")}

          {/* اللوحة البرتقالي */}
          <div className="relative flex shrink-0 flex-col bg-[#FF6700] p-5 text-[#00303A] sm:p-6 md:w-[36.7%] md:p-9">
            <div className="flex">
              <StepDashes step={1} />
            </div>
            <h2
              style={WIZARD_HEADING}
              className="mt-4 text-2xl font-black leading-tight sm:text-3xl md:mt-8 md:text-4xl"
            >
              {tr("اختار المسار", "Choose a track")}
            </h2>
            <p className="mt-2 text-sm font-semibold text-[#00303A]">
              {tr("اختار التخصص اللي ابنك هيبدأ بيه.", "Pick the specialty your child will start with.")}
            </p>
            <span
              dir="ltr"
              aria-hidden
              className="mt-auto hidden select-none pt-8 text-[96px] font-black leading-none text-black/20 md:block"
            >
              {"</>"}
            </span>
          </div>

          {/* قايمة المسارات */}
          <div style={WIZARD_SCROLL} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-8">
            {folders.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-[#00303A]/20 p-10 text-center">
                <FolderOpen className={`mx-auto mb-3 h-9 w-9 ${W_MUTED}`} />
                <p className={`text-sm font-extrabold ${W_INK}`}>{tr("لسه مفيش مسارات مضافة", "No tracks yet")}</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {folders.map((f, i) => {
                  const selected = draftFolder?._id === f._id;
                  const count = folderStageCount(f._id);
                  return (
                    <li key={f._id}>
                      <button
                        type="button"
                        onClick={() => {
                          onPickFolder(f);
                          onStep(2);
                        }}
                        aria-pressed={selected}
                        className={`group flex w-full items-center gap-3 rounded-2xl px-4 py-4 text-start transition sm:gap-4 sm:px-5 ${
                          selected ? "bg-[#FEAF00]" : "bg-white hover:bg-[#FEAF00]/50"
                        }`}
                      >
                        <span dir="ltr" className="w-8 shrink-0 text-xl font-black tabular-nums text-[#C2410C] sm:w-9 sm:text-2xl">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className={`min-w-0 flex-1 truncate text-base font-black sm:text-xl ${W_INK}`}>
                          {f.name}
                        </span>
                        <span className={`hidden shrink-0 text-xs font-extrabold min-[420px]:block ${W_MUTED}`}>
                          {count} {tr("مراحل", "stages")}
                        </span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00303A] text-white transition-transform group-hover:scale-110">
                          <ForwardArrow className="h-4 w-4" strokeWidth={3} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* ═════════ STEP 2: عمر الطالب كام؟ ═════════ */}
      {step === 2 && draftFolder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tr("عمر الطالب كام؟", "How old is the student?")}
          onClick={(e) => e.stopPropagation()}
          style={WIZARD_SCROLL}
          className="relative max-h-[92vh] w-full max-w-[980px] overflow-y-auto rounded-[28px] bg-[#FFF3E0] px-5 pb-10 pt-8 text-center shadow-2xl sm:px-10"
        >
          {closeBtn("start-4 top-4")}

          <div className="flex justify-center">
            <StepDashes step={2} />
          </div>
          <h2 style={WIZARD_HEADING} className="mt-5 text-3xl font-black sm:text-4xl">
            {tr("عمر الطالب كام؟", "How old is the student?")}
          </h2>
          <p className={`mt-2 text-sm font-semibold ${W_MUTED}`}>
            {tr("هنعرضلك الكورسات المناسبة لسنه على طول.", "We'll show the courses that fit their age.")}
          </p>

          <div
            className={`mt-5 inline-flex max-w-full items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-extrabold ${W_INK}`}
          >
            <span className="min-w-0 truncate">
              {tr("المسار:", "Track:")} {draftFolder.name}
            </span>
            <button
              type="button"
              onClick={() => onStep(1)}
              className={`${W_ORANGE} shrink-0 font-black underline underline-offset-2`}
            >
              {tr("غيّر", "Change")}
            </button>
          </div>

          {ageOptions.length === 0 ? (
            <p className={`mt-10 text-base font-extrabold ${W_INK}`}>
              {tr("مفيش فئات عمرية متاحة في المسار ده دلوقتي.", "No age groups are available in this track yet.")}
            </p>
          ) : (
            <ul className="mt-9 flex flex-wrap items-end justify-center gap-x-6 gap-y-8 sm:gap-x-9">
              {ageOptions.map(({ age }, i) => {
                const size = sizeOf(i);
                const { num } = parseAge(getAgeDisplay(age.age_range, locale), isAr);
                const label = isAr ? age.name_ar : age.name_en;
                return (
                  <li key={age._id} className="flex flex-col items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onPickAge(age)}
                      title={label}
                      className="flex aspect-square items-center justify-center rounded-full font-black text-[#00303A] transition hover:scale-105 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#00303A] active:scale-95"
                      style={{
                        width: `min(${size}px, 40vw)`,
                        fontSize: `min(${Math.round(size * 0.2)}px, 7.5vw)`,
                        backgroundColor: WIZ_AGE_COLORS[i % WIZ_AGE_COLORS.length],
                      }}
                    >
                      <AgeNum value={num} />
                    </button>
                    <span className={`max-w-[150px] text-sm font-black leading-snug ${W_INK}`}>{label}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Filter chips (المسار / السن + غيّر) ──────────────────────────────────────

function FilterChips({
  variant,
  isAr,
  trackName,
  ageNum,
  ageUnit,
  onTrack,
  onAge,
}: {
  variant: CurriculumVariant;
  isAr: boolean;
  trackName: string;
  ageNum: string;
  ageUnit: string;
  onTrack: () => void;
  onAge: () => void;
}) {
  const tr = (ar: string, en: string) => (isAr ? ar : en);

  const base =
    "inline-flex max-w-full items-center gap-1.5 px-4 py-2 text-[13px] font-black transition hover:-translate-y-0.5 sm:px-5 sm:py-2.5 sm:text-sm";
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
    <div className="flex flex-wrap gap-2.5 sm:gap-3">
      <button type="button" onClick={onTrack} className={`${base} ${trackCls}`}>
        <span className="min-w-0 truncate">
          {tr("المسار:", "Track:")} {trackName}
        </span>
        <span aria-hidden>·</span>
        <span className="shrink-0 underline underline-offset-2">{tr("غيّر", "Change")}</span>
      </button>
      <button type="button" onClick={onAge} className={`${base} ${ageCls}`}>
        <span>
          {tr("السن:", "Age:")} <AgeNum value={ageNum} />
          {ageUnit ? ` ${ageUnit}` : ""}
        </span>
        <span aria-hidden>·</span>
        <span className="shrink-0 underline underline-offset-2">{tr("غيّر", "Change")}</span>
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

  // تفاصيل الكورس (صورة + نقط + وصف كامل) بتتجاب لما الزائر يفتحه
  const [detail, setDetail] = useState<Partial<CurriculumStage> | null>(null);

  const openStage = useCallback((stage: CurriculumStage, index: number) => {
    setSelectedStage({ stage, index }); // يفتح فورًا بالداتا الخفيفة
    setDetail(null);
    if (!stage._id) return;
    fetch(`/api/curriculum/${stage._id}`)
      .then((r) => r.json())
      .then((j) => {
        if (!j?.success) return;
        const d = j.data;
        setDetail({
          _id: d._id,
          media_url: d.media_url,
          outcomes_en: d.outcomes_en,
          outcomes_ar: d.outcomes_ar,
          description_en: d.description_en,
          description_ar: d.description_ar,
        });
      })
      .catch(() => {});
  }, []);

  // Wizard
  const [wizardOpen, setWizardOpen] = useState(true);
  const [wizardStep, setWizardStep] = useState<1 | 2>(1);
  const [draftFolder, setDraftFolder] = useState<CurriculumCategory | null>(null);

  // Fallback fetch if SSR didn't supply data
  useEffect(() => {
    if (initialData) return;
    let active = true;
    setLoading(true);
    fetch("/api/curriculum/all")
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

  // ─── فهرسة المراحل حسب المسار مرة واحدة (بدل الفلترة مع كل رندر) ───
  const stagesByFolder = useMemo(() => {
    const validIds = new Set(categories.map((c) => String(c._id)));
    const map = new Map<string, CurriculumStage[]>();
    for (const st of stages) {
      const cid = extractId(st.category_id);
      const key = cid && validIds.has(String(cid)) ? String(cid) : GENERAL_FOLDER_ID;
      const bucket = map.get(key);
      if (bucket) bucket.push(st);
      else map.set(key, [st]);
    }
    return map;
  }, [stages, categories]);

  const getFolderStages = useCallback(
    (folderId: string) => stagesByFolder.get(folderId) ?? NO_STAGES,
    [stagesByFolder],
  );

  // المسارات اللي فيها مراحل بس (مفيش داعي نعرض مسار فاضي)
  const folders = useMemo(() => {
    const list: CurriculumCategory[] = categories.filter(
      (c) => (stagesByFolder.get(String(c._id))?.length ?? 0) > 0,
    );
    if ((stagesByFolder.get(GENERAL_FOLDER_ID)?.length ?? 0) > 0) {
      list.push({
        _id: GENERAL_FOLDER_ID,
        name: isAr ? "مسارات متنوعة" : "General Tracks",
        slug: "general",
        order: 999,
      });
    }
    return list;
  }, [categories, stagesByFolder, isAr]);

  // ─── Wizard (الافتراضي: أول مسار) ───
  const effDraftFolder = draftFolder ?? folders[0] ?? null;

  /** الفئات العمرية الموجودة فعلاً جوه المسار المختار بس */
  const draftAgeOptions = useMemo<AgeOption[]>(() => {
    if (!effDraftFolder) return [];
    const fs = getFolderStages(effDraftFolder._id);
    return ageCategories
      .map((age) => ({ age, count: fs.filter((st) => stageMatchesAge(st, age)).length }))
      .filter((o) => o.count > 0);
  }, [effDraftFolder, ageCategories, getFolderStages]);

  const openWizard = (step: 1 | 2) => {
    setDraftFolder(selectedFolder);
    setWizardStep(step);
    setWizardOpen(true);
  };

  // اختيار السن بيأكّد كل حاجة على طول
  const pickAge = (age: AgeCategory) => {
    if (!effDraftFolder) return;
    setSelectedFolder(effDraftFolder);
    setSelectedAge(age);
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

  const sectionPad = "pb-12 pt-4 sm:pb-16 sm:pt-6";

  if (loading) {
    return (
      <section className={`${sectionPad} ${SECTION_BG[variant]}`}>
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
  const { num: ageNum, unit: ageUnit } = parseAge(ageLabel, isAr);
  // صيغة موحّدة بتتبعت للمودال ("11–12 years" / "9–12 سنة")
  const ageLabelNorm = ageNum ? `${ageNum}${ageUnit ? ` ${ageUnit}` : ""}` : "";
  const trackName = selectedFolder?.name ?? "";
  const n = orderedStages.length;

  const metaOf = (s: CurriculumStage) =>
    `${s.duration} · ${s.lessons_count} ${tr("درس", "lessons")}`;

  // ─── C: تذاكر رحلة ───
  const renderTicket = (stage: CurriculumStage, idx: number) => (
    <button
      key={stage._id || idx}
      type="button"
      onClick={() => openStage(stage, idx)}
      onMouseEnter={preloadStageModal}
      onFocus={preloadStageModal}
      onTouchStart={preloadStageModal}
      className="group relative flex min-h-[190px] overflow-hidden rounded-3xl bg-white text-start shadow-[0_6px_0_0_#D3D0C6] transition duration-150 hover:-translate-y-1 active:translate-y-0.5 active:shadow-[0_2px_0_0_#D3D0C6] sm:min-h-[200px] dark:bg-darklight dark:shadow-[0_6px_0_0_#05080d]"
    >
      {/* البلاطة الملونة */}
      <div
        dir="ltr"
        className="flex w-[24%] max-w-[170px] shrink-0 items-center justify-center text-3xl font-black text-[#00303A] sm:w-[30%] sm:text-5xl"
        style={{ backgroundColor: TILE_COLORS[idx % TILE_COLORS.length] }}
      >
        {STAGE_GLYPHS[idx % STAGE_GLYPHS.length]}
      </div>

      {/* المحتوى */}
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        <span className={`text-xs font-black ${ORANGE_TXT}`}>{tr("تذكرة رحلة", "Journey ticket")}</span>
        <h3 className={`mt-1 text-lg font-black leading-snug sm:text-2xl ${INK}`}>
          {isAr ? stage.title_ar : stage.title_en}
        </h3>
        <p className={`mt-1.5 line-clamp-2 text-[13px] font-medium leading-relaxed sm:text-sm ${MUTED}`}>
          {isAr ? stage.description_ar : stage.description_en}
        </p>
        <span className={`mt-auto pt-3 text-xs font-black sm:text-[13px] ${INK}`}>{metaOf(stage)}</span>
      </div>

      {/* الكعب (stub) */}
      <div className="relative flex w-[84px] shrink-0 flex-col items-center justify-between border-s-2 border-dashed border-[#B5B9B8] px-2 py-4 sm:w-[130px] sm:py-5 dark:border-white/20">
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
          <div className={`mt-1 whitespace-nowrap text-2xl font-black leading-none sm:text-[30px] ${INK}`}>
            <AgeNum value={ageNum} />
          </div>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FF6700] text-[#00303A] transition-transform group-hover:scale-110 sm:h-[42px] sm:w-[42px]">
          <ForwardArrow className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={3} />
        </span>
      </div>
    </button>
  );

  // ─── A: بولارويد على ورق ───
  const renderPolaroid = (stage: CurriculumStage, idx: number) => (
    <button
      key={stage._id || idx}
      type="button"
      onClick={() => openStage(stage, idx)}
      onMouseEnter={preloadStageModal}
      onFocus={preloadStageModal}
      onTouchStart={preloadStageModal}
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
        <span className="text-xs font-black leading-tight">{ageUnit}</span>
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
        onClick={() => openStage(stage, idx)}
        onMouseEnter={preloadStageModal}
        onFocus={preloadStageModal}
        onTouchStart={preloadStageModal}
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
      className={`min-h-[60vh] ${sectionPad} ${SECTION_BG[variant]}`}
    >
      <div className="container mx-auto max-w-6xl px-4">
        {/* Header */}
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-6">
          <div className="min-w-0">
            <h2 className={`text-3xl font-black leading-tight sm:text-4xl md:text-5xl ${INK}`}>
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
              ageNum={ageNum}
              ageUnit={ageUnit}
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
          <div className={`mt-8 sm:mt-10 ${gridCls}`}>{orderedStages.map((st, i) => renderCard(st, i))}</div>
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
          ageOptions={draftAgeOptions}
          onPickFolder={(f) => setDraftFolder(f)}
          onPickAge={pickAge}
          onStep={setWizardStep}
          onClose={() => setWizardOpen(false)}
        />
      )}

      {selectedStage && (
        <StageModal
          stage={
            detail && detail._id === selectedStage.stage._id
              ? { ...selectedStage.stage, ...detail }
              : selectedStage.stage
          }
          index={selectedStage.index}
          trackName={trackName}
          ageLabel={ageLabelNorm}
          onClose={() => {
            setSelectedStage(null);
            setDetail(null);
          }}
          onEnroll={handleEnroll}
          t={t}
          locale={locale}
        />
      )}
    </section>
  );
};

export default CurriculumTimeline;