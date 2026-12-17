// components/Dashboard/ActivityTimeline.tsx
"use client";
import { Icon } from "@iconify/react";

export type ActivityItem = {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  icon: string;
  tone: "success" | "info" | "warning" | "error";
};

const toneMap: Record<ActivityItem["tone"], { bg: string; ring: string; text: string }> = {
  success: { bg: "bg-emerald-500", ring: "ring-emerald-500/20", text: "text-emerald-600 dark:text-emerald-400" },
  info: { bg: "bg-[#004d59]", ring: "ring-[#004d59]/20", text: "text-[#004d59] dark:text-[#00a3b8]" },
  warning: { bg: "bg-[#feaf00]", ring: "ring-[#feaf00]/25", text: "text-amber-600 dark:text-[#feaf00]" },
  error: { bg: "bg-rose-500", ring: "ring-rose-500/20", text: "text-rose-600 dark:text-rose-400" },
};

const ActivityTimeline = ({
  items,
  locale = "en",
}: {
  items: ActivityItem[];
  locale?: "ar" | "en";
}) => {
  const isAr = locale === "ar";
  return (
    <section className="relative flex h-full min-h-[410px] w-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#004d59]/10 text-[#004d59] ring-1 ring-[#004d59]/20 dark:bg-teal-400/10 dark:text-teal-300 dark:ring-teal-400/20">
            <Icon icon="ion:pulse-outline" className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-MidnightNavyText dark:text-white">
              {isAr ? "الأنشطة المباشرة" : "Live Activity"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-darktext">
              {isAr ? "أحدث الأحداث والمدفوعات" : "Recent events & payments"}
            </p>
          </div>
        </div>

        <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
          LIVE
        </span>
      </header>

      <div className="relative mt-4 flex-1 overflow-y-auto pe-1">
        {items.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs font-medium text-slate-400 dark:text-darktext">
            {isAr ? "لا يوجد نشاط حديث" : "No recent activity"}
          </div>
        ) : (
          <ul className="relative space-y-3">
            <div className="absolute bottom-3 start-[15px] top-3 w-px bg-gradient-to-b from-slate-200 via-slate-200/60 to-transparent dark:from-dark_border dark:via-dark_border" />

            {items.map((item) => {
              const tone = toneMap[item.tone];
              return (
                <li
                  key={item.id}
                  className="relative flex gap-3 rounded-2xl border border-transparent p-1.5 transition hover:border-slate-100 hover:bg-slate-50/70 dark:hover:border-dark_border dark:hover:bg-darkmode/70"
                >
                  <span
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white dark:ring-darklight ${tone.bg}`}
                  >
                    <Icon icon={item.icon} className="h-3.5 w-3.5 text-white" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13px] font-bold leading-snug text-MidnightNavyText dark:text-white">
                        {item.title}
                      </p>
                      <span className={`shrink-0 text-[10px] font-extrabold ${tone.text}`}>
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-darktext">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};

export default ActivityTimeline;
