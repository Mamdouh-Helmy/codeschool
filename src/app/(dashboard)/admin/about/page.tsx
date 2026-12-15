"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Save } from "lucide-react";

interface StatItem {
  label: string;
  value: string;
}

interface LeaderItem {
  name: string;
  role: string;
  image: string;
  age: string;
}

interface ProjectItem {
  title: string;
  studentName: string;
  image: string;
  videoUrl: string;
  platform: string;
}

interface HighlightItem {
  title: string;
  platform: string;
  videoUrl: string;
  thumbnail: string;
}

export default function AdminAboutPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [storyTitle, setStoryTitle] = useState("");
  const [storyText, setStoryText] = useState("");
  const [stats, setStats] = useState<StatItem[]>([]);
  const [youngLeaders, setYoungLeaders] = useState<LeaderItem[]>([]);
  const [showcaseProjects, setShowcaseProjects] = useState<ProjectItem[]>([]);
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);

  useEffect(() => {
    fetch("/api/about", { cache: "no-store" })
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setHeroTitle(res.data.heroTitle || "");
          setHeroSubtitle(res.data.heroSubtitle || "");
          setStoryTitle(res.data.storyTitle || "");
          setStoryText(res.data.storyText || "");
          setStats(res.data.stats || []);
          setYoungLeaders(res.data.youngLeaders || []);
          setShowcaseProjects(res.data.showcaseProjects || []);
          setHighlights(res.data.highlights || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/about", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          heroTitle,
          heroSubtitle,
          storyTitle,
          storyText,
          stats,
          youngLeaders,
          showcaseProjects,
          highlights,
        }),
      });
      const json = await res.json();
      setMessage(json.success ? "Saved successfully!" : json.message || "Error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-slate-400">Loading About settings...</div>;
  }

  return (
    <form onSubmit={handleSave} className="p-6 max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          About Page &amp; Showcase Management
        </h1>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving..." : "Save Changes"}</span>
        </button>
      </div>

      {message && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-4 py-2.5 text-sm">
          {message}
        </div>
      )}

      {/* Hero & Story */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h2 className="font-bold text-lg">Hero &amp; Story</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            value={heroTitle}
            onChange={(e) => setHeroTitle(e.target.value)}
            placeholder="Hero Title"
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={storyTitle}
            onChange={(e) => setStoryTitle(e.target.value)}
            placeholder="Story Title"
            className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <textarea
          rows={2}
          value={heroSubtitle}
          onChange={(e) => setHeroSubtitle(e.target.value)}
          placeholder="Hero Subtitle"
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
        />
        <textarea
          rows={3}
          value={storyText}
          onChange={(e) => setStoryText(e.target.value)}
          placeholder="Story Content"
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
        />
      </section>

      {/* Stats */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg">Stats</h2>
          <button
            type="button"
            onClick={() => setStats([...stats, { label: "", value: "" }])}
            className="inline-flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Add Stat
          </button>
        </div>
        {stats.map((st, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <input
              type="text"
              value={st.value}
              onChange={(e) => {
                const copy = [...stats];
                copy[idx].value = e.target.value;
                setStats(copy);
              }}
              placeholder="+2500"
              className="w-32 rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={st.label}
              onChange={(e) => {
                const copy = [...stats];
                copy[idx].label = e.target.value;
                setStats(copy);
              }}
              placeholder="أولياء أمور راضون"
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => setStats(stats.filter((_, i) => i !== idx))}
              className="text-red-500 p-2"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </section>

      {/* Young Tech Leaders (Students) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg">
            Young Tech Leaders (الطلاب - قادة التكنولوجيا الصغار)
          </h2>
          <button
            type="button"
            onClick={() =>
              setYoungLeaders([
                ...youngLeaders,
                { name: "", role: "", image: "", age: "" },
              ])
            }
            className="inline-flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Add Student
          </button>
        </div>
        {youngLeaders.map((item, idx) => (
          <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
            <input
              type="text"
              value={item.name}
              onChange={(e) => {
                const copy = [...youngLeaders];
                copy[idx].name = e.target.value;
                setYoungLeaders(copy);
              }}
              placeholder="Student Name"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={item.role}
              onChange={(e) => {
                const copy = [...youngLeaders];
                copy[idx].role = e.target.value;
                setYoungLeaders(copy);
              }}
              placeholder="Title / Track"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={item.age}
              onChange={(e) => {
                const copy = [...youngLeaders];
                copy[idx].age = e.target.value;
                setYoungLeaders(copy);
              }}
              placeholder="Age"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={item.image}
              onChange={(e) => {
                const copy = [...youngLeaders];
                copy[idx].image = e.target.value;
                setYoungLeaders(copy);
              }}
              placeholder="Photo URL"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() =>
                setYoungLeaders(youngLeaders.filter((_, i) => i !== idx))
              }
              className="text-red-500 p-2 justify-self-start"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </section>

      {/* Student Projects Showcase */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg">
            Student Projects Showcase (مشاريع الطلاب)
          </h2>
          <button
            type="button"
            onClick={() =>
              setShowcaseProjects([
                ...showcaseProjects,
                { title: "", studentName: "", image: "", videoUrl: "", platform: "" },
              ])
            }
            className="inline-flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Add Project
          </button>
        </div>
        {showcaseProjects.map((item, idx) => (
          <div key={idx} className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center">
            <input
              type="text"
              value={item.title}
              onChange={(e) => {
                const copy = [...showcaseProjects];
                copy[idx].title = e.target.value;
                setShowcaseProjects(copy);
              }}
              placeholder="Project Title"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={item.studentName}
              onChange={(e) => {
                const copy = [...showcaseProjects];
                copy[idx].studentName = e.target.value;
                setShowcaseProjects(copy);
              }}
              placeholder="Student Name"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={item.platform}
              onChange={(e) => {
                const copy = [...showcaseProjects];
                copy[idx].platform = e.target.value;
                setShowcaseProjects(copy);
              }}
              placeholder="Platform (Scratch/Web)"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={item.image}
              onChange={(e) => {
                const copy = [...showcaseProjects];
                copy[idx].image = e.target.value;
                setShowcaseProjects(copy);
              }}
              placeholder="Image URL"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={item.videoUrl}
              onChange={(e) => {
                const copy = [...showcaseProjects];
                copy[idx].videoUrl = e.target.value;
                setShowcaseProjects(copy);
              }}
              placeholder="Video URL"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() =>
                setShowcaseProjects(showcaseProjects.filter((_, i) => i !== idx))
              }
              className="text-red-500 p-2 justify-self-start"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </section>

      {/* Highlights */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg">
            Highlights (مدرسة البرمجة في العمل)
          </h2>
          <button
            type="button"
            onClick={() =>
              setHighlights([
                ...highlights,
                { title: "", platform: "YT", videoUrl: "", thumbnail: "" },
              ])
            }
            className="inline-flex items-center gap-1 text-xs bg-slate-800 text-white px-3 py-1.5 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Add Highlight
          </button>
        </div>
        {highlights.map((item, idx) => (
          <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
            <input
              type="text"
              value={item.title}
              onChange={(e) => {
                const copy = [...highlights];
                copy[idx].title = e.target.value;
                setHighlights(copy);
              }}
              placeholder="Title (e.g. حفل التخرج)"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={item.platform}
              onChange={(e) => {
                const copy = [...highlights];
                copy[idx].platform = e.target.value;
                setHighlights(copy);
              }}
              placeholder="YT / FB"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={item.videoUrl}
              onChange={(e) => {
                const copy = [...highlights];
                copy[idx].videoUrl = e.target.value;
                setHighlights(copy);
              }}
              placeholder="Video URL"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={item.thumbnail}
              onChange={(e) => {
                const copy = [...highlights];
                copy[idx].thumbnail = e.target.value;
                setHighlights(copy);
              }}
              placeholder="Thumbnail URL"
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() =>
                setHighlights(highlights.filter((_, i) => i !== idx))
              }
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
