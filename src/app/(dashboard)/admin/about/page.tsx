"use client";

import React, { useEffect, useState } from "react";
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
  Info,
} from "lucide-react";
import type { AboutContent, AboutLocale } from "@/components/About/aboutContent";
import { useI18n } from "@/i18n/I18nProvider";

type TabId = "hero" | "story" | "stats" | "principles" | "journey" | "cta";

export default function AdminAboutPage() {
  const { t } = useI18n();
  const [data, setData] = useState<Record<AboutLocale, AboutContent> | null>(null);
  const [lang, setLang] = useState<AboutLocale>("ar");
  const [tab, setTab] = useState<TabId>("hero");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const TABS: { id: TabId; label: string; icon: typeof Sparkles }[] = [
    { id: "hero", label: t("cms.about.tabs.hero"), icon: Sparkles },
    { id: "story", label: t("cms.about.tabs.story"), icon: BookOpen },
    { id: "stats", label: t("cms.about.tabs.stats"), icon: BarChart3 },
    { id: "principles", label: t("cms.about.tabs.principles"), icon: Compass },
    { id: "journey", label: t("cms.about.tabs.journey"), icon: Flag },
    { id: "cta", label: t("cms.about.tabs.cta"), icon: Megaphone },
  ];

  useEffect(() => {
    fetch("/api/about", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) setData(res.data);
      })
      .finally(() => setLoading(false));
  }, []);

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

  if (loading || !data) {
    return (
      <div className="flex justify-center items-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  const c = data[lang];
  const inputCls =
    "w-full rounded-lg border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze dark:bg-dark_input px-3.5 py-2.5 text-sm text-MidnightNavyText dark:text-white focus:border-primary focus:outline-none transition";

  return (
    <div className="space-y-6">
      {/* Native Dashboard Header Card */}
      <div className="bg-white dark:bg-darkmode rounded-2xl shadow-sm p-6 border border-PowderBlueBorder dark:border-dark_border">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Info className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-MidnightNavyText dark:text-white">
                {t("cms.about.title")}
              </h1>
              <p className="text-sm text-SlateBlueText dark:text-darktext max-w-2xl">
                {t("cms.about.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/about"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-IcyBreeze dark:bg-dark_input hover:border-primary text-MidnightNavyText dark:text-white border border-PowderBlueBorder dark:border-dark_border px-4 py-2.5 rounded-xl font-semibold text-sm transition-all flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4 text-primary" />
              {t("cms.common.viewPage")}
            </a>

            <div className="flex items-center gap-1 bg-IcyBreeze dark:bg-dark_input p-1 rounded-xl border border-PowderBlueBorder dark:border-dark_border">
              <button
                type="button"
                onClick={() => setLang("ar")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  lang === "ar"
                    ? "bg-primary text-white shadow-sm"
                    : "text-SlateBlueText dark:text-darktext"
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> العربية
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  lang === "en"
                    ? "bg-primary text-white shadow-sm"
                    : "text-SlateBlueText dark:text-darktext"
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> English
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-all duration-300 shadow-md hover:shadow-lg flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? t("cms.common.saving") : t("cms.common.saveChanges")}
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-PowderBlueBorder dark:border-dark_border">
          <div className="rounded-xl bg-IcyBreeze/60 dark:bg-dark_input/60 px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-SlateBlueText dark:text-darktext">{t("cms.about.tabs.stats")}</span>
            <strong className="text-lg font-extrabold text-primary tabular-nums">{c.stats.items.length}</strong>
          </div>
          <div className="rounded-xl bg-IcyBreeze/60 dark:bg-dark_input/60 px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-SlateBlueText dark:text-darktext">{t("cms.about.tabs.principles")}</span>
            <strong className="text-lg font-extrabold text-MidnightNavyText dark:text-white tabular-nums">{c.principles.items.length}</strong>
          </div>
          <div className="rounded-xl bg-IcyBreeze/60 dark:bg-dark_input/60 px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-SlateBlueText dark:text-darktext">{t("cms.about.tabs.journey")}</span>
            <strong className="text-lg font-extrabold text-MidnightNavyText dark:text-white tabular-nums">{c.journey.items.length}</strong>
          </div>
          <div className="rounded-xl bg-IcyBreeze/60 dark:bg-dark_input/60 px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-SlateBlueText dark:text-darktext">{t("cms.about.segments")}</span>
            <strong className="text-lg font-extrabold text-ElectricAqua tabular-nums">{c.story.segments.length}</strong>
          </div>
        </div>
      </div>

      {/* Native Dashboard Tabs */}
      <div className="flex flex-wrap gap-2 bg-white dark:bg-darkmode rounded-xl p-2 border border-PowderBlueBorder dark:border-dark_border">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
                active
                  ? "bg-primary text-white shadow-md"
                  : "text-SlateBlueText dark:text-darktext hover:bg-IcyBreeze dark:hover:bg-dark_input"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Editor Panel */}
      <div
        dir={lang === "ar" ? "rtl" : "ltr"}
        className="bg-white dark:bg-darkmode rounded-xl shadow-sm p-6 border border-PowderBlueBorder dark:border-dark_border space-y-5"
      >
        {tab === "hero" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-sm">
                <span className="font-semibold text-MidnightNavyText dark:text-white">
                  {t("cms.about.hat")}
                </span>
                <input
                  value={c.hero.hat}
                  onChange={(e) => updateCurrent((p) => ({ ...p, hero: { ...p.hero, hat: e.target.value } }))}
                  className={inputCls}
                />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-semibold text-MidnightNavyText dark:text-white">
                  {t("cms.about.bubble")}
                </span>
                <input
                  value={c.hero.bubble}
                  onChange={(e) => updateCurrent((p) => ({ ...p, hero: { ...p.hero, bubble: e.target.value } }))}
                  className={inputCls}
                />
              </label>
            </div>
            <label className="block space-y-1.5 text-sm">
              <span className="font-semibold text-MidnightNavyText dark:text-white">
                {t("cms.about.lines")}
              </span>
              <textarea
                rows={3}
                value={c.hero.lines.join("\n")}
                onChange={(e) =>
                  updateCurrent((p) => ({ ...p, hero: { ...p.hero, lines: e.target.value.split("\n") } }))
                }
                className={inputCls}
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-semibold text-MidnightNavyText dark:text-white">
                {t("cms.about.subtitleField")}
              </span>
              <textarea
                rows={2}
                value={c.hero.subtitle}
                onChange={(e) => updateCurrent((p) => ({ ...p, hero: { ...p.hero, subtitle: e.target.value } }))}
                className={inputCls}
              />
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-sm">
                <span className="font-semibold text-MidnightNavyText dark:text-white">
                  {t("cms.about.ctaLabel")}
                </span>
                <input
                  value={c.hero.primaryCta.label}
                  onChange={(e) =>
                    updateCurrent((p) => ({
                      ...p,
                      hero: { ...p.hero, primaryCta: { ...p.hero.primaryCta, label: e.target.value } },
                    }))
                  }
                  className={inputCls}
                />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-semibold text-MidnightNavyText dark:text-white">
                  {t("cms.about.ctaHref")}
                </span>
                <input
                  value={c.hero.primaryCta.href}
                  onChange={(e) =>
                    updateCurrent((p) => ({
                      ...p,
                      hero: { ...p.hero, primaryCta: { ...p.hero.primaryCta, href: e.target.value } },
                    }))
                  }
                  className={inputCls}
                />
              </label>
            </div>
          </div>
        )}

        {tab === "story" && (
          <div className="space-y-5">
            <label className="block space-y-1.5 text-sm">
              <span className="font-semibold text-MidnightNavyText dark:text-white">
                {t("cms.about.storyTitle")}
              </span>
              <input
                value={c.story.title}
                onChange={(e) => updateCurrent((p) => ({ ...p, story: { ...p.story, title: e.target.value } }))}
                className={inputCls}
              />
            </label>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-MidnightNavyText dark:text-white">
                  {t("cms.about.segments")}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateCurrent((p) => ({
                      ...p,
                      story: { ...p.story, segments: [...p.story.segments, { text: "", mark: false }] },
                    }))
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold bg-primary text-white px-3 py-1.5 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" /> {t("cms.about.addSegment")}
                </button>
              </div>
              {c.story.segments.map((seg, i) => (
                <div key={i} className="flex items-center gap-2.5">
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
                  <label className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-PowderBlueBorder dark:border-dark_border px-3 py-2 text-xs font-semibold text-MidnightNavyText dark:text-white cursor-pointer">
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
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrent((p) => ({
                        ...p,
                        story: { ...p.story, segments: p.story.segments.filter((_, idx) => idx !== i) },
                      }))
                    }
                    className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl border border-PowderBlueBorder dark:border-dark_border p-4 space-y-2.5">
                <span className="text-xs font-bold text-primary">{t("cms.about.mission")}</span>
                <input
                  value={c.story.mission.title}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, mission: { ...p.story.mission, title: e.target.value } } }))
                  }
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  value={c.story.mission.text}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, mission: { ...p.story.mission, text: e.target.value } } }))
                  }
                  className={inputCls}
                />
              </div>
              <div className="rounded-xl border border-PowderBlueBorder dark:border-dark_border p-4 space-y-2.5">
                <span className="text-xs font-bold text-ElectricAqua">{t("cms.about.vision")}</span>
                <input
                  value={c.story.vision.title}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, vision: { ...p.story.vision, title: e.target.value } } }))
                  }
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  value={c.story.vision.text}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, vision: { ...p.story.vision, text: e.target.value } } }))
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        )}

        {tab === "stats" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <input
                value={c.stats.title}
                onChange={(e) => updateCurrent((p) => ({ ...p, stats: { ...p.stats, title: e.target.value } }))}
                className={`${inputCls} max-w-sm font-semibold`}
              />
              <button
                type="button"
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    stats: { ...p.stats, items: [...p.stats.items, { value: 0, suffix: "+", label: "" }] },
                  }))
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-primary text-white px-3.5 py-2 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" /> {t("cms.about.addStat")}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {c.stats.items.map((st, i) => (
                <div key={i} className="flex items-center gap-2 rounded-xl border border-PowderBlueBorder dark:border-dark_border p-3">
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
                    className={`${inputCls} w-24 font-bold text-primary`}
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
                    className={`${inputCls} w-16 text-center`}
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
                        stats: { ...p.stats, items: p.stats.items.filter((_, idx) => idx !== i) },
                      }))
                    }
                    className="p-2 text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "principles" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <input
                value={c.principles.title}
                onChange={(e) => updateCurrent((p) => ({ ...p, principles: { ...p.principles, title: e.target.value } }))}
                className={`${inputCls} max-w-sm font-semibold`}
              />
              <button
                type="button"
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    principles: { ...p.principles, items: [...p.principles.items, { title: "", text: "" }] },
                  }))
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-primary text-white px-3.5 py-2 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" /> {t("cms.about.addPrinciple")}
              </button>
            </div>
            {c.principles.items.map((item, i) => (
              <div key={i} className="grid grid-cols-1 md:grid-cols-[1fr_2fr_auto] gap-3 items-center rounded-xl border border-PowderBlueBorder dark:border-dark_border p-3">
                <input
                  value={item.title}
                  onChange={(e) =>
                    updateCurrent((p) => {
                      const items = [...p.principles.items];
                      items[i] = { ...items[i], title: e.target.value };
                      return { ...p, principles: { ...p.principles, items } };
                    })
                  }
                  className={inputCls}
                />
                <input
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
                      principles: { ...p.principles, items: p.principles.items.filter((_, idx) => idx !== i) },
                    }))
                  }
                  className="p-2 text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "journey" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <input
                value={c.journey.title}
                onChange={(e) => updateCurrent((p) => ({ ...p, journey: { ...p.journey, title: e.target.value } }))}
                className={`${inputCls} max-w-sm font-semibold`}
              />
              <button
                type="button"
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    journey: { ...p.journey, items: [...p.journey.items, { year: "", title: "", text: "" }] },
                  }))
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-primary text-white px-3.5 py-2 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" /> {t("cms.about.addMilestone")}
              </button>
            </div>
            {c.journey.items.map((item, i) => (
              <div key={i} className="grid grid-cols-1 md:grid-cols-[110px_1fr_2fr_auto] gap-3 items-center rounded-xl border border-PowderBlueBorder dark:border-dark_border p-3">
                <input
                  value={item.year}
                  onChange={(e) =>
                    updateCurrent((p) => {
                      const items = [...p.journey.items];
                      items[i] = { ...items[i], year: e.target.value };
                      return { ...p, journey: { ...p.journey, items } };
                    })
                  }
                  className={inputCls}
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
                  className={inputCls}
                />
                <input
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
                      journey: { ...p.journey, items: p.journey.items.filter((_, idx) => idx !== i) },
                    }))
                  }
                  className="p-2 text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "cta" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              value={c.cta.hat}
              onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, hat: e.target.value } }))}
              placeholder={t("cms.about.hat")}
              className={inputCls}
            />
            <input
              value={c.cta.title}
              onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, title: e.target.value } }))}
              placeholder={t("cms.about.ctaLabel")}
              className={inputCls}
            />
            <input
              value={c.cta.text}
              onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, text: e.target.value } }))}
              placeholder={t("cms.about.subtitleField")}
              className={inputCls}
            />
            <input
              value={c.cta.href}
              onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, href: e.target.value } }))}
              placeholder={t("cms.about.ctaHref")}
              className={inputCls}
            />
          </div>
        )}
      </div>
    </div>
  );
}
