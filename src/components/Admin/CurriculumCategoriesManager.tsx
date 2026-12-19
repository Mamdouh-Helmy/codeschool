"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  Users,
  Inbox,
} from "lucide-react";
import CloudinaryImageField from "./CloudinaryImageField";
import Modal from "./Modal";
import CurriculumStageForm from "./CurriculumStageForm";
import AgeCategoryForm from "./AgeCategoryForm";
import CategoriesList from "./CategoriesList";
import {
  SmartSearchInput,
  CustomSelectBox,
  PaginationBar,
  type SelectOption,
} from "@/components/Curriculum/CurriculumUIPrimitives";
import { matchesSmartSearch } from "@/lib/smartSearch";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  cover_image?: string;
  color?: string;
  order?: number;
}

interface StageItem {
  _id: string;
  title_en: string;
  title_ar: string;
  platform: string;
  duration: string;
  lessons_count: number;
  projects_count: number;
  description_en: string;
  description_ar: string;
  outcomes_en?: string[];
  outcomes_ar?: string[];
  order_index: number;
  age_category_id?: string;
  age_range?: { en: string; ar: string } | string;
  language_type?: { value: string; en: string; ar: string } | string;
  category_id?: { _id: string } | string | null;
}

interface AgeCategory {
  _id?: string;
  age_range: { en: string; ar: string };
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  order: number;
  icon: string;
}

const UNCATEGORIZED_ID = "__uncategorized__";

function extractCategoryId(cat: StageItem["category_id"]): string | null {
  if (!cat) return null;
  return typeof cat === "object" ? cat._id : cat;
}

function getLangValue(lt: StageItem["language_type"]): string {
  if (!lt) return "";
  return typeof lt === "object" ? lt.value : lt;
}

export default function CurriculumCategoriesManager() {
  const { t } = useI18n();
  const { locale } = useLocale();
  const isAr = locale === "ar";

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [ageCategories, setAgeCategories] = useState<AgeCategory[]>([]);
  const [stages, setStages] = useState<StageItem[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>(UNCATEGORIZED_ID);
  const [loading, setLoading] = useState(true);

  // Folder form state
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [editingFolder, setEditingFolder] = useState<CategoryItem | null>(null);
  const [savingFolder, setSavingFolder] = useState(false);
  const [folderForm, setFolderForm] = useState({
    name: "",
    description: "",
    cover_image: "",
    color: "#ff6700",
    order: 0,
  });

  // Search, Filter & Pagination inside folder
  const [searchQuery, setSearchQuery] = useState("");
  const [langFilter, setLangFilter] = useState("");
  const [assignStageId, setAssignStageId] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  // Stage / AgeCategory modals
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [editingStage, setEditingStage] = useState<StageItem | null>(null);
  const [showAgesDrawer, setShowAgesDrawer] = useState(false);
  const [ageModalOpen, setAgeModalOpen] = useState(false);
  const [editingAge, setEditingAge] = useState<AgeCategory | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [allRes, agesRes, catsRes] = await Promise.all([
        fetch("/api/curriculum/all", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
        fetch("/api/curriculum/categories", { cache: "no-store" }),
      ]);
      const [allJson, agesJson, catsJson] = await Promise.all([
        allRes.json(),
        agesRes.json(),
        catsRes.json(),
      ]);

      if (allJson.success) {
        const cats: CategoryItem[] = catsJson.success
          ? catsJson.data || []
          : allJson.categories || [];
        setCategories(cats);
        setStages(allJson.data || []);
        setSelectedFolderId((prev) => {
          if (prev === UNCATEGORIZED_ID) return cats[0]?._id || UNCATEGORIZED_ID;
          return cats.some((c) => c._id === prev) ? prev : cats[0]?._id || UNCATEGORIZED_ID;
        });
      }
      if (agesJson.success) {
        setAgeCategories(agesJson.data || []);
      }
    } catch (e) {
      console.error("Failed to load curriculum workspace:", e);
      toast.error("Failed to load curriculum");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset pagination when folder or filters change
  useEffect(() => {
    setPage(1);
  }, [selectedFolderId, searchQuery, langFilter, pageSize]);

  const openCreateFolder = () => {
    setEditingFolder(null);
    setFolderForm({
      name: "",
      description: "",
      cover_image: "",
      color: "#ff6700",
      order: categories.length,
    });
    setShowFolderForm(true);
  };

  const openEditFolder = (cat: CategoryItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingFolder(cat);
    setFolderForm({
      name: cat.name || "",
      description: cat.description || "",
      cover_image: cat.cover_image || "",
      color: cat.color || "#ff6700",
      order: cat.order ?? 0,
    });
    setShowFolderForm(true);
  };

  const handleFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderForm.name.trim()) return;
    setSavingFolder(true);
    try {
      const url = editingFolder
        ? `/api/curriculum/categories/${editingFolder._id}`
        : "/api/curriculum/categories";
      const method = editingFolder ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(folderForm),
      });
      if (res.ok) {
        toast.success(t("cms.common.savedSuccess"));
        setShowFolderForm(false);
        await loadData();
      } else {
        toast.error(t("cms.common.saveError"));
      }
    } finally {
      setSavingFolder(false);
    }
  };

  const handleDeleteFolder = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this folder? Stages inside it will move to Uncategorized.")) return;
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
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setStages((prev) =>
        prev.map((s) => (s._id === stageId ? { ...s, category_id: categoryId } : s)),
      );
      toast.success(t("cms.common.savedSuccess"));
    } else {
      toast.error(json?.message || t("cms.common.saveError"));
    }
  };

  const handleDeleteStage = async (stageId: string) => {
    if (!confirm(t("curriculum.folders.confirmDeleteStage"))) return;
    const res = await fetch(`/api/curriculum/${stageId}`, { method: "DELETE" });
    if (res.ok) {
      setStages((prev) => prev.filter((s) => s._id !== stageId));
      toast.success(t("cms.common.savedSuccess"));
    }
  };

  // اللستة خفيفة (من غير media_url / outcomes)، فبنجيب المرحلة كاملة قبل التعديل
  // وإلا الحفظ هيمسح الصورة والنقط
  const openEditStage = async (st: StageItem) => {
    try {
      const r = await fetch(`/api/curriculum/${st._id}`, { cache: "no-store" });
      const j = await r.json();
      setEditingStage(j.success ? j.data : st);
    } catch {
      setEditingStage(st);
    }
    setStageModalOpen(true);
  };

  const handleDeleteAge = async (id: string) => {
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (res.ok) {
      setAgeCategories((prev) => prev.filter((a) => a._id !== id));
      toast.success(t("cms.common.savedSuccess"));
    }
  };

  const unassignedStages = useMemo(
    () => stages.filter((s) => !extractCategoryId(s.category_id)),
    [stages],
  );

  const selectedFolder =
    selectedFolderId === UNCATEGORIZED_ID
      ? null
      : categories.find((c) => c._id === selectedFolderId) || null;

  const rawFolderStages = useMemo(() => {
    if (selectedFolderId === UNCATEGORIZED_ID) return unassignedStages;
    return stages.filter((s) => extractCategoryId(s.category_id) === selectedFolderId);
  }, [stages, unassignedStages, selectedFolderId]);

  const filteredStages = useMemo(() => {
    return rawFolderStages.filter((st) => {
      if (langFilter && getLangValue(st.language_type) !== langFilter) return false;
      const ageStr =
        typeof st.age_range === "object"
          ? `${st.age_range?.ar || ""} ${st.age_range?.en || ""}`
          : st.age_range || "";
      return matchesSmartSearch(searchQuery, [
        st.title_ar,
        st.title_en,
        st.platform,
        st.description_ar,
        st.description_en,
        st.duration,
        ageStr,
      ]);
    });
  }, [rawFolderStages, searchQuery, langFilter]);

  const pagedStages = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredStages.slice(start, start + pageSize);
  }, [filteredStages, page, pageSize]);

  const uncategorizedOptions: SelectOption[] = useMemo(
    () =>
      unassignedStages.map((st) => ({
        value: st._id,
        label: isAr ? st.title_ar || st.title_en : st.title_en || st.title_ar,
        sublabel: st.platform,
        badge: st.duration,
      })),
    [unassignedStages, isAr],
  );

  const langOptions: SelectOption[] = [
    { value: "", label: t("curriculum.folders.allTypes") },
    { value: "Block", label: "Block Programming / برمجة بلوكية" },
    { value: "Text", label: "Text Programming / برمجة نصية" },
  ];

  const inputCls =
    "w-full rounded-xl border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze dark:bg-dark_input px-3.5 py-2.5 text-sm text-MidnightNavyText dark:text-white focus:border-primary focus:outline-none";

  return (
    <div className="space-y-6">
      {/* Unified Header */}
      <div className="bg-white dark:bg-darkmode rounded-xl shadow-sm p-6 border border-PowderBlueBorder dark:border-dark_border">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-MidnightNavyText dark:text-white flex items-center gap-3">
              <FolderOpen className="w-7 h-7 text-primary" />
              {t("curriculum.folders.title")}
            </h1>
            <p className="text-sm text-SlateBlueText dark:text-darktext">
              {t("curriculum.folders.subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAgesDrawer((p) => !p)}
              className={`px-4 py-2.5 rounded-lg font-semibold text-sm transition flex items-center gap-2 border ${
                showAgesDrawer
                  ? "bg-ElectricAqua text-white border-ElectricAqua"
                  : "border-PowderBlueBorder dark:border-dark_border text-MidnightNavyText dark:text-white hover:border-ElectricAqua"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>
                {t("curriculum.folders.manageAges")} ({ageCategories.length})
              </span>
            </button>

            <button
              type="button"
              onClick={openCreateFolder}
              className="bg-ElectricAqua hover:bg-ElectricAqua/90 text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition shadow-sm flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{t("curriculum.folders.add")}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingStage({
                  category_id:
                    selectedFolderId !== UNCATEGORIZED_ID ? selectedFolderId : null,
                } as any);
                setStageModalOpen(true);
              }}
              className="bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition shadow-md flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{t("curriculum.addStage") || "Add Stage"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Age Categories Management */}
      {showAgesDrawer && (
        <div className="bg-white dark:bg-darkmode rounded-xl shadow-sm p-6 border border-ElectricAqua/40 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg text-MidnightNavyText dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-ElectricAqua" />
              {t("curriculum.folders.manageAges")}
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingAge(null);
                setAgeModalOpen(true);
              }}
              className="bg-ElectricAqua text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {t("curriculum.addCategory") || "Add Age Category"}
            </button>
          </div>
          <CategoriesList
            categories={ageCategories}
            onEdit={(cat) => {
              setEditingAge(cat);
              setAgeModalOpen(true);
            }}
            onDelete={handleDeleteAge}
            t={t}
          />
        </div>
      )}

      {/* Add / Edit Folder Form */}
      {showFolderForm && (
        <form
          onSubmit={handleFolderSubmit}
          className="bg-white dark:bg-darkmode rounded-xl border border-primary/40 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-PowderBlueBorder dark:border-dark_border pb-3">
            <h3 className="font-bold text-MidnightNavyText dark:text-white">
              {editingFolder ? t("curriculum.folders.edit") : t("curriculum.folders.new")}
            </h3>
            <button
              type="button"
              onClick={() => setShowFolderForm(false)}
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
                value={folderForm.name}
                onChange={(e) => setFolderForm({ ...folderForm, name: e.target.value })}
                placeholder="Web Development"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-MidnightNavyText dark:text-white mb-1">
                Cloudinary Cover
              </label>
              <CloudinaryImageField
                value={folderForm.cover_image}
                onChange={(url) => setFolderForm({ ...folderForm, cover_image: url })}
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
                  value={folderForm.color}
                  onChange={(e) => setFolderForm({ ...folderForm, color: e.target.value })}
                  className="h-10 w-12 rounded-lg border border-PowderBlueBorder dark:border-dark_border bg-transparent cursor-pointer"
                />
                <input
                  type="text"
                  value={folderForm.color}
                  onChange={(e) => setFolderForm({ ...folderForm, color: e.target.value })}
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
                value={folderForm.order}
                onChange={(e) =>
                  setFolderForm({ ...folderForm, order: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>

            {/* وصف المسار — بيظهر تحت اسم المسار في مودال اختيار المسار */}
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-MidnightNavyText dark:text-white mb-1">
                {isAr ? "وصف المسار (اختياري)" : "Track description (optional)"}
              </label>
              <input
                type="text"
                value={folderForm.description}
                onChange={(e) =>
                  setFolderForm({ ...folderForm, description: e.target.value })
                }
                maxLength={140}
                placeholder={
                  isAr
                    ? "مثال: ابني ألعابك الأولى وتعلّم أساسيات البرمجة"
                    : "e.g. Build your first games and learn coding basics"
                }
                className={inputCls}
              />
              <p className="mt-1 text-[11px] text-SlateBlueText dark:text-darktext">
                {isAr
                  ? "سطر واحد قصير، بيظهر للزائر تحت اسم المسار."
                  : "One short line shown to visitors under the track name."}
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowFolderForm(false)}
              className="px-4 py-2 rounded-lg text-sm text-SlateBlueText hover:bg-IcyBreeze dark:hover:bg-dark_input"
            >
              {t("cms.common.cancel")}
            </button>
            <button
              type="submit"
              disabled={savingFolder}
              className="px-5 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-sm font-semibold disabled:opacity-50"
            >
              {savingFolder ? t("cms.common.saving") : t("cms.common.saveChanges")}
            </button>
          </div>
        </form>
      )}

      {/* Main Folders + Active Folder Workspace */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Folders Row */}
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
                  className={`cursor-pointer rounded-xl border p-4 transition-all bg-white dark:bg-darkmode ${
                    isSelected
                      ? "border-primary shadow-md ring-2 ring-primary/20"
                      : "border-PowderBlueBorder dark:border-dark_border hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      {cat.cover_image ? (
                        <img
                          src={cat.cover_image}
                          alt={cat.name}
                          className="w-11 h-11 rounded-xl object-cover shrink-0 border border-PowderBlueBorder dark:border-dark_border"
                        />
                      ) : (
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: accent }}
                        >
                          {isSelected ? (
                            <FolderOpen className="w-5 h-5" />
                          ) : (
                            <Folder className="w-5 h-5" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-MidnightNavyText dark:text-white truncate">
                          {cat.name}
                        </h4>
                        <p className="text-xs text-SlateBlueText dark:text-darktext mt-0.5">
                          {count} {t("curriculum.folders.stagesCount")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => openEditFolder(cat, e)}
                        className="p-1.5 rounded-lg text-SlateBlueText hover:text-primary hover:bg-IcyBreeze dark:hover:bg-dark_input"
                        title={t("cms.common.edit")}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteFolder(cat._id, e)}
                        className="p-1.5 rounded-lg text-SlateBlueText hover:text-red-500 hover:bg-red-500/10"
                        title={t("cms.common.delete")}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {cat.description && (
                    <p className="mt-3 text-xs text-SlateBlueText dark:text-darktext line-clamp-2">
                      {cat.description}
                    </p>
                  )}
                </div>
              );
            })}

            {/* Uncategorized System Folder */}
            <div
              onClick={() => setSelectedFolderId(UNCATEGORIZED_ID)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setSelectedFolderId(UNCATEGORIZED_ID)}
              className={`cursor-pointer rounded-xl border p-4 transition-all bg-white dark:bg-darkmode ${
                selectedFolderId === UNCATEGORIZED_ID
                  ? "border-primary shadow-md ring-2 ring-primary/20"
                  : "border-PowderBlueBorder dark:border-dark_border hover:border-primary/50"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-slate-500/15 text-SlateBlueText dark:text-white flex items-center justify-center shrink-0">
                  <Inbox className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-MidnightNavyText dark:text-white truncate">
                    {t("curriculum.folders.uncategorized")}
                  </h4>
                  <p className="text-xs text-SlateBlueText dark:text-darktext mt-0.5">
                    {unassignedStages.length} {t("curriculum.folders.stagesCount")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Opened Folder Content Panel */}
          <div className="bg-white dark:bg-darkmode rounded-xl shadow-sm p-6 border border-PowderBlueBorder dark:border-dark_border space-y-5">
            {/* Folder Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-PowderBlueBorder dark:border-dark_border pb-4">
              <div className="flex items-center gap-3 min-w-0">
                {selectedFolder ? (
                  <FolderOpen
                    className="w-6 h-6 shrink-0"
                    style={{ color: selectedFolder.color || "#ff6700" }}
                  />
                ) : (
                  <Inbox className="w-6 h-6 text-SlateBlueText shrink-0" />
                )}
                <h3 className="text-xl font-bold text-MidnightNavyText dark:text-white truncate whitespace-nowrap">
                  {selectedFolder
                    ? selectedFolder.name
                    : t("curriculum.folders.uncategorized")}
                </h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/15 text-primary font-bold shrink-0">
                  {filteredStages.length}
                </span>
              </div>

              {selectedFolder && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingStage({ category_id: selectedFolder._id } as any);
                    setStageModalOpen(true);
                  }}
                  className="bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 shadow-sm shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t("curriculum.folders.addStageHere")}</span>
                </button>
              )}
            </div>

            {/* Clean Search & Filter Toolbar */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <SmartSearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={t("curriculum.folders.search")}
                resultsCount={filteredStages.length}
                className={selectedFolder && unassignedStages.length > 0 ? "md:col-span-5" : "md:col-span-8"}
              />

              <CustomSelectBox
                value={langFilter}
                onChange={setLangFilter}
                options={langOptions}
                placeholder={t("curriculum.folders.allTypes")}
                searchable={false}
                className={selectedFolder && unassignedStages.length > 0 ? "md:col-span-3" : "md:col-span-4"}
              />

              {selectedFolder && unassignedStages.length > 0 && (
                <CustomSelectBox
                  value={assignStageId}
                  onChange={(val) => {
                    setAssignStageId("");
                    if (val) updateStageFolder(val, selectedFolder._id);
                  }}
                  options={uncategorizedOptions}
                  placeholder={t("curriculum.folders.assignStage")}
                  searchPlaceholder={t("curriculum.folders.search")}
                  className="md:col-span-4"
                />
              )}
            </div>

            {/* Stages Grid */}
            {pagedStages.length === 0 ? (
              <p className="text-sm text-SlateBlueText dark:text-darktext text-center py-8">
                {t("curriculum.folders.emptyStages")}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pagedStages.map((st) => (
                  <div
                    key={st._id}
                    className="rounded-xl bg-IcyBreeze/50 dark:bg-dark_input/40 border border-PowderBlueBorder dark:border-dark_border p-4 flex flex-col justify-between gap-3 hover:border-primary/50 transition"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/15 text-primary">
                          {st.platform}
                        </span>
                        <span className="text-[11px] text-SlateBlueText dark:text-darktext">
                          #{st.order_index}
                        </span>
                      </div>
                      <h4 className="font-bold text-base text-MidnightNavyText dark:text-white line-clamp-1">
                        {isAr ? st.title_ar || st.title_en : st.title_en || st.title_ar}
                      </h4>
                      <p className="text-xs text-SlateBlueText dark:text-darktext line-clamp-2">
                        {isAr
                          ? st.description_ar || st.description_en
                          : st.description_en || st.description_ar}
                      </p>
                      <div className="flex items-center gap-3 text-[11px] text-SlateBlueText dark:text-darktext pt-1">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {st.duration}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="w-3 h-3 text-primary" /> {st.lessons_count}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Layers className="w-3 h-3 text-ElectricAqua" /> {st.projects_count}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-PowderBlueBorder dark:border-dark_border flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditStage(st)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/90"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>{t("cms.common.edit")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStage(st._id)}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10"
                          title={t("cms.common.delete")}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {selectedFolder && (
                        <button
                          type="button"
                          onClick={() => updateStageFolder(st._id, null)}
                          title={t("curriculum.folders.removeFromFolder")}
                          className="p-1.5 rounded-lg text-SlateBlueText hover:text-red-500 hover:bg-red-500/10"
                        >
                          <Link2Off className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            <PaginationBar
              page={page}
              totalItems={filteredStages.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              isRtl={isAr}
              showingLabel={t("curriculum.folders.showing")}
              ofLabel={t("curriculum.folders.of")}
              perPageLabel={t("curriculum.folders.perPage")}
            />
          </div>
        </div>
      )}

      {/* Stage Create / Edit Modal */}
      <Modal
        open={stageModalOpen}
        title={
          editingStage?._id
            ? t("curriculum.editStage") || "Edit Stage"
            : t("curriculum.createStage") || "Add New Stage"
        }
        onClose={() => {
          setStageModalOpen(false);
          setEditingStage(null);
        }}
      >
        <CurriculumStageForm
          initial={editingStage as any}
          categories={ageCategories}
          onClose={() => {
            setStageModalOpen(false);
            setEditingStage(null);
          }}
          onSaved={async () => {
            setStageModalOpen(false);
            setEditingStage(null);
            await loadData();
          }}
          t={t}
        />
      </Modal>

      {/* Age Category Create / Edit Modal */}
      <Modal
        open={ageModalOpen}
        title={
          editingAge?._id
            ? t("curriculum.editCategory") || "Edit Age Category"
            : t("curriculum.createCategory") || "Add Age Category"
        }
        onClose={() => {
          setAgeModalOpen(false);
          setEditingAge(null);
        }}
      >
        <AgeCategoryForm
          initial={editingAge as any}
          onClose={() => {
            setAgeModalOpen(false);
            setEditingAge(null);
          }}
          onSaved={async () => {
            setAgeModalOpen(false);
            setEditingAge(null);
            await loadData();
          }}
          t={t}
        />
      </Modal>
    </div>
  );
}