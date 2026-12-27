"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import toast from "react-hot-toast";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";
import type { CurriculumStage, LanguageType } from "./StageModal";
import { AgeNum, STAGE_GLYPHS, parseAge } from "./curriculumShared";

const StageModal = dynamic(() => import("./StageModal"), { ssr: false });

interface AgeRange { en: string; ar: string }
interface AgeCategory { _id: string; age_range: AgeRange; name_en: string; name_ar: string }
interface CurriculumCategory { _id: string; name: string; slug: string; description?: string }
interface InitialData {
  stages: CurriculumStage[];
  categories: CurriculumCategory[];
  ageCategories: AgeCategory[];
}

/** متساب عشان page.tsx ما يكسرش لو لسه بيبعت variant */
export type CurriculumVariant = "tickets" | "polaroid" | "bento";

const GENERAL_ID = "__general__";
const NO_STAGES: CurriculumStage[] = [];

// ─── ألوان الهوية ─────────────────────────────────────────────
const SECTION = "min-h-[60vh] bg-white pb-16 pt-6 dark:bg-darkmode";
const TITLE = "text-3xl font-black leading-tight text-secondary dark:text-white sm:text-5xl";
const SUB = "mt-2 text-base font-semibold text-secondary/80 dark:text-darkmuted";
const DARK_TXT = "text-[#00303A]";
const BLOCKS = [
  `bg-primary ${DARK_TXT}`,
  "bg-PaleCyan text-secondary dark:bg-darklight dark:text-white",
  "bg-secondary text-white",
  `bg-LightYellow ${DARK_TXT}`,
];
const AGE_COLORS = [
  `bg-LightSkyBlue ${DARK_TXT}`,
  `bg-LightYellow ${DARK_TXT}`,
  `bg-primary ${DARK_TXT}`,
  "bg-secondary text-white",
];
const TRACK_SPAN = ["md:col-span-6 md:row-span-2", "md:col-span-3", "md:col-span-3", "md:col-span-6"];

// ─── Helpers ──────────────────────────────────────────────────
function trackSpan(i: number, total: number) {
  const slot = i % 4;
  const rest = total - (i - slot);
  if (rest === 1) return "md:col-span-12";
  if (rest === 2 || (rest === 3 && slot > 0)) return "md:col-span-6";
  return TRACK_SPAN[slot];
}

function extractId(ref: { _id?: string } | string | null | undefined): string | null {
  if (!ref) return null;
  return typeof ref === "object" ? ref._id || null : String(ref);
}

function pickLang(v: AgeRange | LanguageType | string | undefined, locale: string): string {
  if (!v) return "";
  if (typeof v !== "object") return v;
  return locale === "ar" ? v.ar || v.en : v.en || v.ar;
}

function matchesAge(stage: CurriculumStage, age: AgeCategory) {
  const id = extractId(stage.age_category_id);
  if (id && String(age._id) === String(id)) return true;
  const r = stage.age_range;
  if (r && typeof r === "object") return r.en === age.age_range?.en || r.ar === age.age_range?.ar;
  return r === age.age_range?.en || r === age.age_range?.ar;
}

const cldUrl = (url: string) =>
  url.includes("res.cloudinary.com")
    ? url.replace("/upload/", "/upload/f_auto,q_auto,w_700,c_limit/")
    : url;

// ─── صورة المرحلة من الباك ────────────────────────────────────
function StageImage({ src, alt, glyph, className }: { src?: string; alt: string; glyph: string; className: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`block h-48 overflow-hidden bg-white/30 ${className}`}>
      {src && !failed ? (
        <img src={cldUrl(src)} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <span dir="ltr" aria-hidden className="flex h-full items-center justify-center text-6xl font-black">{glyph}</span>
      )}
    </span>
  );
}

// ─── Select box مخصص ──────────────────────────────────────────
function SelectBox({
  label, value, options, onChange,
}: {
  label: string;
  value: string;
  options: { id: string; text: React.ReactNode }[];
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const outside = e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node);
      if (outside) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative min-w-[220px] max-w-full">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 rounded-full border-2 border-SkyBlueMist bg-white px-5 py-2.5 text-sm font-black text-secondary transition hover:border-primary dark:border-dark_border dark:bg-darklight dark:text-white"
      >
        <span className="truncate">
          <span className="text-primary">{label} </span>
          {options.find((o) => o.id === value)?.text}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-primary transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul role="listbox" className="absolute inset-x-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-SkyBlueMist bg-white p-1.5 shadow-xl dark:border-dark_border dark:bg-darklight">
          {options.map((o) => (
            <li key={o.id} role="option" aria-selected={o.id === value}>
              <button
                type="button"
                onClick={() => {
                  onChange(o.id);
                  setOpen(false);
                }}
                className={`w-full rounded-xl px-4 py-2.5 text-start text-sm font-bold text-secondary hover:bg-PaleCyan dark:text-white dark:hover:bg-darkhover ${
                  o.id === value ? "bg-PaleCyan dark:bg-darkhover" : ""
                }`}
              >
                {o.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────
const CurriculumTimeline = ({ initialData }: { initialData?: InitialData; variant?: CurriculumVariant }) => {
  const { t } = useI18n();
  const { locale } = useLocale();
  const isAr = locale === "ar";
  const tr = (ar: string, en: string) => (isAr ? ar : en);
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  const [data, setData] = useState<InitialData | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [trackId, setTrackId] = useState<string | null>(null);
  const [ageId, setAgeId] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ stage: CurriculumStage; index: number } | null>(null);
  const [details, setDetails] = useState<Record<string, Partial<CurriculumStage>>>({});
  const requested = useRef(new Set<string>());

  useEffect(() => {
    if (initialData) return;
    fetch("/api/curriculum/all")
      .then((r) => r.json())
      .then((j) => {
        if (!j.success) throw new Error();
        setData({ stages: j.data || [], categories: j.categories || [], ageCategories: j.ageCategories || [] });
      })
      .catch(() => toast.error(tr("تعذّر تحميل المناهج", "Failed to load curriculum")))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialData]);

  const stagesByTrack = useMemo(() => {
    const valid = new Set((data?.categories ?? []).map((c) => String(c._id)));
    const map = new Map<string, CurriculumStage[]>();
    for (const st of data?.stages ?? []) {
      const cid = extractId(st.category_id);
      const key = cid && valid.has(String(cid)) ? String(cid) : GENERAL_ID;
      map.set(key, [...(map.get(key) ?? []), st]);
    }
    return map;
  }, [data]);

  const tracks = useMemo(() => {
    const list = (data?.categories ?? []).filter((c) => stagesByTrack.has(String(c._id)));
    if (stagesByTrack.has(GENERAL_ID)) {
      list.push({ _id: GENERAL_ID, name: isAr ? "مسارات متنوعة" : "General Tracks", slug: "general" });
    }
    return list;
  }, [data, stagesByTrack, isAr]);

  const track = tracks.find((c) => c._id === trackId) ?? null;
  const trackStages = (track && stagesByTrack.get(track._id)) || NO_STAGES;
  const ageOptions = useMemo(
    () => (data?.ageCategories ?? []).filter((a) => trackStages.some((s) => matchesAge(s, a))),
    [data, trackStages],
  );
  const age = ageOptions.find((a) => a._id === ageId) ?? null;
  const stages = useMemo(
    () =>
      age
        ? trackStages.filter((s) => matchesAge(s, age)).sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
        : NO_STAGES,
    [trackStages, age],
  );

  // الصورة والنقط بتيجي من /api/curriculum/[id] للكورسات المعروضة بس
  useEffect(() => {
    stages.forEach(({ _id }) => {
      if (!_id || requested.current.has(_id)) return;
      requested.current.add(_id);
      fetch(`/api/curriculum/${_id}`)
        .then((r) => r.json())
        .then((j) => {
          if (!j?.success) throw new Error();
          const { media_url, outcomes_en, outcomes_ar, description_en, description_ar } = j.data;
          setDetails((p) => ({
            ...p,
            [_id]: { media_url, outcomes_en, outcomes_ar, description_en, description_ar },
          }));
        })
        .catch(() => requested.current.delete(_id));
    });
  }, [stages]);

  const withDetails = (s: CurriculumStage): CurriculumStage => ({ ...s, ...(s._id ? details[s._id] : null) });

  const handleEnroll = useCallback(
    async (stage: CurriculumStage) => {
      try {
        const ageRange = pickLang(stage.age_range, locale);
        const stageTitle = isAr ? stage.title_ar : stage.title_en;
        const res = await fetch("/api/enroll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stageId: stage._id,
            stageTitle,
            ageRange,
            platform: stage.platform,
            languageType: pickLang(stage.language_type, locale),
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
          toast.error(isAr ? "تعذّر إرسال طلب الاشتراك" : "Could not start enrollment");
        }
      } catch {
        toast.error(isAr ? "حدث خطأ أثناء الاتصال" : "Connection error");
      }
    },
    [locale, isAr],
  );

  if (loading) {
    return (
      <section className={SECTION}>
        <div className="container mx-auto max-w-6xl animate-pulse px-4">
          <div className="h-64 rounded-3xl bg-PaleCyan dark:bg-darklight" />
        </div>
      </section>
    );
  }

  const ageParts = (a: AgeCategory) => parseAge(pickLang(a.age_range, locale), isAr);
  const ageText = (a: AgeCategory) => {
    const p = ageParts(a);
    return (<><AgeNum value={p.num} /> {p.unit}</>);
  };
  const ageLabel = age ? `${ageParts(age).num} ${ageParts(age).unit}`.trim() : "";

  const trackSelect = track && (
    <SelectBox
      label={tr("المسار:", "Track:")}
      value={track._id}
      options={tracks.map((c) => ({ id: c._id, text: c.name }))}
      onChange={setTrackId}
    />
  );

  return (
    <section dir={isAr ? "rtl" : "ltr"} className={SECTION}>
      <div className="container mx-auto max-w-6xl px-4">
        {/* ═══ 1: المسار ═══ */}
        {!track && (
          <>
            <h2 className={TITLE}>{tr("كورسات كود سكول", "Code School courses")}</h2>
            <p className={SUB}>
              {tracks.length
                ? tr("اختار المسار اللي ابنك هيبدأ بيه.", "Pick the track your child will start with.")
                : tr("لسه مفيش مسارات مضافة.", "No tracks yet.")}
            </p>
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-flow-dense md:auto-rows-[minmax(250px,auto)] md:grid-cols-12">
              {tracks.map((c, i) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => setTrackId(c._id)}
                  className={`relative flex min-h-[250px] flex-col justify-between gap-8 overflow-hidden rounded-[28px] p-6 text-start transition hover:-translate-y-1 hover:shadow-xl ${BLOCKS[i % 4]} ${trackSpan(i, tracks.length)}`}
                >
                  <span aria-hidden className="absolute -left-[60px] -top-[60px] h-[180px] w-[180px] rounded-full bg-white/30" />
                  <span aria-hidden className="absolute left-14 top-16 h-[78px] w-[78px] rotate-12 rounded-[22px] bg-black/10" />
                  <span dir="ltr" className="relative flex items-start justify-between">
                    <span className="text-4xl font-black">{STAGE_GLYPHS[i % STAGE_GLYPHS.length]}</span>
                    <span dir={isAr ? "rtl" : "ltr"} className="rounded-full bg-[#00303A] px-3 py-1 text-xs font-black text-white">
                      {stagesByTrack.get(c._id)?.length} {tr("مراحل", "stages")}
                    </span>
                  </span>
                  <span className="relative">
                    <span className="block text-2xl font-black sm:text-3xl">{c.name}</span>
                    {c.description && <span className="mt-2 line-clamp-2 text-sm font-semibold">{c.description}</span>}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* ═══ 2: العمر ═══ */}
        {track && !age && (
          <div className="flex flex-col items-center gap-5 text-center">
            <div aria-hidden className="flex gap-2">
              <span className="h-2 w-7 rounded-full bg-primary" />
              <span className="h-2 w-7 rounded-full bg-primary" />
            </div>
            <h2 className={TITLE}>{tr("عمر الطالب كام؟", "How old is the student?")}</h2>
            <p className={SUB}>{tr("هنعرضلك الكورسات المناسبة لسنه على طول.", "We'll show the courses that fit their age.")}</p>
            {trackSelect}
            {ageOptions.length === 0 && (
              <p className={SUB}>{tr("مفيش فئات عمرية متاحة في المسار ده.", "No age groups in this track.")}</p>
            )}
            <div className="mt-6 flex flex-wrap items-end justify-center gap-6 sm:gap-9">
              {ageOptions.map((a, i) => {
                const size = ageOptions.length < 2 ? 220 : Math.round(150 + (80 * i) / (ageOptions.length - 1));
                return (
                  <button key={a._id} type="button" onClick={() => setAgeId(a._id)} className="group flex flex-col items-center gap-3">
                    <span
                      className={`flex aspect-square items-center justify-center rounded-full font-black transition group-hover:scale-105 ${AGE_COLORS[i % 4]}`}
                      style={{ width: `min(${size}px, 40vw)`, fontSize: `min(${Math.round(size * 0.23)}px, 8vw)` }}
                    >
                      <AgeNum value={ageParts(a).num} />
                    </span>
                    <span className="text-sm font-black text-secondary dark:text-white">{isAr ? a.name_ar : a.name_en}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ═══ 3: الكورسات ═══ */}
        {track && age && (
          <>
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className={TITLE}>{tr(`كورسات ${track.name}`, `${track.name} courses`)}</h2>
                <p className={SUB}>{tr("مناسبة لسن", "Suitable for ages")} {ageText(age)}.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {trackSelect}
                <SelectBox
                  label={tr("السن:", "Age:")}
                  value={age._id}
                  options={ageOptions.map((a) => ({ id: a._id, text: ageText(a) }))}
                  onChange={setAgeId}
                />
              </div>
            </div>

            <div className="relative mt-10">
              <span aria-hidden className="absolute inset-y-0 left-1/2 hidden w-1.5 -translate-x-1/2 rounded-full bg-primary md:block" />
              <ol className="space-y-6 md:space-y-0">
                {stages.map((raw, i) => {
                  const st = withDetails(raw);
                  const even = i % 2 === 0;
                  const title = isAr ? st.title_ar : st.title_en;
                  return (
                    <li
                      key={st._id || i}
                      className={`pointer-events-none relative md:grid md:grid-cols-[1fr_90px_1fr] ${i ? "md:-mt-24" : ""}`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelected({ stage: raw, index: i })}
                        className={`pointer-events-auto flex w-full flex-col gap-2 p-3.5 pb-6 text-start shadow-lg transition hover:-translate-y-1 hover:shadow-2xl md:row-start-1 ${BLOCKS[i % 4]} ${
                          even ? "rounded-[90px_24px] md:col-start-1" : "rounded-[24px_90px] md:col-start-3"
                        }`}
                      >
                        <StageImage
                          key={st.media_url || "none"}
                          src={st.media_url}
                          alt={title}
                          glyph={STAGE_GLYPHS[i % STAGE_GLYPHS.length]}
                          className={even ? "rounded-[76px_14px]" : "rounded-[14px_76px]"}
                        />
                        <span className="px-4 pt-1 text-2xl font-black leading-snug">{title}</span>
                        <span className="line-clamp-2 px-4 text-sm font-semibold">{isAr ? st.description_ar : st.description_en}</span>
                        <span className="flex items-center justify-between gap-3 px-4 pt-1 text-sm font-black">
                          <span>{st.duration} · {st.lessons_count} {tr("درس", "lessons")}</span>
                          <span className="flex items-center gap-1">
                            {tr("التفاصيل", "Details")} <Arrow className="h-4 w-4" />
                          </span>
                        </span>
                      </button>
                      <span
                        aria-hidden
                        className={`hidden h-14 w-14 place-self-center rounded-full border-[6px] border-white bg-primary text-xl font-black dark:border-darkmode md:col-start-2 md:row-start-1 md:flex md:items-center md:justify-center ${DARK_TXT}`}
                      >
                        {i + 1}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </>
        )}
      </div>

      {selected && (
        <StageModal
          stage={withDetails(selected.stage)}
          index={selected.index}
          trackName={track?.name ?? ""}
          ageLabel={ageLabel}
          onClose={() => setSelected(null)}
          onEnroll={handleEnroll}
          t={t}
          locale={locale}
        />
      )}
    </section>
  );
};

export default CurriculumTimeline;