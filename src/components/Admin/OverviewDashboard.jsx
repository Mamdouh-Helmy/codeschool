"use client";
// components/Admin/OverviewDashboard.jsx
// ✅ صفحة نظرة عامة على المدرسين والطلاب وساعاتهم (CodeSchool Bento Command Center)

import React, { useEffect, useState, useMemo, useRef } from "react";
import toast from "react-hot-toast";
import {
  Users,
  GraduationCap,
  Package,
  Clock,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Snowflake,
  Zap,
  Ban,
  Award,
  Search,
  RefreshCw,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  History,
  X,
  Sparkles,
  Layers,
} from "lucide-react";
import StudentHistoryModal from "./StudentHistoryModal";
import InstructorHistoryModal from "./InstructorHistoryModal";
import OverviewCharts from "./OverviewCharts";
import {
  formatHM,
  formatDate,
  Avatar,
  ProgressBar,
  StatTile,
  Segmented,
  PACKAGE_LABELS,
  balanceTone,
} from "./OverviewShared";

// ─── Config ───────────────────────────────────────────────────────────────────
const CREDIT = {
  active: {
    icon: Zap,
    label: "نشط",
    pill: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  low: {
    icon: AlertCircle,
    label: "رصيد منخفض",
    pill: "bg-[#feaf00]/15 text-amber-800 ring-1 ring-[#feaf00]/30 dark:bg-[#feaf00]/15 dark:text-[#feaf00]",
    dot: "bg-[#feaf00]",
  },
  expired: {
    icon: Ban,
    label: "منتهي",
    pill: "bg-rose-50 text-rose-700 ring-1 ring-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300",
    dot: "bg-rose-500",
  },
  frozen: {
    icon: Snowflake,
    label: "مجمد",
    pill: "bg-[#004d59]/10 text-[#004d59] ring-1 ring-[#004d59]/20 dark:bg-sky-500/10 dark:text-sky-300",
    dot: "bg-sky-500",
  },
  no_package: {
    icon: Package,
    label: "بدون باقة",
    pill: "bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-white/5 dark:text-darkmuted dark:ring-white/10",
    dot: "bg-slate-400",
  },
  completed: {
    icon: Award,
    label: "مكتمل",
    pill: "bg-violet-50 text-violet-700 ring-1 ring-violet-500/20 dark:bg-violet-500/10 dark:text-violet-300",
    dot: "bg-violet-500",
  },
};

const STUDENT_FILTERS = ["active", "low", "expired", "frozen", "no_package", "completed"];

const GROUP_STATUS = {
  active: { label: "نشطة", cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" },
  completed: { label: "مكتملة", cls: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300" },
  draft: { label: "مسودة", cls: "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-darkmuted" },
};

const ATTENDANCE_DOT = {
  present: "bg-emerald-500",
  absent: "bg-rose-500",
  refund: "bg-sky-500",
};

const INST_GRID =
  "lg:grid lg:grid-cols-[minmax(0,1.35fr)_140px_minmax(0,1.25fr)_minmax(0,1.1fr)_auto] lg:items-center lg:gap-5";
const STU_GRID =
  "lg:grid lg:grid-cols-[minmax(0,1.25fr)_140px_minmax(0,1.35fr)_minmax(0,1fr)_auto] lg:items-center lg:gap-5";

const PAGE_SIZE = 12;

// ─── Small pieces ─────────────────────────────────────────────────────────────
function CreditBadge({ level }) {
  const cfg = CREDIT[level] || CREDIT.no_package;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${cfg.pill}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </span>
  );
}

function CellLabel({ children }) {
  return (
    <p className="mb-1 text-[11px] font-semibold text-slate-400 dark:text-darksubtle lg:hidden">
      {children}
    </p>
  );
}

function HistoryButton({ onClick }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#ff6700]/30 bg-[#ff6700]/10 px-3.5 py-2 text-xs font-extrabold text-[#ff6700] transition-all hover:bg-gradient-to-l hover:from-[#ff6700] hover:to-[#ff6437] hover:text-white hover:shadow-md hover:shadow-[#ff6700]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <History className="h-3.5 w-3.5" />
      السجل الكامل
    </button>
  );
}

function ListHeader({ cols, grid }) {
  return (
    <div
      className={`hidden border-b border-slate-100 bg-slate-50/80 px-5 py-3 text-xs font-extrabold text-[#004d59] dark:border-dark_border dark:bg-white/[0.02] dark:text-darkmuted ${grid}`}
    >
      {cols.map((c, i) => (
        <span key={i}>{c}</span>
      ))}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-2xl border border-slate-200/90 bg-slate-50/50 py-2.5 pl-9 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#ff6700] focus:bg-white focus:ring-2 focus:ring-[#ff6700]/20 dark:border-dark_border dark:bg-darkmode dark:text-white dark:focus:bg-dark_input"
      />
      {value && (
        <button
          onClick={() => onChange("")}
          aria-label="مسح البحث"
          className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

function EmptyRow({ text }) {
  return (
    <li className="px-6 py-16 text-center text-sm font-medium text-slate-400 dark:text-darksubtle">
      {text}
    </li>
  );
}

function PaginationBar({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-[#ff6700] hover:text-[#ff6700] disabled:opacity-40 dark:border-dark_border dark:bg-darkmode dark:text-darkmuted"
        aria-label="الصفحة السابقة"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
      <span className="px-2 text-xs font-bold tabular-nums text-[#004d59] dark:text-white">
        {page} / {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-[#ff6700] hover:text-[#ff6700] disabled:opacity-40 dark:border-dark_border dark:bg-darkmode dark:text-darkmuted"
        aria-label="الصفحة التالية"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
    </div>
  );
}

// ─── Instructor row ───────────────────────────────────────────────────────────
function InstructorRow({ instructor, idx, onOpenHistory }) {
  const [expanded, setExpanded] = useState(false);
  const toggle = () => setExpanded((v) => !v);

  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
        className={`flex cursor-pointer flex-col gap-4 px-4 py-4 transition-colors hover:bg-[#fff8f0]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary dark:hover:bg-white/[0.03] sm:px-5 ${INST_GRID}`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={instructor.name} idx={idx} />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-[#004d59] dark:text-white">
              {instructor.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-darkmuted">
              {instructor.gender === "female" ? "مدرسة" : "مدرس"} · {instructor.groups.length} مجموعة
            </p>
          </div>
        </div>

        <div>
          <CellLabel>ساعات التدريس</CellLabel>
          <p className="text-lg font-black tabular-nums text-[#ff6700]">
            {formatHM(instructor.totalMinutes)}
          </p>
          <p className="text-xs text-slate-500 dark:text-darkmuted">
            {instructor.totalSessions} جلسة مكتملة
          </p>
        </div>

        <div className="min-w-0">
          <CellLabel>المجموعات</CellLabel>
          {instructor.groups.length === 0 ? (
            <span className="text-xs text-slate-400">مفيش مجموعات</span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {instructor.groups.slice(0, 2).map((g, i) => (
                <span
                  key={i}
                  className="inline-flex max-w-full items-center gap-1 rounded-lg border border-slate-200/70 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-dark_border dark:bg-darkmode dark:text-slate-300"
                >
                  <BookOpen className="h-3 w-3 flex-shrink-0 text-[#ff6700]" />
                  <span className="truncate">{g.groupName}</span>
                </span>
              ))}
              {instructor.groups.length > 2 && (
                <span className="rounded-lg bg-[#004d59]/10 px-2 py-1 text-xs font-bold text-[#004d59] dark:bg-teal-400/10 dark:text-teal-300">
                  +{instructor.groups.length - 2}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <CellLabel>آخر جلسة</CellLabel>
          {instructor.lastSession ? (
            <>
              <p className="truncate text-sm font-bold text-slate-800 dark:text-white">
                {instructor.lastSession.title}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-darkmuted">
                {formatDate(instructor.lastSession.date)} · {instructor.lastSession.groupName}
              </p>
            </>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
        </div>

        <div className="flex items-center gap-2 lg:justify-end">
          <HistoryButton onClick={() => onOpenHistory(instructor)} />
          <span
            className="rounded-xl border border-slate-200/80 bg-white p-2 text-slate-400 dark:border-dark_border dark:bg-darkmode"
            title={expanded ? "إخفاء المجموعات" : "عرض المجموعات"}
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${expanded ? "rotate-180 text-[#ff6700]" : ""}`}
            />
          </span>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 bg-[#fff8f0]/40 px-4 py-4 dark:border-dark_border dark:bg-darkmode/70 sm:px-5">
          <p className="mb-3 text-xs font-extrabold text-[#004d59] dark:text-darkmuted">
            المجموعات اللي بيدرّسها ({instructor.groups.length})
          </p>
          {instructor.groups.length === 0 ? (
            <p className="text-sm text-slate-400">مفيش مجموعات.</p>
          ) : (
            <ul className="space-y-2.5">
              {instructor.groups.map((g, gi) => {
                const st = GROUP_STATUS[g.groupStatus];
                return (
                  <li
                    key={gi}
                    className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm dark:border-dark_border dark:bg-darklight"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ff6700]/10 text-[#ff6700]">
                          <BookOpen className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#004d59] dark:text-white">
                            {g.groupName}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-darkmuted">
                            {g.courseName} · {g.groupCode}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-darkmuted">
                        <span>
                          ساعاته فيها:{" "}
                          <b className="text-sm font-black text-[#ff6700]">{formatHM(g.hoursInGroupMinutes)}</b>
                        </span>
                        <span>{g.sessionsCount} جلسة مكتملة</span>
                        <span>{g.studentsCount} طالب</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            st?.cls || "bg-slate-100 text-slate-600 dark:bg-white/5"
                          }`}
                        >
                          {st?.label || g.groupStatus}
                        </span>
                      </div>
                    </div>
                    {g.recentSessions?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-dark_border">
                        <span className="text-[11px] font-semibold text-slate-400">آخر الجلسات:</span>
                        {g.recentSessions.map((sess, si) => (
                          <span
                            key={si}
                            className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-darkmode dark:text-slate-300"
                          >
                            {sess.title} · {formatDate(sess.date)}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}

// ─── Student row ──────────────────────────────────────────────────────────────
function usageChange(h) {
  if (h > 0)
    return { text: `خُصم ${Math.abs(h)} س`, cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" };
  if (h < 0)
    return { text: `أُضيف ${Math.abs(h)} س`, cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" };
  return { text: "بدون خصم", cls: "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-darkmuted" };
}

function StudentRow({ student, idx, onOpenHistory }) {
  const [expanded, setExpanded] = useState(false);
  const toggle = () => setExpanded((v) => !v);
  const c = student.credit;
  const tone = balanceTone(c.remainingHours);
  const remainingPct =
    c.totalHours > 0
      ? Math.max(0, 100 - Math.round((c.usedHours / c.totalHours) * 100))
      : 0;

  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
        className={`flex cursor-pointer flex-col gap-4 px-4 py-4 transition-colors hover:bg-[#fff8f0]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary dark:hover:bg-white/[0.03] sm:px-5 ${STU_GRID}`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={student.name} idx={idx} />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-[#004d59] dark:text-white">
              {student.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-darkmuted">
              {student.enrollmentNumber}
            </p>
          </div>
        </div>

        <div>
          <CellLabel>الحالة</CellLabel>
          <CreditBadge level={c.status} />
          {c.hasActiveFreeze && (
            <p className="mt-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
              حسابه مجمّد دلوقتي
            </p>
          )}
        </div>

        <div className="min-w-0">
          <CellLabel>رصيد الساعات</CellLabel>
          <p className="flex items-baseline gap-1.5">
            <span className={`text-xl font-black tabular-nums ${tone.text}`}>
              {c.remainingHours}
            </span>
            <span className="text-xs text-slate-500 dark:text-darkmuted">
              ساعة متبقية من {c.totalHours}
            </span>
          </p>
          <ProgressBar pct={remainingPct} tone={tone.bar} className="mt-1.5 max-w-[230px]" />
          <p className="mt-1 text-[11px] text-slate-400 dark:text-darksubtle">
            استُخدم {c.usedHours} ساعة · حضر {c.totalSessionsAttended} جلسة
          </p>
        </div>

        <div className="min-w-0">
          <CellLabel>الباقة</CellLabel>
          <p className="text-sm font-bold text-[#004d59] dark:text-white">
            {c.packageType ? PACKAGE_LABELS[c.packageType] || c.packageType : "—"}
          </p>
          <p className="text-xs text-slate-500 dark:text-darkmuted">
            ينتهي {formatDate(c.packageEndDate)}
          </p>
        </div>

        <div className="flex items-center gap-2 lg:justify-end">
          <HistoryButton onClick={() => onOpenHistory(student)} />
          <span
            className="rounded-xl border border-slate-200/80 bg-white p-2 text-slate-400 dark:border-dark_border dark:bg-darkmode"
            title={expanded ? "إخفاء آخر الاستخدامات" : "عرض آخر الاستخدامات"}
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${expanded ? "rotate-180 text-[#ff6700]" : ""}`}
            />
          </span>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 bg-[#fff8f0]/40 px-4 py-4 dark:border-dark_border dark:bg-darkmode/70 sm:px-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-xs font-extrabold text-[#004d59] dark:text-darkmuted">
              آخر 5 حركات على الساعات
            </p>
            <button
              onClick={() => onOpenHistory(student)}
              className="text-xs font-extrabold text-[#ff6700] hover:underline"
            >
              عرض كل السجل
            </button>
          </div>
          {c.recentUsage?.length > 0 ? (
            <ul className="space-y-2">
              {c.recentUsage.map((u, ui) => {
                const ch = usageChange(u.hoursDeducted);
                return (
                  <li
                    key={ui}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs shadow-sm dark:border-dark_border dark:bg-darklight"
                  >
                    <span
                      className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${
                        ATTENDANCE_DOT[u.attendanceStatus] || "bg-slate-400"
                      }`}
                    />
                    <span className="min-w-0 flex-1 truncate font-bold text-[#004d59] dark:text-white">
                      {u.sessionTitle}
                    </span>
                    <span className="text-slate-500 dark:text-darkmuted">{u.groupName}</span>
                    <span className="text-slate-400">{formatDate(u.date)}</span>
                    <span className={`rounded-full px-2.5 py-0.5 font-bold ${ch.cls}`}>
                      {ch.text}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">لسه مفيش استخدام للساعات.</p>
          )}
        </div>
      )}
    </li>
  );
}

function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-36 rounded-3xl bg-slate-200/70 dark:bg-darklight" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-slate-100 dark:bg-darklight" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="h-80 rounded-3xl bg-slate-100 dark:bg-darklight lg:col-span-7" />
        <div className="h-80 rounded-3xl bg-slate-100 dark:bg-darklight lg:col-span-5" />
      </div>
      <div className="h-96 rounded-3xl bg-slate-100 dark:bg-darklight" />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function OverviewDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [activeTab, setActiveTab] = useState("instructors");
  const [instSearch, setInstSearch] = useState("");
  const [stuSearch, setStuSearch] = useState("");
  const [stuFilter, setStuFilter] = useState("");
  const [instPage, setInstPage] = useState(1);
  const [stuPage, setStuPage] = useState(1);

  const [historyInstructor, setHistoryInstructor] = useState(null);
  const [historyStudent, setHistoryStudent] = useState(null);
  const directoryRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/overview", { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
        setUpdatedAt(new Date());
      } else {
        toast.error(json.message || "فشل في تحميل البيانات");
      }
    } catch (err) {
      console.error(err);
      toast.error("خطأ في الاتصال بالسيرفر");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setInstPage(1);
  }, [instSearch]);

  useEffect(() => {
    setStuPage(1);
  }, [stuSearch, stuFilter]);

  const filteredInstructors = useMemo(() => {
    if (!data?.instructors) return [];
    if (!instSearch.trim()) return data.instructors;
    const q = instSearch.toLowerCase();
    return data.instructors.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.groups.some(
          (g) =>
            g.groupName.toLowerCase().includes(q) ||
            g.courseName.toLowerCase().includes(q)
        )
    );
  }, [data, instSearch]);

  const filteredStudents = useMemo(() => {
    if (!data?.students) return [];
    let list = data.students;
    if (stuSearch.trim()) {
      const q = stuSearch.toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.enrollmentNumber?.toLowerCase().includes(q)
      );
    }
    if (stuFilter) list = list.filter((s) => s.credit.status === stuFilter);
    return list;
  }, [data, stuSearch, stuFilter]);

  const instTotalPages = Math.max(1, Math.ceil(filteredInstructors.length / PAGE_SIZE));
  const pagedInstructors = filteredInstructors.slice(
    (instPage - 1) * PAGE_SIZE,
    instPage * PAGE_SIZE
  );

  const stuTotalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const pagedStudents = filteredStudents.slice(
    (stuPage - 1) * PAGE_SIZE,
    stuPage * PAGE_SIZE
  );

  // عدد الطلاب في كل حالة (للأزرار اللي بتفلتر)
  const statusCounts = useMemo(() => {
    const counts = {};
    (data?.students || []).forEach((s) => {
      counts[s.credit.status] = (counts[s.credit.status] || 0) + 1;
    });
    return counts;
  }, [data]);

  const jumpToStudentsFilter = (filterKey) => {
    setActiveTab("students");
    setStuFilter(filterKey);
    setTimeout(() => {
      directoryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  if (loading && !data) return <PageSkeleton />;

  if (!data) {
    return (
      <div className="py-24 text-center" dir="rtl">
        <p className="text-slate-500 dark:text-darkmuted">مقدرناش نحمّل البيانات.</p>
        <button
          onClick={loadData}
          className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-primary/25 hover:bg-accent-hover"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const { stats, charts } = data;
  const monthGrowthPct = charts?.monthGrowthPct ?? 0;

  return (
    <div className="space-y-6" dir="rtl">
      {/* ═══ Hero Command Banner (CodeSchool Signature Gradient) ═══ */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/60 bg-gradient-to-br from-[#004d59] via-[#003b46] to-[#002a33] p-6 text-white shadow-xl dark:border-dark_border sm:p-7">
        {/* Ambient Brand Glows */}
        <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-[#ff6700]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-12 h-56 w-56 rounded-full bg-[#feaf00]/15 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-300 backdrop-blur-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span>بيانات حية · لوحة التقارير التشغيلية</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                نظرة عامة على الأكاديمية
              </h1>
              <span className="inline-flex items-center gap-1 rounded-xl bg-[#ff6700]/20 px-2.5 py-1 text-xs font-bold text-[#feaf00] ring-1 ring-[#ff6700]/40">
                <Sparkles className="h-3.5 w-3.5" />
                CodeSchool Analytics
              </span>
            </div>

            <p className="max-w-xl text-xs leading-relaxed text-white/75 sm:text-sm">
              متابعة فورية لساعات تدريس المدرسين، استهلاك باقات الطلاب، ومعدل الالتزام والحضور.
            </p>
          </div>

          {/* Live Snapshot Pills + Refresh */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-white/10 px-3.5 py-2.5 backdrop-blur-md">
                <span className="block text-[10px] font-semibold text-white/60">المدرسون</span>
                <span className="text-lg font-black tabular-nums text-white">
                  {stats.instructors.total}
                </span>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 px-3.5 py-2.5 backdrop-blur-md">
                <span className="block text-[10px] font-semibold text-white/60">الطلاب</span>
                <span className="text-lg font-black tabular-nums text-[#feaf00]">
                  {stats.students.total}
                </span>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 px-3.5 py-2.5 backdrop-blur-md">
                <span className="block text-[10px] font-semibold text-white/60">الجلسات</span>
                <span className="text-lg font-black tabular-nums text-emerald-300">
                  {stats.sessions.totalCompleted}
                </span>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 px-3.5 py-2.5 backdrop-blur-md">
                <span className="block text-[10px] font-semibold text-white/60">مجموعات نشطة</span>
                <span className="text-lg font-black tabular-nums text-[#ff6437]">
                  {stats.groups?.active || 0}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <button
                onClick={loadData}
                disabled={loading}
                aria-label="تحديث البيانات"
                title="تحديث البيانات"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/15 px-4 py-3 text-xs font-extrabold text-white backdrop-blur-md transition-all hover:bg-[#ff6700] hover:border-[#ff6700] disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                تحديث
              </button>
              {updatedAt && (
                <span className="text-[10px] text-white/60">
                  آخر تحديث{" "}
                  {updatedAt.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ═══ Top Executive KPI Bento Strip ═══ */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="الباقات النشطة"
          value={stats.credit.active}
          sub={`من أصل ${stats.students.total} طالب مسجل`}
          icon={Zap}
          accentBar="from-emerald-500 to-teal-500"
          tone="bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20 dark:text-emerald-300"
          badge={`${stats.credit.totalWithPackage} بباقة`}
          badgeTone="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          onClick={() => jumpToStudentsFilter("active")}
        />
        <StatTile
          label="إجمالي ساعات التدريس"
          value={formatHM(stats.instructors.totalMinutes)}
          sub={`موزعة على ${stats.instructors.total} مدرس`}
          icon={Clock}
          accentBar="from-[#ff6700] to-[#feaf00]"
          tone="bg-[#ff6700]/10 text-[#ff6700] ring-1 ring-[#ff6700]/20"
          badge={`${monthGrowthPct >= 0 ? `+${monthGrowthPct}%` : `${monthGrowthPct}%`} شهرياً`}
          badgeTone={
            monthGrowthPct >= 0
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }
        />
        <StatTile
          label="الساعات المتبقية للطلاب"
          value={stats.credit.totalRemainingHours}
          sub={`تم استخدام ${stats.credit.totalUsedHours} ساعة`}
          icon={TrendingUp}
          accentBar="from-[#004d59] to-teal-500"
          tone="bg-[#004d59]/10 text-[#004d59] ring-1 ring-[#004d59]/20 dark:bg-teal-400/10 dark:text-teal-300 dark:ring-teal-400/20"
          badge={`استهلاك ${charts?.hoursUtilizationPct ?? 0}%`}
          badgeTone="bg-[#004d59]/10 text-[#004d59] dark:bg-teal-400/10 dark:text-teal-300"
        />
        <StatTile
          label="تنبيهات الأرصدة"
          value={stats.credit.low + stats.credit.expired}
          sub={`${stats.credit.low} منخفض · ${stats.credit.expired} منتهي`}
          icon={AlertCircle}
          accentBar="from-[#feaf00] to-[#ff6437]"
          tone="bg-[#feaf00]/15 text-amber-600 ring-1 ring-[#feaf00]/30 dark:text-[#feaf00]"
          badge={stats.credit.low + stats.credit.expired > 0 ? "يتطلب متابعة" : "ممتاز"}
          badgeTone={
            stats.credit.low + stats.credit.expired > 0
              ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
              : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }
          onClick={() => jumpToStudentsFilter("low")}
        />
      </div>

      {/* ═══ Interactive Bento Analytics Charts ═══ */}
      <OverviewCharts
        charts={charts}
        stats={stats}
        onSelectInstructor={(inst) => setHistoryInstructor(inst)}
        onSelectStudent={(stu) => setHistoryStudent(stu)}
        onJumpToLowStudents={() => jumpToStudentsFilter("low")}
      />

      {/* ═══ Operational Directory (Instructors & Students) ═══ */}
      <section ref={directoryRef} className="scroll-mt-6 space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#004d59]/10 text-[#004d59] dark:bg-teal-400/10 dark:text-teal-300">
              <Layers className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#004d59] dark:text-white">
                سجل المدرسين والطلاب التفصيلي
              </h2>
              <p className="text-xs text-slate-500 dark:text-darkmuted">
                اضغط على أي صف لعرض التفاصيل السريعة أو افتح السجل الكامل
              </p>
            </div>
          </div>

          <Segmented
            value={activeTab}
            onChange={setActiveTab}
            label="القسم"
            options={[
              {
                value: "instructors",
                label: "المدرسون",
                icon: GraduationCap,
                count: data.instructors.length,
              },
              {
                value: "students",
                label: "الطلاب",
                icon: Users,
                count: data.students.length,
              },
            ]}
          />
        </div>

        <div className={`space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {/* ══════════ INSTRUCTORS ══════════ */}
          {activeTab === "instructors" && (
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-dark_border dark:bg-darklight">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 dark:border-dark_border">
                <div className="min-w-[260px] flex-1">
                  <SearchBox
                    value={instSearch}
                    onChange={setInstSearch}
                    placeholder="ابحث باسم المدرس أو المجموعة أو الكورس..."
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-xl bg-[#004d59]/10 px-3 py-1.5 font-bold text-[#004d59] dark:bg-teal-400/10 dark:text-teal-300">
                    {stats.sessions.totalCompleted} جلسة مكتملة
                  </span>
                  <span className="rounded-xl bg-[#ff6700]/10 px-3 py-1.5 font-bold text-[#ff6700]">
                    متوسط {stats.instructors.avgHoursPerInstructor} س / مدرس
                  </span>
                </div>
              </div>

              <ListHeader
                grid={INST_GRID}
                cols={["المدرس", "ساعات التدريس", "المجموعات", "آخر جلسة", ""]}
              />

              <ul className="divide-y divide-slate-100 dark:divide-dark_border">
                {pagedInstructors.length > 0 ? (
                  pagedInstructors.map((inst, idx) => (
                    <InstructorRow
                      key={inst._id}
                      instructor={inst}
                      idx={(instPage - 1) * PAGE_SIZE + idx}
                      onOpenHistory={setHistoryInstructor}
                    />
                  ))
                ) : (
                  <EmptyRow text="مفيش مدرسين مطابقين للبحث" />
                )}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 text-xs dark:border-dark_border dark:bg-white/[0.02]">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-semibold text-slate-500 dark:text-darkmuted">
                    عرض {pagedInstructors.length} من {filteredInstructors.length} مدرس ·{" "}
                    {filteredInstructors.reduce((s, i) => s + i.totalSessions, 0)} جلسة
                  </p>
                  <p className="font-extrabold text-[#ff6700]">
                    إجمالي الساعات:{" "}
                    {formatHM(
                      filteredInstructors.reduce((s, i) => s + (i.totalMinutes || 0), 0)
                    )}
                  </p>
                </div>
                <PaginationBar
                  page={instPage}
                  totalPages={instTotalPages}
                  onPageChange={setInstPage}
                />
              </div>
            </div>
          )}

          {/* ══════════ STUDENTS ══════════ */}
          {activeTab === "students" && (
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-dark_border dark:bg-darklight">
              <div className="space-y-3.5 border-b border-slate-100 p-4 dark:border-dark_border">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-[260px] flex-1">
                    <SearchBox
                      value={stuSearch}
                      onChange={setStuSearch}
                      placeholder="ابحث باسم الطالب أو رقم القيد..."
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-xl bg-emerald-500/10 px-3 py-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                      متبقي: {stats.credit.totalRemainingHours} س
                    </span>
                    <span className="rounded-xl bg-amber-500/10 px-3 py-1.5 font-bold text-amber-700 dark:text-[#feaf00]">
                      مستخدم: {stats.credit.totalUsedHours} س
                    </span>
                  </div>
                </div>

                {/* فلتر الحالة: الأزرار نفسها بتعرض العدد */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setStuFilter("")}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                      stuFilter === ""
                        ? "border-[#ff6700] bg-gradient-to-l from-[#ff6700] to-[#ff6437] text-white shadow-sm shadow-[#ff6700]/20"
                        : "border-slate-200 bg-white text-slate-600 hover:border-[#ff6700]/50 dark:border-dark_border dark:bg-darkmode dark:text-darkmuted"
                    }`}
                  >
                    الكل · {data.students.length}
                  </button>
                  {STUDENT_FILTERS.map((key) => {
                    const count = statusCounts[key] || 0;
                    if (key === "completed" && count === 0) return null;
                    const cfg = CREDIT[key];
                    const active = stuFilter === key;
                    return (
                      <button
                        key={key}
                        onClick={() => setStuFilter(active ? "" : key)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                          active
                            ? "border-[#ff6700] bg-gradient-to-l from-[#ff6700] to-[#ff6437] text-white shadow-sm shadow-[#ff6700]/20"
                            : "border-slate-200 bg-white text-slate-600 hover:border-[#ff6700]/50 dark:border-dark_border dark:bg-darkmode dark:text-darkmuted"
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${active ? "bg-white" : cfg.dot}`} />
                        {cfg.label} · {count}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-400 dark:text-darksubtle">
                  مؤشر الرصيد: أخضر = أكتر من 5 ساعات · برتقالي/أصفر = 5 ساعات أو أقل · أحمر = الرصيد خلص.
                </p>
              </div>

              <ListHeader
                grid={STU_GRID}
                cols={["الطالب", "الحالة", "رصيد الساعات", "الباقة", ""]}
              />

              <ul className="divide-y divide-slate-100 dark:divide-dark_border">
                {pagedStudents.length > 0 ? (
                  pagedStudents.map((stu, idx) => (
                    <StudentRow
                      key={stu._id}
                      student={stu}
                      idx={(stuPage - 1) * PAGE_SIZE + idx}
                      onOpenHistory={setHistoryStudent}
                    />
                  ))
                ) : (
                  <EmptyRow text="مفيش طلاب مطابقين للبحث أو الفلتر" />
                )}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 text-xs dark:border-dark_border dark:bg-white/[0.02]">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="font-semibold text-slate-500 dark:text-darkmuted">
                    عرض {pagedStudents.length} من {filteredStudents.length} طالب
                  </p>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                    متبقي: {Math.round(filteredStudents.reduce((s, st) => s + st.credit.remainingHours, 0) * 100) / 100} ساعة
                  </span>
                  <span className="text-slate-500 dark:text-darkmuted">
                    مستخدم: {Math.round(filteredStudents.reduce((s, st) => s + st.credit.usedHours, 0) * 100) / 100} ساعة
                  </span>
                </div>
                <PaginationBar
                  page={stuPage}
                  totalPages={stuTotalPages}
                  onPageChange={setStuPage}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ═══ History modals ═══ */}
      {historyInstructor && (
        <InstructorHistoryModal
          instructorId={historyInstructor._id}
          instructorName={historyInstructor.name}
          onClose={() => setHistoryInstructor(null)}
        />
      )}
      {historyStudent && (
        <StudentHistoryModal
          studentId={historyStudent._id}
          studentName={historyStudent.name}
          onClose={() => setHistoryStudent(null)}
        />
      )}
    </div>
  );
}
