// components/Dashboard/WeeklyEngagement.tsx
"use client";
import { Icon } from "@iconify/react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

export type PerformancePoint = { label: string; value: number; groups?: number };

type Props = {
  data: PerformancePoint[];
  locale?: "ar" | "en";
};

const WeeklyEngagement = ({ data, locale = "en" }: Props) => {
  const isAr = locale === "ar";
  const clampedData = data.map((p) => ({
    ...p,
    value: Math.max(0, Math.min(100, Math.round(p.value || 0))),
  }));

  const activeDays = clampedData.filter((d) => d.value > 0);
  const avg =
    activeDays.length > 0
      ? Math.round(activeDays.reduce((s, p) => s + p.value, 0) / activeDays.length)
      : 0;
  const peak = clampedData.length > 0 ? Math.max(...clampedData.map((p) => p.value)) : 0;
  const peakDay = clampedData.find((p) => p.value === peak)?.label || "—";

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (avg / 100) * circumference;

  return (
    <section className="relative flex h-full min-h-[410px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight">
      <div className="pointer-events-none absolute -end-16 -top-16 h-44 w-44 rounded-full bg-[#ff6700]/10 blur-3xl" />

      <header className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff6700]/10 text-[#ff6700] ring-1 ring-[#ff6700]/20">
            <Icon icon="ion:stats-chart-outline" className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-MidnightNavyText dark:text-white">
              {isAr ? "تفاعل الأسبوع وإشغال الجروبات" : "Weekly Group Occupancy"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-darktext">
              {isAr ? "نسبة امتلاء المقاعد في الجروبات النشطة حسب اليوم" : "Seat occupancy across active groups"}
            </p>
          </div>
        </div>

        <span className="rounded-xl bg-emerald-500/10 px-3 py-1 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
          {avg >= 70
            ? isAr ? "أداء ممتاز" : "Excellent"
            : avg >= 45
              ? isAr ? "أداء جيد" : "Good"
              : isAr ? "بحاجة تحسين" : "Needs attention"}
        </span>
      </header>

      {/* Top Gauge + Peak Summary */}
      <div className="relative my-3 flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-dark_border dark:bg-darkmode sm:flex-row sm:items-center">
        <div className="relative mx-auto shrink-0 sm:mx-0">
          <svg width="96" height="96" className="-rotate-90">
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              strokeWidth="9"
              className="stroke-slate-200/80 dark:stroke-dark_input"
            />
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              strokeWidth="9"
              strokeLinecap="round"
              stroke="url(#weeklyPerfGrad)"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-1000"
            />
            <defs>
              <linearGradient id="weeklyPerfGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#004d59" />
                <stop offset="50%" stopColor="#ff6700" />
                <stop offset="100%" stopColor="#feaf00" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-black leading-none tabular-nums text-MidnightNavyText dark:text-white">
              {avg}%
            </span>
            <span className="mt-0.5 text-[9px] font-bold uppercase text-slate-400 dark:text-darktext">
              {isAr ? "متوسط" : "AVG"}
            </span>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-slate-200/70 bg-white p-3 dark:border-dark_border dark:bg-darklight">
            <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-darktext">
              {isAr ? "يوم الذروة" : "Peak Day"}
            </p>
            <p className="mt-1 text-sm font-black text-[#ff6700]">
              {peakDay} · {peak}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/70 bg-white p-3 dark:border-dark_border dark:bg-darklight">
            <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-darktext">
              {isAr ? "أيام الدراسة النشطة" : "Active Days"}
            </p>
            <p className="mt-1 text-sm font-black text-[#004d59] dark:text-teal-300">
              {activeDays.length} / 7 {isAr ? "أيام" : "days"}
            </p>
          </div>
        </div>
      </div>

      {/* Recharts BarChart */}
      <div className="relative h-48 w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={clampedData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
              stroke="#94a3b8"
            />
            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              stroke="#94a3b8"
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              formatter={(value: unknown, _name: unknown, props: any) => [
                `${value}%${props?.payload?.groups ? ` (${props.payload.groups} ${isAr ? "مجموعة" : "groups"})` : ""}`,
                isAr ? "نسبة الإشغال" : "Occupancy",
              ]}
              contentStyle={{
                borderRadius: "14px",
                border: "1px solid rgba(148,163,184,0.25)",
                background: "rgba(15, 23, 42, 0.92)",
                color: "#fff",
                fontSize: "12px",
              }}
              itemStyle={{ color: "#fff" }}
            />
            <Bar dataKey="value" radius={[10, 10, 0, 0]} barSize={28}>
              {clampedData.map((entry, idx) => (
                <Cell
                  key={idx}
                  fill={entry.value === peak && peak > 0 ? "#ff6700" : "#007a8a"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

export default WeeklyEngagement;
