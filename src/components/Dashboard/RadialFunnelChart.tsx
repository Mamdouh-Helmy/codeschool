// components/Dashboard/RadialFunnelChart.tsx
"use client";
import { Icon } from "@iconify/react";
import { ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis, Tooltip } from "recharts";

type Stage = { stage: string; count: number; color: string };

const stageMeta: Record<string, { ar: string; en: string; icon: string }> = {
  enrolled: { ar: "مسجل", en: "Enrolled", icon: "ion:person-add-outline" },
  assigned_to_group: { ar: "في مجموعة", en: "In Group", icon: "ion:people-outline" },
  has_active_package: { ar: "باقة نشطة", en: "Active Pkg", icon: "ion:card-outline" },
  attended_session: { ar: "حضر سيشن", en: "Attended", icon: "ion:checkmark-done-outline" },
};

const RadialFunnelChart = ({
  data,
  locale = "en",
  totalStudents,
}: {
  data: Stage[];
  locale?: "ar" | "en";
  totalStudents?: number;
}) => {
  const isAr = locale === "ar";
  // القاعدة الصحيحة هي إجمالي الطلاب المسجلين (مش مجموع المراحل المتداخلة)
  const baseTotal = totalStudents ?? (data[0]?.count || 0);

  const chartData = [...data]
    .map((d) => {
      const meta = stageMeta[d.stage] || { ar: d.stage, en: d.stage, icon: "ion:ellipse" };
      const pct = baseTotal > 0 ? Math.min(100, Math.round((d.count / baseTotal) * 100)) : 0;
      return {
        name: isAr ? meta.ar : meta.en,
        stage: d.stage,
        count: d.count,
        pct,
        fill: d.color,
      };
    })
    .reverse();

  return (
    <section className="relative flex h-full min-h-[410px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight">
      <div className="pointer-events-none absolute -bottom-16 -start-16 h-40 w-40 rounded-full bg-[#ff6700]/10 blur-3xl" />

      <header className="relative flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff6700]/10 text-[#ff6700] ring-1 ring-[#ff6700]/20">
            <Icon icon="ion:radio-button-on-outline" className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-MidnightNavyText dark:text-white">
              {isAr ? "دورة حياة الطالب" : "Student Lifecycle"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-darktext">
              {isAr ? "نسب التحول من إجمالي الطلاب" : "Conversion across stages"}
            </p>
          </div>
        </div>
        <span className="rounded-xl bg-[#004d59]/10 px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#004d59] dark:bg-teal-400/10 dark:text-teal-300">
          {baseTotal} {isAr ? "طالب" : "students"}
        </span>
      </header>

      {/* Concentric Recharts Radial Rings */}
      <div className="relative my-2 h-52 w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="30%"
            outerRadius="95%"
            barSize={11}
            data={chartData}
            startAngle={90}
            endAngle={-270}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
            <RadialBar
              background={{ fill: "rgba(148, 163, 184, 0.14)" }}
              dataKey="pct"
              cornerRadius={8}
            />
            <Tooltip
              formatter={(value: unknown, _name: unknown, props: any) => [
                `${props?.payload?.count ?? 0} (${value}%)`,
                props?.payload?.name ?? "",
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
          </RadialBarChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black leading-none tabular-nums text-MidnightNavyText dark:text-white">
            {baseTotal}
          </span>
          <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-darktext">
            {isAr ? "طالب" : "TOTAL"}
          </span>
        </div>
      </div>

      {/* Stage Legend Pills */}
      <ul className="relative grid grid-cols-2 gap-2">
        {data.map((d) => {
          const meta = stageMeta[d.stage] || { ar: d.stage, en: d.stage, icon: "ion:ellipse" };
          const pct = baseTotal > 0 ? Math.min(100, Math.round((d.count / baseTotal) * 100)) : 0;
          return (
            <li
              key={d.stage}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 px-3 py-2 dark:border-dark_border dark:bg-darkmode"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
                <span className="truncate text-[11px] font-bold text-slate-600 dark:text-darktext">
                  {isAr ? meta.ar : meta.en}
                </span>
              </div>
              <div className="flex shrink-0 items-baseline gap-1">
                <span className="text-xs font-black tabular-nums text-MidnightNavyText dark:text-white">
                  {d.count}
                </span>
                <span className="text-[10px] font-semibold text-slate-400">({pct}%)</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default RadialFunnelChart;
