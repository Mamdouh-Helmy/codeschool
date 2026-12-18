// app/(admin)/admin/page.tsx
"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useDashboardData } from "@/components/Dashboard/hooks/useDashboardData";
import DashboardContent from "@/components/Dashboard/DashboardContent";
import DashboardSkeleton from "@/components/Dashboard/DashboardSkeleton";
import { useCurrentUser } from "@/app/context/UserContext";
import { useLocale } from "@/app/context/LocaleContext";

export default function AdminDashboardPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") || "";
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const user = useCurrentUser();
  const { locale } = useLocale();
  const typedLocale = (locale || "en") as "ar" | "en";

  const { data, loading, error, refresh } = useDashboardData(typedLocale, from, to);

  const filteredData = useMemo(() => {
    if (!data) return data;
    if (!query.trim()) return data;

    const q = query.toLowerCase();

    return {
      ...data,
      enrollments: (data.enrollments || []).filter(
        (e) =>
          e.name?.toLowerCase().includes(q) ||
          e.email?.toLowerCase().includes(q) ||
          e.course?.toLowerCase().includes(q)
      ),
      activities: (data.activities || []).filter(
        (a) =>
          a.title?.toLowerCase().includes(q) ||
          a.description?.toLowerCase().includes(q)
      ),
    };
  }, [data, query]);

  if (loading && !data) return <DashboardSkeleton />;

  if (error && !data) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm dark:border-dark_border dark:bg-darklight">
          <h2 className="text-lg font-extrabold text-rose-600">
            {typedLocale === "ar" ? "تعذّر تحميل لوحة التحكم" : "Error Loading Dashboard"}
          </h2>
          <p className="mt-2 text-xs text-slate-500 dark:text-darkmuted">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-4 rounded-xl bg-primary px-5 py-2 text-xs font-bold text-white shadow-md shadow-primary/25 hover:bg-accent-hover"
          >
            {typedLocale === "ar" ? "إعادة المحاولة" : "Try Again"}
          </button>
        </div>
      </div>
    );
  }

  if (!filteredData) {
    return (
      <div className="flex h-96 items-center justify-center">
        <p className="text-slate-500">
          {typedLocale === "ar" ? "لا توجد بيانات متاحة" : "No data available"}
        </p>
      </div>
    );
  }

  return (
    <DashboardContent
      dashboardData={filteredData}
      user={user || { name: "Admin", role: "admin", image: null }}
      onRefresh={refresh}
      refreshing={loading}
    />
  );
}
