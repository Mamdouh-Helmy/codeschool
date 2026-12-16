"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Folder,
  FolderOpen,
  Clock,
  BookOpen,
  Layers,
  ChevronDown,
} from "lucide-react";
import { useLocale } from "@/app/context/LocaleContext";
import { useI18n } from "@/i18n/I18nProvider";
import {
  SmartSearchInput,
  PaginationBar,
} from "@/components/Curriculum/CurriculumUIPrimitives";
import { matchesSmartSearch } from "@/lib/smartSearch";

export interface PublicCategory {
  _id: string;
  name: string;
  slug: string;
  cover_image?: string;
  color?: string;
  order?: number;
}

export interface PublicStage {
  _id: string;
  category_id?: string | null;
  title_en: string;
  title_ar: string;
  platform: string;
  duration: string;
  lessons_count: number;
  projects_count: number;
  description_en: string;
  description_ar: string;
}

export default function CurriculumFoldersExplorer({
  categories,
  stages,
}: {
  categories: PublicCategory[];
  stages: PublicStage[];
}) {
  const { locale } = useLocale();
  const { t } = useI18n();
  const [openFolderId, setOpenFolderId] = useState<string | null>(
    categories[0]?._id || null,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  useEffect(() => {
    setPage(1);
  }, [openFolderId, searchQuery, pageSize]);

  const isAr = locale === "ar";
  const activeFolder = categories.find((c) => c._id === openFolderId) || null;

  const filteredStages = useMemo(() => {
    if (!activeFolder) return [];
    return stages.filter((s) => {
      if (s.category_id !== activeFolder._id) return false;
      return matchesSmartSearch(searchQuery, [
        s.title_ar,
        s.title_en,
        s.platform,
        s.description_ar,
        s.description_en,
        s.duration,
      ]);
    });
  }, [activeFolder, stages, searchQuery]);

  const pagedStages = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredStages.slice(start, start + pageSize);
  }, [filteredStages, page, pageSize]);

  if (categories.length === 0) return null;

  return (
    <section className="py-12 bg-IcyBreeze/50 dark:bg-darkmode border-b border-PowderBlueBorder dark:border-dark_border">
      <div className="container mx-auto px-4 max-w-6xl space-y-8">
        {/* Folders Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => {
            const isOpen = openFolderId === cat._id;
            const count = stages.filter((s) => s.category_id === cat._id).length;
            const accent = cat.color || "#ff6700";

            return (
              <button
                key={cat._id}
                type="button"
                onClick={() => setOpenFolderId(isOpen ? null : cat._id)}
                className={`group text-start rounded-2xl overflow-hidden border transition-all duration-300 bg-white dark:bg-darklight ${
                  isOpen
                    ? "border-primary shadow-xl ring-2 ring-primary/25 -translate-y-0.5"
                    : "border-PowderBlueBorder dark:border-dark_border shadow-sm hover:shadow-md hover:-translate-y-0.5"
                }`}
              >
                <div className="h-2 w-full" style={{ backgroundColor: accent }} />
                <div className="p-5 flex items-center gap-4">
                  {cat.cover_image ? (
                    <img
                      src={cat.cover_image}
                      alt={cat.name}
                      className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-PowderBlueBorder dark:border-dark_border"
                    />
                  ) : (
                    <div
                      className="w-16 h-16 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm"
                      style={{ backgroundColor: accent }}
                    >
                      {isOpen ? (
                        <FolderOpen className="w-8 h-8" />
                      ) : (
                        <Folder className="w-8 h-8" />
                      )}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-bold text-MidnightNavyText dark:text-white truncate">
                      {cat.name}
                    </h2>
                    <p className="text-xs text-SlateBlueText dark:text-darktext mt-1">
                      {count} {t("curriculum.folders.stagesCount")} •{" "}
                      <span className="text-primary font-semibold">
                        {t("curriculum.folders.openHint")}
                      </span>
                    </p>
                  </div>

                  <ChevronDown
                    className={`w-5 h-5 text-SlateBlueText transition-transform duration-200 shrink-0 ${
                      isOpen ? "rotate-180 text-primary" : ""
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Opened Folder Stages with Smart Search & Pagination */}
        {activeFolder && (
          <div className="rounded-2xl bg-white dark:bg-darklight border border-PowderBlueBorder dark:border-dark_border p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-PowderBlueBorder dark:border-dark_border pb-4">
              <div className="flex items-center gap-3">
                <FolderOpen
                  className="w-6 h-6"
                  style={{ color: activeFolder.color || "#ff6700" }}
                />
                <h3 className="text-xl font-bold text-MidnightNavyText dark:text-white">
                  {activeFolder.name}
                </h3>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary">
                  {filteredStages.length}
                </span>
              </div>

              <SmartSearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={t("curriculum.folders.search")}
                resultsCount={filteredStages.length}
                className="w-full sm:w-80"
              />
            </div>

            {pagedStages.length === 0 ? (
              <p className="text-sm text-SlateBlueText dark:text-darktext py-6 text-center">
                {t("curriculum.folders.emptyStages")}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pagedStages.map((st) => (
                  <div
                    key={st._id}
                    className="rounded-xl bg-IcyBreeze/60 dark:bg-darkmode border border-PowderBlueBorder dark:border-dark_border p-5 flex flex-col justify-between gap-3 hover:border-primary/50 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-xs font-semibold px-2.5 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: activeFolder.color || "#ff6700" }}
                        >
                          {st.platform}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-SlateBlueText dark:text-darktext">
                          <Clock className="w-3.5 h-3.5" />
                          {st.duration}
                        </span>
                      </div>
                      <h4 className="font-bold text-base text-MidnightNavyText dark:text-white">
                        {isAr ? st.title_ar || st.title_en : st.title_en || st.title_ar}
                      </h4>
                      <p className="text-xs text-SlateBlueText dark:text-darktext line-clamp-3 leading-relaxed">
                        {isAr
                          ? st.description_ar || st.description_en
                          : st.description_en || st.description_ar}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-PowderBlueBorder dark:border-dark_border flex items-center gap-4 text-xs text-SlateBlueText dark:text-darktext">
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-primary" />
                        {st.lessons_count} {t("curriculum.folders.lessons")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-ElectricAqua" />
                        {st.projects_count} {t("curriculum.folders.projects")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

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
        )}
      </div>
    </section>
  );
}
