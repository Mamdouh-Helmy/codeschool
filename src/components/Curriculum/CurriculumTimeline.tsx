"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef, useId } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, FolderOpen, X } from "lucide-react";
import toast from "react-hot-toast";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";
import StageModal, {
  type CurriculumStage,
  type LanguageType,
  AgeNum,
  AgeTag,
  StageVisual,
  splitAge,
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
  description?: string; // لازم تضيفه في select بتاع الصفحة عشان يظهر تحت اسم المسار
  color?: string;
  order?: number;
}

interface InitialData {
  stages: CurriculumStage[];
  categories: CurriculumCategory[];
  ageCategories: AgeCategory[];
}

type SortKey = "fit" | "lessons-desc" | "lessons-asc";

const GENERAL_FOLDER_ID = "__general__";

// ─── Design tokens ────────────────────────────────────────────────────────────

const INK = "text-[#0F2A30] dark:text-white";
const MUTED = "text-[#5F6B6F] dark:text-darkmuted";
const EDGE = "border-[#E7E4DC] dark:border-[#2b333d]";
const EYEBROW = "text-[#C2410C] dark:text-[#FB923C]";

const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#004E5B] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#003b45] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#0E7C8F] dark:hover:bg-[#0b6677]";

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

/** "برامج مصممة خصيصًا للفئة العمرية من 9 إلى 12 سنة." */
function ageSentence(ageLabel: string, isAr: boolean): string {
  const nums = ageLabel.match(/[\d٠-٩]+/g);
  if (nums && nums.length >= 2) {
    return isAr
      ? `برامج مصممة خصيصًا للفئة العمرية من ${nums[0]} إلى ${nums[1]} سنة.`
      : `Programs designed for ages ${nums[0]} to ${nums[1]}.`;
  }
  return isAr
    ? `برامج مصممة خصيصًا للفئة العمرية ${ageLabel}.`
    : `Programs designed for ages ${ageLabel}.`;
}

interface AgeOption {
  age: AgeCategory;
  count: number;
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

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A30]/60 p-3 backdrop-blur-[2px] dark:bg-black/70 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className={`relative max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl transition-[max-width] duration-200 dark:bg-darklight sm:p-10 ${
          step === 1 ? "max-w-[880px]" : "max-w-[980px]"
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={tr("إغلاق", "Close")}
          className={`absolute end-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border bg-white transition hover:bg-[#F0F5F5] dark:bg-darkmode dark:hover:bg-[#0f2a31] sm:end-10 sm:top-10 ${EDGE} ${MUTED}`}
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <p className={`text-xs font-bold ${EYEBROW}`}>
          {tr(`الخطوة ${step} من 2`, `Step ${step} of 2`)}
        </p>
        <h2 className={`mt-2 text-2xl font-bold sm:text-[28px] ${INK}`}>
          {step === 1
            ? tr("اختر المسار التعليمي", "Choose a learning track")
            : tr("اختر الفئة العمرية للطالب", "Choose the student's age group")}
        </h2>
        <p className={`mt-2 text-sm ${MUTED}`}>
          {step === 1
            ? tr("حدّد التخصص الذي يرغب الطالب في البدء به.", "Pick the specialty the student wants to start with.")
            : tr("سنعرض لك الكورسات المناسبة لعمره مباشرة.", "We'll show the courses that fit their age.")}
        </p>

        {/* Progress */}
        <div className="mt-6 flex gap-2" aria-hidden>
          {[1, 2].map((s) => (
            <span
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                s <= step ? "bg-[#004E5B] dark:bg-[#0E7C8F]" : "bg-[#DDE5E7] dark:bg-[#2b333d]"
              }`}
            />
          ))}
        </div>

        {/* ═════════ STEP 1 ═════════ */}
        {step === 1 && (
          <>
            {folders.length === 0 ? (
              <div className={`mt-6 rounded-xl border p-10 text-center ${EDGE}`}>
                <FolderOpen className={`mx-auto mb-3 h-9 w-9 ${MUTED}`} />
                <p className={`text-sm font-semibold ${INK}`}>{tr("لسه مفيش مسارات مضافة", "No tracks yet")}</p>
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
                        className={`flex w-full items-center gap-4 rounded-xl border px-5 py-4 text-start transition sm:gap-6 sm:px-6 ${
                          selected
                            ? "border-[#004E5B] bg-[#F0F5F5] dark:border-[#0E7C8F] dark:bg-[#0f2a31]"
                            : `bg-white hover:border-[#004E5B]/40 dark:bg-darklight dark:hover:border-[#0E7C8F]/50 ${EDGE}`
                        }`}
                      >
                        <span className={`w-9 shrink-0 font-serif text-2xl ${MUTED}`}>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-lg font-semibold ${INK}`}>{f.name}</span>
                          {f.description && (
                            <span className={`mt-0.5 block truncate text-sm ${MUTED}`}>{f.description}</span>
                          )}
                        </span>
                        <span className={`hidden shrink-0 text-sm sm:block ${MUTED}`}>
                          {count} {tr("مراحل", "stages")}
                        </span>
                        {selected ? (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#004E5B] text-white dark:bg-[#0E7C8F]">
                            <Check className="h-4 w-4" strokeWidth={3} />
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

            <div className={`mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${EDGE}`}>
              <p className={`text-sm ${MUTED}`}>{tr("يمكنك تغيير اختيارك في أي وقت.", "You can change your choice anytime.")}</p>
              <button type="button" disabled={!draftFolder} onClick={() => onStep(2)} className={BTN_PRIMARY}>
                {tr("متابعة", "Continue")}
                <ForwardArrow className="h-4 w-4" />
              </button>
            </div>
          </>
        )}

        {/* ═════════ STEP 2 ═════════ */}
        {step === 2 && draftFolder && (
          <>
            <div
              className={`mt-6 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm ${EDGE}`}
            >
              <span className={MUTED}>{tr("المسار:", "Track:")}</span>
              <span className={`font-semibold ${INK}`}>{draftFolder.name}</span>
              <button
                type="button"
                onClick={() => onStep(1)}
                className="text-[#004E5B] underline underline-offset-2 dark:text-[#7FB6C0]"
              >
                {tr("تغيير", "Change")}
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
                    className={`relative flex min-h-[200px] flex-col rounded-xl border p-5 text-start transition ${
                      disabled
                        ? `cursor-not-allowed opacity-45 ${EDGE}`
                        : selected
                          ? "border-[#004E5B] bg-[#F0F5F5] dark:border-[#0E7C8F] dark:bg-[#0f2a31]"
                          : `bg-white hover:border-[#004E5B]/40 dark:bg-darklight dark:hover:border-[#0E7C8F]/50 ${EDGE}`
                    }`}
                  >
                    {selected && (
                      <span className="absolute end-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#004E5B] text-white dark:bg-[#0E7C8F]">
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                    )}
                    <span className={`font-serif text-5xl leading-none ${INK}`}>
                      <AgeNum value={num} />
                    </span>
                    <span className={`mt-1.5 text-xs ${MUTED}`}>{unit || tr("سنة", "years")}</span>
                    <span className={`mt-5 text-base font-semibold ${INK}`}>
                      {isAr ? age.name_ar : age.name_en}
                    </span>
                    <span className={`mt-1 text-[13px] leading-relaxed ${MUTED}`}>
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

            <div className={`mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-6 ${EDGE}`}>
              <button
                type="button"
                onClick={() => onStep(1)}
                className="inline-flex items-center gap-1.5 text-sm text-[#004E5B] hover:underline dark:text-[#7FB6C0]"
              >
                <BackArrow className="h-4 w-4" />
                {tr("رجوع إلى المسارات", "Back to tracks")}
              </button>
              <button type="button" disabled={!draftAge} onClick={onConfirm} className={BTN_PRIMARY}>
                {tr("عرض الكورسات", "Show courses")}
                <ForwardArrow className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Custom select (قايمة منسدلة مخصصة + كيبورد + إغلاق بالضغط بره) ───────────────

function CustomSelect({
  label,
  value,
  onChange,
  options,
  disabled,
  variant = "field",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
  variant?: "field" | "inline";
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const uid = useId();

  const selectedIdx = options.findIndex((o) => o.value === value);
  const selected = options[selectedIdx];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [open]);

  useEffect(() => {
    if (open && active >= 0) {
      document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [open, active, uid]);

  const openMenu = () => {
    if (disabled || options.length === 0) return;
    setActive(selectedIdx >= 0 ? selectedIdx : 0);
    setOpen(true);
  };

  const choose = (i: number) => {
    const o = options[i];
    if (o) onChange(o.value);
    setOpen(false);
    btnRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((a) => Math.min(options.length - 1, a + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(options.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  const isField = variant === "field";

  return (
    <div ref={rootRef} className={`relative ${isField ? "min-w-[170px]" : "inline-block"}`}>
      <button
        ref={btnRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-activedescendant={open && active >= 0 ? `${uid}-opt-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={
          isField
            ? `flex w-full items-center justify-between gap-3 rounded-lg border bg-white px-4 pb-2 pt-1.5 text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004E5B]/40 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-darklight ${
                open ? "border-[#004E5B] dark:border-[#0E7C8F]" : `${EDGE} hover:border-[#004E5B]/40 dark:hover:border-[#0E7C8F]/50`
              }`
            : `inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-sm transition hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004E5B]/40 dark:hover:bg-white/10 ${MUTED}`
        }
      >
        {isField ? (
          <span className="min-w-0">
            <span className={`block text-[11px] ${MUTED}`}>{label}</span>
            <span className={`block truncate text-sm font-semibold ${INK}`}>
              {selected?.label ?? "—"}
            </span>
          </span>
        ) : (
          <>
            <span>{label}</span>
            <span className={`font-semibold ${INK}`}>{selected?.label ?? "—"}</span>
          </>
        )}
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""} ${MUTED}`}
        />
      </button>

      {open && (
        <ul
          id={`${uid}-list`}
          role="listbox"
          aria-label={label}
          className={`absolute z-30 mt-2 max-h-64 min-w-full overflow-y-auto rounded-xl border bg-white p-1.5 shadow-xl dark:bg-darklight dark:shadow-black/50 ${EDGE} ${
            isField ? "start-0" : "end-0 min-w-[210px]"
          }`}
        >
          {options.map((o, i) => {
            const isSel = o.value === value;
            return (
              <li
                key={o.value}
                id={`${uid}-opt-${i}`}
                role="option"
                aria-selected={isSel}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  active === i ? "bg-[#F0F5F5] dark:bg-[#0f2a31]" : ""
                } ${isSel ? `font-semibold ${INK}` : `${INK}`}`}
              >
                <span className="truncate">{o.label}</span>
                {isSel && (
                  <Check className="h-4 w-4 shrink-0 text-[#004E5B] dark:text-[#7FB6C0]" strokeWidth={3} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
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
  const [selectedStage, setSelectedStage] = useState<{ stage: CurriculumStage; index: number } | null>(null);
  const [sort, setSort] = useState<SortKey>("fit");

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

  // ─── Wizard (القيم الافتراضية: أول مسار + أول فئة متاحة) ───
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
    setSort("fit");
    setWizardOpen(false);
  };

  // ─── Dropdowns في الصفحة ───
  const pageAgeOptions = useMemo(() => getAgeOptions(selectedFolder), [getAgeOptions, selectedFolder]);

  const handleFolderSelect = (id: string) => {
    const f = folders.find((x) => x._id === id);
    if (!f) return;
    setSelectedFolder(f);
    const opts = getAgeOptions(f);
    const keep = opts.find((o) => o.count > 0 && o.age._id === selectedAge?._id);
    const next = keep ?? opts.find((o) => o.count > 0);
    setSelectedAge(next ? next.age : null);
  };

  const handleAgeSelect = (id: string) => {
    const a = ageCategories.find((x) => x._id === id);
    if (a) setSelectedAge(a);
  };

  // ─── الكورسات المعروضة ───
  const orderedStages = useMemo(() => {
    if (!selectedFolder || !selectedAge) return [];
    return getFolderStages(selectedFolder._id)
      .filter((st) => stageMatchesAge(st, selectedAge))
      .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
  }, [selectedFolder, selectedAge, getFolderStages]);

  const visibleStages = useMemo(() => {
    const list = [...orderedStages];
    if (sort === "lessons-desc") list.sort((a, b) => (b.lessons_count || 0) - (a.lessons_count || 0));
    if (sort === "lessons-asc") list.sort((a, b) => (a.lessons_count || 0) - (b.lessons_count || 0));
    return list;
  }, [orderedStages, sort]);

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
      <section className="bg-[#F7F6F2] py-14 dark:bg-darkmode">
        <div className="container mx-auto max-w-6xl animate-pulse space-y-6 px-4">
          <div className="h-10 w-2/3 rounded-full bg-slate-200 dark:bg-darklight" />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-72 rounded-xl bg-slate-200 dark:bg-darklight" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  const ageLabel = selectedAge ? getAgeDisplay(selectedAge.age_range, locale) : "";
  const hasSelection = !!selectedFolder && !!selectedAge;

  return (
    <section
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-[75vh] bg-[#F7F6F2] py-10 dark:bg-darkmode sm:py-14"
    >
      <div className="container mx-auto max-w-6xl px-4">
        {/* Breadcrumb */}
        <nav aria-label="breadcrumb" className={`text-[13px] ${MUTED}`}>
          {tr("المناهج التعليمية", "Curriculum")}
          {selectedFolder && (
            <>
              {" / "}
              <span className={`font-semibold ${INK}`}>{selectedFolder.name}</span>
            </>
          )}
        </nav>

        {/* Header */}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className={`text-3xl font-bold leading-tight md:text-[40px] ${INK}`}>
              {selectedFolder
                ? tr(`كورسات ${selectedFolder.name}`, `${selectedFolder.name} courses`)
                : tr("كورسات كود سكول", "Code School courses")}
            </h2>
            <p className={`mt-3 text-[15px] ${MUTED}`}>
              {hasSelection
                ? ageSentence(ageLabel, isAr)
                : tr("اختر المسار والفئة العمرية لعرض الكورسات المناسبة.", "Pick a track and an age group to see matching courses.")}
            </p>
          </div>

          {selectedFolder && (
            <div className="flex flex-wrap gap-3">
              <CustomSelect
                label={tr("المسار", "Track")}
                value={selectedFolder._id}
                onChange={handleFolderSelect}
                options={folders.map((f) => ({ value: f._id, label: f.name }))}
              />
              <CustomSelect
                label={tr("الفئة العمرية", "Age group")}
                value={selectedAge?._id ?? ""}
                onChange={handleAgeSelect}
                options={pageAgeOptions
                  .filter((o) => o.count > 0)
                  .map(({ age }) => ({
                    value: age._id,
                    label: getAgeDisplay(age.age_range, locale),
                  }))}
              />
            </div>
          )}
        </div>

        {/* Toolbar */}
        {hasSelection && (
          <div
            className={`mt-7 flex flex-wrap items-center justify-between gap-3 border-y py-3.5 text-sm ${EDGE} ${MUTED}`}
          >
            <span>
              {tr("عرض", "Showing")}{" "}
              <b className={INK}>{visibleStages.length}</b>{" "}
              {tr("كورسات", "courses")}
            </span>
            <CustomSelect
              variant="inline"
              label={tr("الترتيب:", "Sort:")}
              value={sort}
              onChange={(v) => setSort(v as SortKey)}
              options={[
                { value: "fit", label: tr("الأنسب لعمر الطالب", "Best fit for age") },
                { value: "lessons-desc", label: tr("الأكثر دروسًا", "Most lessons") },
                { value: "lessons-asc", label: tr("الأقل دروسًا", "Fewest lessons") },
              ]}
            />
          </div>
        )}

        {/* Empty states */}
        {!hasSelection && (
          <div
            className={`mt-8 rounded-2xl border bg-white px-6 py-16 text-center dark:bg-darklight ${EDGE}`}
          >
            <FolderOpen className={`mx-auto mb-3 h-10 w-10 ${MUTED}`} />
            <p className={`mb-5 text-base font-semibold ${INK}`}>
              {folders.length === 0
                ? tr("لسه مفيش مسارات مضافة", "No tracks yet")
                : tr("لسه ما اخترتش المسار والفئة العمرية", "No track or age group selected yet")}
            </p>
            {folders.length > 0 && (
              <button type="button" onClick={() => openWizard(1)} className={BTN_PRIMARY}>
                {tr("اختر المسار", "Choose a track")}
                <ForwardArrow className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {hasSelection && visibleStages.length === 0 && (
          <div
            className={`mt-8 rounded-2xl border bg-white px-6 py-14 text-center dark:bg-darklight ${EDGE}`}
          >
            <p className={`text-base font-semibold ${INK}`}>
              {tr("مفيش كورسات متاحة هنا دلوقتي.", "No courses available here yet.")}
            </p>
          </div>
        )}

        {/* Courses grid */}
        {hasSelection && visibleStages.length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleStages.map((stage) => {
              const idx = orderedStages.indexOf(stage);
              const stageNo = String(idx + 1).padStart(2, "0");
              return (
                <button
                  key={stage._id || idx}
                  type="button"
                  onClick={() => setSelectedStage({ stage, index: idx })}
                  className={`group flex flex-col overflow-hidden rounded-xl border bg-white text-start transition duration-200 hover:-translate-y-1 hover:shadow-lg dark:bg-darklight dark:hover:shadow-black/40 ${EDGE}`}
                >
                  <StageVisual index={idx} className="h-[190px]" glyphClass="text-6xl">
                    <AgeTag label={ageLabel} className="absolute start-4 top-4" />
                  </StageVisual>

                  <div className="flex flex-1 flex-col p-6">
                    <span className={`text-xs font-bold ${EYEBROW}`}>
                      {tr("المرحلة", "Stage")} {stageNo}
                    </span>
                    <h3 className={`mt-1.5 text-xl font-semibold leading-snug ${INK}`}>
                      {isAr ? stage.title_ar : stage.title_en}
                    </h3>
                    <p className={`mt-2 line-clamp-2 text-sm leading-relaxed ${MUTED}`}>
                      {isAr ? stage.description_ar : stage.description_en}
                    </p>

                    <div
                      className={`mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t pt-4 text-[13px] ${EDGE} ${MUTED}`}
                    >
                      <span>{stage.duration}</span>
                      <span aria-hidden>•</span>
                      <span>
                        {stage.lessons_count} {tr("درسًا", "lessons")}
                      </span>
                      <span aria-hidden>•</span>
                      <span>
                        {stage.projects_count} {tr("مشاريع", "projects")}
                      </span>
                    </div>

                    <div
                      className={`mt-4 flex items-center gap-1.5 border-t pt-4 text-sm font-semibold text-[#004E5B] dark:text-[#7FB6C0] ${EDGE}`}
                    >
                      {tr("عرض التفاصيل", "View details")}
                      <ForwardArrow className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 rtl:group-hover:-translate-x-0.5 ltr:group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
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
          trackName={selectedFolder?.name ?? ""}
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