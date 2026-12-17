// components/Dashboard/DashboardSkeleton.tsx
"use client";

export default function DashboardSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-36 w-full rounded-3xl bg-slate-200/80 dark:bg-darklight" />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[154px] rounded-3xl bg-slate-200/80 dark:bg-darklight" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-[410px] rounded-3xl bg-slate-200/80 dark:bg-darklight" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="h-[410px] rounded-3xl bg-slate-200/80 dark:bg-darklight xl:col-span-8" />
        <div className="h-[410px] rounded-3xl bg-slate-200/80 dark:bg-darklight xl:col-span-4" />
      </div>
    </div>
  );
}
