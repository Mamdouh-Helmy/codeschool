"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Plus,
  Trash2,
  Save,
  Video,
  BarChart3,
  ExternalLink,
  Play,
} from "lucide-react";
import CloudinaryImageField from "@/components/Admin/CloudinaryImageField";
import { useI18n } from "@/i18n/I18nProvider";

interface StatRow {
  number: string;
  label_ar: string;
  label_en: string;
}

interface StoryRow {
  title_ar: string;
  title_en: string;
  url: string;
  thumb: string;
}

function getPlatformCode(url: string) {
  if (url.includes("facebook.com")) return "FB";
  if (url.includes("instagram.com")) return "IG";
  return "YT";
}

function getYouTubeThumb(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:shorts\/|embed\/|watch\?v=))([\w-]{11})/);
  return m ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : null;
}

export default function AdminHighlightsPage() {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<StatRow[]>([]);
  const [stories, setStories] = useState<StoryRow[]>([]);

  useEffect(() => {
    fetch("/api/highlights", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setStats(res.data.stats || []);
          setStories(res.data.stories || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/highlights", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stats, stories }),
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

  if (loading) {
    return (
      <div className="flex justify-center items-center p-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  const inputCls =
    "w-full rounded-lg border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze dark:bg-dark_input px-3 py-2 text-sm text-MidnightNavyText dark:text-white focus:border-primary focus:outline-none transition";

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Native Dashboard Header */}
      <div className="bg-white dark:bg-darkmode rounded-2xl shadow-sm p-6 border border-PowderBlueBorder dark:border-dark_border">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Video className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-MidnightNavyText dark:text-white">
                {t("cms.highlights.title")}
              </h1>
              <p className="text-sm text-SlateBlueText dark:text-darktext max-w-2xl">
                {t("cms.highlights.subtitle")}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-IcyBreeze dark:bg-dark_input hover:border-primary text-MidnightNavyText dark:text-white border border-PowderBlueBorder dark:border-dark_border px-4 py-2.5 rounded-xl font-semibold text-sm transition-all flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4 text-primary" />
              {t("cms.common.viewPage")}
            </a>
            <button
              type="submit"
              disabled={saving}
              className="bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-all duration-300 shadow-md hover:shadow-lg flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? t("cms.common.saving") : t("cms.common.saveChanges")}
            </button>
          </div>
        </div>
      </div>

      {/* Live 2x2 Counters Preview + Editor */}
      <section className="bg-white dark:bg-darkmode rounded-2xl shadow-sm p-6 border border-PowderBlueBorder dark:border-dark_border space-y-5">
        <div className="flex items-center justify-between border-b border-PowderBlueBorder dark:border-dark_border pb-3">
          <h2 className="text-lg font-bold text-MidnightNavyText dark:text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            {t("cms.highlights.countersTitle")}
          </h2>
          <button
            type="button"
            onClick={() => setStats([...stats, { number: "", label_ar: "", label_en: "" }])}
            className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-xl font-semibold text-xs flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> {t("cms.highlights.addCounter")}
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Live Frontend 2x2 Preview */}
          <div className="xl:col-span-4 rounded-2xl bg-IcyBreeze/70 dark:bg-darklight border border-PowderBlueBorder dark:border-dark_border p-4">
            <div className="grid grid-cols-2 divide-x divide-y divide-PowderBlueBorder dark:divide-dark_border" dir="ltr">
              {stats.slice(0, 4).map((st, i) => (
                <div key={i} className="p-3 text-center">
                  <div className="text-2xl font-extrabold text-primary tabular-nums">
                    {st.number || "0+"}
                  </div>
                  <div className="text-[11px] text-SlateBlueText dark:text-darktext mt-1 truncate">
                    {st.label_ar || st.label_en || "—"}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {stats.map((st, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-PowderBlueBorder dark:border-dark_border p-4 space-y-3 bg-IcyBreeze/50 dark:bg-dark_input/40"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  value={st.number}
                  onChange={(e) => {
                    const copy = [...stats];
                    copy[idx].number = e.target.value;
                    setStats(copy);
                  }}
                  placeholder="2500+"
                  className="w-36 rounded-lg border border-primary/40 bg-white dark:bg-darkmode px-3 py-2 text-lg font-bold text-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setStats(stats.filter((_, i) => i !== idx))}
                  className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  value={st.label_ar}
                  onChange={(e) => {
                    const copy = [...stats];
                    copy[idx].label_ar = e.target.value;
                    setStats(copy);
                  }}
                  dir="rtl"
                  placeholder={t("cms.highlights.arLabel")}
                  className={inputCls}
                />
                <input
                  value={st.label_en}
                  onChange={(e) => {
                    const copy = [...stats];
                    copy[idx].label_en = e.target.value;
                    setStats(copy);
                  }}
                  placeholder={t("cms.highlights.enLabel")}
                  className={inputCls}
                />
              </div>
            </div>
          ))}
          </div>
        </div>
      </section>

      {/* Video Stories */}
      <section className="bg-white dark:bg-darkmode rounded-xl shadow-sm p-6 border border-PowderBlueBorder dark:border-dark_border space-y-4">
        <div className="flex items-center justify-between border-b border-PowderBlueBorder dark:border-dark_border pb-3">
          <h2 className="text-lg font-bold text-MidnightNavyText dark:text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-primary" />
            {t("cms.highlights.storiesTitle")}
          </h2>
          <button
            type="button"
            onClick={() =>
              setStories([...stories, { title_ar: "", title_en: "", url: "", thumb: "" }])
            }
            className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-semibold text-xs flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> {t("cms.highlights.addStory")}
          </button>
        </div>

        <div className="space-y-4">
          {stories.map((story, idx) => {
            const code = getPlatformCode(story.url);
            const preview = story.thumb || getYouTubeThumb(story.url);
            return (
              <div
                key={idx}
                className="rounded-xl border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze/50 dark:bg-dark_input/40 p-4 flex flex-col lg:flex-row gap-4 items-start"
              >
                <div className="w-full lg:w-24 h-32 rounded-lg overflow-hidden bg-MidnightNavyText border border-PowderBlueBorder dark:border-dark_border shrink-0 relative flex items-center justify-center">
                  {preview ? (
                    <img src={preview} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Play className="w-6 h-6 text-white/50" />
                  )}
                  <span className="absolute top-1.5 left-1.5 text-[10px] font-bold px-2 py-0.5 rounded bg-primary text-white">
                    {code}
                  </span>
                </div>

                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                  <input
                    value={story.title_ar}
                    onChange={(e) => {
                      const copy = [...stories];
                      copy[idx].title_ar = e.target.value;
                      setStories(copy);
                    }}
                    dir="rtl"
                    placeholder={t("cms.highlights.arTitle")}
                    className={inputCls}
                  />
                  <input
                    value={story.title_en}
                    onChange={(e) => {
                      const copy = [...stories];
                      copy[idx].title_en = e.target.value;
                      setStories(copy);
                    }}
                    placeholder={t("cms.highlights.enTitle")}
                    className={inputCls}
                  />
                  <input
                    value={story.url}
                    onChange={(e) => {
                      const copy = [...stories];
                      copy[idx].url = e.target.value;
                      setStories(copy);
                    }}
                    placeholder={t("cms.highlights.videoUrl")}
                    className={inputCls}
                  />
                  <CloudinaryImageField
                    value={story.thumb}
                    onChange={(url) => {
                      const copy = [...stories];
                      copy[idx].thumb = url;
                      setStories(copy);
                    }}
                    folder="highlights"
                    placeholder={t("cms.highlights.thumbUrl")}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setStories(stories.filter((_, i) => i !== idx))}
                  className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg self-end lg:self-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </form>
  );
}
