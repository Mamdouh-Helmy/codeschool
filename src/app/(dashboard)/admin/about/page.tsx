"use client";

import React, { useEffect, useState } from "react";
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
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import type { AboutContent, AboutLocale } from "@/components/About/aboutContent";

type TabId = "hero" | "story" | "stats" | "principles" | "journey" | "cta";

const TABS: { id: TabId; label: string; desc: string; icon: typeof Sparkles }[] = [
  { id: "hero", label: "Hero", desc: "Headline & intro", icon: Sparkles },
  { id: "story", label: "Story & Vision", desc: "Mission & narrative", icon: BookOpen },
  { id: "stats", label: "Stats", desc: "Key numbers", icon: BarChart3 },
  { id: "principles", label: "Principles", desc: "Teaching pillars", icon: Compass },
  { id: "journey", label: "Journey", desc: "Milestones", icon: Flag },
  { id: "cta", label: "Call to Action", desc: "Bottom banner", icon: Megaphone },
];

export default function AdminAboutPage() {
  const [data, setData] = useState<Record<AboutLocale, AboutContent> | null>(null);
  const [lang, setLang] = useState<AboutLocale>("ar");
  const [tab, setTab] = useState<TabId>("hero");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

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
    setToast(null);
    try {
      const res = await fetch("/api/about", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      setToast(
        json.success
          ? { type: "ok", msg: "About page content saved and published successfully." }
          : { type: "err", msg: json.message || "Failed to save." },
      );
    } catch {
      setToast({ type: "err", msg: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="p-10 flex items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
        <span>Loading About page studio...</span>
      </div>
    );
  }

  const c = data[lang];
  const inputCls =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Top Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061822] via-[#0c2635] to-[#121826] border border-white/10 p-6 sm:p-8 text-white shadow-xl">
        <div className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 border border-primary/30 px-3 py-1 text-xs font-semibold text-primary">
              <Sparkles className="w-3.5 h-3.5" /> CMS Studio
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              About Page Manager
            </h1>
            <p className="text-sm text-slate-300 max-w-xl">
              Edit every section of the public <code className="text-primary">/about</code> experience in both Arabic and English.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/about"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2.5 text-xs font-semibold text-white transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View /about</span>
            </a>

            <div className="inline-flex rounded-xl bg-black/35 p-1 border border-white/10">
              <button
                type="button"
                onClick={() => setLang("ar")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  lang === "ar" ? "bg-primary text-white shadow" : "text-slate-300 hover:text-white"
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> العربية
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  lang === "en" ? "bg-primary text-white shadow" : "text-slate-300 hover:text-white"
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> English
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-amber-500 hover:brightness-110 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25 transition disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm border ${
            toast.type === "ok"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500 dark:text-emerald-400"
              : "bg-red-500/10 border-red-500/30 text-red-500 dark:text-red-400"
          }`}
        >
          {toast.type === "ok" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Section Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`group text-start rounded-2xl p-3.5 border transition-all ${
                active
                  ? "bg-primary text-white border-primary shadow-lg shadow-primary/20 -translate-y-0.5"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-primary/40"
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${
                  active ? "bg-white/20 text-white" : "bg-primary/10 text-primary"
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="text-sm font-bold leading-tight">{t.label}</div>
              <div className={`text-[11px] mt-0.5 ${active ? "text-white/80" : "text-slate-400"}`}>
                {t.desc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Editor Card */}
      <div
        dir={lang === "ar" ? "rtl" : "ltr"}
        className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6"
      >
        {tab === "hero" && (
          <div className="space-y-5">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Hero Section</h2>
              <p className="text-xs text-slate-400">Main opening banner and interactive code character bubble.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-sm">
                <span className="font-medium text-slate-600 dark:text-slate-300">Hat Badge</span>
                <input
                  value={c.hero.hat}
                  onChange={(e) => updateCurrent((p) => ({ ...p, hero: { ...p.hero, hat: e.target.value } }))}
                  className={inputCls}
                />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-medium text-slate-600 dark:text-slate-300">Speech Bubble</span>
                <input
                  value={c.hero.bubble}
                  onChange={(e) => updateCurrent((p) => ({ ...p, hero: { ...p.hero, bubble: e.target.value } }))}
                  className={inputCls}
                />
              </label>
            </div>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium text-slate-600 dark:text-slate-300">Headline Lines (one per line)</span>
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
              <span className="font-medium text-slate-600 dark:text-slate-300">Subtitle</span>
              <textarea
                rows={2}
                value={c.hero.subtitle}
                onChange={(e) => updateCurrent((p) => ({ ...p, hero: { ...p.hero, subtitle: e.target.value } }))}
                className={inputCls}
              />
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-sm">
                <span className="font-medium text-slate-600 dark:text-slate-300">CTA Button Label</span>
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
                <span className="font-medium text-slate-600 dark:text-slate-300">CTA Button Link</span>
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
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Story, Mission &amp; Vision</h2>
              <p className="text-xs text-slate-400">Highlight key phrases in orange using the Highlight toggle.</p>
            </div>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium text-slate-600 dark:text-slate-300">Story Title</span>
              <input
                value={c.story.title}
                onChange={(e) => updateCurrent((p) => ({ ...p, story: { ...p.story, title: e.target.value } }))}
                className={inputCls}
              />
            </label>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Story Text Segments</span>
                <button
                  type="button"
                  onClick={() =>
                    updateCurrent((p) => ({
                      ...p,
                      story: { ...p.story, segments: [...p.story.segments, { text: "", mark: false }] },
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold bg-primary/15 text-primary hover:bg-primary/25 px-3 py-1.5 rounded-lg transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Segment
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
                  <label className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium cursor-pointer">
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
                    Highlight
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrent((p) => ({
                        ...p,
                        story: { ...p.story, segments: p.story.segments.filter((_, idx) => idx !== i) },
                      }))
                    }
                    className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">Mission Card</span>
                <input
                  value={c.story.mission.title}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, mission: { ...p.story.mission, title: e.target.value } } }))
                  }
                  placeholder="Mission Title"
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  value={c.story.mission.text}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, mission: { ...p.story.mission, text: e.target.value } } }))
                  }
                  placeholder="Mission Text"
                  className={inputCls}
                />
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">Vision Card</span>
                <input
                  value={c.story.vision.title}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, vision: { ...p.story.vision, title: e.target.value } } }))
                  }
                  placeholder="Vision Title"
                  className={inputCls}
                />
                <textarea
                  rows={3}
                  value={c.story.vision.text}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, vision: { ...p.story.vision, text: e.target.value } } }))
                  }
                  placeholder="Vision Text"
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        )}

        {tab === "stats" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Stats Counters</h2>
                <p className="text-xs text-slate-400">Numbers animated on the About page.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    stats: { ...p.stats, items: [...p.stats.items, { value: 0, suffix: "+", label: "" }] },
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold bg-primary/15 text-primary hover:bg-primary/25 px-3 py-1.5 rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Stat
              </button>
            </div>
            <input
              value={c.stats.title}
              onChange={(e) => updateCurrent((p) => ({ ...p, stats: { ...p.stats, title: e.target.value } }))}
              placeholder="Section Title"
              className={inputCls}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {c.stats.items.map((st, i) => (
                <div key={i} className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-950/40">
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
                    className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm font-bold text-primary"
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
                    placeholder="+"
                    className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm text-center"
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
                    placeholder="Label"
                    className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrent((p) => ({
                        ...p,
                        stats: { ...p.stats, items: p.stats.items.filter((_, idx) => idx !== i) },
                      }))
                    }
                    className="p-2 text-slate-400 hover:text-red-500"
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
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Teaching Principles</h2>
                <p className="text-xs text-slate-400">Core pillars shown in the principles grid.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    principles: { ...p.principles, items: [...p.principles.items, { title: "", text: "" }] },
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold bg-primary/15 text-primary hover:bg-primary/25 px-3 py-1.5 rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Principle
              </button>
            </div>
            <input
              value={c.principles.title}
              onChange={(e) => updateCurrent((p) => ({ ...p, principles: { ...p.principles, title: e.target.value } }))}
              className={inputCls}
            />
            {c.principles.items.map((item, i) => (
              <div key={i} className="grid grid-cols-1 md:grid-cols-[1fr_2fr_auto] gap-3 items-center rounded-2xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-950/40">
                <input
                  value={item.title}
                  onChange={(e) =>
                    updateCurrent((p) => {
                      const items = [...p.principles.items];
                      items[i] = { ...items[i], title: e.target.value };
                      return { ...p, principles: { ...p.principles, items } };
                    })
                  }
                  placeholder="Title"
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
                  placeholder="Description"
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
                  className="p-2 text-slate-400 hover:text-red-500 justify-self-end"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "journey" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Journey Timeline</h2>
                <p className="text-xs text-slate-400">Academy milestones over the years.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    journey: { ...p.journey, items: [...p.journey.items, { year: "", title: "", text: "" }] },
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold bg-primary/15 text-primary hover:bg-primary/25 px-3 py-1.5 rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Milestone
              </button>
            </div>
            <input
              value={c.journey.title}
              onChange={(e) => updateCurrent((p) => ({ ...p, journey: { ...p.journey, title: e.target.value } }))}
              className={inputCls}
            />
            {c.journey.items.map((item, i) => (
              <div key={i} className="grid grid-cols-1 md:grid-cols-[120px_1fr_2fr_auto] gap-3 items-center rounded-2xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-950/40">
                <input
                  value={item.year}
                  onChange={(e) =>
                    updateCurrent((p) => {
                      const items = [...p.journey.items];
                      items[i] = { ...items[i], year: e.target.value };
                      return { ...p, journey: { ...p.journey, items } };
                    })
                  }
                  placeholder="2024"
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
                  placeholder="Title"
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
                  placeholder="Description"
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
                  className="p-2 text-slate-400 hover:text-red-500 justify-self-end"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "cta" && (
          <div className="space-y-4">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Bottom Call to Action</h2>
              <p className="text-xs text-slate-400">Closing conversion banner on the About page.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                value={c.cta.hat}
                onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, hat: e.target.value } }))}
                placeholder="Hat"
                className={inputCls}
              />
              <input
                value={c.cta.title}
                onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, title: e.target.value } }))}
                placeholder="Title"
                className={inputCls}
              />
              <input
                value={c.cta.text}
                onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, text: e.target.value } }))}
                placeholder="Text"
                className={inputCls}
              />
              <input
                value={c.cta.href}
                onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, href: e.target.value } }))}
                placeholder="Link (/contact)"
                className={inputCls}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
