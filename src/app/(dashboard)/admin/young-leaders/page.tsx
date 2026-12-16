"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Users, X, Star } from "lucide-react";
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
      const url = editing
        ? `/api/young-leaders/${editing._id}`
        : "/api/young-leaders";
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

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 border border-slate-700 p-6 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-orange-500/20 text-orange-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Young Tech Leaders</h1>
            <p className="text-sm text-slate-300">
              Manage the featured students shown in the Young Tech Leaders section.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition"
        >
          <Plus className="w-4 h-4" /> Add Student
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg">
              {editing ? "Edit Student" : "New Young Tech Leader"}
            </h2>
            <button type="button" onClick={() => setShowForm(false)}>
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Student Name *"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Role / Track (e.g. Python Developer)"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
              placeholder="Age (e.g. 12)"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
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
              placeholder="Intro Video / YouTube URL (optional)"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={form.portfolioLink}
              onChange={(e) => setForm({ ...form, portfolioLink: e.target.value })}
              placeholder="Portfolio URL (optional)"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Short Bio / Achievement"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                />
                Featured on Homepage
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                Order:
                <input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                  className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-sm"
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
                className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold disabled:opacity-50"
              >
                {saving ? "Saving..." : editing ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-slate-400">Loading students...</p>
      ) : leaders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-slate-500">
          No students added yet. Click &quot;Add Student&quot; to feature Young Tech Leaders.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {leaders.map((l) => (
            <div
              key={l._id}
              className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-sm flex flex-col"
            >
              <div className="h-48 bg-slate-100 dark:bg-slate-800 relative">
                {l.image ? (
                  <img
                    src={l.image}
                    alt={l.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-orange-500/50">
                    {l.name.charAt(0)}
                  </div>
                )}
                {l.featured && (
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-orange-500 text-white px-2.5 py-0.5 text-xs font-medium">
                    <Star className="w-3 h-3 fill-current" /> Featured
                  </span>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                    {l.name}
                  </h3>
                  <p className="text-xs text-orange-500 font-medium">
                    {l.title || "Young Tech Leader"} {l.age ? `• ${l.age} yrs` : ""}
                  </p>
                  {l.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {l.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => openEdit(l)}
                    className="p-2 rounded-lg text-slate-500 hover:text-orange-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(l._id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
