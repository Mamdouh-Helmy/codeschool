"use client";

import React, { useState } from "react";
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
import {
  TrendingUp,
  TrendingDown,
  PieChart as PieIcon,
  Award,
  CheckCircle2,
  Package,
  AlertTriangle,
  ArrowUpLeft,
  Flame,
} from "lucide-react";
import { formatHM, PACKAGE_LABELS } from "./OverviewShared";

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
  _id?: string;
  name: string;
  fullName?: string;
  hours: number;
  minutes?: number;
  sessions?: number;
  groupsCount?: number;
}

interface PackageTierItem {
  key: string;
  name: string;
  count: number;
  remainingHours: number;
  color: string;
}

interface AttentionStudent {
  _id: string;
  name: string;
  enrollmentNumber?: string;
  remainingHours: number;
  totalHours: number;
  status: string;
  packageType?: string;
}

export interface OverviewChartsData {
  monthlyActivity?: MonthlyPoint[];
  monthGrowthPct?: number;
  totalPurchasedHours?: number;
  hoursUtilizationPct?: number;
  creditDistribution?: DistributionItem[];
  topInstructors?: InstructorBarItem[];
  packageTiers?: PackageTierItem[];
  attendanceBreakdown?: DistributionItem[];
  groupBreakdown?: DistributionItem[];
  attentionStudents?: AttentionStudent[];
}

interface OverviewStats {
  students?: { total?: number };
  credit?: {
    active?: number;
    totalRemainingHours?: number;
    totalUsedHours?: number;
  };
  groups?: { total?: number };
}

interface OverviewChartsProps {
  charts?: OverviewChartsData;
  stats?: OverviewStats;
  onSelectInstructor?: (inst: { _id: string; name: string }) => void;
  onSelectStudent?: (stu: { _id: string; name: string }) => void;
  onJumpToLowStudents?: () => void;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-dark_border bg-white/95 dark:bg-darkmode/95 px-4 py-3 text-xs shadow-2xl backdrop-blur-md">
      {label !== undefined && label !== "" && (
        <p className="mb-1.5 border-b border-slate-100 dark:border-dark_border pb-1 font-extrabold text-[#004d59] dark:text-white">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry: TooltipEntry, idx: number) => (
          <div
            key={idx}
            className="flex items-center justify-between gap-4 text-slate-600 dark:text-darkmuted"
          >
            <span className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color || "#ff6700" }}
              />
              {entry.name}
            </span>
            <strong className="font-black tabular-nums text-slate-900 dark:text-white">
              {entry.value}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function OverviewCharts({
  charts,
  stats,
  onSelectInstructor,
  onSelectStudent,
  onJumpToLowStudents,
}: OverviewChartsProps) {
  const [activityMode, setActivityMode] = useState<"both" | "hours" | "sessions">("both");

  if (!charts) return null;

  const monthlyActivity = charts.monthlyActivity || [];
  const monthGrowthPct = charts.monthGrowthPct ?? 0;
  const creditDistribution = charts.creditDistribution || [];
  const topInstructors = charts.topInstructors || [];
  const packageTiers = charts.packageTiers || [];
  const attendanceBreakdown = charts.attendanceBreakdown || [];
  const groupBreakdown = charts.groupBreakdown || [];
  const attentionStudents = charts.attentionStudents || [];
  const hoursUtilizationPct = charts.hoursUtilizationPct ?? 0;
  const totalPurchasedHours = charts.totalPurchasedHours ?? 0;

  const totalAtt = attendanceBreakdown.reduce(
    (s: number, a: DistributionItem) => s + a.value,
    0
  );
  const presentItem = attendanceBreakdown.find((a: DistributionItem) => a.name === "حاضر");
  const attendancePct =
    totalAtt > 0 && presentItem ? Math.round((presentItem.value / totalAtt) * 100) : 0;

  const maxInstMinutes = Math.max(
    ...topInstructors.map((i: InstructorBarItem) => i.minutes || i.hours * 60 || 0),
    1
  );

  return (
    <div className="space-y-5">
      {/* ═══ BENTO ROW 1: Teaching Velocity Hero (7 cols) + Credit Health Donut (5 cols) ═══ */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 1. Teaching Velocity Hero Card */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight sm:p-6 lg:col-span-7">
          <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-[#ff6700]/10 blur-3xl" />

          <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff6700] to-[#feaf00] text-white shadow-lg shadow-[#ff6700]/25">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-[#004d59] dark:text-white">
                    مؤشر نشاط التدريس
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      monthGrowthPct >= 0
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {monthGrowthPct >= 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {monthGrowthPct >= 0 ? `+${monthGrowthPct}%` : `${monthGrowthPct}%`} عن الشهر الماضي
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-darkmuted">
                  تطوّر الساعات والجلسات المكتملة خلال آخر 6 أشهر
                </p>
              </div>
            </div>

            {/* Interactive Mode Switcher */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50 p-1 dark:border-dark_border dark:bg-darkmode">
              {[
                { id: "both" as const, label: "الكل" },
                { id: "hours" as const, label: "الساعات" },
                { id: "sessions" as const, label: "الجلسات" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActivityMode(m.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                    activityMode === m.id
                      ? "bg-[#004d59] text-white shadow-sm dark:bg-[#ff6700]"
                      : "text-slate-500 hover:text-slate-800 dark:text-darkmuted dark:hover:text-white"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monthlyActivity}
                margin={{ top: 10, right: 14, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="csHoursGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff6700" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#ff6700" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="csSessionsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#004d59" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#004d59" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  stroke="#94a3b8"
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  stroke="#94a3b8"
                />
                <Tooltip content={<CustomTooltip />} />
                {(activityMode === "both" || activityMode === "hours") && (
                  <Area
                    type="monotone"
                    dataKey="hours"
                    name="الساعات"
                    stroke="#ff6700"
                    strokeWidth={3}
                    fill="url(#csHoursGrad)"
                    activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff", fill: "#ff6700" }}
                  />
                )}
                {(activityMode === "both" || activityMode === "sessions") && (
                  <Area
                    type="monotone"
                    dataKey="sessions"
                    name="الجلسات"
                    stroke="#14b8a6"
                    strokeWidth={2.5}
                    fill="url(#csSessionsGrad)"
                    activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff", fill: "#14b8a6" }}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Credit Distribution Donut + Hours Utilization Card */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight sm:p-6 lg:col-span-5">
          <div className="pointer-events-none absolute -bottom-16 -right-16 h-44 w-44 rounded-full bg-[#004d59]/10 blur-3xl" />

          <div className="relative flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#004d59]/10 text-[#004d59] dark:bg-teal-400/10 dark:text-teal-300">
                <PieIcon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#004d59] dark:text-white">
                  صحة أرصدة الطلاب
                </h3>
                <p className="text-xs text-slate-500 dark:text-darkmuted">
                  إجمالي {stats?.students?.total || 0} طالب مسجل
                </p>
              </div>
            </div>
            <span className="rounded-xl bg-[#feaf00]/15 px-2.5 py-1 text-xs font-extrabold text-amber-700 dark:text-[#feaf00]">
              استهلاك {hoursUtilizationPct}%
            </span>
          </div>

          <div className="relative my-3 h-48 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={creditDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={80}
                  paddingAngle={4}
                  cornerRadius={6}
                >
                  {creditDistribution.map((entry: DistributionItem, idx: number) => (
                    <Cell key={idx} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black tabular-nums text-[#004d59] dark:text-white">
                {stats?.credit?.active || 0}
              </span>
              <span className="text-[11px] font-bold text-slate-400 dark:text-darkmuted">
                باقة نشطة
              </span>
            </div>
          </div>

          <div className="relative space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {creditDistribution.map((item: DistributionItem, idx: number) => (
                <div
                  key={item.key || idx}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-100 bg-slate-50/80 px-2.5 py-1 text-xs dark:border-dark_border dark:bg-darkmode"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-medium text-slate-600 dark:text-darkmuted">
                    {item.name}
                  </span>
                  <strong className="font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {item.value}
                  </strong>
                </div>
              ))}
            </div>

            {/* Hours Utilization Bar */}
            <div className="rounded-2xl border border-slate-100 bg-[#fff8f0]/70 p-3 dark:border-dark_border dark:bg-darkmode">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#004d59] dark:text-slate-300">
                  نسبة استهلاك ساعات الباقات
                </span>
                <span className="font-extrabold tabular-nums text-[#ff6700]">
                  {stats?.credit?.totalUsedHours || 0} / {totalPurchasedHours} ساعة
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white dark:bg-dark_input">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#ff6700] via-[#feaf00] to-[#004d59] transition-all duration-700"
                  style={{ width: `${hoursUtilizationPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ BENTO ROW 2: Leaderboard (4 cols) + Package Tiers (4 cols) + Attendance & Attention Queue (4 cols) ═══ */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 3. Top Instructors Interactive Leaderboard */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight sm:p-6 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#feaf00]/15 text-amber-600 dark:text-[#feaf00]">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#004d59] dark:text-white">
                  أعلى المدرسين ساعات
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-darkmuted">
                  اضغط على المدرس لعرض سجله الكامل
                </p>
              </div>
            </div>
            <Flame className="h-4 w-4 text-[#ff6700]" />
          </div>

          {topInstructors.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-400">لا توجد بيانات مدرسين بعد</p>
          ) : (
            <div className="space-y-3">
              {topInstructors.map((inst: InstructorBarItem, idx: number) => {
                const instMins = inst.minutes ?? Math.round((inst.hours || 0) * 60);
                const pct = Math.max(8, Math.round((instMins / maxInstMinutes) * 100));
                const rankBadge =
                  idx === 0
                    ? "bg-gradient-to-br from-[#feaf00] to-[#ff6700] text-white shadow-sm shadow-[#ff6700]/30"
                    : idx === 1
                    ? "bg-[#004d59] text-white"
                    : idx === 2
                    ? "bg-[#ff6700]/15 text-[#ff6700]"
                    : "bg-slate-100 text-slate-500 dark:bg-dark_input dark:text-darkmuted";

                return (
                  <button
                    key={inst._id || idx}
                    type="button"
                    onClick={() =>
                      inst._id &&
                      onSelectInstructor?.({
                        _id: inst._id,
                        name: inst.fullName || inst.name,
                      })
                    }
                    className="group block w-full rounded-2xl border border-slate-100 bg-slate-50/60 p-3 text-right transition-all hover:border-[#ff6700]/40 hover:bg-[#fff8f0]/60 dark:border-dark_border dark:bg-darkmode/70 dark:hover:bg-dark_input/70"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-black ${rankBadge}`}
                        >
                          {idx + 1}
                        </span>
                        <span className="truncate text-xs font-bold text-slate-800 group-hover:text-[#ff6700] dark:text-white">
                          {inst.fullName || inst.name}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs font-black tabular-nums text-[#004d59] dark:text-[#feaf00]">
                        {formatHM(instMins)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/70 dark:bg-dark_input">
                        <div
                          className="h-full rounded-full bg-gradient-to-l from-[#ff6700] to-[#feaf00] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400 dark:text-darksubtle">
                        {inst.sessions || 0} جلسة
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 4. Package Tiers Distribution Card */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight sm:p-6 lg:col-span-4">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff6700]/10 text-[#ff6700]">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#004d59] dark:text-white">
                توزيع أنواع الباقات
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-darkmuted">
                عدد الطلاب والساعات المتبقية بكل باقة
              </p>
            </div>
          </div>

          {packageTiers.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-400">
              لا توجد باقات مفعّلة حالياً
            </p>
          ) : (
            <>
              <div className="h-44 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={packageTiers}
                    margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                      stroke="#94a3b8"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      stroke="#94a3b8"
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="عدد الطلاب" radius={[10, 10, 0, 0]} barSize={32}>
                      {packageTiers.map((tier: PackageTierItem, i: number) => (
                        <Cell key={tier.key || i} fill={tier.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                {packageTiers.map((tier: PackageTierItem) => (
                  <div
                    key={tier.key}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 dark:border-dark_border dark:bg-darkmode"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-600 dark:text-darkmuted">
                        {tier.name}
                      </span>
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: tier.color }}
                      />
                    </div>
                    <p className="mt-0.5 text-sm font-black tabular-nums text-[#004d59] dark:text-white">
                      {tier.count} طالب
                    </p>
                    <p className="text-[10px] text-slate-400">
                      متبقي {tier.remainingHours} ساعة
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* 5. Attendance Pulse + Attention Queue */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight sm:p-6 lg:col-span-4">
          {/* Attendance + Groups Health */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#004d59] dark:text-white">
                    مؤشر الالتزام والمجموعات
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-darkmuted">
                    {totalAtt} سجل حضور مكتمل
                  </p>
                </div>
              </div>
              <span className="rounded-2xl bg-emerald-500/10 px-3 py-1 text-lg font-black tabular-nums text-emerald-600 dark:text-emerald-400">
                {attendancePct}%
              </span>
            </div>

            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-dark_input">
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

            <div className="grid grid-cols-3 gap-2">
              {groupBreakdown.map((g: DistributionItem, idx: number) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-center dark:border-dark_border dark:bg-darkmode"
                >
                  <div
                    className="text-base font-black tabular-nums"
                    style={{ color: g.color }}
                  >
                    {g.value}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500 dark:text-darkmuted">
                    مجموعات {g.name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Attention Needed Queue */}
          <div className="border-t border-slate-100 pt-3 dark:border-dark_border">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#004d59] dark:text-white">
                <AlertTriangle className="h-3.5 w-3.5 text-[#ff6700]" />
                طلاب يحتاجون متابعة
              </span>
              {attentionStudents.length > 0 && onJumpToLowStudents && (
                <button
                  type="button"
                  onClick={onJumpToLowStudents}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#ff6700] hover:underline"
                >
                  عرض الكل
                  <ArrowUpLeft className="h-3 w-3" />
                </button>
              )}
            </div>

            {attentionStudents.length === 0 ? (
              <div className="rounded-xl bg-emerald-500/10 p-3 text-center text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                ممتاز! كل الطلاب أرصدتهم في وضع آمن
              </div>
            ) : (
              <div className="space-y-1.5">
                {attentionStudents.slice(0, 4).map((stu: AttentionStudent) => (
                  <button
                    key={stu._id}
                    type="button"
                    onClick={() => onSelectStudent?.({ _id: stu._id, name: stu.name })}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-right transition-colors hover:border-[#ff6700]/40 hover:bg-[#fff8f0]/60 dark:border-dark_border dark:bg-darkmode dark:hover:bg-dark_input"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-800 dark:text-white">
                        {stu.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {stu.packageType
                          ? (PACKAGE_LABELS as Record<string, string>)[stu.packageType] ||
                            stu.packageType
                          : "رصيد"}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                        stu.remainingHours <= 0
                          ? "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                          : "bg-[#feaf00]/15 text-amber-700 dark:text-[#feaf00]"
                      }`}
                    >
                      {stu.remainingHours <= 0 ? "منتهي" : `${stu.remainingHours} س متبقية`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
