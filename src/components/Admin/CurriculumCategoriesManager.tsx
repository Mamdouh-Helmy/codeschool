"use client";

import React, { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import {
  Plus,
  Pencil,
  Trash2,
  Folder,
  FolderOpen,
  X,
  BookOpen,
  Clock,
  Layers,
  Link2Off,
} from "lucide-react";
import CloudinaryImageField from "./CloudinaryImageField";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  cover_image?: string;
  color?: string;
  order?: number;
}

interface StageItem {
  _id: string;
  title_en?: string;
  title_ar?: string;
  platform?: string;
  duration?: string;
  lessons_count?: number;
  projects_count?: number;
  order_index?: number;
  category_id?: { _id: string } | string | null;
}

function extractCategoryId(cat: StageItem["category_id"]): string | null {
  if (!cat) return null;
  return typeof cat === "object" ? cat._id : cat;
}

export default function CurriculumCategoriesManager() {
  const { t } = useI18n();
  const { locale } = useLocale();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [stages, setStages] = useState<StageItem[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [assigningId, setAssigningId] = useState("");

  const [form, setForm] = useState({
    name: "",
    cover_image: "",
    color: "#ff6700",
    order: 0,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/curriculum/all", { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        const cats: CategoryItem[] = json.categories || [];
        setCategories(cats);
        setStages(json.data || []);
        setSelectedFolderId((prev) =>
          prev && cats.some((c) => c._id === prev) ? prev : cats[0]?._id || null,
        );
      }
    } catch (e) {
      console.error("Failed to load curriculum categories:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", cover_image: "", color: "#ff6700", order: categories.length });
    setShowForm(true);
  };

  const openEdit = (cat: CategoryItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditing(cat);
    setForm({
      name: cat.name || "",
      cover_image: cat.cover_image || "",
      color: cat.color || "#ff6700",
      order: cat.order ?? 0,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const url = editing
        ? `/api/curriculum/categories/${editing._id}`
        : "/api/curriculum/categories";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        toast.success(t("cms.common.savedSuccess"));
        setShowForm(false);
        await loadData();
      } else {
        toast.error(t("cms.common.saveError"));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this folder? Stages inside it will become uncategorized.")) return;
    const res = await fetch(`/api/curriculum/categories/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success(t("cms.common.savedSuccess"));
      await loadData();
    }
  };

  const updateStageFolder = async (stageId: string, categoryId: string | null) => {
    const res = await fetch(`/api/curriculum/${stageId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category_id: categoryId }),
    });
    if (res.ok) {
      setStages((prev) =>
        prev.map((s) => (s._id === stageId ? { ...s, category_id: categoryId } : s)),
      );
      toast.success(t("cms.common.savedSuccess"));
    }
  };

  const selectedFolder = categories.find((c) => c._id === selectedFolderId) || null;
  const folderStages = selectedFolder
    ? stages.filter((s) => extractCategoryId(s.category_id) === selectedFolder._id)
    : [];
  const unassignedStages = stages.filter((s) => !extractCategoryId(s.category_id));

  const inputCls =
    "w-full rounded-lg border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze dark:bg-dark_input px-3 py-2 text-sm text-MidnightNavyText dark:text-white focus:border-primary focus:outline-none";

  return (
    <div className="bg-white dark:bg-darkmode rounded-xl shadow-sm p-6 border border-PowderBlueBorder dark:border-dark_border space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-PowderBlueBorder dark:border-dark_border pb-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-MidnightNavyText dark:text-white flex items-center gap-2.5">
            <FolderOpen className="w-6 h-6 text-primary" />
            {t("curriculum.folders.title")}
          </h2>
          <p className="text-xs text-SlateBlueText dark:text-darktext">
            {t("curriculum.folders.subtitle")}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-all shadow-md flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>{t("curriculum.folders.add")}</span>
        </button>
      </div>

      {/* Add / Edit Folder Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-primary/40 bg-IcyBreeze/50 dark:bg-dark_input/40 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-MidnightNavyText dark:text-white">
              {editing ? t("curriculum.folders.edit") : t("curriculum.folders.new")}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-SlateBlueText hover:text-MidnightNavyText"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-MidnightNavyText dark:text-white mb-1">
                {t("curriculum.folders.name")}
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Web Development"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-MidnightNavyText dark:text-white mb-1">
                Cloudinary Cover
              </label>
              <CloudinaryImageField
                value={form.cover_image}
                onChange={(url) => setForm({ ...form, cover_image: url })}
                folder="curriculum-categories"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-MidnightNavyText dark:text-white mb-1">
                {t("curriculum.folders.color")}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className="h-9 w-11 rounded border border-PowderBlueBorder dark:border-dark_border bg-transparent cursor-pointer"
                />
                <input
                  type="text"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-MidnightNavyText dark:text-white mb-1">
                {t("curriculum.folders.order")}
              </label>
              <input
                type="number"
                value={form.order}
                onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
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
              className="px-5 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-sm font-semibold disabled:opacity-50"
            >
              {saving ? t("cms.common.saving") : t("cms.common.saveChanges")}
            </button>
          </div>
        </form>
      )}

      {/* Folders Grid */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : categories.length === 0 ? (
        <p className="text-sm text-SlateBlueText dark:text-darktext text-center py-6">
          {t("curriculum.folders.empty")}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const isSelected = selectedFolderId === cat._id;
              const count = stages.filter(
                (s) => extractCategoryId(s.category_id) === cat._id,
              ).length;
              const accent = cat.color || "#ff6700";

              return (
                <div
                  key={cat._id}
                  onClick={() => setSelectedFolderId(cat._id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && setSelectedFolderId(cat._id)}
                  className={`group cursor-pointer rounded-xl border p-4 transition-all ${
                    isSelected
                      ? "border-primary bg-primary/5 shadow-md ring-1 ring-primary/30"
                      : "border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze/40 dark:bg-dark_input/30 hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {cat.cover_image ? (
                        <img
                          src={cat.cover_image}
                          alt={cat.name}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-PowderBlueBorder dark:border-dark_border"
                        />
                      ) : (
                        <div
                          className="w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                          style={{ backgroundColor: accent }}
                        >
                          {isSelected ? (
                            <FolderOpen className="w-6 h-6" />
                          ) : (
                            <Folder className="w-6 h-6" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="font-bold text-MidnightNavyText dark:text-white truncate">
                          {cat.name}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5 text-xs text-SlateBlueText dark:text-darktext">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: accent }}
                          />
                          <span>
                            {count} {t("curriculum.folders.stagesCount")}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => openEdit(cat, e)}
                        className="p-1.5 rounded-lg text-SlateBlueText hover:text-primary hover:bg-white dark:hover:bg-darkmode"
                        title={t("cms.common.edit")}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(cat._id, e)}
                        className="p-1.5 rounded-lg text-SlateBlueText hover:text-red-500 hover:bg-white dark:hover:bg-darkmode"
                        title={t("cms.common.delete")}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Folder Contents */}
          {selectedFolder && (
            <div className="rounded-xl border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze/40 dark:bg-dark_input/30 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-PowderBlueBorder dark:border-dark_border pb-3">
                <div className="flex items-center gap-2.5">
                  <FolderOpen
                    className="w-5 h-5"
                    style={{ color: selectedFolder.color || "#ff6700" }}
                  />
                  <h3 className="font-bold text-MidnightNavyText dark:text-white">
                    {selectedFolder.name}
                  </h3>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                    {folderStages.length} {t("curriculum.folders.stagesCount")}
                  </span>
                </div>

                {unassignedStages.length > 0 && (
                  <div className="flex items-center gap-2">
                    <select
                      value={assigningId}
                      onChange={(e) => setAssigningId(e.target.value)}
                      className="rounded-lg border border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darkmode px-3 py-1.5 text-xs text-MidnightNavyText dark:text-white"
                    >
                      <option value="">{t("curriculum.folders.assignStage")}</option>
                      {unassignedStages.map((st) => (
                        <option key={st._id} value={st._id}>
                          {locale === "ar" ? st.title_ar || st.title_en : st.title_en || st.title_ar}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!assigningId}
                      onClick={() => {
                        if (!assigningId) return;
                        updateStageFolder(assigningId, selectedFolder._id);
                        setAssigningId("");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>

              {folderStages.length === 0 ? (
                <p className="text-xs text-SlateBlueText dark:text-darktext py-3">
                  {t("curriculum.folders.emptyStages")}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {folderStages.map((st) => (
                    <div
                      key={st._id}
                      className="rounded-xl bg-white dark:bg-darkmode border border-PowderBlueBorder dark:border-dark_border p-4 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                          {st.platform}
                        </span>
                        <h4 className="font-bold text-sm text-MidnightNavyText dark:text-white truncate">
                          {locale === "ar" ? st.title_ar || st.title_en : st.title_en || st.title_ar}
                        </h4>
                        <div className="flex items-center gap-3 text-[11px] text-SlateBlueText dark:text-darktext">
                          {st.duration && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {st.duration}
                            </span>
                          )}
                          {st.lessons_count !== undefined && (
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="w-3 h-3" /> {st.lessons_count}
                            </span>
                          )}
                          {st.projects_count !== undefined && (
                            <span className="inline-flex items-center gap-1">
                              <Layers className="w-3 h-3" /> {st.projects_count}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateStageFolder(st._id, null)}
                        title={t("curriculum.folders.removeFromFolder")}
                        className="p-1.5 rounded-lg text-SlateBlueText hover:text-red-500 hover:bg-red-500/10 shrink-0"
                      >
                        <Link2Off className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
