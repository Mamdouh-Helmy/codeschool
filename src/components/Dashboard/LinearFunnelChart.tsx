// components/Dashboard/LinearFunnelChart.tsx
"use client";
import Link from "next/link";
import { Icon } from "@iconify/react";

type Level = { level: string; count: number; color: string };

const levelMeta: Record<string, { ar: string; en: string; range: string; icon: string }> = {
  zero: { ar: "صفر", en: "Zero", range: "0h", icon: "ion:battery-dead-outline" },
  critical: { ar: "حرج", en: "Critical", range: "≤5h", icon: "ion:battery-half-outline" },
  low: { ar: "منخفض", en: "Low", range: "5–15h", icon: "ion:battery-charging-outline" },
  good: { ar: "جيد", en: "Good", range: ">15h", icon: "ion:battery-full-outline" },
};

const LinearFunnelChart = ({
  data,
  locale = "en",
}: {
  data: Level[];
  locale?: "ar" | "en";
}) => {
  const isAr = locale === "ar";
  const total = data.reduce((s, d) => s + d.count, 0);

  return (
    <section className="relative flex h-full min-h-[410px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight">
      <div className="pointer-events-none absolute -end-16 -top-16 h-40 w-40 rounded-full bg-[#feaf00]/10 blur-3xl" />

      <header className="relative flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#feaf00]/15 text-amber-600 ring-1 ring-[#feaf00]/25 dark:text-[#feaf00]">
            <Icon icon="ion:battery-charging-outline" className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-MidnightNavyText dark:text-white">
              {isAr ? "صحة الرصيد" : "Credit Health"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-darktext">
              {isAr ? "توزيع ساعات رصيد الباقات" : "Remaining hours breakdown"}
            </p>
          </div>
        </div>
        <Link
          href="/admin/overview"
          className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-[#ff6700] transition hover:border-[#ff6700] dark:border-dark_border dark:bg-darkmode"
        >
          {isAr ? "التفاصيل" : "Details"}
        </Link>
      </header>

      <div className="relative my-3">
        <div
          className="flex h-9 w-full overflow-hidden rounded-2xl border border-slate-100 bg-slate-100 shadow-inner dark:border-dark_border dark:bg-darkmode"
          dir="ltr"
        >
          {data.map((d) => {
            const pct = total > 0 ? (d.count / total) * 100 : 0;
            if (pct <= 0) return null;
            return (
              <div
                key={d.level}
                className="relative flex items-center justify-center transition-all duration-700"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(135deg, ${d.color} 0%, ${d.color}dd 100%)`,
                }}
                title={`${d.level}: ${d.count} (${Math.round(pct)}%)`}
              >
                {pct > 13 && (
                  <span className="text-[11px] font-black text-white drop-shadow">
                    {Math.round(pct)}%
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div
          className="mt-1.5 flex justify-between px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-darktext"
          dir="ltr"
        >
          <span>0h</span>
          <span>5h</span>
          <span>15h</span>
          <span>15h+</span>
        </div>
      </div>

      <ul className="relative flex-1 space-y-2">
        {data.map((d) => {
          const meta = levelMeta[d.level] || { ar: d.level, en: d.level, range: "", icon: "ion:ellipse" };
          const pct = total > 0 ? Math.round((d.count / total) * 100) : 0;

          return (
            <li
              key={d.level}
              className="relative flex items-center gap-3 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition-all hover:border-slate-200 dark:border-dark_border dark:bg-darkmode"
            >
              <span className="absolute inset-y-0 start-0 w-1" style={{ background: d.color }} />

              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                style={{ background: `${d.color}1a`, color: d.color }}
              >
                <Icon icon={meta.icon} className="h-4 w-4" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="text-[13px] font-bold text-MidnightNavyText dark:text-white">
                      {isAr ? meta.ar : meta.en}
                    </p>
                    <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-400 dark:bg-darklight dark:text-darkmuted">
                      {meta.range}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-sm font-black tabular-nums text-MidnightNavyText dark:text-white">
                      {d.count}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">({pct}%)</span>
                  </div>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-dark_input">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, background: d.color }}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="relative mt-3 flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-2.5 dark:border-dark_border dark:bg-darkmode">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-darktext">
          {isAr ? "طلاب بباقات" : "Packaged students"}
        </span>
        <span className="text-base font-black tabular-nums text-MidnightNavyText dark:text-white">
          {total.toLocaleString()}
        </span>
      </div>
    </section>
  );
};

export default LinearFunnelChart;
