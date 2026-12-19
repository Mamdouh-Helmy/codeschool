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

// ─── Sticker tokens (same family as Curriculum / About) ───────────────────────
const PALETTE = ["#FFB9A0", "#FEAF00", "#FF6700", "#8FD1C9"];
const INK = "#00303A";

const LINE = "border-secondary dark:border-[#3b4551]";
const LINE_INK = "border-secondary dark:border-[#05080d]";
const DASH = "border-slate-300 dark:border-[#2b333d]";

const FOCUS =
  "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary";

const CARD = `rounded-2xl border-2 ${LINE} bg-white shadow-sticker dark:bg-darklight dark:shadow-[5px_5px_0_0_#0d5f6e]`;
const ROW = `rounded-xl border-2 ${LINE} bg-white p-4 dark:bg-darkmode`;

const INPUT = `w-full rounded-xl border-2 ${LINE} bg-white px-3.5 py-2 text-sm font-semibold text-secondary outline-none transition placeholder:text-slate-400 focus:bg-[#FFF4E3] focus:ring-4 focus:ring-[#FEAF00]/60 dark:bg-darkmode dark:text-white dark:placeholder:text-darksubtle dark:focus:border-[#FEAF00] dark:focus:bg-darklight dark:focus:ring-[#FEAF00]/30`;

const BTN_PRIMARY = `inline-flex items-center gap-2 rounded-xl border-2 ${LINE_INK} bg-primary px-5 py-2.5 text-sm font-black text-[#00303A] shadow-sticker-sm transition-all duration-150 hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-60 dark:shadow-[3px_3px_0_0_#0d5f6e] ${FOCUS}`;
const BTN_ADD = `inline-flex items-center gap-1.5 rounded-xl border-2 ${LINE_INK} bg-[#FEAF00] px-3 py-1.5 text-xs font-black text-[#00303A] transition hover:-translate-y-0.5 ${FOCUS}`;
const BTN_GHOST = `inline-flex items-center gap-2 rounded-xl border-2 ${LINE} bg-white px-4 py-2.5 text-sm font-extrabold text-secondary transition hover:bg-[#FEAF00] dark:bg-darkmode dark:text-white dark:hover:bg-darklight ${FOCUS}`;
const BTN_DEL = `rounded-lg border-2 border-transparent p-2 text-rose-600 transition hover:border-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:border-rose-400/60 dark:hover:bg-rose-500/10 ${FOCUS}`;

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

  const patchStat = (idx: number, patch: Partial<StatRow>) =>
    setStats((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  const patchStory = (idx: number, patch: Partial<StoryRow>) =>
    setStories((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));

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
      <div className="flex items-center justify-center p-12">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-secondary/20 border-t-primary dark:border-white/10 dark:border-t-primary" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header */}
      <div className={`p-5 sm:p-6 ${CARD}`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 bg-[#FEAF00] ${LINE_INK}`}
              style={{ color: INK }}
            >
              <Video className="h-6 w-6" />
            </span>
            <div className="space-y-1">
              <h1 className="text-2xl font-black text-secondary dark:text-white">
                {t("cms.highlights.title")}
              </h1>
              <p className="max-w-2xl text-sm font-semibold text-secondary/70 dark:text-darkmuted">
                {t("cms.highlights.subtitle")}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a href="/" target="_blank" rel="noopener noreferrer" className={BTN_GHOST}>
              <ExternalLink className="h-4 w-4 text-primary" />
              {t("cms.common.viewPage")}
            </a>
            <button type="submit" disabled={saving} className={BTN_PRIMARY}>
              <Save className="h-4 w-4" />
              {saving ? t("cms.common.saving") : t("cms.common.saveChanges")}
            </button>
          </div>
        </div>
      </div>

      {/* Counters: live preview + editor */}
      <section className={`space-y-5 p-5 sm:p-6 ${CARD}`}>
        <div className={`flex items-center justify-between border-b-2 border-dashed pb-3 ${DASH}`}>
          <h2 className="flex items-center gap-2.5 text-lg font-black text-secondary dark:text-white">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 bg-[#8FD1C9] ${LINE_INK}`}
              style={{ color: INK }}
            >
              <BarChart3 className="h-4 w-4" />
            </span>
            {t("cms.highlights.countersTitle")}
          </h2>
          <button
            type="button"
            onClick={() => setStats([...stats, { number: "", label_ar: "", label_en: "" }])}
            className={BTN_ADD}
          >
            <Plus className="h-3.5 w-3.5" /> {t("cms.highlights.addCounter")}
          </button>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
          {/* Live 2x2 preview */}
          <div className="xl:col-span-4" dir="ltr">
            <div className="grid grid-cols-2 gap-3">
              {stats.slice(0, 4).map((st, i) => (
                <div
                  key={i}
                  className={`rounded-xl border-2 p-3 text-center ${LINE_INK}`}
                  style={{ backgroundColor: PALETTE[i % PALETTE.length], color: INK }}
                >
                  <div className="text-2xl font-black tabular-nums">{st.number || "0+"}</div>
                  <div className="mt-1 truncate text-[11px] font-extrabold">
                    {st.label_ar || st.label_en || "—"}
                  </div>
                </div>
              ))}
              {stats.length === 0 && (
                <div
                  className={`col-span-2 rounded-xl border-2 border-dashed p-6 text-center text-xs font-extrabold text-secondary/60 dark:text-darkmuted ${LINE}`}
                >
                  —
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:col-span-8">
            {stats.map((st, idx) => (
              <div key={idx} className={`${ROW} space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <input
                    value={st.number}
                    onChange={(e) => patchStat(idx, { number: e.target.value })}
                    placeholder="2500+"
                    dir="ltr"
                    className={`w-36 rounded-xl border-2 bg-white px-3 py-2 text-lg font-black tabular-nums text-primary outline-none transition focus:ring-4 focus:ring-[#FEAF00]/60 dark:bg-darklight dark:focus:ring-[#FEAF00]/30 ${LINE_INK}`}
                  />
                  <button
                    type="button"
                    aria-label="Delete"
                    onClick={() => setStats(stats.filter((_, i) => i !== idx))}
                    className={BTN_DEL}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    value={st.label_ar}
                    onChange={(e) => patchStat(idx, { label_ar: e.target.value })}
                    dir="rtl"
                    placeholder={t("cms.highlights.arLabel")}
                    className={INPUT}
                  />
                  <input
                    value={st.label_en}
                    onChange={(e) => patchStat(idx, { label_en: e.target.value })}
                    placeholder={t("cms.highlights.enLabel")}
                    className={INPUT}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Video stories */}
      <section className={`space-y-4 p-5 sm:p-6 ${CARD}`}>
        <div className={`flex items-center justify-between border-b-2 border-dashed pb-3 ${DASH}`}>
          <h2 className="flex items-center gap-2.5 text-lg font-black text-secondary dark:text-white">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 bg-[#FFB9A0] ${LINE_INK}`}
              style={{ color: INK }}
            >
              <Video className="h-4 w-4" />
            </span>
            {t("cms.highlights.storiesTitle")}
          </h2>
          <button
            type="button"
            onClick={() =>
              setStories([...stories, { title_ar: "", title_en: "", url: "", thumb: "" }])
            }
            className={BTN_ADD}
          >
            <Plus className="h-3.5 w-3.5" /> {t("cms.highlights.addStory")}
          </button>
        </div>

        <div className="space-y-4">
          {stories.map((story, idx) => {
            const code = getPlatformCode(story.url);
            const preview = story.thumb || getYouTubeThumb(story.url);
            return (
              <div
                key={idx}
                className={`${ROW} flex flex-col items-start gap-4 lg:flex-row`}
              >
                <div
                  className={`relative flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 bg-secondary lg:w-24 ${LINE_INK}`}
                >
                  {preview ? (
                    <img src={preview} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Play className="h-6 w-6 text-white/60" />
                  )}
                  <span
                    className={`absolute left-1.5 top-1.5 rounded-md border-2 bg-[#FEAF00] px-1.5 text-[10px] font-black text-[#00303A] ${LINE_INK}`}
                  >
                    {code}
                  </span>
                </div>

                <div className="grid w-full flex-1 grid-cols-1 gap-3 md:grid-cols-2">
                  <input
                    value={story.title_ar}
                    onChange={(e) => patchStory(idx, { title_ar: e.target.value })}
                    dir="rtl"
                    placeholder={t("cms.highlights.arTitle")}
                    className={INPUT}
                  />
                  <input
                    value={story.title_en}
                    onChange={(e) => patchStory(idx, { title_en: e.target.value })}
                    placeholder={t("cms.highlights.enTitle")}
                    className={INPUT}
                  />
                  <input
                    value={story.url}
                    onChange={(e) => patchStory(idx, { url: e.target.value })}
                    dir="ltr"
                    placeholder={t("cms.highlights.videoUrl")}
                    className={INPUT}
                  />
                  <CloudinaryImageField
                    value={story.thumb}
                    onChange={(url) => patchStory(idx, { thumb: url })}
                    folder="highlights"
                    placeholder={t("cms.highlights.thumbUrl")}
                  />
                </div>

                <button
                  type="button"
                  aria-label="Delete"
                  onClick={() => setStories(stories.filter((_, i) => i !== idx))}
                  className={`${BTN_DEL} self-end lg:self-center`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </form>
  );
}