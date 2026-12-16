"use client";

import React, { useEffect, useState } from "react";
import { Save, Plus, Trash2, Globe, Sparkles, BookOpen, BarChart3, Compass, Flag, Megaphone } from "lucide-react";
import type { AboutContent, AboutLocale } from "@/components/About/aboutContent";

type TabId = "hero" | "story" | "stats" | "principles" | "journey" | "cta";

const TABS: { id: TabId; label: string; icon: typeof Sparkles }[] = [
  { id: "hero", label: "Hero", icon: Sparkles },
  { id: "story", label: "Story & Mission", icon: BookOpen },
  { id: "stats", label: "Stats", icon: BarChart3 },
  { id: "principles", label: "Principles", icon: Compass },
  { id: "journey", label: "Journey", icon: Flag },
  { id: "cta", label: "Call to Action", icon: Megaphone },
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
          ? { type: "ok", msg: "About page content saved successfully." }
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
      <div className="p-8 text-center text-slate-400">
        Loading About page settings...
      </div>
    );
  }

  const c = data[lang];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 border border-slate-700 p-6 text-white shadow-lg">
        <div>
          <h1 className="text-2xl font-bold">About Page Manager</h1>
          <p className="text-sm text-slate-300 mt-1">
            Customize all sections of the public /about page in Arabic and English.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-xl bg-slate-950/70 p-1 border border-slate-700">
            <button
              type="button"
              onClick={() => setLang("ar")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                lang === "ar" ? "bg-orange-500 text-white" : "text-slate-300 hover:text-white"
              }`}
            >
              <Globe className="w-3.5 h-3.5" /> العربية
            </button>
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                lang === "en" ? "bg-orange-500 text-white" : "text-slate-300 hover:text-white"
              }`}
            >
              <Globe className="w-3.5 h-3.5" /> English
            </button>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Save All Changes"}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border ${
            toast.type === "ok"
              ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
              : "bg-red-500/15 border-red-500/30 text-red-400"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition ${
                active
                  ? "bg-orange-500 text-white border-orange-500 shadow"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-orange-500/50"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div
        dir={lang === "ar" ? "rtl" : "ltr"}
        className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5"
      >
        {tab === "hero" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">Hero Section</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1 text-sm">
                <span className="text-slate-500">Hat Badge</span>
                <input
                  value={c.hero.hat}
                  onChange={(e) => updateCurrent((p) => ({ ...p, hero: { ...p.hero, hat: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-slate-500">Speech Bubble</span>
                <input
                  value={c.hero.bubble}
                  onChange={(e) => updateCurrent((p) => ({ ...p, hero: { ...p.hero, bubble: e.target.value } }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
                />
              </label>
            </div>
            <label className="block space-y-1 text-sm">
              <span className="text-slate-500">Headline Lines (one per line)</span>
              <textarea
                rows={3}
                value={c.hero.lines.join("\n")}
                onChange={(e) =>
                  updateCurrent((p) => ({ ...p, hero: { ...p.hero, lines: e.target.value.split("\n") } }))
                }
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="text-slate-500">Subtitle</span>
              <textarea
                rows={2}
                value={c.hero.subtitle}
                onChange={(e) => updateCurrent((p) => ({ ...p, hero: { ...p.hero, subtitle: e.target.value } }))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
              />
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1 text-sm">
                <span className="text-slate-500">CTA Button Label</span>
                <input
                  value={c.hero.primaryCta.label}
                  onChange={(e) =>
                    updateCurrent((p) => ({
                      ...p,
                      hero: { ...p.hero, primaryCta: { ...p.hero.primaryCta, label: e.target.value } },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-slate-500">CTA Button Link</span>
                <input
                  value={c.hero.primaryCta.href}
                  onChange={(e) =>
                    updateCurrent((p) => ({
                      ...p,
                      hero: { ...p.hero, primaryCta: { ...p.hero.primaryCta, href: e.target.value } },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
                />
              </label>
            </div>
          </div>
        )}

        {tab === "story" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">Story, Mission &amp; Vision</h2>
            <label className="block space-y-1 text-sm">
              <span className="text-slate-500">Story Title</span>
              <input
                value={c.story.title}
                onChange={(e) => updateCurrent((p) => ({ ...p, story: { ...p.story, title: e.target.value } }))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2"
              />
            </label>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Story Text Segments</span>
                <button
                  type="button"
                  onClick={() =>
                    updateCurrent((p) => ({
                      ...p,
                      story: { ...p.story, segments: [...p.story.segments, { text: "", mark: false }] },
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Segment
                </button>
              </div>
              {c.story.segments.map((seg, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={seg.text}
                    onChange={(e) =>
                      updateCurrent((p) => {
                        const segs = [...p.story.segments];
                        segs[i] = { ...segs[i], text: e.target.value };
                        return { ...p, story: { ...p.story, segments: segs } };
                      })
                    }
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                  />
                  <label className="inline-flex items-center gap-1 text-xs">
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
                    className="text-red-500 p-1.5"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                <input
                  value={c.story.mission.title}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, mission: { ...p.story.mission, title: e.target.value } } }))
                  }
                  placeholder="Mission Title"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-semibold"
                />
                <textarea
                  rows={3}
                  value={c.story.mission.text}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, mission: { ...p.story.mission, text: e.target.value } } }))
                  }
                  placeholder="Mission Text"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2">
                <input
                  value={c.story.vision.title}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, vision: { ...p.story.vision, title: e.target.value } } }))
                  }
                  placeholder="Vision Title"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm font-semibold"
                />
                <textarea
                  rows={3}
                  value={c.story.vision.text}
                  onChange={(e) =>
                    updateCurrent((p) => ({ ...p, story: { ...p.story, vision: { ...p.story.vision, text: e.target.value } } }))
                  }
                  placeholder="Vision Text"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {tab === "stats" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Stats Section</h2>
              <button
                type="button"
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    stats: { ...p.stats, items: [...p.stats.items, { value: 0, suffix: "+", label: "" }] },
                  }))
                }
                className="inline-flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" /> Add Stat
              </button>
            </div>
            <input
              value={c.stats.title}
              onChange={(e) => updateCurrent((p) => ({ ...p, stats: { ...p.stats, title: e.target.value } }))}
              placeholder="Section Title"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            {c.stats.items.map((st, i) => (
              <div key={i} className="flex items-center gap-3">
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
                  className="w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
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
                  className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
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
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateCurrent((p) => ({
                      ...p,
                      stats: { ...p.stats, items: p.stats.items.filter((_, idx) => idx !== i) },
                    }))
                  }
                  className="text-red-500 p-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "principles" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Principles</h2>
              <button
                type="button"
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    principles: { ...p.principles, items: [...p.principles.items, { title: "", text: "" }] },
                  }))
                }
                className="inline-flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" /> Add Principle
              </button>
            </div>
            <input
              value={c.principles.title}
              onChange={(e) => updateCurrent((p) => ({ ...p, principles: { ...p.principles, title: e.target.value } }))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            {c.principles.items.map((item, i) => (
              <div key={i} className="flex items-start gap-3">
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
                  className="w-1/3 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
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
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateCurrent((p) => ({
                      ...p,
                      principles: { ...p.principles, items: p.principles.items.filter((_, idx) => idx !== i) },
                    }))
                  }
                  className="text-red-500 p-1.5"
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
              <h2 className="text-lg font-bold">Journey Timeline</h2>
              <button
                type="button"
                onClick={() =>
                  updateCurrent((p) => ({
                    ...p,
                    journey: { ...p.journey, items: [...p.journey.items, { year: "", title: "", text: "" }] },
                  }))
                }
                className="inline-flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" /> Add Milestone
              </button>
            </div>
            <input
              value={c.journey.title}
              onChange={(e) => updateCurrent((p) => ({ ...p, journey: { ...p.journey, title: e.target.value } }))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            {c.journey.items.map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <input
                  value={item.year}
                  onChange={(e) =>
                    updateCurrent((p) => {
                      const items = [...p.journey.items];
                      items[i] = { ...items[i], year: e.target.value };
                      return { ...p, journey: { ...p.journey, items } };
                    })
                  }
                  placeholder="Year"
                  className="w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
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
                  className="w-1/4 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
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
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateCurrent((p) => ({
                      ...p,
                      journey: { ...p.journey, items: p.journey.items.filter((_, idx) => idx !== i) },
                    }))
                  }
                  className="text-red-500 p-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "cta" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">Bottom CTA</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                value={c.cta.hat}
                onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, hat: e.target.value } }))}
                placeholder="Hat"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
              <input
                value={c.cta.title}
                onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, title: e.target.value } }))}
                placeholder="Title"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
              <input
                value={c.cta.text}
                onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, text: e.target.value } }))}
                placeholder="Text"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
              <input
                value={c.cta.href}
                onChange={(e) => updateCurrent((p) => ({ ...p, cta: { ...p.cta, href: e.target.value } }))}
                placeholder="Link (/contact)"
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
