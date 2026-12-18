// components/Dashboard/DashboardContent.tsx
"use client";

import { useMemo } from "react";
import MetricCard from "@/components/Dashboard/MetricCard";
import WeeklyEngagement from "@/components/Dashboard/WeeklyEngagement";
import ActivityTimeline from "@/components/Dashboard/ActivityTimeline";
import RecentStudents from "@/components/Dashboard/RecentStudents";
import ContentHub from "@/components/Dashboard/ContentHub";
import RadialFunnelChart from "@/components/Dashboard/RadialFunnelChart";
import VerticalFunnelChart from "@/components/Dashboard/VerticalFunnelChart";
import LinearFunnelChart from "@/components/Dashboard/LinearFunnelChart";
import RevenueChart from "@/components/Dashboard/RevenueChart";
import WelcomeHeader from "@/components/Dashboard/WelcomeHeader";
import { useI18n } from "@/i18n/I18nProvider";
import { useLocale } from "@/app/context/LocaleContext";
import type { DashboardData } from "@/lib/api/dashboard";

type Props = {
  dashboardData: DashboardData;
  user?: { name?: string; role?: string; image?: string | null } | null;
  onRefresh?: () => void;
  refreshing?: boolean;
};

const DashboardContent = ({
  dashboardData,
  user,
  onRefresh,
  refreshing = false,
}: Props) => {
  const { t } = useI18n();
  const { locale, formatNumber } = useLocale();
  const typedLocale = (locale || "en") as "ar" | "en";
  const isAr = typedLocale === "ar";

  const safeUser = {
    name: user?.name || "Admin",
    role: user?.role || "admin",
    image: user?.image ?? null,
  };

  const performanceData = useMemo(() => {
    const days = isAr
      ? ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
      : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return (dashboardData.performance || []).map((p, i) => ({
      ...p,
      label: days[i] || p.label,
    }));
  }, [dashboardData.performance, isAr]);

  const revenueSpark = useMemo(() => {
    const pts = (dashboardData.revenueTrend || []).map((p) => p.collected + p.escrow);
    return pts.some((v) => v > 0) ? pts : [12, 18, 15, 24, 21, 30];
  }, [dashboardData.revenueTrend]);

  const weeklySpark = useMemo(() => {
    const pts = performanceData.map((p) => p.value);
    return pts.some((v) => v > 0) ? pts : [40, 55, 65, 70, 62, 80, 75];
  }, [performanceData]);

  const metrics = useMemo(
    () => [
      {
        label: t("dashboard.totalStudents"),
        value: formatNumber(dashboardData.stats.totalStudents || 0),
        icon: "ion:people-outline",
        trend: {
          value: `${dashboardData.stats.activeSubscriptions || 0} ${isAr ? "نشط" : "active"}`,
          isPositive: true,
          description: isAr ? "إجمالي المسجلين" : "Enrolled students",
        },
        sublabel: `${dashboardData.stats.totalInstructors || 0} ${isAr ? "مدرس" : "Instructors"} · ${dashboardData.stats.totalGroups || 0} ${isAr ? "مجموعة" : "Groups"}`,
        accent: "primary" as const,
        spark: [20, 28, 34, 42, 49, 55],
      },
      {
        label: t("dashboard.activeSubscriptions"),
        value: formatNumber(dashboardData.stats.activeSubscriptions || 0),
        icon: "ion:card-outline",
        trend: {
          value: `${dashboardData.stats.zeroBalanceStudents || 0} ${isAr ? "منتهي" : "exhausted"}`,
          isPositive: (dashboardData.stats.zeroBalanceStudents || 0) < 10,
          description: isAr ? "حالة الأرصدة" : "Credit status",
        },
        sublabel: `${dashboardData.stats.pendingInvoices || 0} ${t("dashboard.pendingInvoices")}`,
        accent: "secondary" as const,
        spark: [15, 22, 27, 29, 34, 37],
      },
      {
        label: t("dashboard.monthlyRevenue"),
        value: `EGP ${formatNumber(dashboardData.stats.monthlyRevenue || 0)}`,
        icon: "ion:cash-outline",
        trend: {
          value: `${(dashboardData.stats.revenueTrendPct || 0) > 0 ? "+" : ""}${dashboardData.stats.revenueTrendPct || 0}%`,
          isPositive: (dashboardData.stats.revenueTrendPct || 0) >= 0,
          description: t("dashboard.vsLastMonth"),
        },
        sublabel: `EGP ${formatNumber(dashboardData.stats.escrowAmount || 0)} ${t("dashboard.inEscrow")}`,
        accent: "emerald" as const,
        spark: revenueSpark,
      },
      {
        label: t("dashboard.courseCompletion"),
        value: `${dashboardData.stats.courseCompletion || 0}%`,
        icon: "ion:trophy-outline",
        trend: {
          value: `${dashboardData.stats.overdueInvoices || 0} ${isAr ? "متأخرة" : "overdue"}`,
          isPositive: (dashboardData.stats.overdueInvoices || 0) === 0,
          description: t("dashboard.overdueInvoices"),
        },
        sublabel: `${dashboardData.stats.activeGroups || 0} ${isAr ? "جروب نشط حالياً" : "active groups"}`,
        accent: "amber" as const,
        spark: weeklySpark,
      },
    ],
    [dashboardData.stats, t, formatNumber, isAr, revenueSpark, weeklySpark]
  );

  const flows = dashboardData.flows;

  return (
    <div className="min-w-0 space-y-5">
      <WelcomeHeader
        userName={safeUser.name}
        userRole={safeUser.role}
        userImage={safeUser.image}
        stats={{
          totalStudents: dashboardData.stats.totalStudents || 0,
          activeGroups: dashboardData.stats.activeGroups || dashboardData.stats.totalGroups || 0,
          overdueInvoices: dashboardData.stats.overdueInvoices || 0,
          monthlyRevenue: dashboardData.stats.monthlyRevenue || 0,
        }}
        locale={typedLocale}
        onRefresh={onRefresh}
        refreshing={refreshing}
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => (
          <MetricCard key={m.label} {...m} />
        ))}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <RadialFunnelChart
          data={flows.studentLifecycle}
          locale={typedLocale}
          totalStudents={dashboardData.stats.allStudentsTotal || dashboardData.stats.totalStudents}
        />
        <VerticalFunnelChart data={flows.billingFunnel} locale={typedLocale} />
        <LinearFunnelChart data={flows.creditHealth} locale={typedLocale} />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <RevenueChart
            data={dashboardData.revenueTrend}
            locale={typedLocale}
            totalRecognized={dashboardData.stats.totalCollectedRevenue}
          />
        </div>
        <div className="min-w-0 xl:col-span-4">
          <ActivityTimeline items={dashboardData.activities} locale={typedLocale} />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <WeeklyEngagement data={performanceData} locale={typedLocale} />
        </div>
        <div className="min-w-0 xl:col-span-4">
          <ContentHub
            stats={dashboardData.content.stats}
            actions={dashboardData.content.actions}
            locale={typedLocale}
          />
        </div>
      </section>

      <section>
        <RecentStudents records={dashboardData.enrollments} locale={typedLocale} />
      </section>
    </div>
  );
};

export default DashboardContent;
