"use client";

import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Save,
  Plus,
  Trash2,
  Globe,
  Sparkles,
  BookOpen,
  BarChart3,
  Compass,
  Flag,
  Megaphone,
  ExternalLink,
  Eye,
  RotateCcw,
  ArrowUpRight,
  CheckCircle2,
  Target,
  Rocket,
  Layers,
} from "lucide-react";
import type { AboutContent, AboutLocale } from "@/components/About/aboutContent";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";

type TabId = "hero" | "story" | "stats" | "principles" | "journey" | "cta";

export default function AdminAboutPage() {
  const { t } = useI18n();
  const { locale } = useLocale();
  const isUiAr = locale === "ar";
  const [data, setData] = useState<Record<AboutLocale, AboutContent> | null>(null);
  const [snapshot, setSnapshot] = useState<string>("");
  const [lang, setLang] = useState<AboutLocale>("ar");
  const [tab, setTab] = useState<TabId>("hero");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAbout = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/about", { cache: "no-store" });
      const json = await res.json();
      if (json.success && resDataOk(json.data)) {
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
        if (json.data) {
          setData(json.data);
          setSnapshot(JSON.stringify(json.data));
        } else {
          setSnapshot(JSON.stringify(data));
        }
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
      toast.success(isUiAr ? "تم التراجع عن التعديلات غير المحفوظة" : "Unsaved changes reverted");
    } catch {
      // ignore
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-36 rounded-3xl bg-slate-200/80 dark:bg-darklight" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 rounded-2xl bg-slate-200/80 dark:bg-darklight" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-[460px] rounded-3xl bg-slate-200/80 dark:bg-darklight lg:col-span-7" />
          <div className="h-[460px] rounded-3xl bg-slate-200/80 dark:bg-darklight lg:col-span-5" />
        </div>
      </div>
    );
  }

  const c = data[lang];
  const isDirty = snapshot !== "" && JSON.stringify(data) !== snapshot;

  const TABS: {
    id: TabId;
    label: string;
    icon: typeof Sparkles;
    count?: number;
    accent: string;
  }[] = [
    { id: "hero", label: t("cms.about.tabs.hero"), icon: Sparkles, accent: "#ff6700" },
    {
      id: "story",
      label: t("cms.about.tabs.story"),
      icon: BookOpen,
      count: c.story.segments.length,
      accent: "#007a8a",
    },
    {
      id: "stats",
      label: t("cms.about.tabs.stats"),
      icon: BarChart3,
      count: c.stats.items.length,
      accent: "#feaf00",
    },
    {
      id: "principles",
      label: t("cms.about.tabs.principles"),
      icon: Compass,
      count: c.principles.items.length,
      accent: "#10b981",
    },
    {
      id: "journey",
      label: t("cms.about.tabs.journey"),
      icon: Flag,
      count: c.journey.items.length,
      accent: "#ff6437",
    },
    { id: "cta", label: t("cms.about.tabs.cta"), icon: Megaphone, accent: "#ff6700" },
  ];

  const inputCls =
    "w-full rounded-2xl border border-slate-200/90 bg-slate-50/70 px-4 py-2.5 text-sm text-MidnightNavyText outline-none transition placeholder:text-slate-400 focus:border-[#ff6700] focus:bg-white focus:ring-2 focus:ring-[#ff6700]/20 dark:border-dark_border dark:bg-darkmode dark:text-white dark:focus:bg-dark_input";

  const cardLabelCls = "mb-1.5 block text-xs font-extrabold text-[#004d59] dark:text-slate-200";

  return (
    <div className="space-y-6">
      {/* ═══ Hero Studio Command Header ═══ */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-br from-[#004d59] via-[#003b46] to-[#002a33] p-6 text-white shadow-xl dark:border-dark_border sm:p-7">
        <div className="pointer-events-none absolute -end-20 -top-20 h-64 w-64 rounded-full bg-[#ff6700]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 start-10 h-56 w-56 rounded-full bg-[#feaf00]/15 blur-3xl" />

        <div className="relative flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-[#feaf00] backdrop-blur-sm">
                <Layers className="h-3.5 w-3.5" />
                About Studio CMS
              </span>
              {isDirty ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff6700]/25 px-3 py-1 text-[11px] font-bold text-amber-200 ring-1 ring-[#ff6700]/50">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#feaf00]" />
                  {isUiAr ? "تعديلات غير محفوظة" : "Unsaved changes"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isUiAr ? "متزامن مع الموقع" : "Synced live"}
                </span>
              )}
            </div>

            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              {t("cms.about.title")}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-white/75 sm:text-sm">
              {t("cms.about.subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Editing Locale Switcher */}
            <div className="flex items-center gap-1 rounded-2xl border border-white/15 bg-white/10 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setLang("ar")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  lang === "ar"
                    ? "bg-gradient-to-l from-[#ff6700] to-[#ff6437] text-white shadow-md shadow-[#ff6700]/30"
                    : "text-white/75 hover:text-white"
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                العربية
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  lang === "en"
                    ? "bg-gradient-to-l from-[#ff6700] to-[#ff6437] text-white shadow-md shadow-[#ff6700]/30"
                    : "text-white/75 hover:text-white"
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                English
              </button>
            </div>

            <a
              href="/about"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <ExternalLink className="h-4 w-4 text-[#feaf00]" />
              {t("cms.common.viewPage")}
            </a>

            {isDirty && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white/85 backdrop-blur-md transition hover:bg-rose-500/70 hover:text-white"
                title={isUiAr ? "تراجع" : "Revert"}
              >
                <RotateCcw className="h-4 w-4" />
                {isUiAr ? "تراجع" : "Revert"}
              </button>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-[#ff6700] to-[#ff6437] px-6 py-2.5 text-xs font-black text-white shadow-lg shadow-[#ff6700]/30 transition hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-60 sm:text-sm"
            >
              <Save className="h-4 w-4" />
              {saving ? t("cms.common.saving") : t("cms.common.saveChanges")}
            </button>
          </div>
        </div>

        {/* Summary KPI Chips */}
        <div className="relative mt-5 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-5 sm:grid-cols-4">
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <span className="text-xs font-semibold text-white/75">{t("cms.about.segments")}</span>
            <strong className="text-lg font-black tabular-nums text-[#feaf00]">
              {c.story.segments.length}
            </strong>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <span className="text-xs font-semibold text-white/75">{t("cms.about.tabs.stats")}</span>
            <strong className="text-lg font-black tabular-nums text-emerald-300">
              {c.stats.items.length}
            </strong>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <span className="text-xs font-semibold text-white/75">{t("cms.about.tabs.principles")}</span>
            <strong className="text-lg font-black tabular-nums text-white">
              {c.principles.items.length}
            </strong>
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <span className="text-xs font-semibold text-white/75">{t("cms.about.tabs.journey")}</span>
            <strong className="text-lg font-black tabular-nums text-[#ff6437]">
              {c.journey.items.length}
            </strong>
          </div>
        </div>
      </section>

      {/* ═══ Section Selector Cards ═══ */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {TABS.map((item) => {
          const IconComp = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`group relative flex items-center justify-between gap-2 overflow-hidden rounded-2xl border p-3.5 text-start transition-all duration-200 ${
                active
                  ? "border-[#ff6700] bg-gradient-to-br from-[#ff6700] to-[#ff6437] text-white shadow-lg shadow-[#ff6700]/25"
                  : "border-slate-200/80 bg-white text-MidnightNavyText hover:-translate-y-0.5 hover:border-[#ff6700]/40 hover:shadow-md dark:border-dark_border dark:bg-darklight dark:text-white"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-[#004d59] group-hover:bg-[#ff6700]/10 group-hover:text-[#ff6700] dark:bg-darkmode dark:text-teal-300"
                  }`}
                >
                  <IconComp className="h-4 w-4" />
                </span>
                <span className="truncate text-xs font-extrabold">{item.label}</span>
              </div>
              {item.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600 dark:bg-darkmode dark:text-darkmuted"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ═══ Split-Pane Studio: Editor (7 cols) + Live Preview (5 cols) ═══ */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Editor Pane */}
        <div
          dir={lang === "ar" ? "rtl" : "ltr"}
          className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight sm:p-6 xl:col-span-7"
        >
          {tab === "hero" && (
            <div className="space-y-5">
              <SectionHeading
                title={t("cms.about.tabs.hero")}
                badge={lang === "ar" ? "العربية" : "English"}
              />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={cardLabelCls}>{t("cms.about.hat")}</label>
                  <input
                    value={c.hero.hat}
                    onChange={(e) =>
                      updateCurrent((p) => ({ ...p, hero: { ...p.hero, hat: e.target.value } }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={cardLabelCls}>{t("cms.about.bubble")}</label>
                  <input
                    value={c.hero.bubble}
                    onChange={(e) =>
                      updateCurrent((p) => ({ ...p, hero: { ...p.hero, bubble: e.target.value } }))
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={cardLabelCls}>{t("cms.about.lines")}</label>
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
                <label className={cardLabelCls}>{t("cms.about.subtitleField")}</label>
                <textarea
                  rows={3}
                  value={c.hero.subtitle}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, hero: { ...p.hero, subtitle: e.target.value } }))
                  }
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-dark_border dark:bg-darkmode md:grid-cols-2">
                <div>
                  <label className={cardLabelCls}>{t("cms.about.ctaLabel")}</label>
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
                  <label className={cardLabelCls}>{t("cms.about.ctaHref")}</label>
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
              <SectionHeading
                title={t("cms.about.tabs.story")}
                badge={lang === "ar" ? "العربية" : "English"}
              />

              <div>
                <label className={cardLabelCls}>{t("cms.about.storyTitle")}</label>
                <input
                  value={c.story.title}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, title: e.target.value } }))
                  }
                  className={inputCls}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#004d59] dark:text-white">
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#ff6700] to-[#ff6437] px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-[#ff6700]/20"
                  >
                    <Plus className="h-3.5 w-3.5" /> {t("cms.about.addSegment")}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {c.story.segments.map((seg, i) => (
                    <div
                      key={i}
                      className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-dark_border dark:bg-darkmode sm:flex-nowrap"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#004d59]/10 text-xs font-black text-[#004d59] dark:bg-teal-400/10 dark:text-teal-300">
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
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-MidnightNavyText dark:border-dark_border dark:bg-darklight dark:text-white">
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
                          className="accent-[#ff6700]"
                        />
                        {t("cms.about.highlight")}
                      </label>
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
                        className="rounded-xl p-2 text-rose-500 transition hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
                <div className="space-y-2.5 rounded-2xl border border-[#ff6700]/20 bg-[#fff8f0]/60 p-4 dark:border-dark_border dark:bg-darkmode">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#ff6700]">
                    <Target className="h-4 w-4" />
                    {t("cms.about.mission")}
                  </span>
                  <input
                    value={c.story.mission.title}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        story: { ...p.story, mission: { ...p.story.mission, title: e.target.value } },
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
                        story: { ...p.story, mission: { ...p.story.mission, text: e.target.value } },
                      }))
                    }
                    className={inputCls}
                  />
                </div>

                <div className="space-y-2.5 rounded-2xl border border-[#004d59]/20 bg-[#004d59]/[0.03] p-4 dark:border-dark_border dark:bg-darkmode">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#004d59] dark:text-teal-300">
                    <Rocket className="h-4 w-4" />
                    {t("cms.about.vision")}
                  </span>
                  <input
                    value={c.story.vision.title}
                    onChange={(e) =>
                      updateCurrent((p) => ({
                        ...p,
                        story: { ...p.story, vision: { ...p.story.vision, title: e.target.value } },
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
                        story: { ...p.story, vision: { ...p.story.vision, text: e.target.value } },
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === "stats" && (
            <div className="space-y-5">
              <SectionHeading
                title={t("cms.about.tabs.stats")}
                badge={lang === "ar" ? "العربية" : "English"}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  value={c.stats.title}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, stats: { ...p.stats, title: e.target.value } }))
                  }
                  className={`${inputCls} max-w-sm font-bold`}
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#ff6700] to-[#ff6437] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#ff6700]/20"
                >
                  <Plus className="h-3.5 w-3.5" /> {t("cms.about.addStat")}
                </button>
              </div>

              <div className="space-y-3">
                {c.stats.items.map((st, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-1 items-center gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-dark_border dark:bg-darkmode sm:grid-cols-[100px_80px_1fr_auto]"
                  >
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
                      className={`${inputCls} font-black text-[#ff6700] tabular-nums`}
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
                      className={`${inputCls} text-center font-bold`}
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
                      className="rounded-xl p-2 text-rose-500 transition hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "principles" && (
            <div className="space-y-5">
              <SectionHeading
                title={t("cms.about.tabs.principles")}
                badge={lang === "ar" ? "العربية" : "English"}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  value={c.principles.title}
                  onChange={(e) =>
                    updateCurrent((p) => ({
                      ...p,
                      principles: { ...p.principles, title: e.target.value },
                    }))
                  }
                  className={`${inputCls} max-w-sm font-bold`}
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#ff6700] to-[#ff6437] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#ff6700]/20"
                >
                  <Plus className="h-3.5 w-3.5" /> {t("cms.about.addPrinciple")}
                </button>
              </div>

              <div className="space-y-3">
                {c.principles.items.map((item, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-1 items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-dark_border dark:bg-darkmode md:grid-cols-[1fr_1.7fr_auto]"
                  >
                    <input
                      value={item.title}
                      onChange={(e) =>
                        updateCurrent((p) => {
                          const items = [...p.principles.items];
                          items[i] = { ...items[i], title: e.target.value };
                          return { ...p, principles: { ...p.principles, items } };
                        })
                      }
                      className={`${inputCls} font-bold`}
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
                      className="rounded-xl p-2 text-rose-500 transition hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "journey" && (
            <div className="space-y-5">
              <SectionHeading
                title={t("cms.about.tabs.journey")}
                badge={lang === "ar" ? "العربية" : "English"}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  value={c.journey.title}
                  onChange={(e) =>
                    updateCurrent((p) => ({
                      ...p,
                      journey: { ...p.journey, title: e.target.value },
                    }))
                  }
                  className={`${inputCls} max-w-sm font-bold`}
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#ff6700] to-[#ff6437] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#ff6700]/20"
                >
                  <Plus className="h-3.5 w-3.5" /> {t("cms.about.addMilestone")}
                </button>
              </div>

              <div className="space-y-3">
                {c.journey.items.map((item, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-1 items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-dark_border dark:bg-darkmode md:grid-cols-[100px_1fr_1.6fr_auto]"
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
                      className={`${inputCls} text-center font-black text-[#ff6700]`}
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
                      className={`${inputCls} font-bold`}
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
                      className="rounded-xl p-2 text-rose-500 transition hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "cta" && (
            <div className="space-y-5">
              <SectionHeading
                title={t("cms.about.tabs.cta")}
                badge={lang === "ar" ? "العربية" : "English"}
              />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={cardLabelCls}>{t("cms.about.hat")}</label>
                  <input
                    value={c.cta.hat}
                    onChange={(e) =>
                      updateCurrent((p) => ({ ...p, cta: { ...p.cta, hat: e.target.value } }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={cardLabelCls}>{t("cms.about.ctaLabel")}</label>
                  <input
                    value={c.cta.title}
                    onChange={(e) =>
                      updateCurrent((p) => ({ ...p, cta: { ...p.cta, title: e.target.value } }))
                    }
                    className={inputCls}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={cardLabelCls}>{t("cms.about.subtitleField")}</label>
                  <textarea
                    rows={3}
                    value={c.cta.text}
                    onChange={(e) =>
                      updateCurrent((p) => ({ ...p, cta: { ...p.cta, text: e.target.value } }))
                    }
                    className={inputCls}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className={cardLabelCls}>{t("cms.about.ctaHref")}</label>
                  <input
                    value={c.cta.href}
                    onChange={(e) =>
                      updateCurrent((p) => ({ ...p, cta: { ...p.cta, href: e.target.value } }))
                    }
                    dir="ltr"
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Preview Pane */}
        <aside className="xl:col-span-5">
          <div className="sticky top-20 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-dark_border dark:bg-darklight">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3.5 dark:border-dark_border dark:bg-darkmode">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff6700]/10 text-[#ff6700]">
                  <Eye className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-[#004d59] dark:text-white">
                    {isUiAr ? "معاينة حية للقسم" : "Live Section Preview"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {lang === "ar" ? "النسخة العربية (RTL)" : "English version (LTR)"}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#004d59]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#004d59] dark:bg-teal-400/10 dark:text-teal-300">
                /about
              </span>
            </div>

            <div dir={lang === "ar" ? "rtl" : "ltr"} className="p-5">
              {tab === "hero" && (
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#004d59] via-[#003b46] to-[#002a33] p-6 text-white">
                  <div className="pointer-events-none absolute -end-10 -top-10 h-32 w-32 rounded-full bg-[#ff6700]/25 blur-2xl" />
                  <div className="relative space-y-3">
                    {c.hero.hat && (
                      <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-[#feaf00]">
                        {c.hero.hat}
                      </span>
                    )}
                    {c.hero.bubble && (
                      <p className="inline-block rounded-2xl rounded-bs-none bg-[#ff6700] px-3 py-1 text-xs font-bold text-white ms-2">
                        {c.hero.bubble}
                      </p>
                    )}
                    <h2 className="text-xl font-black leading-snug">
                      {c.hero.lines.map((line, i) => (
                        <span key={i} className={i === c.hero.lines.length - 1 ? "block text-[#feaf00]" : "block"}>
                          {line}
                        </span>
                      ))}
                    </h2>
                    <p className="text-xs leading-relaxed text-white/80">{c.hero.subtitle}</p>
                    {c.hero.primaryCta.label && (
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#ff6700] to-[#ff6437] px-4 py-2 text-xs font-extrabold text-white">
                        {c.hero.primaryCta.label}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                </div>
              )}

              {tab === "story" && (
                <div className="space-y-4">
                  <h3 className="text-base font-black text-[#004d59] dark:text-white">
                    {c.story.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-darkmuted">
                    {c.story.segments.map((seg, i) => (
                      <span
                        key={i}
                        className={
                          seg.mark
                            ? "mx-1 rounded-md bg-[#ff6700]/15 px-1.5 py-0.5 font-extrabold text-[#ff6700]"
                            : "mx-0.5"
                        }
                      >
                        {seg.text}
                      </span>
                    ))}
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#ff6700]/20 bg-[#fff8f0] p-3.5 dark:border-dark_border dark:bg-darkmode">
                      <p className="text-xs font-extrabold text-[#ff6700]">{c.story.mission.title}</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-darkmuted">
                        {c.story.mission.text}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#004d59]/20 bg-[#004d59]/5 p-3.5 dark:border-dark_border dark:bg-darkmode">
                      <p className="text-xs font-extrabold text-[#004d59] dark:text-teal-300">
                        {c.story.vision.title}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-darkmuted">
                        {c.story.vision.text}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {tab === "stats" && (
                <div className="space-y-4">
                  <h3 className="text-base font-black text-[#004d59] dark:text-white">
                    {c.stats.title}
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {c.stats.items.map((st, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4 text-center dark:border-dark_border dark:bg-darkmode"
                      >
                        <p className="text-2xl font-black tabular-nums text-[#ff6700]">
                          {st.value}
                          {st.suffix}
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#004d59] dark:text-darkmuted">
                          {st.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === "principles" && (
                <div className="space-y-3">
                  <h3 className="text-base font-black text-[#004d59] dark:text-white">
                    {c.principles.title}
                  </h3>
                  <div className="space-y-2.5">
                    {c.principles.items.map((item, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-dark_border dark:bg-darkmode"
                      >
                        <p className="text-xs font-extrabold text-[#ff6700]">
                          0{i + 1} · {item.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-darkmuted">{item.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === "journey" && (
                <div className="space-y-3">
                  <h3 className="text-base font-black text-[#004d59] dark:text-white">
                    {c.journey.title}
                  </h3>
                  <div className="space-y-2.5 border-s-2 border-[#ff6700]/40 ps-4">
                    {c.journey.items.map((item, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-dark_border dark:bg-darkmode"
                      >
                        <span className="inline-block rounded-lg bg-[#ff6700]/15 px-2 py-0.5 text-[11px] font-black text-[#ff6700]">
                          {item.year}
                        </span>
                        <p className="mt-1 text-xs font-extrabold text-[#004d59] dark:text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-darkmuted">
                          {item.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === "cta" && (
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#ff6700] via-[#ff6437] to-[#004d59] p-6 text-white">
                  <div className="space-y-2">
                    {c.cta.hat && (
                      <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-bold">
                        {c.cta.hat}
                      </span>
                    )}
                    <h3 className="text-lg font-black">{c.cta.title}</h3>
                    <p className="text-xs leading-relaxed text-white/85">{c.cta.text}</p>
                    <p className="pt-1 text-[11px] font-bold text-[#feaf00]" dir="ltr">
                      → {c.cta.href}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SectionHeading({ title, badge }: { title: string; badge: string }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-dark_border">
      <h2 className="text-base font-black text-[#004d59] dark:text-white">{title}</h2>
      <span className="rounded-xl bg-[#ff6700]/10 px-2.5 py-1 text-[11px] font-extrabold text-[#ff6700]">
        {badge}
      </span>
    </div>
  );
}

function resDataOk(d: unknown): d is Record<AboutLocale, AboutContent> {
  if (!d || typeof d !== "object") return false;
  const obj = d as Record<string, unknown>;
  return !!obj.ar && !!obj.en;
}
