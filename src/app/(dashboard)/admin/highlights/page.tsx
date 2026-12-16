"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Save,
  Video,
  BarChart3,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Play,
} from "lucide-react";
import CloudinaryImageField from "@/components/Admin/CloudinaryImageField";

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

function getPlatformBadge(url: string) {
  if (url.includes("facebook.com")) return { code: "FB", cls: "bg-blue-500/15 text-blue-400 border-blue-500/30" };
  if (url.includes("instagram.com")) return { code: "IG", cls: "bg-pink-500/15 text-pink-400 border-pink-500/30" };
  return { code: "YT", cls: "bg-red-500/15 text-red-400 border-red-500/30" };
}

function getYouTubeThumb(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:shorts\/|embed\/|watch\?v=))([\w-]{11})/);
  return m ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : null;
}

export default function AdminHighlightsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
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
    setToast("");
    try {
      const res = await fetch("/api/highlights", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stats, stories }),
      });
      const json = await res.json();
      setToast(json.success ? "Highlights saved and synced with homepage!" : json.message || "Error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 flex items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
        <span>Loading Highlights studio...</span>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition";

  return (
    <form onSubmit={handleSave} className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061822] via-[#0c2635] to-[#121826] border border-white/10 p-6 sm:p-8 text-white shadow-xl">
        <div className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 border border-primary/30 px-3 py-1 text-xs font-semibold text-primary">
              <Video className="w-3.5 h-3.5" /> Homepage Spotlight
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Highlights Manager
            </h1>
            <p className="text-sm text-slate-300">
              Control &quot;Code School in Action&quot; counters and vertical video stories (YouTube Shorts, FB &amp; IG Reels).
            </p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2.5 text-xs font-semibold text-white transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Homepage</span>
            </a>
            <button
              type="submit"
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
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 dark:text-emerald-400 px-4 py-3 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Stats Grid */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-slate-900 dark:text-white">Highlight Counters</h2>
              <p className="text-xs text-slate-400">Displayed in the 2x2 grid next to the video stage.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStats([...stats, { number: "", label_ar: "", label_en: "" }])}
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-primary/15 text-primary hover:bg-primary/25 px-3.5 py-2 rounded-xl transition"
          >
            <Plus className="w-3.5 h-3.5" /> Add Counter
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stats.map((st, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 space-y-3"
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
                  className="w-36 rounded-xl border border-primary/40 bg-white dark:bg-slate-900 px-3 py-2 text-lg font-extrabold text-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setStats(stats.filter((_, i) => i !== idx))}
                  className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition"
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
                  placeholder="النص بالعربية"
                  className={inputCls}
                />
                <input
                  value={st.label_en}
                  onChange={(e) => {
                    const copy = [...stats];
                    copy[idx].label_en = e.target.value;
                    setStats(copy);
                  }}
                  placeholder="English Label"
                  className={inputCls}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Video Stories */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-slate-900 dark:text-white">Video Stories</h2>
              <p className="text-xs text-slate-400">Upload custom thumbnails via Cloudinary or use automatic YouTube posters.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setStories([...stories, { title_ar: "", title_en: "", url: "", thumb: "" }])
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold bg-primary/15 text-primary hover:bg-primary/25 px-3.5 py-2 rounded-xl transition"
          >
            <Plus className="w-3.5 h-3.5" /> Add Story
          </button>
        </div>

        <div className="space-y-4">
          {stories.map((story, idx) => {
            const badge = getPlatformBadge(story.url);
            const preview = story.thumb || getYouTubeThumb(story.url);
            return (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 flex flex-col lg:flex-row gap-4 items-start"
              >
                {/* Preview Thumbnail */}
                <div className="w-full lg:w-28 h-36 rounded-xl overflow-hidden bg-slate-900 border border-slate-700/60 shrink-0 relative flex items-center justify-center">
                  {preview ? (
                    <img src={preview} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Play className="w-6 h-6 text-slate-500" />
                  )}
                  <span
                    className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-md border ${badge.cls}`}
                  >
                    {badge.code}
                  </span>
                </div>

                {/* Fields */}
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                  <input
                    value={story.title_ar}
                    onChange={(e) => {
                      const copy = [...stories];
                      copy[idx].title_ar = e.target.value;
                      setStories(copy);
                    }}
                    dir="rtl"
                    placeholder="العنوان بالعربية"
                    className={inputCls}
                  />
                  <input
                    value={story.title_en}
                    onChange={(e) => {
                      const copy = [...stories];
                      copy[idx].title_en = e.target.value;
                      setStories(copy);
                    }}
                    placeholder="English Title"
                    className={inputCls}
                  />
                  <input
                    value={story.url}
                    onChange={(e) => {
                      const copy = [...stories];
                      copy[idx].url = e.target.value;
                      setStories(copy);
                    }}
                    placeholder="Video URL (YouTube Shorts / FB Reel / IG Reel)"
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
                    placeholder="Custom Thumbnail URL"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setStories(stories.filter((_, i) => i !== idx))}
                  className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition self-end lg:self-center"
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
