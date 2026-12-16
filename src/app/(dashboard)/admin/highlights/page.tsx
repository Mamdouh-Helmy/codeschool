"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Save, Video, BarChart3 } from "lucide-react";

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
      setToast(json.success ? "Highlights saved successfully!" : json.message || "Error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-slate-400">Loading Highlights...</div>;

  return (
    <form onSubmit={handleSave} className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 border border-slate-700 p-6 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-orange-500/20 text-orange-400">
            <Video className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Highlights Manager</h1>
            <p className="text-sm text-slate-300">
              Manage the homepage &quot;Code School in Action&quot; video stories and counter stats.
            </p>
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving..." : "Save Changes"}</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-4 py-3 text-sm">
          {toast}
        </div>
      )}

      {/* Stats */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            <BarChart3 className="w-5 h-5 text-orange-500" />
            <span>Highlight Numbers</span>
          </div>
          <button
            type="button"
            onClick={() => setStats([...stats, { number: "", label_ar: "", label_en: "" }])}
            className="inline-flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Add Stat
          </button>
        </div>

        {stats.map((st, idx) => (
          <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
            <input
              value={st.number}
              onChange={(e) => {
                const copy = [...stats];
                copy[idx].number = e.target.value;
                setStats(copy);
              }}
              placeholder="2500+"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={st.label_ar}
              onChange={(e) => {
                const copy = [...stats];
                copy[idx].label_ar = e.target.value;
                setStats(copy);
              }}
              placeholder="Arabic Label"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={st.label_en}
              onChange={(e) => {
                const copy = [...stats];
                copy[idx].label_en = e.target.value;
                setStats(copy);
              }}
              placeholder="English Label"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => setStats(stats.filter((_, i) => i !== idx))}
              className="text-red-500 p-2 justify-self-start"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </section>

      {/* Stories */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            <Video className="w-5 h-5 text-orange-500" />
            <span>Video Stories (YouTube / Facebook / Instagram)</span>
          </div>
          <button
            type="button"
            onClick={() =>
              setStories([...stories, { title_ar: "", title_en: "", url: "", thumb: "" }])
            }
            className="inline-flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Add Video Story
          </button>
        </div>

        {stories.map((story, idx) => (
          <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-center">
            <input
              value={story.title_ar}
              onChange={(e) => {
                const copy = [...stories];
                copy[idx].title_ar = e.target.value;
                setStories(copy);
              }}
              placeholder="Arabic Title"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={story.title_en}
              onChange={(e) => {
                const copy = [...stories];
                copy[idx].title_en = e.target.value;
                setStories(copy);
              }}
              placeholder="English Title"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={story.url}
              onChange={(e) => {
                const copy = [...stories];
                copy[idx].url = e.target.value;
                setStories(copy);
              }}
              placeholder="Video URL (YT/FB/IG)"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={story.thumb}
              onChange={(e) => {
                const copy = [...stories];
                copy[idx].thumb = e.target.value;
                setStories(copy);
              }}
              placeholder="Thumbnail URL (optional)"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => setStories(stories.filter((_, i) => i !== idx))}
              className="text-red-500 p-2 justify-self-start"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </section>
    </form>
  );
}
