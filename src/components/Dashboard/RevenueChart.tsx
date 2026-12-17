// components/Dashboard/RevenueChart.tsx
"use client";
import { Icon } from "@iconify/react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

type Point = { month: string; collected: number; escrow: number };

interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
}

function RevenueTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 text-xs shadow-2xl backdrop-blur-md dark:border-dark_border dark:bg-darkmode/95">
      {label && (
        <p className="mb-1.5 border-b border-slate-100 pb-1 font-extrabold text-[#004d59] dark:border-dark_border dark:text-white">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-darkmuted">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color || "#10b981" }}
              />
              {entry.name}
            </span>
            <strong className="font-black tabular-nums text-slate-900 dark:text-white">
              {Number(entry.value || 0).toLocaleString()} EGP
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}

const RevenueChart = ({
  data,
  locale = "en",
  totalRecognized,
}: {
  data: Point[];
  locale?: "ar" | "en";
  totalRecognized?: number;
}) => {
  const isAr = locale === "ar";
  const totalCollected = data.reduce((s, d) => s + d.collected, 0);
  const totalEscrow = data.reduce((s, d) => s + d.escrow, 0);

  return (
    <section className="relative flex h-full min-h-[410px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight">
      <div className="pointer-events-none absolute -end-16 -top-16 h-44 w-44 rounded-full bg-emerald-500/10 blur-3xl" />

      <header className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 text-emerald-600 ring-1 ring-emerald-500/20 dark:text-emerald-400">
            <Icon icon="ion:analytics-outline" className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-MidnightNavyText dark:text-white">
              {isAr ? "تدفق الإيرادات" : "Revenue Flow"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-darktext">
              {isAr ? "تحليل الإيرادات المحصّلة والإسكرو لآخر 6 شهور" : "Collected vs Escrow revenue (Last 6 months)"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[11px] font-bold dark:border-dark_border dark:bg-darkmode">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-darkmuted">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            {isAr ? "محصّل" : "Collected"}
          </span>
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-darkmuted">
            <span className="h-2.5 w-2.5 rounded-full bg-[#feaf00]" />
            {isAr ? "إسكرو" : "Escrow"}
          </span>
        </div>
      </header>

      <div className="relative my-4 h-56 w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="dashGradCollected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="dashGradEscrow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#feaf00" stopOpacity={0.36} />
                <stop offset="95%" stopColor="#feaf00" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
              stroke="#94a3b8"
            />
            <YAxis
              tick={{ fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              stroke="#94a3b8"
              tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
            />
            <Tooltip content={<RevenueTooltip />} />
            <Area
              type="monotone"
              dataKey="escrow"
              name={isAr ? "إسكرو" : "Escrow"}
              stroke="#feaf00"
              strokeWidth={2.5}
              fill="url(#dashGradEscrow)"
              activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff", fill: "#feaf00" }}
            />
            <Area
              type="monotone"
              dataKey="collected"
              name={isAr ? "محصّل" : "Collected"}
              stroke="#10b981"
              strokeWidth={3}
              fill="url(#dashGradCollected)"
              activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff", fill: "#10b981" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="relative grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/15 bg-emerald-500/5 p-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            {isAr ? "محصّل (6 شهور)" : "6M Collected"}
          </p>
          <p className="mt-1 text-lg font-black tabular-nums text-MidnightNavyText dark:text-white">
            {totalCollected.toLocaleString()}
            <span className="ms-1 text-[10px] font-semibold text-slate-400">EGP</span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#feaf00]/20 bg-[#feaf00]/5 p-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-[#feaf00]">
            {isAr ? "إسكرو (6 شهور)" : "6M Escrow"}
          </p>
          <p className="mt-1 text-lg font-black tabular-nums text-MidnightNavyText dark:text-white">
            {totalEscrow.toLocaleString()}
            <span className="ms-1 text-[10px] font-semibold text-slate-400">EGP</span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#004d59]/15 bg-[#004d59]/5 p-3 dark:border-teal-400/15 dark:bg-teal-400/5">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#004d59] dark:text-teal-300">
            {isAr ? "إجمالي المحصّل الكلي" : "All-time Collected"}
          </p>
          <p className="mt-1 text-lg font-black tabular-nums text-MidnightNavyText dark:text-white">
            {(totalRecognized ?? totalCollected).toLocaleString()}
            <span className="ms-1 text-[10px] font-semibold text-slate-400">EGP</span>
          </p>
        </div>
      </div>
    </section>
  );
};

export default RevenueChart;
