"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Users,
  X,
  Star,
  ExternalLink,
  Search,
  Loader2,
  Award,
} from "lucide-react";
import CloudinaryImageField from "@/components/Admin/CloudinaryImageField";

interface Leader {
  _id: string;
  name: string;
  title?: string;
  age?: string;
  description?: string;
  image?: string;
  video?: string;
  portfolioLink?: string;
  featured?: boolean;
  order?: number;
}

const EMPTY_FORM = {
  name: "",
  title: "",
  age: "",
  description: "",
  image: "",
  video: "",
  portfolioLink: "",
  featured: true,
  order: 0,
};

export default function AdminYoungLeadersPage() {
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Leader | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/young-leaders", { cache: "no-store" });
      const json = await res.json();
      if (json.success) setLeaders(json.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, order: leaders.length });
    setShowForm(true);
  };

  const openEdit = (l: Leader) => {
    setEditing(l);
    setForm({
      name: l.name || "",
      title: l.title || "",
      age: l.age || "",
      description: l.description || "",
      image: l.image || "",
      video: l.video || "",
      portfolioLink: l.portfolioLink || "",
      featured: l.featured !== false,
      order: l.order ?? 0,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const url = editing ? `/api/young-leaders/${editing._id}` : "/api/young-leaders";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowForm(false);
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this young leader?")) return;
    const res = await fetch(`/api/young-leaders/${id}`, { method: "DELETE" });
    if (res.ok) await load();
  };

  const filtered = leaders.filter((l) =>
    `${l.name} ${l.title || ""}`.toLowerCase().includes(search.toLowerCase()),
  );
  const featuredCount = leaders.filter((l) => l.featured !== false).length;

  const inputCls =
    "w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition";

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061822] via-[#0c2635] to-[#121826] border border-white/10 p-6 sm:p-8 text-white shadow-xl">
        <div className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 border border-primary/30 px-3 py-1 text-xs font-semibold text-primary">
              <Award className="w-3.5 h-3.5" /> Featured Students
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Young Tech Leaders
            </h1>
            <p className="text-sm text-slate-300">
              Showcase outstanding kids &amp; teens in the &quot;Meet Our Young Tech Leaders&quot; section.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-4 rounded-2xl bg-black/30 border border-white/10 px-4 py-2 text-xs">
              <div>
                <span className="text-slate-400">Total:</span>{" "}
                <strong className="text-white">{leaders.length}</strong>
              </div>
              <div className="h-4 w-px bg-white/15" />
              <div>
                <span className="text-slate-400">Featured:</span>{" "}
                <strong className="text-primary">{featuredCount}</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-amber-500 hover:brightness-110 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/25 transition"
            >
              <Plus className="w-4 h-4" /> Add Student
            </button>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students by name or track..."
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Create/Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-primary/30 bg-white dark:bg-slate-900 p-6 space-y-5 shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="font-bold text-lg text-slate-900 dark:text-white">
              {editing ? "Edit Student Profile" : "Add New Young Tech Leader"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col md:flex-row gap-5 items-start">
            {/* Live Photo Preview */}
            <div className="w-28 h-28 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 shrink-0 flex items-center justify-center">
              {form.image ? (
                <img src={form.image} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <Users className="w-8 h-8 text-slate-400" />
              )}
            </div>

            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3.5 w-full">
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Student Name *"
                className={inputCls}
              />
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Role / Track (e.g. AI & Python)"
                className={inputCls}
              />
              <input
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder="Age (e.g. 12)"
                className={inputCls}
              />
              <CloudinaryImageField
                value={form.image}
                onChange={(url) => setForm({ ...form, image: url })}
                folder="young-leaders"
                placeholder="Student Photo URL"
              />
              <input
                value={form.video}
                onChange={(e) => setForm({ ...form, video: e.target.value })}
                placeholder="Intro Video / YouTube URL"
                className={inputCls}
              />
              <input
                value={form.portfolioLink}
                onChange={(e) => setForm({ ...form, portfolioLink: e.target.value })}
                placeholder="Portfolio Link (/portfolio/...)"
                className={inputCls}
              />
            </div>
          </div>

          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Short Bio or Achievement..."
            className={inputCls}
          />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-5">
              <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="accent-primary w-4 h-4"
                />
                Featured on Homepage
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-medium">
                Order:
                <input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                  className="w-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1 text-sm"
                />
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-bold disabled:opacity-50"
              >
                {saving ? "Saving..." : editing ? "Update Student" : "Create Student"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Grid */}
      {loading ? (
        <div className="p-10 flex items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span>Loading Young Tech Leaders...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-12 text-center text-slate-400">
          {leaders.length === 0
            ? 'No students added yet. Click "Add Student" to feature Young Tech Leaders.'
            : "No matching students found."}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((l) => (
            <div
              key={l._id}
              className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm hover:shadow-xl hover:border-primary/40 transition-all flex flex-col"
            >
              <div className="relative h-52 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                {l.image ? (
                  <img
                    src={l.image}
                    alt={l.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary/20 to-amber-500/10 flex items-center justify-center text-5xl font-extrabold text-primary/60">
                    {l.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent" />
                {l.featured && (
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-primary text-white px-3 py-1 text-[11px] font-bold shadow">
                    <Star className="w-3 h-3 fill-current" /> Featured
                  </span>
                )}
                {l.age && (
                  <span className="absolute top-3 right-3 rounded-full bg-black/55 backdrop-blur text-white px-2.5 py-1 text-[11px] font-medium">
                    {l.age} yrs
                  </span>
                )}
                <div className="absolute bottom-3 left-4 right-4">
                  <h3 className="font-bold text-lg text-white truncate">{l.name}</h3>
                  <p className="text-xs text-amber-300 font-medium truncate">
                    {l.title || "Young Tech Leader"}
                  </p>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[2rem]">
                  {l.description || "Outstanding young coder at Code School."}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  {l.portfolioLink ? (
                    <a
                      href={l.portfolioLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      <span>Portfolio</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-slate-400">Order #{l.order ?? 0}</span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(l)}
                      className="p-2 rounded-xl text-slate-500 hover:text-primary hover:bg-primary/10 transition"
                      title="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(l._id)}
                      className="p-2 rounded-xl text-slate-500 hover:text-red-500 hover:bg-red-500/10 transition"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
