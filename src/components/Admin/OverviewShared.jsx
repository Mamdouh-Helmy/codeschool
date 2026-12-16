"use client";
// components/Admin/OverviewShared.jsx
// ✅ أدوات مشتركة لصفحة النظرة العامة ومودالات السجل (تصميم CodeSchool Bento)

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, RefreshCw } from "lucide-react";

// ─── Formatters ───────────────────────────────────────────────────────────────
export function formatHM(totalMinutes) {
  const mins = Math.max(0, Math.round(totalMinutes || 0));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}د`;
  if (m === 0) return `${h}س`;
  return `${h}س ${m}د`;
}

export function formatDate(d) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("ar-EG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

export function getInitials(name = "") {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase();
}

export const PACKAGE_LABELS = {
  "3months": "3 أشهر (24 ساعة)",
  "6months": "6 أشهر (48 ساعة)",
  "9months": "9 أشهر (72 ساعة)",
  "12months": "12 شهر (96 ساعة)",
};

// لون رصيد الساعات: خلص / ٥ ساعات أو أقل / كويس
export function balanceTone(remaining) {
  if (remaining <= 0)
    return {
      bar: "bg-gradient-to-l from-rose-500 to-[#ff6437]",
      text: "text-rose-600 dark:text-rose-400",
    };
  if (remaining <= 5)
    return {
      bar: "bg-gradient-to-l from-[#feaf00] to-[#ff6700]",
      text: "text-amber-600 dark:text-[#feaf00]",
    };
  return {
    bar: "bg-gradient-to-l from-emerald-500 to-teal-500",
    text: "text-emerald-600 dark:text-emerald-400",
  };
}

// ─── Small UI pieces ──────────────────────────────────────────────────────────
const AVATAR_TONES = [
  "bg-gradient-to-br from-[#ff6700]/15 to-[#feaf00]/15 text-[#ff6700] ring-1 ring-[#ff6700]/25",
  "bg-gradient-to-br from-[#004d59]/15 to-teal-500/15 text-[#004d59] dark:text-teal-300 ring-1 ring-[#004d59]/25 dark:ring-teal-400/25",
  "bg-gradient-to-br from-[#feaf00]/15 to-amber-500/15 text-amber-700 dark:text-[#feaf00] ring-1 ring-[#feaf00]/25",
  "bg-gradient-to-br from-[#ff6437]/15 to-rose-500/15 text-[#ff6437] dark:text-rose-300 ring-1 ring-[#ff6437]/25",
  "bg-gradient-to-br from-emerald-500/15 to-teal-500/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/25",
];

export function Avatar({ name, idx = 0, size = "md" }) {
  const sz =
    size === "lg"
      ? "h-12 w-12 text-base rounded-2xl"
      : size === "sm"
      ? "h-8 w-8 text-xs rounded-xl"
      : "h-10 w-10 text-sm rounded-xl";
  return (
    <span
      className={`flex flex-shrink-0 items-center justify-center font-extrabold ${sz} ${AVATAR_TONES[idx % AVATAR_TONES.length]}`}
    >
      {getInitials(name) || "؟"}
    </span>
  );
}

export function ProgressBar({ pct, tone = "bg-primary", className = "" }) {
  const v = Math.max(0, Math.min(100, pct || 0));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-dark_input ${className}`}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ${tone}`}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export function StatTile({
  label,
  value,
  sub,
  icon: Icon,
  tone = "bg-[#ff6700]/10 text-[#ff6700] ring-1 ring-[#ff6700]/20",
  accentBar = "from-[#004d59] via-[#ff6700] to-[#feaf00]",
  badge,
  badgeTone = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  valueCls = "text-[#004d59] dark:text-white",
  onClick,
}) {
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 text-right shadow-sm transition-all duration-300 dark:border-dark_border dark:bg-darklight sm:p-5 ${
        onClick
          ? "cursor-pointer hover:-translate-y-0.5 hover:border-[#ff6700]/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          : "hover:-translate-y-0.5 hover:shadow-md"
      }`}
    >
      <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${accentBar}`} />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold tracking-wide text-slate-500 dark:text-darkmuted">
              {label}
            </p>
            {badge && (
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeTone}`}>
                {badge}
              </span>
            )}
          </div>
          <p className={`mt-2 text-2xl font-black tabular-nums sm:text-3xl ${valueCls}`}>
            {value}
          </p>
        </div>
        {Icon && (
          <span
            className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 ${tone}`}
          >
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>

      {sub && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-darksubtle">
          <span className="h-1 w-1 rounded-full bg-current opacity-60" />
          {sub}
        </p>
      )}
    </Wrapper>
  );
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex max-w-full gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-dark_border dark:bg-darklight"
    >
      {options.map((o) => {
        const active = value === o.value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition-all duration-200 ${
              active
                ? "bg-gradient-to-l from-[#ff6700] to-[#ff6437] text-white shadow-md shadow-[#ff6700]/25"
                : "text-slate-600 hover:bg-slate-50 hover:text-[#004d59] dark:text-darkmuted dark:hover:bg-dark_input dark:hover:text-white"
            }`}
          >
            {Icon && <Icon className="h-4 w-4" />}
            {o.label}
            {o.count !== undefined && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-darkmuted"
                }`}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─── Modal shell (portal → يغطي الشاشة كلها) ─────────────────────────────────
export function ModalShell({
  title,
  subtitle,
  avatarName,
  onClose,
  onRefresh,
  refreshing,
  children,
}) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      dir="rtl"
    >
      <div className="flex max-h-[92vh] w-full max-w-[900px] flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-dark_border dark:bg-darklight">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#004d59] via-[#003b46] to-[#002a33] px-5 py-4 text-white sm:px-6 sm:py-5">
          <div className="pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full bg-[#ff6700]/25 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 right-12 h-28 w-28 rounded-full bg-[#feaf00]/15 blur-2xl" />

          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff6700] to-[#feaf00] text-base font-black text-white shadow-lg shadow-[#ff6700]/30">
                {getInitials(avatarName || title) || "؟"}
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-extrabold text-white sm:text-xl">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 truncate text-xs font-medium text-white/75">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {onRefresh && (
                <button
                  onClick={onRefresh}
                  aria-label="تحديث"
                  title="تحديث"
                  className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 backdrop-blur-sm transition-colors hover:bg-white/20 hover:text-white"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                </button>
              )}
              <button
                onClick={onClose}
                aria-label="إغلاق"
                className="rounded-xl border border-white/15 bg-white/10 p-2 text-white/85 backdrop-blur-sm transition-colors hover:bg-rose-500/80 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>
    </div>,
    document.body
  );
}

export function ModalSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-slate-100 dark:bg-dark_input" />
        ))}
      </div>
      <div className="h-10 w-72 rounded-xl bg-slate-100 dark:bg-dark_input" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-dark_input" />
      ))}
    </div>
  );
}
