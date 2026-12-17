// components/Dashboard/VerticalFunnelChart.tsx
"use client";
import Link from "next/link";
import { Icon } from "@iconify/react";

type Stage = { stage: string; count: number; color: string; amount?: number };

const stageMeta: Record<string, { ar: string; en: string; icon: string }> = {
  pending: { ar: "قيد الانتظار", en: "Pending", icon: "ion:time-outline" },
  escrow: { ar: "في الإسكرو", en: "In Escrow", icon: "ion:lock-closed-outline" },
  suspended: { ar: "موقوف", en: "Suspended", icon: "ion:pause-circle-outline" },
  paid: { ar: "مدفوع", en: "Paid", icon: "ion:checkmark-circle-outline" },
};

const VerticalFunnelChart = ({
  data,
  locale = "en",
}: {
  data: Stage[];
  locale?: "ar" | "en";
}) => {
  const isAr = locale === "ar";
  const total = data.reduce((s, d) => s + d.count, 0);
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <section className="relative flex h-full min-h-[410px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#004d59] via-[#ff6700] to-[#feaf00]" />

      <header className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#004d59]/10 text-[#004d59] ring-1 ring-[#004d59]/20 dark:bg-teal-400/10 dark:text-teal-300 dark:ring-teal-400/20">
            <Icon icon="ion:git-commit-outline" className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-MidnightNavyText dark:text-white">
              {isAr ? "خط الفواتير" : "Billing Pipeline"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-darktext">
              {isAr ? "توزيع مراحل وحالة الفواتير" : "Invoice stages & outstanding"}
            </p>
          </div>
        </div>
        <Link
          href="/admin/billing"
          className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-[#004d59] transition hover:border-[#ff6700] hover:text-[#ff6700] dark:border-dark_border dark:bg-darkmode dark:text-darkmuted"
        >
          {isAr ? "الفواتير" : "Billing"}
        </Link>
      </header>

      <div className="relative my-4 flex-1">
        {/* خط المراحل متجاوب مع RTL/LTR عبر start-[17px] */}
        <div className="absolute bottom-3 start-[17px] top-3 w-0.5 bg-gradient-to-b from-slate-200 via-slate-300 to-slate-100 dark:from-dark_border dark:via-dark_border dark:to-transparent" />

        <ul className="relative space-y-2.5">
          {data.map((d) => {
            const meta = stageMeta[d.stage] || { ar: d.stage, en: d.stage, icon: "ion:ellipse" };
            const width = d.count > 0 ? Math.max(12, (d.count / maxCount) * 100) : 0;

            return (
              <li key={d.stage} className="relative flex items-center gap-3">
                <span
                  className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-4 border-white shadow-md dark:border-darklight"
                  style={{
                    background: d.color,
                    boxShadow: `0 0 0 3px ${d.color}20`,
                  }}
                >
                  <Icon icon={meta.icon} className="h-4 w-4 text-white" />
                </span>

                <div className="flex flex-1 flex-col gap-1.5 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-dark_border dark:bg-darkmode">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <p className="truncate text-[13px] font-bold text-MidnightNavyText dark:text-white">
                        {isAr ? meta.ar : meta.en}
                      </p>
                      {d.amount !== undefined && d.amount > 0 && (
                        <span className="rounded-full bg-[#feaf00]/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-[#feaf00]">
                          {(d.amount / 1000).toFixed(1)}k EGP
                        </span>
                      )}
                    </div>
                    <span className="text-base font-black tabular-nums text-MidnightNavyText dark:text-white">
                      {d.count}
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-dark_input">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${width}%`, background: d.color }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-2.5 dark:border-dark_border dark:bg-darkmode">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-darktext">
          {isAr ? "إجمالي الفواتير" : "Total invoices"}
        </span>
        <span className="text-base font-black tabular-nums text-MidnightNavyText dark:text-white">
          {total.toLocaleString()}
        </span>
      </div>
    </section>
  );
};

export default VerticalFunnelChart;
