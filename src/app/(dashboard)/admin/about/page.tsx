"use client";

import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Save,
  Plus,
  Trash2,
  BookOpen,
  BarChart3,
  Compass,
  Flag,
  Megaphone,
  ExternalLink,
  RotateCcw,
  LayoutTemplate,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
} from "lucide-react";
import type { AboutContent, AboutLocale } from "@/components/About/aboutContent";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";

type TabId = "hero" | "story" | "stats" | "principles" | "journey" | "cta";
type ListKey = "stats" | "principles" | "journey";

// ─── Sticker tokens (same family as the Curriculum page) ──────────────────────
// Light: حواف teal غامقة + ظل صلب
// Dark : حواف رمادية هادية بدل الأبيض + ظل teal بدل البرتقالي
const PALETTE = ["#FFB9A0", "#FEAF00", "#FF6700", "#8FD1C9"];
const INK = "#00303A";

const LINE = "border-secondary dark:border-[#3b4551]"; // أسطح عادية
const LINE_INK = "border-secondary dark:border-[#05080d]"; // أسطح ملونة

const FOCUS =
  "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary";

const CARD = `rounded-2xl border-2 ${LINE} bg-white shadow-sticker dark:bg-darklight dark:shadow-[5px_5px_0_0_#0d5f6e]`;

const INPUT = `w-full rounded-xl border-2 ${LINE} bg-white px-3.5 py-2 text-sm font-semibold text-secondary outline-none transition placeholder:text-slate-400 focus:bg-[#FFF4E3] focus:ring-4 focus:ring-[#FEAF00]/60 dark:bg-darkmode dark:text-white dark:placeholder:text-darksubtle dark:focus:border-[#FEAF00] dark:focus:bg-darklight dark:focus:ring-[#FEAF00]/30`;

const LABEL = "mb-1.5 block text-xs font-extrabold text-secondary dark:text-white";

const ROW = `rounded-xl border-2 ${LINE} bg-white p-3.5 dark:bg-darkmode`;

const DASH = "border-slate-300 dark:border-[#2b333d]";

const BTN_PRIMARY = `inline-flex items-center gap-1.5 rounded-xl border-2 ${LINE_INK} bg-primary px-4 py-2 text-sm font-black text-[#00303A] shadow-sticker-sm transition-all duration-150 hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-60 dark:shadow-[3px_3px_0_0_#0d5f6e] ${FOCUS}`;
const BTN_ADD = `inline-flex items-center gap-1.5 rounded-xl border-2 ${LINE_INK} bg-[#FEAF00] px-3 py-1.5 text-xs font-black text-[#00303A] transition hover:-translate-y-0.5 ${FOCUS}`;
const BTN_GHOST = `inline-flex items-center gap-1.5 rounded-xl border-2 ${LINE} bg-white px-3 py-2 text-xs font-extrabold text-secondary transition hover:bg-[#FEAF00] dark:bg-darkmode dark:text-white dark:hover:bg-darklight ${FOCUS}`;
const BTN_ICON = `rounded-lg border-2 border-transparent p-1.5 text-secondary transition hover:border-secondary hover:bg-[#FEAF00] disabled:opacity-30 dark:text-white dark:hover:border-[#3b4551] dark:hover:bg-darklight ${FOCUS}`;
const BTN_DEL = `rounded-lg border-2 border-transparent p-1.5 text-rose-600 transition hover:border-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:border-rose-400/60 dark:hover:bg-rose-500/10 ${FOCUS}`;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isValidAboutData(d: unknown): d is Record<AboutLocale, AboutContent> {
  if (!d || typeof d !== "object") return false;
  const obj = d as Record<string, unknown>;
  return !!obj.ar && !!obj.en;
}

function moveItem<T>(arr: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (target < 0 || target >= arr.length) return arr;
  const next = [...arr];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function Num({ i }: { i: number }) {
  const fill = PALETTE[i % PALETTE.length];
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 text-sm font-black tabular-nums ${LINE_INK}`}
      style={{ backgroundColor: fill, color: INK }}
    >
      {i + 1}
    </span>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className={LABEL}>{label}</label>
      {children}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminAboutPage() {
  const { t } = useI18n();
  const { locale } = useLocale();
  const isUiAr = locale === "ar";
  const tr = (ar: string, en: string) => (isUiAr ? ar : en);

  const [data, setData] = useState<Record<AboutLocale, AboutContent> | null>(null);
  const [snapshot, setSnapshot] = useState<string>("");
  const [lang, setLang] = useState<AboutLocale>("ar");
  const [tab, setTab] = useState<TabId>("hero");
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAbout = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/about", { cache: "no-store" });
      const json = await res.json();
      if (json.success && isValidAboutData(json.data)) {
        setData(json.data);
        setSnapshot(JSON.stringify(json.data));
      } else {
        toast.error(json.message || t("cms.common.saveError"));
      }
    } catch {
      toast.error(t("cms.common.saveError"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadAbout();
  }, [loadAbout]);

  const updateCurrent = (updater: (prev: AboutContent) => AboutContent) => {
    setData((prev) => {
      if (!prev) return prev;
      return { ...prev, [lang]: updater(prev[lang]) };
    });
  };

  // Section-level setters (keep the JSX short)
  const setHero = (patch: Partial<AboutContent["hero"]>) =>
    updateCurrent((p) => ({ ...p, hero: { ...p.hero, ...patch } }));
  const setCta = (patch: Partial<AboutContent["cta"]>) =>
    updateCurrent((p) => ({ ...p, cta: { ...p.cta, ...patch } }));
  const setStory = (patch: Partial<AboutContent["story"]>) =>
    updateCurrent((p) => ({ ...p, story: { ...p.story, ...patch } }));
  const setSegment = (i: number, patch: Partial<{ text: string; mark: boolean }>) =>
    updateCurrent((p) => {
      const segments = [...p.story.segments];
      segments[i] = { ...segments[i], ...patch };
      return { ...p, story: { ...p.story, segments } };
    });

  // List sections (stats / principles / journey)
  const setListTitle = (key: ListKey, title: string) =>
    updateCurrent((p) => ({ ...p, [key]: { ...p[key], title } }) as AboutContent);
  const patchItem = (key: ListKey, i: number, patch: Record<string, unknown>) =>
    updateCurrent((p) => {
      const items = [...(p[key].items as any[])];
      items[i] = { ...items[i], ...patch };
      return { ...p, [key]: { ...p[key], items } } as AboutContent;
    });
  const addItem = (key: ListKey, item: Record<string, unknown>) =>
    updateCurrent(
      (p) => ({ ...p, [key]: { ...p[key], items: [...(p[key].items as any[]), item] } }) as AboutContent,
    );
  const removeItem = (key: ListKey, i: number) =>
    updateCurrent(
      (p) =>
        ({
          ...p,
          [key]: { ...p[key], items: (p[key].items as any[]).filter((_, idx) => idx !== i) },
        }) as AboutContent,
    );

  const handleSave = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const res = await fetch("/api/about", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (json.success) {
        const saved = json.data && isValidAboutData(json.data) ? json.data : data;
        setData(saved);
        setSnapshot(JSON.stringify(saved));
        toast.success(t("cms.common.savedSuccess"));
      } else {
        toast.error(json.message || t("cms.common.saveError"));
      }
    } catch {
      toast.error(t("cms.common.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!snapshot) return;
    try {
      setData(JSON.parse(snapshot));
      toast.success(tr("تم التراجع عن التعديلات", "Changes discarded"));
    } catch {
      // ignore
    }
  };

  if (loading || !data) {
    return (
      <div className="animate-pulse space-y-5">
        <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-darklight" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[250px_1fr]">
          <div className="h-80 rounded-2xl bg-slate-200/70 dark:bg-darklight" />
          <div className="h-[28rem] rounded-2xl bg-slate-200/70 dark:bg-darklight" />
        </div>
      </div>
    );
  }

  const c = data[lang];
  const isDirty = snapshot !== "" && JSON.stringify(data) !== snapshot;

  const sections: { id: TabId; label: string; icon: typeof LayoutTemplate; count?: number }[] = [
    { id: "hero", label: t("cms.about.tabs.hero"), icon: LayoutTemplate },
    { id: "story", label: t("cms.about.tabs.story"), icon: BookOpen, count: c.story.segments.length },
    { id: "stats", label: t("cms.about.tabs.stats"), icon: BarChart3, count: c.stats.items.length },
    { id: "principles", label: t("cms.about.tabs.principles"), icon: Compass, count: c.principles.items.length },
    { id: "journey", label: t("cms.about.tabs.journey"), icon: Flag, count: c.journey.items.length },
    { id: "cta", label: t("cms.about.tabs.cta"), icon: Megaphone },
  ];
  const activeSection = sections.find((s) => s.id === tab)!;
  const ActiveIcon = activeSection.icon;

  return (
    <div className="space-y-6">
      {/* ─── Top bar ─────────────────────────────────────────────────────── */}
      <header
        className={`flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between ${CARD}`}
      >
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-black text-secondary dark:text-white">
              {t("cms.about.title")}
            </h1>
            {isDirty && (
              <span
                className={`rounded-full border-2 bg-[#FEAF00] px-3 text-xs font-black text-[#00303A] ${LINE_INK}`}
              >
                {tr("غير محفوظ", "Unsaved")}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm font-semibold text-secondary/70 dark:text-darkmuted">
            {t("cms.about.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Language switch */}
          <div
            role="group"
            aria-label={tr("لغة المحتوى", "Content language")}
            className={`inline-flex gap-1 rounded-xl border-2 bg-[#FFF4E3] p-1 dark:bg-darkmode ${LINE}`}
          >
            {(["ar", "en"] as AboutLocale[]).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={lang === code}
                onClick={() => setLang(code)}
                className={`rounded-lg px-3 py-1 text-xs font-black transition ${FOCUS} ${
                  lang === code
                    ? "bg-secondary text-white dark:bg-[#FEAF00] dark:text-secondary"
                    : "text-secondary hover:bg-[#FEAF00] dark:text-white dark:hover:bg-darklight"
                }`}
              >
                {code === "ar" ? "العربية" : "English"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            aria-pressed={showPreview}
            className={`${BTN_GHOST} ${showPreview ? "!bg-[#8FD1C9] !text-[#00303A]" : ""}`}
          >
            {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showPreview ? tr("إخفاء المعاينة", "Hide preview") : tr("معاينة", "Preview")}
          </button>

          <a href="/about" target="_blank" rel="noopener noreferrer" className={BTN_GHOST}>
            <ExternalLink className="h-4 w-4" />
            {t("cms.common.viewPage")}
          </a>

          {isDirty && (
            <button type="button" onClick={handleReset} className={BTN_GHOST}>
              <RotateCcw className="h-4 w-4" />
              {tr("تراجع", "Discard")}
            </button>
          )}

          <button type="button" onClick={handleSave} disabled={saving} className={BTN_PRIMARY}>
            <Save className="h-4 w-4" />
            {saving ? t("cms.common.saving") : t("cms.common.saveChanges")}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[250px_1fr]">
        {/* ─── Section rail ──────────────────────────────────────────────── */}
        <aside className={`h-fit p-3 ${CARD}`}>
          <p className="px-2 pb-2 pt-1 text-sm font-black text-secondary dark:text-white">
            {tr("أقسام الصفحة", "Page sections")}
          </p>
          <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
            {sections.map((sec, idx) => {
              const Icon = sec.icon;
              const active = tab === sec.id;
              const fill = PALETTE[idx % PALETTE.length];
              return (
                <button
                  key={sec.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setTab(sec.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border-2 px-2.5 py-2 text-start text-sm font-extrabold transition ${FOCUS} ${
                    active
                      ? `${LINE_INK} bg-[#FEAF00] text-[#00303A] shadow-sticker-sm dark:shadow-[3px_3px_0_0_#0d5f6e]`
                      : "border-transparent text-secondary hover:border-secondary hover:bg-[#FFF4E3] dark:text-white dark:hover:border-[#3b4551] dark:hover:bg-darkmode"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 ${LINE_INK}`}
                      style={{ backgroundColor: fill, color: INK }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="truncate">{sec.label}</span>
                  </span>
                  {sec.count !== undefined && (
                    <span
                      className={`rounded-full border-2 bg-white px-2 text-xs font-black tabular-nums text-secondary dark:bg-darkmode dark:text-white ${LINE}`}
                    >
                      {sec.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* ─── Workspace ─────────────────────────────────────────────────── */}
        <div className={`grid grid-cols-1 gap-6 ${showPreview ? "xl:grid-cols-12" : ""}`}>
          <div
            dir={lang === "ar" ? "rtl" : "ltr"}
            className={`p-5 sm:p-6 ${CARD} ${showPreview ? "xl:col-span-7" : ""}`}
          >
            <div
              className={`mb-6 flex items-center justify-between gap-3 border-b-2 border-dashed pb-4 ${DASH}`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 ${LINE_INK}`}
                  style={{ backgroundColor: "#FEAF00", color: INK }}
                >
                  <ActiveIcon className="h-5 w-5" />
                </span>
                <h2 className="!text-xl !font-black text-secondary dark:text-white">
                  {activeSection.label}
                </h2>
              </div>
              <span
                className={`rounded-full border-2 bg-white px-3 text-xs font-extrabold text-secondary dark:bg-darkmode dark:text-white ${LINE}`}
              >
                {lang === "ar" ? "المحتوى العربي" : "English content"}
              </span>
            </div>

            {/* HERO */}
            {tab === "hero" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field label={t("cms.about.hat")}>
                    <input value={c.hero.hat} onChange={(e) => setHero({ hat: e.target.value })} className={INPUT} />
                  </Field>
                  <Field label={t("cms.about.bubble")}>
                    <input value={c.hero.bubble} onChange={(e) => setHero({ bubble: e.target.value })} className={INPUT} />
                  </Field>
                </div>

                <Field label={t("cms.about.lines")}>
                  <textarea
                    rows={3}
                    value={c.hero.lines.join("\n")}
                    onChange={(e) => setHero({ lines: e.target.value.split("\n") })}
                    className={INPUT}
                  />
                </Field>

                <Field label={t("cms.about.subtitleField")}>
                  <textarea
                    rows={3}
                    value={c.hero.subtitle}
                    onChange={(e) => setHero({ subtitle: e.target.value })}
                    className={INPUT}
                  />
                </Field>

                <div
                  className={`grid grid-cols-1 gap-4 border-t-2 border-dashed pt-4 md:grid-cols-2 ${DASH}`}
                >
                  <Field label={t("cms.about.ctaLabel")}>
                    <input
                      value={c.hero.primaryCta.label}
                      onChange={(e) => setHero({ primaryCta: { ...c.hero.primaryCta, label: e.target.value } })}
                      className={INPUT}
                    />
                  </Field>
                  <Field label={t("cms.about.ctaHref")}>
                    <input
                      dir="ltr"
                      value={c.hero.primaryCta.href}
                      onChange={(e) => setHero({ primaryCta: { ...c.hero.primaryCta, href: e.target.value } })}
                      className={INPUT}
                    />
                  </Field>
                </div>
              </div>
            )}

            {/* STORY */}
            {tab === "story" && (
              <div className="space-y-6">
                <Field label={t("cms.about.storyTitle")}>
                  <input value={c.story.title} onChange={(e) => setStory({ title: e.target.value })} className={INPUT} />
                </Field>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-black text-secondary dark:text-white">
                      {t("cms.about.segments")} ({c.story.segments.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setStory({ segments: [...c.story.segments, { text: "", mark: false }] })
                      }
                      className={BTN_ADD}
                    >
                      <Plus className="h-4 w-4" /> {t("cms.about.addSegment")}
                    </button>
                  </div>

                  {c.story.segments.map((seg, i) => (
                    <div key={i} className={`${ROW} flex flex-wrap items-center gap-2.5 sm:flex-nowrap`}>
                      <Num i={i} />
                      <input
                        value={seg.text}
                        onChange={(e) => setSegment(i, { text: e.target.value })}
                        className={INPUT}
                      />
                      <label
                        className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border-2 px-2.5 py-2 text-xs font-extrabold transition ${
                          seg.mark
                            ? `${LINE_INK} bg-[#FEAF00] text-[#00303A]`
                            : `${LINE} bg-white text-secondary dark:bg-darklight dark:text-white`
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={!!seg.mark}
                          onChange={(e) => setSegment(i, { mark: e.target.checked })}
                          className="accent-secondary"
                        />
                        {t("cms.about.highlight")}
                      </label>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          aria-label={tr("نقل لأعلى", "Move up")}
                          disabled={i === 0}
                          onClick={() => setStory({ segments: moveItem(c.story.segments, i, -1) })}
                          className={BTN_ICON}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={tr("نقل لأسفل", "Move down")}
                          disabled={i === c.story.segments.length - 1}
                          onClick={() => setStory({ segments: moveItem(c.story.segments, i, 1) })}
                          className={BTN_ICON}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={tr("حذف", "Delete")}
                          onClick={() =>
                            setStory({ segments: c.story.segments.filter((_, idx) => idx !== i) })
                          }
                          className={BTN_DEL}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  className={`grid grid-cols-1 gap-4 border-t-2 border-dashed pt-5 md:grid-cols-2 ${DASH}`}
                >
                  {(
                    [
                      { key: "mission", label: t("cms.about.mission"), fill: "#FFB9A0" },
                      { key: "vision", label: t("cms.about.vision"), fill: "#8FD1C9" },
                    ] as const
                  ).map((box) => (
                    <div key={box.key} className={`${ROW} space-y-2.5`}>
                      <span
                        className={`inline-block rounded-lg border-2 px-3 text-xs font-black ${LINE_INK}`}
                        style={{ backgroundColor: box.fill, color: INK }}
                      >
                        {box.label}
                      </span>
                      <input
                        value={c.story[box.key].title}
                        onChange={(e) =>
                          setStory({ [box.key]: { ...c.story[box.key], title: e.target.value } })
                        }
                        className={INPUT}
                      />
                      <textarea
                        rows={3}
                        value={c.story[box.key].text}
                        onChange={(e) =>
                          setStory({ [box.key]: { ...c.story[box.key], text: e.target.value } })
                        }
                        className={INPUT}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STATS */}
            {tab === "stats" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    value={c.stats.title}
                    onChange={(e) => setListTitle("stats", e.target.value)}
                    className={`${INPUT} max-w-sm !font-black`}
                  />
                  <button
                    type="button"
                    onClick={() => addItem("stats", { value: 0, suffix: "+", label: "" })}
                    className={BTN_ADD}
                  >
                    <Plus className="h-4 w-4" /> {t("cms.about.addStat")}
                  </button>
                </div>

                <div className="space-y-3">
                  {c.stats.items.map((st, i) => (
                    <div
                      key={i}
                      className={`${ROW} grid grid-cols-1 items-center gap-2.5 sm:grid-cols-[36px_110px_80px_1fr_auto]`}
                    >
                      <Num i={i} />
                      <input
                        type="number"
                        value={st.value}
                        onChange={(e) => patchItem("stats", i, { value: Number(e.target.value) })}
                        className={`${INPUT} !font-black tabular-nums`}
                      />
                      <input
                        value={st.suffix}
                        onChange={(e) => patchItem("stats", i, { suffix: e.target.value })}
                        className={`${INPUT} text-center !font-black`}
                      />
                      <input
                        value={st.label}
                        onChange={(e) => patchItem("stats", i, { label: e.target.value })}
                        className={INPUT}
                      />
                      <button
                        type="button"
                        aria-label={tr("حذف", "Delete")}
                        onClick={() => removeItem("stats", i)}
                        className={BTN_DEL}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PRINCIPLES */}
            {tab === "principles" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    value={c.principles.title}
                    onChange={(e) => setListTitle("principles", e.target.value)}
                    className={`${INPUT} max-w-sm !font-black`}
                  />
                  <button
                    type="button"
                    onClick={() => addItem("principles", { title: "", text: "" })}
                    className={BTN_ADD}
                  >
                    <Plus className="h-4 w-4" /> {t("cms.about.addPrinciple")}
                  </button>
                </div>

                <div className="space-y-3">
                  {c.principles.items.map((item, i) => (
                    <div
                      key={i}
                      className={`${ROW} grid grid-cols-1 items-start gap-2.5 md:grid-cols-[36px_1fr_1.6fr_auto]`}
                    >
                      <Num i={i} />
                      <input
                        value={item.title}
                        onChange={(e) => patchItem("principles", i, { title: e.target.value })}
                        className={`${INPUT} !font-black`}
                      />
                      <textarea
                        rows={2}
                        value={item.text}
                        onChange={(e) => patchItem("principles", i, { text: e.target.value })}
                        className={INPUT}
                      />
                      <button
                        type="button"
                        aria-label={tr("حذف", "Delete")}
                        onClick={() => removeItem("principles", i)}
                        className={BTN_DEL}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* JOURNEY */}
            {tab === "journey" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    value={c.journey.title}
                    onChange={(e) => setListTitle("journey", e.target.value)}
                    className={`${INPUT} max-w-sm !font-black`}
                  />
                  <button
                    type="button"
                    onClick={() => addItem("journey", { year: "", title: "", text: "" })}
                    className={BTN_ADD}
                  >
                    <Plus className="h-4 w-4" /> {t("cms.about.addMilestone")}
                  </button>
                </div>

                <div className="space-y-3">
                  {c.journey.items.map((item, i) => (
                    <div
                      key={i}
                      className={`${ROW} grid grid-cols-1 items-start gap-2.5 md:grid-cols-[100px_1fr_1.6fr_auto]`}
                    >
                      <input
                        value={item.year}
                        onChange={(e) => patchItem("journey", i, { year: e.target.value })}
                        className={`${INPUT} text-center !font-black dark:!border-[#05080d] dark:focus:!bg-transparent`}
                        style={{ backgroundColor: PALETTE[i % PALETTE.length], color: INK }}
                      />
                      <input
                        value={item.title}
                        onChange={(e) => patchItem("journey", i, { title: e.target.value })}
                        className={`${INPUT} !font-black`}
                      />
                      <textarea
                        rows={2}
                        value={item.text}
                        onChange={(e) => patchItem("journey", i, { text: e.target.value })}
                        className={INPUT}
                      />
                      <button
                        type="button"
                        aria-label={tr("حذف", "Delete")}
                        onClick={() => removeItem("journey", i)}
                        className={BTN_DEL}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CTA */}
            {tab === "cta" && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label={t("cms.about.hat")}>
                  <input value={c.cta.hat} onChange={(e) => setCta({ hat: e.target.value })} className={INPUT} />
                </Field>
                <Field label={t("cms.about.ctaLabel")}>
                  <input value={c.cta.title} onChange={(e) => setCta({ title: e.target.value })} className={INPUT} />
                </Field>
                <Field label={t("cms.about.subtitleField")} className="md:col-span-2">
                  <textarea
                    rows={3}
                    value={c.cta.text}
                    onChange={(e) => setCta({ text: e.target.value })}
                    className={INPUT}
                  />
                </Field>
                <Field label={t("cms.about.ctaHref")} className="md:col-span-2">
                  <input dir="ltr" value={c.cta.href} onChange={(e) => setCta({ href: e.target.value })} className={INPUT} />
                </Field>
              </div>
            )}
          </div>

          {/* ─── Preview ─────────────────────────────────────────────────── */}
          {showPreview && (
            <aside className="xl:col-span-5">
              <div
                dir={lang === "ar" ? "rtl" : "ltr"}
                className={`sticky top-20 overflow-hidden ${CARD}`}
              >
                <div
                  className={`flex items-center justify-between border-b-2 bg-[#8FD1C9] px-5 py-3 text-[#00303A] ${LINE_INK}`}
                >
                  <span className="text-sm font-black">{tr("معاينة القسم", "Section preview")}</span>
                  <span className="text-xs font-extrabold" dir="ltr">
                    /about
                  </span>
                </div>

                <div className="p-5 text-secondary dark:text-white">
                  {tab === "hero" && (
                    <div className="space-y-3">
                      {c.hero.hat && (
                        <span
                          className={`inline-block rounded-lg border-2 bg-[#FEAF00] px-2.5 py-0.5 text-xs font-black text-[#00303A] ${LINE_INK}`}
                        >
                          {c.hero.hat}
                        </span>
                      )}
                      <h3 className="text-2xl font-black leading-tight">
                        {c.hero.lines.map((l, i) => (
                          <span key={i} className="block">
                            {l}
                          </span>
                        ))}
                      </h3>
                      <p className="text-sm leading-relaxed text-secondary/80 dark:text-darkmuted">
                        {c.hero.subtitle}
                      </p>
                      {c.hero.primaryCta.label && (
                        <span
                          className={`inline-block rounded-xl border-2 bg-primary px-4 py-2 text-sm font-black text-[#00303A] shadow-sticker-sm dark:shadow-[3px_3px_0_0_#0d5f6e] ${LINE_INK}`}
                        >
                          {c.hero.primaryCta.label}
                        </span>
                      )}
                    </div>
                  )}

                  {tab === "story" && (
                    <div className="space-y-3">
                      <h3 className="text-xl font-black">{c.story.title}</h3>
                      <p className="text-sm leading-loose">
                        {c.story.segments.map((seg, i) =>
                          seg.mark ? (
                            <mark key={i} className="rounded bg-[#FEAF00] px-1 font-black text-[#00303A]">
                              {seg.text}
                            </mark>
                          ) : (
                            <span key={i}>{seg.text}</span>
                          ),
                        )}
                      </p>
                    </div>
                  )}

                  {tab === "stats" && (
                    <div className="grid grid-cols-2 gap-3">
                      {c.stats.items.map((st, i) => (
                        <div
                          key={i}
                          className={`rounded-xl border-2 p-3 text-center ${LINE_INK}`}
                          style={{ backgroundColor: PALETTE[i % PALETTE.length], color: INK }}
                        >
                          <p className="text-2xl font-black tabular-nums">
                            {st.value}
                            {st.suffix}
                          </p>
                          <p className="text-xs font-extrabold">{st.label}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {tab === "principles" && (
                    <ul className="space-y-2.5">
                      {c.principles.items.map((item, i) => (
                        <li key={i} className={`flex gap-3 rounded-xl border-2 p-3 ${LINE}`}>
                          <Num i={i} />
                          <div>
                            <p className="text-sm font-black">{item.title}</p>
                            <p className="mt-0.5 text-xs text-secondary/80 dark:text-darkmuted">{item.text}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  {tab === "journey" && (
                    <ul className="space-y-3 border-s-2 border-dashed border-secondary ps-4 dark:border-[#3b4551]">
                      {c.journey.items.map((item, i) => (
                        <li key={i}>
                          <span
                            className={`inline-block rounded-md border-2 px-2 text-xs font-black ${LINE_INK}`}
                            style={{ backgroundColor: PALETTE[i % PALETTE.length], color: INK }}
                          >
                            {item.year}
                          </span>
                          <p className="mt-1 text-sm font-black">{item.title}</p>
                          <p className="text-xs text-secondary/80 dark:text-darkmuted">{item.text}</p>
                        </li>
                      ))}
                    </ul>
                  )}

                  {tab === "cta" && (
                    <div
                      className={`rounded-xl border-2 bg-[#FEAF00] p-4 text-[#00303A] ${LINE_INK}`}
                    >
                      <p className="text-xs font-extrabold">{c.cta.hat}</p>
                      <h3 className="mt-1 text-xl font-black">{c.cta.title}</h3>
                      <p className="mt-1 text-sm font-semibold">{c.cta.text}</p>
                    </div>
                  )}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}