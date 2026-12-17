// components/Dashboard/WelcomeHeader.tsx
"use client";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { useI18n } from "@/i18n/I18nProvider";

type Props = {
  userName: string;
  userRole?: string;
  userImage?: string | null;
  stats: {
    totalStudents: number;
    activeGroups: number;
    overdueInvoices: number;
    monthlyRevenue: number;
  };
  locale?: "ar" | "en";
  onRefresh?: () => void;
  refreshing?: boolean;
};

const ACCENT_MAP = {
  primary: "text-[#ff6700]",
  emerald: "text-emerald-400",
  amber: "text-[#feaf00]",
  red: "text-rose-400",
} as const;

const WelcomeHeader = ({
  userName,
  userRole = "admin",
  userImage,
  stats,
  locale = "en",
  onRefresh,
  refreshing = false,
}: Props) => {
  const { t } = useI18n();
  const initials = userName
    .split(" ")
    .map((n) => n[0] || "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const firstName = userName.split(" ")[0];
  const roleLabel = t(`common.${userRole}`) || userRole;
  const isAr = locale === "ar";

  return (
    <section className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-gradient-to-br from-[#004d59] via-[#003b46] to-[#002a33] p-5 text-white shadow-xl dark:border-dark_border sm:p-6">
      {/* Ambient Brand Glows */}
      <div className="pointer-events-none absolute -end-16 -top-16 h-56 w-56 rounded-full bg-[#ff6700]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 start-10 h-52 w-52 rounded-full bg-[#feaf00]/15 blur-3xl" />

      <div className="relative flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        {/* Identity + Greeting */}
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            {userImage ? (
              <img
                src={userImage}
                alt={userName}
                className="h-14 w-14 rounded-2xl border-2 border-white/20 object-cover shadow-lg sm:h-16 sm:w-16"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff6700] to-[#feaf00] text-lg font-black text-white shadow-lg shadow-[#ff6700]/30 sm:h-16 sm:w-16 sm:text-xl">
                {initials}
              </div>
            )}
            <span className="absolute -bottom-1 -end-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#003b46] bg-emerald-500">
              <Icon icon="ion:checkmark" className="h-2.5 w-2.5 text-white" />
            </span>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 backdrop-blur-sm">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              {t("dashboard.liveData")}
            </div>
            <h1 className="mt-1.5 text-xl font-black leading-tight text-white sm:text-2xl">
              {t("dashboard.welcomeBack")}، {firstName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/70">
              <span>{roleLabel}</span>
              <span>·</span>
              <Link
                href="/admin/overview"
                className="inline-flex items-center gap-1 font-bold text-[#feaf00] transition hover:text-white"
              >
                <Icon icon="ion:bar-chart-outline" className="h-3.5 w-3.5" />
                {isAr ? "تقارير الساعات والأرصدة" : "Hours & Financial Reports"}
              </Link>
            </div>
          </div>
        </div>

        {/* Quick Glass KPIs + Refresh */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4 xl:flex-none">
            <QuickStat
              href="/admin/allStudents"
              icon="ion:people-outline"
              label={t("dashboard.totalStudents")}
              value={stats.totalStudents.toLocaleString()}
              accent="primary"
            />
            <QuickStat
              href="/admin/groups"
              icon="ion:albums-outline"
              label={t("dashboard.activeGroups")}
              value={stats.activeGroups.toLocaleString()}
              accent="emerald"
            />
            <QuickStat
              href="/admin/overview"
              icon="ion:cash-outline"
              label={t("dashboard.monthlyRevenue")}
              value={`${(stats.monthlyRevenue / 1000).toFixed(1)}k`}
              accent="amber"
            />
            <QuickStat
              href="/admin/billing-alerts"
              icon="ion:alert-circle-outline"
              label={t("dashboard.overdueInvoices")}
              value={String(stats.overdueInvoices)}
              accent={stats.overdueInvoices > 0 ? "red" : "emerald"}
            />
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title={isAr ? "تحديث البيانات" : "Refresh data"}
              aria-label={isAr ? "تحديث البيانات" : "Refresh data"}
              className="inline-flex h-[54px] items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-3.5 text-xs font-extrabold text-white backdrop-blur-md transition hover:border-[#ff6700] hover:bg-[#ff6700] disabled:opacity-60"
            >
              <Icon
                icon="ion:refresh-outline"
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">{isAr ? "تحديث" : "Refresh"}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

const QuickStat = ({
  href,
  icon,
  label,
  value,
  accent,
}: {
  href: string;
  icon: string;
  label: string;
  value: string;
  accent: keyof typeof ACCENT_MAP;
}) => (
  <Link
    href={href}
    className="flex min-w-[110px] flex-col gap-0.5 rounded-2xl border border-white/15 bg-white/10 px-3 py-2.5 backdrop-blur-md transition hover:border-white/30 hover:bg-white/15"
  >
    <div className="flex items-center gap-1 text-[10px] font-bold text-white/65">
      <Icon icon={icon} className={`h-3 w-3 shrink-0 ${ACCENT_MAP[accent]}`} />
      <span className="truncate">{label}</span>
    </div>
    <span className={`text-base font-black tabular-nums ${ACCENT_MAP[accent]}`}>{value}</span>
  </Link>
);

export default WelcomeHeader;
