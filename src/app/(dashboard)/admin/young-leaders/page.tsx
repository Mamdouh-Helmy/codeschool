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

// ─── Sticker tokens (same family as Curriculum / About) ───────────────────────
const PALETTE = ["#FFB9A0", "#FEAF00", "#FF6700", "#8FD1C9"];
const INK = "#00303A";

const LINE = "border-secondary dark:border-[#3b4551]";
const LINE_INK = "border-secondary dark:border-[#05080d]";
const DASH = "border-slate-300 dark:border-[#2b333d]";

const FOCUS =
  "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary";

const CARD = `rounded-2xl border-2 ${LINE} bg-white shadow-sticker dark:bg-darklight dark:shadow-[5px_5px_0_0_#0d5f6e]`;

const PRESS =
  "transition-all duration-150 hover:-translate-y-1 hover:shadow-[8px_8px_0_0_#004d59] dark:hover:shadow-[8px_8px_0_0_#0d5f6e] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none";

const INPUT = `w-full rounded-xl border-2 ${LINE} bg-white px-3.5 py-2 text-sm font-semibold text-secondary outline-none transition placeholder:text-slate-400 focus:bg-[#FFF4E3] focus:ring-4 focus:ring-[#FEAF00]/60 dark:bg-darkmode dark:text-white dark:placeholder:text-darksubtle dark:focus:border-[#FEAF00] dark:focus:bg-darklight dark:focus:ring-[#FEAF00]/30`;

const BTN_PRIMARY = `inline-flex items-center gap-2 rounded-xl border-2 ${LINE_INK} bg-primary px-5 py-2.5 text-sm font-black text-[#00303A] shadow-sticker-sm transition-all duration-150 hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-60 dark:shadow-[3px_3px_0_0_#0d5f6e] ${FOCUS}`;
const BTN_GHOST = `inline-flex items-center gap-1.5 rounded-xl border-2 ${LINE} bg-white px-4 py-2 text-sm font-extrabold text-secondary transition hover:bg-[#FEAF00] dark:bg-darkmode dark:text-white dark:hover:bg-darklight ${FOCUS}`;
const BTN_ICON = `rounded-lg border-2 border-transparent p-2 text-secondary transition hover:border-secondary hover:bg-[#FEAF00] dark:text-white dark:hover:border-[#3b4551] dark:hover:bg-darkmode ${FOCUS}`;
const BTN_DEL = `rounded-lg border-2 border-transparent p-2 text-rose-600 transition hover:border-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:border-rose-400/60 dark:hover:bg-rose-500/10 ${FOCUS}`;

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`p-5 sm:p-6 ${CARD}`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 bg-[#FEAF00] ${LINE_INK}`}
              style={{ color: INK }}
            >
              <Award className="h-6 w-6" />
            </span>
            <div className="space-y-1">
              <h1 className="text-2xl font-black text-secondary dark:text-white">
                {t("cms.leaders.title")}
              </h1>
              <p className="max-w-2xl text-sm font-semibold text-secondary/70 dark:text-darkmuted">
                {t("cms.leaders.subtitle")}
              </p>
            </div>
          </div>
          <button type="button" onClick={openNew} className={BTN_PRIMARY}>
            <Plus className="h-4 w-4" />
            {t("cms.leaders.addStudent")}
          </button>
        </div>
      </div>

      {/* Stats + Search */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { label: t("cms.leaders.total"), value: leaders.length, icon: Users, fill: PALETTE[3] },
          { label: t("cms.leaders.featured"), value: featuredCount, icon: Star, fill: PALETTE[0] },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`flex items-center justify-between p-4 ${CARD}`}>
              <div>
                <p className="text-xs font-extrabold text-secondary/70 dark:text-darkmuted">
                  {s.label}
                </p>
                <p className="mt-1 text-3xl font-black tabular-nums text-secondary dark:text-white">
                  {s.value}
                </p>
              </div>
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 ${LINE_INK}`}
                style={{ backgroundColor: s.fill, color: INK }}
              >
                <Icon className="h-5 w-5" />
              </span>
            </div>
          );
        })}

        <div className={`flex items-center p-4 ${CARD}`}>
          <div className="relative w-full">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary/60 dark:text-darkmuted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("cms.leaders.search")}
              className={`${INPUT} ps-9`}
            />
          </div>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className={`space-y-5 p-5 sm:p-6 ${CARD}`}>
          <div className={`flex items-center justify-between border-b-2 border-dashed pb-3 ${DASH}`}>
            <h2 className="text-lg font-black text-secondary dark:text-white">
              {editing ? t("cms.leaders.editStudent") : t("cms.leaders.newStudent")}
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => setShowForm(false)}
              className={BTN_ICON}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-col items-start gap-5 md:flex-row">
            <div
              className={`flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 bg-[#FFF4E3] dark:bg-darkmode ${LINE}`}
            >
              {form.image ? (
                <img src={form.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <Users className="h-8 w-8 text-secondary/50 dark:text-darkmuted" />
              )}
            </div>

            <div className="grid w-full flex-1 grid-cols-1 gap-3.5 md:grid-cols-3">
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("cms.leaders.name")}
                className={INPUT}
              />
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={t("cms.leaders.track")}
                className={INPUT}
              />
              <input
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder={t("cms.leaders.age")}
                className={INPUT}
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
                className={INPUT}
              />
              <input
                value={form.portfolioLink}
                onChange={(e) => setForm({ ...form, portfolioLink: e.target.value })}
                placeholder={t("cms.leaders.portfolio")}
                className={INPUT}
              />
            </div>
          </div>

          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder={t("cms.leaders.bio")}
            className={INPUT}
          />

          <div
            className={`flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed pt-4 ${DASH}`}
          >
            <div className="flex flex-wrap items-center gap-4">
              <label
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-sm font-extrabold transition ${
                  form.featured
                    ? `${LINE_INK} bg-[#FEAF00] text-[#00303A]`
                    : `${LINE} bg-white text-secondary dark:bg-darkmode dark:text-white`
                }`}
              >
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="h-4 w-4 accent-secondary"
                />
                {t("cms.leaders.featuredToggle")}
              </label>
              <label className="inline-flex items-center gap-2 text-sm font-extrabold text-secondary dark:text-white">
                {t("cms.leaders.order")}:
                <input
                  type="number"
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                  className={`${INPUT} !w-20 !py-1 tabular-nums`}
                />
              </label>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowForm(false)} className={BTN_GHOST}>
                {t("cms.common.cancel")}
              </button>
              <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                {saving ? t("cms.common.saving") : t("cms.common.saveChanges")}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center p-12">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-secondary/20 border-t-primary dark:border-white/10 dark:border-t-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div
          className={`p-12 text-center text-base font-extrabold text-secondary dark:text-white ${CARD}`}
        >
          {t("cms.leaders.empty")}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((l, idx) => (
            <div
              key={l._id}
              className={`group flex flex-col overflow-hidden ${CARD} ${PRESS}`}
            >
              <div
                className={`relative h-52 overflow-hidden border-b-2 ${LINE_INK}`}
                style={{
                  backgroundColor: l.image ? undefined : PALETTE[idx % PALETTE.length],
                }}
              >
                {l.image ? (
                  <img
                    src={l.image}
                    alt={l.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div
                    className="flex h-full w-full items-center justify-center text-6xl font-black"
                    style={{ color: INK }}
                  >
                    {l.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 to-transparent" />
                {l.featured && (
                  <span
                    className={`absolute start-3 top-3 inline-flex items-center gap-1 rounded-full border-2 bg-[#FEAF00] px-3 py-0.5 text-[11px] font-black text-[#00303A] ${LINE_INK}`}
                  >
                    <Star className="h-3 w-3 fill-current" /> {t("cms.leaders.featured")}
                  </span>
                )}
                {l.age && (
                  <span
                    className={`absolute end-3 top-3 rounded-full border-2 bg-white px-2.5 py-0.5 text-[11px] font-black text-secondary dark:bg-[#05080d] dark:text-white ${LINE_INK}`}
                  >
                    {l.age}
                  </span>
                )}
                <div className="absolute bottom-3 start-4 end-4">
                  <h3 className="truncate text-lg font-black text-white">{l.name}</h3>
                  <p className="truncate text-xs font-extrabold text-[#FEAF00]">{l.title}</p>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <p className="line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-secondary/80 dark:text-darkmuted">
                  {l.description || "—"}
                </p>

                <div
                  className={`flex items-center justify-between border-t-2 border-dashed pt-3 ${DASH}`}
                >
                  {l.portfolioLink ? (
                    <a
                      href={l.portfolioLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-black text-primary hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Portfolio</span>
                    </a>
                  ) : (
                    <span
                      className={`rounded-md border-2 px-2 text-xs font-black tabular-nums text-secondary dark:text-white ${LINE}`}
                    >
                      #{l.order ?? 0}
                    </span>
                  )}

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEdit(l)}
                      className={BTN_ICON}
                      title={t("cms.common.edit")}
                      aria-label={t("cms.common.edit")}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(l._id)}
                      className={BTN_DEL}
                      title={t("cms.common.delete")}
                      aria-label={t("cms.common.delete")}
                    >
                      <Trash2 className="h-4 w-4" />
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