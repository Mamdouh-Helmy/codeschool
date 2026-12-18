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

export default function AdminAboutPage() {
  const { t } = useI18n();
  const { locale } = useLocale();
  const isUiAr = locale === "ar";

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
      toast.success(isUiAr ? "تم التراجع عن التعديلات" : "Changes discarded");
    } catch {
      // ignore
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-20 rounded-xl bg-slate-200/70 dark:bg-darklight" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]">
          <div className="h-72 rounded-xl bg-slate-200/70 dark:bg-darklight" />
          <div className="h-96 rounded-xl bg-slate-200/70 dark:bg-darklight" />
        </div>
      </div>
    );
  }

  const c = data[lang];
  const isDirty = snapshot !== "" && JSON.stringify(data) !== snapshot;

  const sections: {
    id: TabId;
    label: string;
    icon: typeof LayoutTemplate;
    count?: number;
  }[] = [
    { id: "hero", label: t("cms.about.tabs.hero"), icon: LayoutTemplate },
    {
      id: "story",
      label: t("cms.about.tabs.story"),
      icon: BookOpen,
      count: c.story.segments.length,
    },
    {
      id: "stats",
      label: t("cms.about.tabs.stats"),
      icon: BarChart3,
      count: c.stats.items.length,
    },
    {
      id: "principles",
      label: t("cms.about.tabs.principles"),
      icon: Compass,
      count: c.principles.items.length,
    },
    {
      id: "journey",
      label: t("cms.about.tabs.journey"),
      icon: Flag,
      count: c.journey.items.length,
    },
    { id: "cta", label: t("cms.about.tabs.cta"), icon: Megaphone },
  ];

  const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-MidnightNavyText outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 dark:border-dark_border dark:bg-darkmode dark:text-white";
  const fieldLabelCls =
    "mb-1.5 block text-xs font-semibold text-slate-600 dark:text-darkmuted";
  const rowCardCls =
    "rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-dark_border dark:bg-darkmode/70";
  const iconBtnCls =
    "rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-MidnightNavyText disabled:opacity-30 dark:hover:bg-dark_input dark:hover:text-white";

  return (
    <div className="space-y-5">
      {/* ─── Clean Top Bar ──────────────────────────────────────────────────── */}
      <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm dark:border-dark_border dark:bg-darklight lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-MidnightNavyText dark:text-white">
              {t("cms.about.title")}
            </h1>
            {isDirty && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20">
                {isUiAr ? "غير محفوظ" : "Unsaved"}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-darkmuted">
            {t("cms.about.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Document Language Segmented Switch */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-dark_border dark:bg-darkmode">
            {(["ar", "en"] as AboutLocale[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  lang === code
                    ? "bg-white text-MidnightNavyText shadow-sm dark:bg-darklight dark:text-white"
                    : "text-slate-500 hover:text-MidnightNavyText dark:text-darkmuted dark:hover:text-white"
                }`}
              >
                {code === "ar" ? "العربية" : "English"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              showPreview
                ? "border-primary/40 bg-primary/5 text-primary"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-dark_border dark:bg-darkmode dark:text-darkmuted"
            }`}
          >
            {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {isUiAr ? (showPreview ? "إخفاء المعاينة" : "معاينة") : showPreview ? "Hide Preview" : "Preview"}
          </button>

          <a
            href="/about"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-MidnightNavyText dark:border-dark_border dark:bg-darkmode dark:text-darkmuted dark:hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t("cms.common.viewPage")}
          </a>

          {isDirty && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600 dark:border-dark_border dark:bg-darkmode dark:text-darkmuted"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isUiAr ? "تراجع" : "Discard"}
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary/90 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? t("cms.common.saving") : t("cms.common.saveChanges")}
          </button>
        </div>
      </header>

      {/* ─── Clean Sidebar Navigation + Editor Canvas ────────────────────────── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[230px_1fr]">
        {/* Section Rail */}
        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-2 shadow-sm dark:border-dark_border dark:bg-darklight">
          <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-darksubtle">
            {isUiAr ? "أقسام الصفحة" : "Page Sections"}
          </p>
          <nav className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
            {sections.map((sec) => {
              const Icon = sec.icon;
              const active = tab === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setTab(sec.id)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-start text-xs font-semibold transition ${
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-slate-600 hover:bg-slate-50 hover:text-MidnightNavyText dark:text-darkmuted dark:hover:bg-darkmode dark:hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{sec.label}</span>
                  </span>
                  {sec.count !== undefined && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        active
                          ? "bg-primary/15 text-primary"
                          : "bg-slate-100 text-slate-500 dark:bg-darkmode dark:text-darksubtle"
                      }`}
                    >
                      {sec.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace (Form + Optional Preview) */}
        <div
          className={`grid grid-cols-1 gap-5 ${
            showPreview ? "xl:grid-cols-12" : ""
          }`}
        >
          {/* Form Card */}
          <div
            dir={lang === "ar" ? "rtl" : "ltr"}
            className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight sm:p-6 ${
              showPreview ? "xl:col-span-7" : ""
            }`}
          >
            {/* Section Title Header */}
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-dark_border">
              <h2 className="text-base font-bold text-MidnightNavyText dark:text-white">
                {sections.find((s) => s.id === tab)?.label}
              </h2>
              <span className="text-xs font-medium text-slate-400">
                {lang === "ar" ? "المحتوى العربي" : "English Content"}
              </span>
            </div>

            {tab === "hero" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className={fieldLabelCls}>{t("cms.about.hat")}</label>
                    <input
                      value={c.hero.hat}
                      onChange={(e) =>
                        updateCurrent((p) => ({
                          ...p,
                          hero: { ...p.hero, hat: e.target.value },
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={fieldLabelCls}>{t("cms.about.bubble")}</label>
                    <input
                      value={c.hero.bubble}
                      onChange={(e) =>
                        updateCurrent((p) => ({
                          ...p,
                          hero: { ...p.hero, bubble: e.target.value },
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label className={fieldLabelCls}>{t("cms.about.lines")}</label>
                  <textarea
                    rows={3}
                    value={c.hero.lines.join("\n")}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        hero: { ...p.hero, lines: e.target.value.split("\n") },
                      }))
                    }
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={fieldLabelCls}>{t("cms.about.subtitleField")}</label>
                  <textarea
                    rows={3}
                    value={c.hero.subtitle}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        hero: { ...p.hero, subtitle: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 dark:border-dark_border md:grid-cols-2">
                  <div>
                    <label className={fieldLabelCls}>{t("cms.about.ctaLabel")}</label>
                    <input
                      value={c.hero.primaryCta.label}
                      onChange={(e) =>
                        updateCurrent((p) => ({
                          ...p,
                          hero: {
                            ...p.hero,
                            primaryCta: { ...p.hero.primaryCta, label: e.target.value },
                          },
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={fieldLabelCls}>{t("cms.about.ctaHref")}</label>
                    <input
                      value={c.hero.primaryCta.href}
                      onChange={(e) =>
                        updateCurrent((p) => ({
                          ...p,
                          hero: {
                            ...p.hero,
                            primaryCta: { ...p.hero.primaryCta, href: e.target.value },
                          },
                        }))
                      }
                      dir="ltr"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === "story" && (
              <div className="space-y-5">
                <div>
                  <label className={fieldLabelCls}>{t("cms.about.storyTitle")}</label>
                  <input
                    value={c.story.title}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        story: { ...p.story, title: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className={fieldLabelCls + " mb-0"}>
                      {t("cms.about.segments")} ({c.story.segments.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateCurrent((p) => ({
                          ...p,
                          story: {
                            ...p.story,
                            segments: [...p.story.segments, { text: "", mark: false }],
                          },
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary/90"
                    >
                      <Plus className="h-3.5 w-3.5" /> {t("cms.about.addSegment")}
                    </button>
                  </div>

                  {c.story.segments.map((seg, i) => (
                    <div
                      key={i}
                      className={`${rowCardCls} flex flex-wrap items-center gap-2 sm:flex-nowrap`}
                    >
                      <span className="w-5 text-center text-xs font-bold text-slate-400 tabular-nums">
                        {i + 1}
                      </span>
                      <input
                        value={seg.text}
                        onChange={(e) =>
                          updateCurrent((p) => {
                            const segs = [...p.story.segments];
                            segs[i] = { ...segs[i], text: e.target.value };
                            return { ...p, story: { ...p.story, segments: segs } };
                          })
                        }
                        className={inputCls}
                      />
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-MidnightNavyText dark:border-dark_border dark:bg-darklight dark:text-white">
                        <input
                          type="checkbox"
                          checked={!!seg.mark}
                          onChange={(e) =>
                            updateCurrent((p) => {
                              const segs = [...p.story.segments];
                              segs[i] = { ...segs[i], mark: e.target.checked };
                              return { ...p, story: { ...p.story, segments: segs } };
                            })
                          }
                          className="accent-primary"
                        />
                        {t("cms.about.highlight")}
                      </label>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={i === 0}
                          onClick={() =>
                            updateCurrent((p) => ({
                              ...p,
                              story: {
                                ...p.story,
                                segments: moveItem(p.story.segments, i, -1),
                              },
                            }))
                          }
                          className={iconBtnCls}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={i === c.story.segments.length - 1}
                          onClick={() =>
                            updateCurrent((p) => ({
                              ...p,
                              story: {
                                ...p.story,
                                segments: moveItem(p.story.segments, i, 1),
                              },
                            }))
                          }
                          className={iconBtnCls}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrent((p) => ({
                              ...p,
                              story: {
                                ...p.story,
                                segments: p.story.segments.filter((_, idx) => idx !== i),
                              },
                            }))
                          }
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 dark:border-dark_border md:grid-cols-2">
                  <div className={rowCardCls + " space-y-2.5"}>
                    <span className="text-xs font-bold text-primary">
                      {t("cms.about.mission")}
                    </span>
                    <input
                      value={c.story.mission.title}
                      onChange={(e) =>
                        updateCurrent((p) => ({
                          ...p,
                          story: {
                            ...p.story,
                            mission: { ...p.story.mission, title: e.target.value },
                          },
                        }))
                      }
                      className={inputCls}
                    />
                    <textarea
                      rows={3}
                      value={c.story.mission.text}
                      onChange={(e) =>
                        updateCurrent((p) => ({
                          ...p,
                          story: {
                            ...p.story,
                            mission: { ...p.story.mission, text: e.target.value },
                          },
                        }))
                      }
                      className={inputCls}
                    />
                  </div>

                  <div className={rowCardCls + " space-y-2.5"}>
                    <span className="text-xs font-bold text-secondary dark:text-teal-300">
                      {t("cms.about.vision")}
                    </span>
                    <input
                      value={c.story.vision.title}
                      onChange={(e) =>
                        updateCurrent((p) => ({
                          ...p,
                          story: {
                            ...p.story,
                            vision: { ...p.story.vision, title: e.target.value },
                          },
                        }))
                      }
                      className={inputCls}
                    />
                    <textarea
                      rows={3}
                      value={c.story.vision.text}
                      onChange={(e) =>
                        updateCurrent((p) => ({
                          ...p,
                          story: {
                            ...p.story,
                            vision: { ...p.story.vision, text: e.target.value },
                          },
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === "stats" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    value={c.stats.title}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        stats: { ...p.stats, title: e.target.value },
                      }))
                    }
                    className={`${inputCls} max-w-sm font-semibold`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrent((p) => ({
                        ...p,
                        stats: {
                          ...p.stats,
                          items: [...p.stats.items, { value: 0, suffix: "+", label: "" }],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary/90"
                  >
                    <Plus className="h-3.5 w-3.5" /> {t("cms.about.addStat")}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {c.stats.items.map((st, i) => (
                    <div
                      key={i}
                      className={`${rowCardCls} grid grid-cols-1 items-center gap-2.5 sm:grid-cols-[24px_100px_76px_1fr_auto]`}
                    >
                      <span className="hidden text-center text-xs font-bold text-slate-400 sm:block">
                        {i + 1}
                      </span>
                      <input
                        type="number"
                        value={st.value}
                        onChange={(e) =>
                          updateCurrent((p) => {
                            const items = [...p.stats.items];
                            items[i] = { ...items[i], value: Number(e.target.value) };
                            return { ...p, stats: { ...p.stats, items } };
                          })
                        }
                        className={`${inputCls} font-bold text-primary tabular-nums`}
                      />
                      <input
                        value={st.suffix}
                        onChange={(e) =>
                          updateCurrent((p) => {
                            const items = [...p.stats.items];
                            items[i] = { ...items[i], suffix: e.target.value };
                            return { ...p, stats: { ...p.stats, items } };
                          })
                        }
                        className={`${inputCls} text-center font-semibold`}
                      />
                      <input
                        value={st.label}
                        onChange={(e) =>
                          updateCurrent((p) => {
                            const items = [...p.stats.items];
                            items[i] = { ...items[i], label: e.target.value };
                            return { ...p, stats: { ...p.stats, items } };
                          })
                        }
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrent((p) => ({
                            ...p,
                            stats: {
                              ...p.stats,
                              items: p.stats.items.filter((_, idx) => idx !== i),
                            },
                          }))
                        }
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "principles" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    value={c.principles.title}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        principles: { ...p.principles, title: e.target.value },
                      }))
                    }
                    className={`${inputCls} max-w-sm font-semibold`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrent((p) => ({
                        ...p,
                        principles: {
                          ...p.principles,
                          items: [...p.principles.items, { title: "", text: "" }],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary/90"
                  >
                    <Plus className="h-3.5 w-3.5" /> {t("cms.about.addPrinciple")}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {c.principles.items.map((item, i) => (
                    <div
                      key={i}
                      className={`${rowCardCls} grid grid-cols-1 items-start gap-2.5 md:grid-cols-[24px_1fr_1.6fr_auto]`}
                    >
                      <span className="hidden pt-2 text-center text-xs font-bold text-slate-400 md:block">
                        {i + 1}
                      </span>
                      <input
                        value={item.title}
                        onChange={(e) =>
                          updateCurrent((p) => {
                            const items = [...p.principles.items];
                            items[i] = { ...items[i], title: e.target.value };
                            return { ...p, principles: { ...p.principles, items } };
                          })
                        }
                        className={`${inputCls} font-semibold`}
                      />
                      <textarea
                        rows={2}
                        value={item.text}
                        onChange={(e) =>
                          updateCurrent((p) => {
                            const items = [...p.principles.items];
                            items[i] = { ...items[i], text: e.target.value };
                            return { ...p, principles: { ...p.principles, items } };
                          })
                        }
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrent((p) => ({
                            ...p,
                            principles: {
                              ...p.principles,
                              items: p.principles.items.filter((_, idx) => idx !== i),
                            },
                          }))
                        }
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "journey" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    value={c.journey.title}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        journey: { ...p.journey, title: e.target.value },
                      }))
                    }
                    className={`${inputCls} max-w-sm font-semibold`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrent((p) => ({
                        ...p,
                        journey: {
                          ...p.journey,
                          items: [...p.journey.items, { year: "", title: "", text: "" }],
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary/90"
                  >
                    <Plus className="h-3.5 w-3.5" /> {t("cms.about.addMilestone")}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {c.journey.items.map((item, i) => (
                    <div
                      key={i}
                      className={`${rowCardCls} grid grid-cols-1 items-start gap-2.5 md:grid-cols-[95px_1fr_1.6fr_auto]`}
                    >
                      <input
                        value={item.year}
                        onChange={(e) =>
                          updateCurrent((p) => {
                            const items = [...p.journey.items];
                            items[i] = { ...items[i], year: e.target.value };
                            return { ...p, journey: { ...p.journey, items } };
                          })
                        }
                        className={`${inputCls} text-center font-bold text-primary`}
                      />
                      <input
                        value={item.title}
                        onChange={(e) =>
                          updateCurrent((p) => {
                            const items = [...p.journey.items];
                            items[i] = { ...items[i], title: e.target.value };
                            return { ...p, journey: { ...p.journey, items } };
                          })
                        }
                        className={`${inputCls} font-semibold`}
                      />
                      <textarea
                        rows={2}
                        value={item.text}
                        onChange={(e) =>
                          updateCurrent((p) => {
                            const items = [...p.journey.items];
                            items[i] = { ...items[i], text: e.target.value };
                            return { ...p, journey: { ...p.journey, items } };
                          })
                        }
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrent((p) => ({
                            ...p,
                            journey: {
                              ...p.journey,
                              items: p.journey.items.filter((_, idx) => idx !== i),
                            },
                          }))
                        }
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "cta" && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={fieldLabelCls}>{t("cms.about.hat")}</label>
                  <input
                    value={c.cta.hat}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        cta: { ...p.cta, hat: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={fieldLabelCls}>{t("cms.about.ctaLabel")}</label>
                  <input
                    value={c.cta.title}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        cta: { ...p.cta, title: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={fieldLabelCls}>{t("cms.about.subtitleField")}</label>
                  <textarea
                    rows={3}
                    value={c.cta.text}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        cta: { ...p.cta, text: e.target.value },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={fieldLabelCls}>{t("cms.about.ctaHref")}</label>
                  <input
                    value={c.cta.href}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        cta: { ...p.cta, href: e.target.value },
                      }))
                    }
                    dir="ltr"
                    className={inputCls}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Optional Clean Preview Drawer */}
          {showPreview && (
            <aside className="xl:col-span-5">
              <div
                dir={lang === "ar" ? "rtl" : "ltr"}
                className="sticky top-20 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight"
              >
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-dark_border">
                  <span className="text-xs font-bold text-slate-500 dark:text-darkmuted">
                    {isUiAr ? "معاينة القسم" : "Section Preview"}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">/about</span>
                </div>

                {tab === "hero" && (
                  <div className="space-y-3">
                    {c.hero.hat && (
                      <span className="inline-block rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-MidnightNavyText dark:bg-darkmode dark:text-darkmuted">
                        {c.hero.hat}
                      </span>
                    )}
                    <h3 className="text-lg font-extrabold text-MidnightNavyText dark:text-white">
                      {c.hero.lines.join(" ")}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-darkmuted">
                      {c.hero.subtitle}
                    </p>
                    {c.hero.primaryCta.label && (
                      <span className="inline-block rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-white">
                        {c.hero.primaryCta.label}
                      </span>
                    )}
                  </div>
                )}

                {tab === "story" && (
                  <div className="space-y-3">
                    <h3 className="text-base font-bold text-MidnightNavyText dark:text-white">
                      {c.story.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-darkmuted">
                      {c.story.segments.map((seg, i) => (
                        <span
                          key={i}
                          className={
                            seg.mark ? "mx-1 font-bold text-primary underline" : "mx-0.5"
                          }
                        >
                          {seg.text}
                        </span>
                      ))}
                    </p>
                  </div>
                )}

                {tab === "stats" && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {c.stats.items.map((st, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-center dark:border-dark_border dark:bg-darkmode"
                      >
                        <p className="text-lg font-bold text-primary tabular-nums">
                          {st.value}
                          {st.suffix}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-darkmuted">
                          {st.label}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {tab === "principles" && (
                  <ul className="space-y-2">
                    {c.principles.items.map((item, i) => (
                      <li
                        key={i}
                        className="rounded-lg border border-slate-100 p-3 dark:border-dark_border"
                      >
                        <p className="text-xs font-bold text-MidnightNavyText dark:text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-darkmuted">
                          {item.text}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}

                {tab === "journey" && (
                  <ul className="space-y-2 border-s-2 border-primary/30 ps-3">
                    {c.journey.items.map((item, i) => (
                      <li key={i}>
                        <span className="text-[11px] font-bold text-primary">{item.year}</span>
                        <p className="text-xs font-bold text-MidnightNavyText dark:text-white">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-darkmuted">
                          {item.text}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}

                {tab === "cta" && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-dark_border dark:bg-darkmode">
                    <p className="text-xs font-semibold text-primary">{c.cta.hat}</p>
                    <h3 className="mt-1 text-base font-bold text-MidnightNavyText dark:text-white">
                      {c.cta.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-darkmuted">{c.cta.text}</p>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
