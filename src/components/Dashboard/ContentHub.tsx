// components/Dashboard/ContentHub.tsx
"use client";
import Link from "next/link";
import { Icon } from "@iconify/react";

export type ContentStat = {
  label: string;
  value: string;
  change: string;
  isPositive: boolean;
  icon: string;
};

export type ContentAction = {
  label: string;
  description: string;
  href: string;
};

const ContentHub = ({
  stats,
  actions,
  locale = "en",
}: {
  stats: ContentStat[];
  actions: ContentAction[];
  locale?: "ar" | "en";
}) => {
  const isAr = locale === "ar";
  return (
    <section className="relative flex h-full min-h-[410px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-[#fff8f0] via-white to-white p-5 shadow-sm dark:border-dark_border dark:from-darkmode dark:via-darklight dark:to-darklight">
      <header className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff6700]/20 to-[#feaf00]/10 text-[#ff6700] ring-1 ring-[#ff6700]/20">
          <Icon icon="ion:sparkles-outline" className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-base font-extrabold text-MidnightNavyText dark:text-white">
            {isAr ? "مركز المحتوى" : "Content Hub"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-darktext">
            {isAr ? "المقالات والمشاريع والصفحات" : "Blog, projects & CMS"}
          </p>
        </div>
      </header>

      <div className="my-4 space-y-2.5">
        {stats.map((s) => (
          <div
            key={s.label}
            className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm transition-all hover:border-[#ff6700]/30 dark:border-dark_border dark:bg-darkmode"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff6700]/15 to-[#feaf00]/10 text-[#ff6700]">
                <Icon icon={s.icon} className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold text-slate-400 dark:text-darktext">
                  {s.label}
                </p>
                <p className="mt-0.5 text-xl font-black tabular-nums text-MidnightNavyText dark:text-white">
                  {s.value}
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                s.isPositive
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-600"
              }`}
            >
              {s.change}
            </span>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-darktext">
          {isAr ? "إجراءات سريعة" : "Quick Actions"}
        </p>
        {actions.map((a) => (
          <Link
            key={a.label}
            href={a.href}
            className="group flex items-center justify-between rounded-2xl border border-slate-100 bg-white px-3.5 py-2.5 transition-all hover:border-[#ff6700]/50 hover:bg-[#ff6700]/5 dark:border-dark_border dark:bg-darkmode"
          >
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-MidnightNavyText dark:text-white">
                {a.label}
              </p>
              <p className="truncate text-[10px] text-slate-400 dark:text-darktext">
                {a.description}
              </p>
            </div>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ff6700]/10 text-[#ff6700] transition-all group-hover:bg-[#ff6700] group-hover:text-white">
              <Icon icon="ion:arrow-forward" className="h-3.5 w-3.5 rtl:rotate-180" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default ContentHub;
