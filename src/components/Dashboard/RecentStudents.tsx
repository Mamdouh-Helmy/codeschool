// components/Dashboard/RecentStudents.tsx
"use client";
import Link from "next/link";
import { Icon } from "@iconify/react";

type Status = "active" | "pending" | "trial";

export type EnrollmentRecord = {
  id: string;
  name: string;
  email: string;
  course: string;
  progress: number;
  enrolledOn: string;
  status: Status;
};

const statusMeta: Record<Status, { ar: string; en: string; cls: string; dot: string }> = {
  active: {
    ar: "نشط",
    en: "Active",
    cls: "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  pending: {
    ar: "قيد الانتظار",
    en: "Pending",
    cls: "bg-[#feaf00]/15 text-amber-700 ring-[#feaf00]/25 dark:text-[#feaf00]",
    dot: "bg-[#feaf00]",
  },
  trial: {
    ar: "تجريبي",
    en: "Trial",
    cls: "bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400",
    dot: "bg-sky-500",
  },
};

const RecentStudents = ({
  records,
  locale = "en",
}: {
  records: EnrollmentRecord[];
  locale?: "ar" | "en";
}) => {
  const isAr = locale === "ar";
  return (
    <section className="relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-dark_border dark:bg-darklight">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff6700]/10 text-[#ff6700] ring-1 ring-[#ff6700]/20">
            <Icon icon="ion:person-add-outline" className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-MidnightNavyText dark:text-white">
              {isAr ? "أحدث التسجيلات" : "Recent Enrollments"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-darktext">
              {isAr ? "آخر الطلاب المنضمين ونسبة استهلاك باقاتهم" : "Latest students & package progress"}
            </p>
          </div>
        </div>

        <Link
          href="/admin/allStudents"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#004d59] transition hover:border-[#ff6700] hover:text-[#ff6700] dark:border-dark_border dark:bg-darkmode dark:text-darkmuted"
        >
          <span>{isAr ? "كل الطلاب" : "All Students"}</span>
          <Icon icon="ion:arrow-forward" className="h-3.5 w-3.5 rtl:rotate-180" />
        </Link>
      </header>

      {records.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-12 text-xs font-medium text-slate-400 dark:text-darktext">
          {isAr ? "لا يوجد تسجيلات مطابقة" : "No matching enrollments"}
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {records.map((r) => {
            const meta = statusMeta[r.status] || statusMeta.pending;
            const initials = r.name
              .split(" ")
              .map((n) => n[0] || "")
              .slice(0, 2)
              .join("")
              .toUpperCase();

            return (
              <li
                key={r.id}
                className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:-translate-y-0.5 hover:border-[#ff6700]/40 hover:bg-white hover:shadow-md dark:border-dark_border dark:bg-darkmode dark:hover:bg-darklight"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff6700] to-[#feaf00] text-xs font-black text-white shadow-sm shadow-[#ff6700]/20">
                      {initials || "S"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-extrabold text-MidnightNavyText dark:text-white">
                        {r.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-400 dark:text-darktext">
                        {r.email}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ring-1 ${meta.cls}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                    {isAr ? meta.ar : meta.en}
                  </span>
                </div>

                <div className="mt-3 rounded-xl border border-slate-100 bg-white px-3 py-2 dark:border-dark_border dark:bg-darklight">
                  <p className="truncate text-[11px] font-bold text-slate-600 dark:text-darktext">
                    <Icon icon="ion:book-outline" className="me-1.5 inline h-3.5 w-3.5 text-[#ff6700]" />
                    {r.course}
                  </p>
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-500 dark:text-darktext">
                      {isAr ? "استهلاك الساعات" : "Progress"}
                    </span>
                    <span className="font-black tabular-nums text-MidnightNavyText dark:text-white">
                      {r.progress}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-dark_input">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#004d59] via-[#ff6700] to-[#feaf00] transition-all duration-700"
                      style={{ width: `${r.progress}%` }}
                    />
                  </div>
                </div>

                <p className="mt-3 flex items-center text-[10px] font-bold text-slate-400 dark:text-darktext">
                  <Icon icon="ion:calendar-outline" className="me-1 inline h-3.5 w-3.5" />
                  {r.enrolledOn}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default RecentStudents;
