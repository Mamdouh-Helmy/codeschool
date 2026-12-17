// components/Dashboard/MetricCard.tsx
"use client";
import { Icon } from "@iconify/react";
import { METRIC_ACCENTS } from "@/lib/constants/dashboard";

export type MetricTrend = {
  value: string;
  isPositive: boolean;
  description: string;
};

type Props = {
  label: string;
  value: string;
  icon: string;
  trend: MetricTrend;
  sublabel?: string;
  accent?: keyof typeof METRIC_ACCENTS;
  spark?: number[];
};

const SPARK_COLORS: Record<keyof typeof METRIC_ACCENTS, string> = {
  primary: "#ff6700",
  secondary: "#007a8a",
  emerald: "#10b981",
  amber: "#feaf00",
};

const MetricCard = ({
  label,
  value,
  icon,
  trend,
  sublabel,
  accent = "primary",
  spark = [38, 52, 46, 68, 60, 82, 95],
}: Props) => {
  const a = METRIC_ACCENTS[accent];
  const strokeColor = SPARK_COLORS[accent];

  const min = Math.min(...spark);
  const max = Math.max(...spark, min + 1);
  const pts = spark
    .map((v, i) => {
      const x = (i / Math.max(spark.length - 1, 1)) * 64;
      const y = 22 - ((v - min) / (max - min)) * 18;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <article className="group relative flex h-full min-h-[154px] flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#ff6700]/40 hover:shadow-lg dark:border-dark_border dark:bg-darklight">
      <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${a.bar}`} />

      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-slate-500 dark:text-darkmuted">{label}</p>
          <p className="mt-2 truncate text-2xl font-black tracking-tight tabular-nums text-MidnightNavyText dark:text-white sm:text-[26px]">
            {value}
          </p>
          {sublabel && (
            <p className="mt-1 truncate text-[11px] font-medium text-slate-400 dark:text-darktext">
              {sublabel}
            </p>
          )}
        </div>

        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 transition-transform duration-300 group-hover:scale-105 ${a.bg} ${a.ring} ${a.text}`}
        >
          <Icon icon={icon} className="h-5 w-5" />
        </span>
      </header>

      <footer className="mt-4 flex items-end justify-between gap-2 border-t border-slate-100 pt-3 dark:border-dark_border">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
              trend.isPositive
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
            }`}
          >
            <Icon
              icon={trend.isPositive ? "ion:trending-up" : "ion:trending-down"}
              className="h-3 w-3"
            />
            {trend.value}
          </span>
          <span className="truncate text-[11px] text-slate-400 dark:text-darktext">
            {trend.description}
          </span>
        </div>

        <svg width="64" height="24" viewBox="0 0 64 24" className="shrink-0 opacity-75">
          <polyline
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={pts}
          />
        </svg>
      </footer>
    </article>
  );
};

export default MetricCard;
