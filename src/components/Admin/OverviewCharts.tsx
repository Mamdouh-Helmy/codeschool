"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { TrendingUp, PieChart as PieIcon, Award, CheckCircle2 } from "lucide-react";

interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
}

interface MonthlyPoint {
  month: string;
  hours: number;
  sessions: number;
}

interface DistributionItem {
  key?: string;
  name: string;
  value: number;
  color: string;
}

interface InstructorBarItem {
  name: string;
  hours: number;
}

interface OverviewChartsData {
  monthlyActivity?: MonthlyPoint[];
  creditDistribution?: DistributionItem[];
  topInstructors?: InstructorBarItem[];
  attendanceBreakdown?: DistributionItem[];
  groupBreakdown?: DistributionItem[];
}

interface OverviewStats {
  students?: { total?: number };
  credit?: { active?: number };
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-PowderBlueBorder dark:border-dark_border bg-white/95 dark:bg-darkmode/95 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md">
      {label !== undefined && label !== "" && (
        <p className="font-bold text-MidnightNavyText dark:text-white mb-1">{label}</p>
      )}
      {payload.map((entry: TooltipEntry, idx: number) => (
        <div key={idx} className="flex items-center gap-2 text-SlateBlueText dark:text-darktext">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: entry.color || "#ff6700" }}
          />
          <span>{entry.name}:</span>
          <strong className="text-MidnightNavyText dark:text-white tabular-nums">
            {entry.value}
          </strong>
        </div>
      ))}
    </div>
  );
}

export default function OverviewCharts({
  charts,
  stats,
}: {
  charts?: OverviewChartsData;
  stats?: OverviewStats;
}) {
  if (!charts) return null;

  const monthlyActivity = charts.monthlyActivity || [];
  const creditDistribution = charts.creditDistribution || [];
  const topInstructors = charts.topInstructors || [];
  const attendanceBreakdown = charts.attendanceBreakdown || [];
  const groupBreakdown = charts.groupBreakdown || [];

  const totalAtt = attendanceBreakdown.reduce((s: number, a: DistributionItem) => s + a.value, 0);
  const presentItem = attendanceBreakdown.find((a: DistributionItem) => a.name === "حاضر");
  const attendancePct =
    totalAtt > 0 && presentItem ? Math.round((presentItem.value / totalAtt) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Row 1: Monthly Activity Area Chart + Credit Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Monthly Teaching AreaChart */}
        <div className="lg:col-span-7 rounded-2xl border border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darklight p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-MidnightNavyText dark:text-white">
                  نشاط التدريس الشهري (آخر 6 أشهر)
                </h3>
                <p className="text-xs text-SlateBlueText dark:text-darktext">
                  عدد الساعات والجلسات المكتملة فعلياً
                </p>
              </div>
            </div>
          </div>

          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyActivity} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="ovHoursGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff6700" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#ff6700" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="ovSessionsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="hours"
                  name="الساعات"
                  stroke="#ff6700"
                  strokeWidth={2.5}
                  fill="url(#ovHoursGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="sessions"
                  name="الجلسات"
                  stroke="#0ea5e9"
                  strokeWidth={2}
                  fill="url(#ovSessionsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Credit Distribution Donut Chart */}
        <div className="lg:col-span-5 rounded-2xl border border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darklight p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <PieIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-MidnightNavyText dark:text-white">
                توزيع باقات الطلاب
              </h3>
              <p className="text-xs text-SlateBlueText dark:text-darktext">
                إجمالي {stats?.students?.total || 0} طالب مسجل
              </p>
            </div>
          </div>

          <div className="h-52 w-full relative" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={creditDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {creditDistribution.map((entry: DistributionItem, idx: number) => (
                    <Cell key={idx} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-MidnightNavyText dark:text-white tabular-nums">
                {stats?.credit?.active || 0}
              </span>
              <span className="text-[11px] text-SlateBlueText dark:text-darktext">
                باقة نشطة
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-2">
            {creditDistribution.map((item: DistributionItem, idx: number) => (
              <div key={item.key || idx} className="flex items-center gap-1.5 text-xs">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-SlateBlueText dark:text-darktext">{item.name}:</span>
                <strong className="text-MidnightNavyText dark:text-white tabular-nums">
                  {item.value}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Top Instructors Bar Chart + Attendance & Groups Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Top Instructors Horizontal BarChart */}
        <div className="lg:col-span-7 rounded-2xl border border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darklight p-5 shadow-sm">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-MidnightNavyText dark:text-white">
                أكثر المدرسين ساعات تدريس
              </h3>
              <p className="text-xs text-SlateBlueText dark:text-darktext">
                مقارنة أعلى المدرسين حسب الساعات الفعلية
              </p>
            </div>
          </div>

          <div className="h-56 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topInstructors}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={100}
                  tick={{ fontSize: 12 }}
                  stroke="#94a3b8"
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar
                  dataKey="hours"
                  name="الساعات"
                  fill="#ff6700"
                  radius={[0, 8, 8, 0]}
                  barSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Attendance & Groups Health */}
        <div className="lg:col-span-5 rounded-2xl border border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darklight p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-MidnightNavyText dark:text-white">
                  مؤشر الحضور والمجموعات
                </h3>
                <p className="text-xs text-SlateBlueText dark:text-darktext">
                  ملخص التزام الطلاب وحالة الجروبات
                </p>
              </div>
            </div>
            <span className="text-xl font-extrabold text-emerald-500 tabular-nums">
              {attendancePct}%
            </span>
          </div>

          {/* Attendance Segmented Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-SlateBlueText dark:text-darktext">
              <span>نسبة حضور الطلاب</span>
              <strong className="text-MidnightNavyText dark:text-white">{totalAtt} سجل</strong>
            </div>
            <div className="h-3 w-full rounded-full bg-IcyBreeze dark:bg-dark_input overflow-hidden flex">
              {attendanceBreakdown.map((item: DistributionItem, idx: number) => {
                const pct = totalAtt > 0 ? (item.value / totalAtt) * 100 : 0;
                return (
                  <div
                    key={idx}
                    style={{ width: `${pct}%`, backgroundColor: item.color }}
                    title={`${item.name}: ${item.value}`}
                  />
                );
              })}
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              {attendanceBreakdown.map((item: DistributionItem, idx: number) => (
                <span key={idx} className="inline-flex items-center gap-1.5 text-xs text-SlateBlueText dark:text-darktext">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name}: <strong className="text-MidnightNavyText dark:text-white">{item.value}</strong>
                </span>
              ))}
            </div>
          </div>

          {/* Group Status Mini Cards */}
          <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-PowderBlueBorder dark:border-dark_border">
            {groupBreakdown.map((g: DistributionItem, idx: number) => (
              <div
                key={idx}
                className="rounded-xl bg-IcyBreeze/60 dark:bg-dark_input/60 p-3 text-center"
              >
                <div className="text-lg font-extrabold tabular-nums" style={{ color: g.color }}>
                  {g.value}
                </div>
                <div className="text-[11px] text-SlateBlueText dark:text-darktext mt-0.5">
                  مجموعات {g.name}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
