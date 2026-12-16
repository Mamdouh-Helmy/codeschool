"use client";

import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Plus,
  Pencil,
  Trash2,
  Users,
  X,
  Star,
  ExternalLink,
  Search,
  Award,
} from "lucide-react";
import CloudinaryImageField from "@/components/Admin/CloudinaryImageField";
import { useI18n } from "@/i18n/I18nProvider";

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
  const { t } = useI18n();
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
        toast.success(t("cms.common.savedSuccess"));
        setShowForm(false);
        await load();
      } else {
        toast.error(t("cms.common.saveError"));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("cms.leaders.confirmDelete"))) return;
    const res = await fetch(`/api/young-leaders/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success(t("cms.common.savedSuccess"));
      await load();
    }
  };

  const filtered = leaders.filter((l) =>
    `${l.name} ${l.title || ""}`.toLowerCase().includes(search.toLowerCase()),
  );
  const featuredCount = leaders.filter((l) => l.featured !== false).length;

  const inputCls =
    "w-full rounded-lg border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze dark:bg-dark_input px-3.5 py-2.5 text-sm text-MidnightNavyText dark:text-white focus:border-primary focus:outline-none transition";

  return (
    <div className="space-y-6">
      {/* Native Dashboard Header */}
      <div className="bg-white dark:bg-darkmode rounded-2xl shadow-sm p-6 border border-PowderBlueBorder dark:border-dark_border">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-MidnightNavyText dark:text-white">
                {t("cms.leaders.title")}
              </h1>
              <p className="text-sm text-SlateBlueText dark:text-darktext max-w-2xl">
                {t("cms.leaders.subtitle")}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openNew}
              className="bg-primary hover:bg-primary/90 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-all duration-300 shadow-md hover:shadow-lg flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {t("cms.leaders.addStudent")}
            </button>
          </div>
        </div>
      </div>

      {/* Stats + Search */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-darkmode rounded-xl p-4 border border-PowderBlueBorder dark:border-dark_border shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-SlateBlueText dark:text-darktext uppercase tracking-wide">
              {t("cms.leaders.total")}
            </p>
            <p className="text-2xl font-bold text-MidnightNavyText dark:text-white mt-1">
              {leaders.length}
            </p>
          </div>
          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-darkmode rounded-xl p-4 border border-PowderBlueBorder dark:border-dark_border shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-SlateBlueText dark:text-darktext uppercase tracking-wide">
              {t("cms.leaders.featured")}
            </p>
            <p className="text-2xl font-bold text-MidnightNavyText dark:text-white mt-1">
              {featuredCount}
            </p>
          </div>
          <div className="w-10 h-10 bg-ElectricAqua/15 rounded-lg flex items-center justify-center text-ElectricAqua">
            <Star className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-darkmode rounded-xl p-4 border border-PowderBlueBorder dark:border-dark_border shadow-sm flex items-center">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-SlateBlueText absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("cms.leaders.search")}
              className="w-full rounded-lg border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze dark:bg-dark_input ps-9 pe-3 py-2 text-sm text-MidnightNavyText dark:text-white focus:border-primary focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-darkmode rounded-xl p-6 border border-primary/40 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between border-b border-PowderBlueBorder dark:border-dark_border pb-3">
            <h2 className="font-bold text-lg text-MidnightNavyText dark:text-white">
              {editing ? t("cms.leaders.editStudent") : t("cms.leaders.newStudent")}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-SlateBlueText hover:bg-IcyBreeze dark:hover:bg-dark_input"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col md:flex-row gap-5 items-start">
            <div className="w-24 h-24 rounded-xl overflow-hidden bg-IcyBreeze dark:bg-dark_input border border-PowderBlueBorder dark:border-dark_border shrink-0 flex items-center justify-center">
              {form.image ? (
                <img src={form.image} alt="" className="w-full h-full object-cover" />
              ) : (
                <Users className="w-8 h-8 text-SlateBlueText" />
              )}
            </div>

            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3.5 w-full">
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("cms.leaders.name")}
                className={inputCls}
              />
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={t("cms.leaders.track")}
                className={inputCls}
              />
              <input
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder={t("cms.leaders.age")}
                className={inputCls}
              />
              <CloudinaryImageField
                value={form.image}
                onChange={(url) => setForm({ ...form, image: url })}
                folder="young-leaders"
                placeholder={t("cms.leaders.photo")}
              />
              <input
                value={form.video}
                onChange={(e) => setForm({ ...form, video: e.target.value })}
                placeholder={t("cms.leaders.video")}
                className={inputCls}
              />
              <input
                value={form.portfolioLink}
                onChange={(e) => setForm({ ...form, portfolioLink: e.target.value })}
                placeholder={t("cms.leaders.portfolio")}
                className={inputCls}
              />
            </div>
          </div>

          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder={t("cms.leaders.bio")}
            className={inputCls}
          />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-PowderBlueBorder dark:border-dark_border">
            <div className="flex items-center gap-5">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-MidnightNavyText dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="accent-primary w-4 h-4"
                />
                {t("cms.leaders.featuredToggle")}
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-medium text-MidnightNavyText dark:text-white">
                {t("cms.leaders.order")}:
                <input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                  className="w-20 rounded-lg border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze dark:bg-dark_input px-2.5 py-1 text-sm"
                />
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg text-sm text-SlateBlueText hover:bg-IcyBreeze dark:hover:bg-dark_input"
              >
                {t("cms.common.cancel")}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-sm font-semibold disabled:opacity-50"
              >
                {saving ? t("cms.common.saving") : t("cms.common.saveChanges")}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center items-center p-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-darkmode rounded-xl border border-PowderBlueBorder dark:border-dark_border p-12 text-center text-SlateBlueText dark:text-darktext">
          {t("cms.leaders.empty")}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((l) => (
            <div
              key={l._id}
              className="group bg-white dark:bg-darkmode rounded-2xl border border-PowderBlueBorder dark:border-dark_border overflow-hidden shadow-sm hover:shadow-lg hover:border-primary/40 transition-all flex flex-col"
            >
              <div className="relative h-52 bg-IcyBreeze dark:bg-dark_input overflow-hidden">
                {l.image ? (
                  <img
                    src={l.image}
                    alt={l.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-primary/60">
                    {l.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent" />
                {l.featured && (
                  <span className="absolute top-3 start-3 inline-flex items-center gap-1 rounded-full bg-primary text-white px-3 py-1 text-[11px] font-semibold shadow">
                    <Star className="w-3 h-3 fill-current" /> {t("cms.leaders.featured")}
                  </span>
                )}
                {l.age && (
                  <span className="absolute top-3 end-3 rounded-full bg-black/60 backdrop-blur text-white px-2.5 py-1 text-[11px] font-medium">
                    {l.age}
                  </span>
                )}
                <div className="absolute bottom-3 start-4 end-4">
                  <h3 className="font-bold text-lg text-white truncate">{l.name}</h3>
                  <p className="text-xs text-amber-300 font-semibold truncate">{l.title}</p>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <p className="text-xs text-SlateBlueText dark:text-darktext line-clamp-2 min-h-[2rem]">
                  {l.description || "—"}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-PowderBlueBorder dark:border-dark_border">
                  {l.portfolioLink ? (
                    <a
                      href={l.portfolioLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Portfolio</span>
                    </a>
                  ) : (
                    <span className="text-xs text-SlateBlueText">#{l.order ?? 0}</span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(l)}
                      className="p-2 rounded-xl text-SlateBlueText hover:text-primary hover:bg-IcyBreeze dark:hover:bg-dark_input transition"
                      title={t("cms.common.edit")}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(l._id)}
                      className="p-2 rounded-xl text-SlateBlueText hover:text-red-500 hover:bg-red-500/10 transition"
                      title={t("cms.common.delete")}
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
