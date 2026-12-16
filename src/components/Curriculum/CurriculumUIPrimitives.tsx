"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  X,
  ChevronDown,
  Check,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { matchesSmartSearch } from "@/lib/smartSearch";

/* ─── Smart Search Input ─────────────────────────────────── */
export function SmartSearchInput({
  value,
  onChange,
  placeholder,
  resultsCount,
  className = "",
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  resultsCount?: number;
  className?: string;
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Search className="w-4 h-4 text-primary absolute start-3.5 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-11 rounded-xl border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze/80 dark:bg-dark_input ps-10 pe-16 text-sm text-MidnightNavyText dark:text-white placeholder:text-SlateBlueText/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
      />
      <div className="absolute end-2.5 flex items-center gap-1.5">
        {value && typeof resultsCount === "number" && (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
            {resultsCount}
          </span>
        )}
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="p-1 rounded-lg text-SlateBlueText hover:text-primary hover:bg-white dark:hover:bg-darkmode transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

/* ─── Custom Select Box (with built-in smart search) ─────── */
export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
}

export function CustomSelectBox({
  value,
  onChange,
  options,
  placeholder,
  searchable = true,
  searchPlaceholder = "Search...",
  className = "",
}: {
  value: string;
  onChange: (val: string) => void;
  options: SelectOption[];
  placeholder: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selected = options.find((o) => o.value === value) || null;
  const filtered = useMemo(
    () =>
      options.filter((o) =>
        matchesSmartSearch(query, [o.label, o.sublabel, o.badge]),
      ),
    [options, query],
  );

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`w-full h-11 flex items-center justify-between gap-2 rounded-xl border px-3.5 text-sm transition-all text-start ${
          open
            ? "border-primary ring-2 ring-primary/20 bg-white dark:bg-darkmode"
            : "border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze/80 dark:bg-dark_input hover:border-primary/50"
        }`}
      >
        <span
          className={`truncate ${
            selected
              ? "font-semibold text-MidnightNavyText dark:text-white"
              : "text-SlateBlueText dark:text-darktext"
          }`}
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-primary transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute z-40 mt-1.5 w-full min-w-[240px] rounded-xl border border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darkmode shadow-xl overflow-hidden">
          {searchable && options.length > 4 && (
            <div className="p-2 border-b border-PowderBlueBorder dark:border-dark_border">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-primary absolute start-2.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  autoFocus
                  className="w-full rounded-lg border border-PowderBlueBorder dark:border-dark_border bg-IcyBreeze dark:bg-dark_input ps-8 pe-2.5 py-2 text-xs text-MidnightNavyText dark:text-white focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {filtered.length === 0 ? (
              <p className="py-4 text-center text-xs text-SlateBlueText dark:text-darktext">
                No options found
              </p>
            ) : (
              filtered.map((opt) => {
                const isActive = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-xs transition ${
                      isActive
                        ? "bg-primary/15 text-primary font-semibold"
                        : "text-MidnightNavyText dark:text-white hover:bg-IcyBreeze dark:hover:bg-dark_input"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{opt.label}</div>
                      {opt.sublabel && (
                        <div className="text-[11px] text-SlateBlueText dark:text-darktext truncate">
                          {opt.sublabel}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span className="px-2 py-0.5 rounded bg-IcyBreeze dark:bg-dark_input text-[10px] font-medium text-SlateBlueText dark:text-darktext">
                          {opt.badge}
                        </span>
                      )}
                      {isActive && <Check className="w-3.5 h-3.5 text-primary" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Modern Pill Pagination Bar ─────────────────────────── */
export function PaginationBar({
  page,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isRtl = false,
  showingLabel,
  ofLabel,
  perPageLabel,
}: {
  page: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  onPageSizeChange?: (size: number) => void;
  isRtl?: boolean;
  showingLabel: string;
  ofLabel: string;
  perPageLabel: string;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  const pages: Array<number | "..."> = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== "...") {
      pages.push("...");
    }
  }

  return (
    <div className="mt-2 pt-4 border-t border-PowderBlueBorder dark:border-dark_border flex flex-col sm:flex-row items-center justify-between gap-4">
      {/* Left/Start: Summary + Quick Page-Size Pills */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
        <span className="text-xs text-SlateBlueText dark:text-darktext bg-IcyBreeze dark:bg-dark_input px-3 py-1.5 rounded-lg border border-PowderBlueBorder dark:border-dark_border">
          {showingLabel}{" "}
          <strong className="text-MidnightNavyText dark:text-white font-bold">
            {start}–{end}
          </strong>{" "}
          {ofLabel}{" "}
          <strong className="text-primary font-bold">{totalItems}</strong>
        </span>

        {onPageSizeChange && totalItems > 6 && (
          <div className="inline-flex items-center gap-1 rounded-xl bg-IcyBreeze dark:bg-dark_input p-1 border border-PowderBlueBorder dark:border-dark_border">
            <span className="text-[11px] text-SlateBlueText dark:text-darktext px-2">
              {perPageLabel}:
            </span>
            {[6, 9, 12, 24].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onPageSizeChange(sz)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  pageSize === sz
                    ? "bg-primary text-white shadow-sm"
                    : "text-SlateBlueText dark:text-darktext hover:text-MidnightNavyText dark:hover:text-white"
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right/End: Page Buttons */}
      {totalPages > 1 && (
        <div className="inline-flex items-center gap-1.5 bg-IcyBreeze dark:bg-dark_input p-1.5 rounded-xl border border-PowderBlueBorder dark:border-dark_border">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-MidnightNavyText dark:text-white hover:bg-white dark:hover:bg-darkmode disabled:opacity-35 disabled:pointer-events-none transition"
          >
            {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          {pages.map((p, idx) =>
            p === "..." ? (
              <span key={`dots-${idx}`} className="px-1.5 text-xs text-SlateBlueText">
                •••
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={`min-w-[32px] h-8 px-2.5 rounded-lg text-xs font-bold transition ${
                  p === page
                    ? "bg-primary text-white shadow-sm"
                    : "text-SlateBlueText dark:text-darktext hover:bg-white dark:hover:bg-darkmode hover:text-MidnightNavyText dark:hover:text-white"
                }`}
              >
                {p}
              </button>
            ),
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-MidnightNavyText dark:text-white hover:bg-white dark:hover:bg-darkmode disabled:opacity-35 disabled:pointer-events-none transition"
          >
            {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      )}
    </div>
  );
}
