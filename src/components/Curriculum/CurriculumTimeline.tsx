"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { FolderOpen } from "lucide-react";
import toast from "react-hot-toast";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";
import type { CurriculumStage, LanguageType } from "./StageModal";
import { AgeNum, STAGE_GLYPHS, parseAge } from "./curriculumShared";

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

/** متساب عشان page.tsx ما يكسرش لو لسه بيبعت variant. الشكل دلوقتي بينتو بس. */
export type CurriculumVariant = "tickets" | "polaroid" | "bento";

const GENERAL_FOLDER_ID = "__general__";
const NO_STAGES: CurriculumStage[] = [];

// ─── Design tokens ────────────────────────────────────────────────────────────

const INK = "text-[#00303A] dark:text-white";

// لازم يطابق خلفية صفحة /curriculum (page.tsx)
const SECTION_CLS = "pb-12 pt-4 sm:pb-16 sm:pt-6 bg-[#FFE8D6] dark:bg-darkmode";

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

// ─── Pure Helpers ─────────────────────────────────────────────────────────────

/** بيظبط عرض الكروت لما العدد ما يكملش ٦، عشان ما يبقاش فيه فراغ في الشبكة */
function bentoSpan(idx: number, total: number): string {
  const slot = idx % 6;
  const inBlock = total - (idx - slot); // عدد الكروت من أول المجموعة دي
  if (inBlock === 1 || (inBlock === 5 && slot === 4)) return "md:col-span-12";
  if (inBlock === 2 || (inBlock === 3 && slot > 0)) return "md:col-span-6";
  return BENTO_SPAN[slot];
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

// ─── Filter chip (نفس الشكل، و"غيّر" بيفتح قايمة المتصفح من غير بوب أب) ────────

function FilterChip({
  label,
  value,
  selected,
  options,
  changeText,
  onChange,
}: {
  label: string;
  value: React.ReactNode;
  selected: string;
  options: { id: string; text: string }[];
  changeText: string;
  onChange: (id: string) => void;
}) {
  // لو مفيش غير اختيار واحد مفيش داعي لـ "غيّر"
  const canChange = options.length > 1;

  return (
    <label
      className={`relative inline-flex max-w-full items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-black text-[#00303A] sm:px-5 sm:py-2.5 sm:text-sm dark:bg-darklight dark:text-white ${
        canChange ? "transition focus-within:ring-2 focus-within:ring-[#00303A] hover:-translate-y-0.5 dark:focus-within:ring-white" : ""
      }`}
    >
      <span className="min-w-0 truncate">
        {label} {value}
      </span>
      {canChange && (
        <>
          <span aria-hidden>·</span>
          <span className="shrink-0 underline underline-offset-2">{changeText}</span>
          <select
            aria-label={label}
            value={selected}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
          >
            {options.map((o) => (
              <option key={o.id} value={o.id} className="bg-white text-[#00303A]">
                {o.text}
              </option>
            ))}
          </select>
        </>
      )}
    </label>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const CurriculumTimeline = ({
  initialData,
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

  // null = الافتراضي (أول مسار وأول سن)
  const [folderId, setFolderId] = useState<string | null>(null);
  const [ageId, setAgeId] = useState<string | null>(null);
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

  // ─── فهرسة المراحل حسب المسار مرة واحدة ───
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

  // المسارات اللي فيها مراحل بس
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

  const folder = folders.find((f) => f._id === folderId) ?? folders[0] ?? null;
  const folderStages = (folder && stagesByFolder.get(folder._id)) || NO_STAGES;

  /** الفئات العمرية الموجودة فعلاً جوه المسار المختار */
  const ageOptions = useMemo(
    () => ageCategories.filter((a) => folderStages.some((st) => stageMatchesAge(st, a))),
    [ageCategories, folderStages],
  );

  const age = ageOptions.find((a) => a._id === ageId) ?? ageOptions[0] ?? null;

  const orderedStages = useMemo(() => {
    if (!age) return [];
    return folderStages
      .filter((st) => stageMatchesAge(st, age))
      .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
  }, [folderStages, age]);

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

  if (loading) {
    return (
      <section className={SECTION_CLS}>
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

  const { num: ageNum, unit: ageUnit } = parseAge(getAgeDisplay(age?.age_range, locale), isAr);
  // صيغة موحّدة بتتبعت للمودال ("11–12 years" / "9–12 سنة")
  const ageLabelNorm = ageNum ? `${ageNum}${ageUnit ? ` ${ageUnit}` : ""}` : "";
  const trackName = folder?.name ?? "";
  const n = orderedStages.length;

  const renderCard = (stage: CurriculumStage, idx: number) => {
    const slot = idx % 6;
    const hero = idx === 0 && n >= 3;
    const dark = slot === 5;
    return (
      <button
        key={stage._id || idx}
        type="button"
        onClick={() => openStage(stage, idx)}
        onMouseEnter={preloadStageModal}
        onFocus={preloadStageModal}
        onTouchStart={preloadStageModal}
        className={`group relative flex min-h-[250px] flex-col overflow-hidden rounded-[28px] p-6 text-start transition duration-200 hover:-translate-y-1 hover:shadow-xl dark:hover:shadow-black/40 ${BENTO_TILES[slot]} ${bentoSpan(idx, n)}`}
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
            {stage.duration} · {stage.lessons_count} {tr("درس", "lessons")}
            {hero && ` · ${tr("الأنسب لسنك", "Best for your age")}`}
          </p>
        </div>
      </button>
    );
  };

  return (
    <section dir={isAr ? "rtl" : "ltr"} className={`min-h-[60vh] ${SECTION_CLS}`}>
      <div className="container mx-auto max-w-6xl px-4">
        {/* Header */}
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-6">
          <div className="min-w-0">
            <h2 className={`text-3xl font-black leading-tight sm:text-4xl md:text-5xl ${INK}`}>
              {folder
                ? tr(`كورسات ${trackName}`, `${trackName} courses`)
                : tr("كورسات كود سكول", "Code School courses")}
            </h2>
            {age && (
              <p className={`mt-3 text-base font-semibold ${INK}`}>
                {tr("مناسبة لسن", "Suitable for ages")} <AgeNum value={ageNum} /> {ageUnit}.
              </p>
            )}
          </div>

          {folder && age && (
            <div className="flex flex-wrap gap-2.5 sm:gap-3">
              <FilterChip
                label={tr("المسار:", "Track:")}
                value={trackName}
                selected={folder._id}
                options={folders.map((f) => ({ id: f._id, text: f.name }))}
                changeText={tr("غيّر", "Change")}
                onChange={setFolderId}
              />
              <FilterChip
                label={tr("السن:", "Age:")}
                value={<AgeNum value={ageNum} />}
                selected={age._id}
                options={ageOptions.map((a) => {
                  const p = parseAge(getAgeDisplay(a.age_range, locale), isAr);
                  // U+2066/U+2069 عشان "9–12" ما تتعكسش جوه القايمة
                  return { id: a._id, text: `\u2066${p.num}\u2069 ${p.unit}` };
                })}
                changeText={tr("غيّر", "Change")}
                onChange={setAgeId}
              />
            </div>
          )}
        </div>

        {n === 0 ? (
          <div className="mt-10 rounded-3xl bg-white px-6 py-14 text-center dark:bg-darklight">
            <FolderOpen className="mx-auto mb-3 h-10 w-10 text-[#00303A]/65 dark:text-darkmuted" />
            <p className={`text-lg font-black ${INK}`}>
              {folders.length === 0
                ? tr("لسه مفيش مسارات مضافة", "No tracks yet")
                : tr("مفيش كورسات متاحة هنا دلوقتي.", "No courses available here yet.")}
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 md:auto-rows-[minmax(250px,auto)] md:grid-flow-dense md:grid-cols-12">
            {orderedStages.map(renderCard)}
          </div>
        )}
      </div>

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