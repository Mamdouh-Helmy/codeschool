// components/admin/MakeupSessionForm.jsx
"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  X, Search, User, Users, BookOpen, Calendar, Clock,
  CheckCircle, AlertCircle, Loader2, ChevronRight, ChevronLeft,
  Gift, UserCheck, MapPin, Globe,
  Link2, Layers, Check, ChevronDown, ChevronUp,
  Zap, CheckSquare, Square, UserX,
} from "lucide-react";
import toast from "react-hot-toast";
import { useLocale } from "@/app/context/LocaleContext";
import MapLocationPicker from "./MapLocationPicker";
import MakeupLinksPicker from "./MakeupLinksPicker";

// ─── Constants ────────────────────────────────────────────────────────────────
const STEPS = [
  { id: "group",      icon: Users,       titleAr: "اختيار الجروب",  titleEn: "Select Group" },
  { id: "session",    icon: BookOpen,    titleAr: "اختيار السيشن",  titleEn: "Select Session" },
  { id: "students",   icon: User,        titleAr: "اختيار الطلاب",  titleEn: "Select Students" },
  { id: "instructor", icon: UserCheck,   titleAr: "اختيار المدرس",  titleEn: "Select Instructor" },
  { id: "details",    icon: Calendar,    titleAr: "تفاصيل الحصة",   titleEn: "Session Details" },
  { id: "link",       icon: Link2,       titleAr: "اختيار اللينك",  titleEn: "Select Link" },
  { id: "review",     icon: CheckCircle, titleAr: "مراجعة وتأكيد",  titleEn: "Review & Confirm" },
];

const inputCls =
  "w-full px-3.5 py-2.5 border border-PowderBlueBorder dark:border-dark_border rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary dark:bg-dark_input dark:text-white placeholder:text-gray-400 dark:placeholder:text-darksubtle text-sm transition-all shadow-sm";

const labelCls =
  "block text-13 font-semibold text-MidnightNavyText dark:text-white mb-1.5";

const cardCls =
  "rounded-2xl border border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darklight shadow-sm";

const pickerRowCls = (isSelected) =>
  `group relative w-full flex items-start gap-3 p-3.5 rounded-2xl border text-start transition-all duration-200 ${
    isSelected
      ? "border-primary/40 bg-gradient-to-br from-primary/[0.06] to-orange-deep/[0.04] dark:from-primary/15 dark:to-orange-deep/10 ring-1 ring-primary/15"
      : "border-PowderBlueBorder dark:border-dark_border hover:border-primary/25 hover:bg-gray-50/80 dark:hover:bg-dark_input"
  }`;

const pickerIconWrapCls = (isSelected) =>
  `w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
    isSelected
      ? "bg-gradient-to-br from-primary to-orange-deep shadow-sm shadow-primary/30"
      : "bg-primary/10 dark:bg-primary/15 group-hover:bg-primary/15"
  }`;

const STATUS_META = {
  completed:  { ar: "مكتملة", en: "Completed", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/20" },
  scheduled:  { ar: "مجدولة", en: "Scheduled", cls: "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-500/20" },
  cancelled:  { ar: "ملغية",  en: "Cancelled", cls: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20" },
  postponed:  { ar: "مؤجلة",  en: "Postponed", cls: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20" },
};

const ATTENDANCE_META = {
  present: { ar: "حاضر",  en: "Present", cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" },
  absent:  { ar: "غائب",  en: "Absent",  cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" },
  late:    { ar: "متأخر", en: "Late",    cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300" },
  excused: { ar: "بعذر",  en: "Excused", cls: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300" },
};

function buildSuggestedGroupName({ selectedStudents, allEligibleCount, group }) {
  const dateStr = new Date().toISOString().split("T")[0];
  if (selectedStudents.length === 1) {
    const first = selectedStudents[0]?.name?.split(" ")[0] || "Student";
    return `Make-up - ${first} - ${dateStr}`;
  }
  const baseName = group?.name || "Group";
  if (allEligibleCount > 0 && selectedStudents.length === allEligibleCount) {
    return `Make-up - ${baseName} (All) - ${dateStr}`;
  }
  return `Make-up - ${baseName} (${selectedStudents.length}) - ${dateStr}`;
}

// ─── Radial progress ──────────────────────────────────────────────────────────
function RadialProgress({ percent, size = 96, stroke = 9, label, sub, gradientId = "makeupRadialGrad" }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, percent)) / 100) * c;

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" className="text-primary [stop-color:currentColor]" />
            <stop offset="100%" className="text-orange-deep [stop-color:currentColor]" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-gray-100 dark:stroke-dark_input" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          stroke={`url(#${gradientId})`} strokeDasharray={c} strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      {label !== "" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold text-MidnightNavyText dark:text-white leading-none">{label}</span>
          {sub && <span className="text-[10px] text-SlateBlueText dark:text-darktext mt-1">{sub}</span>}
        </div>
      )}
    </div>
  );
}

// ─── Timeline row ─────────────────────────────────────────────────────────────
function TimelineRow({ icon: Icon, label, value, done, isLast }) {
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <span className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-300 ${done ? "bg-emerald-500 text-white" : "bg-gray-100 dark:bg-dark_input text-gray-300 dark:text-darkmuted"}`}>
          {done ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3 h-3" />}
        </span>
        {!isLast && <span className={`w-px flex-1 min-h-[18px] mt-1 ${done ? "bg-emerald-200 dark:bg-emerald-500/30" : "bg-gray-100 dark:bg-dark_input"}`} />}
      </div>
      <div className="pb-4 min-w-0">
        <p className="text-[11px] text-SlateBlueText dark:text-darktext">{label}</p>
        <p className={`text-xs font-semibold truncate ${done ? "text-MidnightNavyText dark:text-white" : "text-gray-300 dark:text-darkmuted"}`}>{value || "—"}</p>
      </div>
    </div>
  );
}

// ─── Summary panel ────────────────────────────────────────────────────────────
function SummaryPanel({ group, session, selectedStudents, instructor, details, selectedLinkIds, step, isAr }) {
  const tr = (ar, en) => (isAr ? ar : en);

  const studentsSummary =
    selectedStudents.length === 0
      ? ""
      : selectedStudents.length === 1
        ? selectedStudents[0].name
        : `${selectedStudents.length} ${tr("طلاب مختارين", "students selected")}`;

  const rows = [
    { icon: Users,     label: tr("الجروب الأصلي", "Original Group"), value: group?.name, done: !!group },
    { icon: BookOpen,  label: tr("السيشن", "Session"),               value: session?.title, done: !!session },
    { icon: User,      label: tr("الطلاب", "Students"),              value: studentsSummary, done: selectedStudents.length > 0 },
    { icon: UserCheck, label: tr("المدرس", "Instructor"),            value: instructor?.name, done: !!instructor },
    {
      icon: Calendar,
      label: tr("الميعاد", "Schedule"),
      value: details.scheduledDate
        ? `${new Date(details.scheduledDate).toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: "short", day: "numeric" })} · ${details.startTime}-${details.endTime}`
        : "",
      done: !!(details.scheduledDate && details.startTime && details.endTime),
    },
    {
      icon: details.deliveryMode === "offline" ? MapPin : Globe,
      label: tr("النوع", "Mode"),
      value: details.deliveryMode === "offline" ? tr("أوفلاين", "Offline") : tr("أونلاين", "Online"),
      done: step >= 4,
    },
    ...(details.deliveryMode === "online"
      ? [{
          icon: Link2,
          label: tr("اللينك", "Link"),
          value: selectedLinkIds?.length > 0 ? `${selectedLinkIds.length} ${tr("مختار", "selected")}` : "",
          done: step >= 5 && selectedLinkIds?.length > 0,
        }]
      : []),
  ];

  const doneCount = rows.filter((r) => r.done).length;
  const percent = Math.round((doneCount / rows.length) * 100);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-gradient-to-br from-IcyBreeze to-PaleCyan dark:from-primary/10 dark:to-orange-deep/10 border border-primary/15">
        <RadialProgress percent={percent} size={64} stroke={6} label={`${doneCount}/${rows.length}`} />
        <div>
          <p className="text-sm font-bold text-MidnightNavyText dark:text-white">{tr("ملخص الحصة", "Session Summary")}</p>
          <p className="text-[11px] text-SlateBlueText dark:text-darktext">
            {percent === 100 ? tr("كل حاجة جاهزة للمراجعة", "Everything's ready to review") : tr("بيتبني أول ما تختار", "Fills in as you choose")}
          </p>
        </div>
      </div>

      <div className="mt-5 flex-1">
        {rows.map((r, i) => (
          <TimelineRow key={`${r.label}-${i}`} {...r} isLast={i === rows.length - 1} />
        ))}
      </div>
    </div>
  );
}

// ─── Empty & Loading & Heading helpers ────────────────────────────────────────
function SectionHeading({ icon: Icon, title, badge, badgeTone = "primary" }) {
  const toneCls = badgeTone === "primary" ? "bg-primary/10 text-primary" : "bg-gray-100 dark:bg-dark_input text-SlateBlueText dark:text-darktext";
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        {Icon && (
          <span className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="w-3.5 h-3.5 text-primary" />
          </span>
        )}
        <h4 className="text-sm font-semibold text-MidnightNavyText dark:text-white">{title}</h4>
      </div>
      {badge != null && <span className={`text-xs px-2 py-1 rounded-full font-medium ${toneCls}`}>{badge}</span>}
    </div>
  );
}

function EmptyState({ icon: Icon, message }) {
  return (
    <div className="text-center py-10 px-4">
      <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center mx-auto mb-3">
        <Icon className="w-5 h-5 text-amber-500" />
      </div>
      <p className="text-sm text-SlateBlueText dark:text-darktext max-w-xs mx-auto">{message}</p>
    </div>
  );
}

function LoadingRows({ message }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-10 text-gray-400">
      <Loader2 className="w-5 h-5 animate-spin text-primary" />
      <span className="text-xs">{message}</span>
    </div>
  );
}

// ─── Step 0: Group Picker (Group-First) ───────────────────────────────────────
function GroupSearchPicker({ selected, onSelect, isAr }) {
  const [query, setQuery] = useState("");
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const timeoutRef = useRef(null);
  const tr = (ar, en) => (isAr ? ar : en);

  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/makeup-session")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setGroups(json.data || []);
      })
      .catch(() => toast.error(tr("فشل تحميل الجروبات", "Failed to load groups")))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(async () => {
      try {
        const url = val.trim()
          ? `/api/admin/makeup-session?search=${encodeURIComponent(val.trim())}`
          : "/api/admin/makeup-session";
        const res = await fetch(url);
        const json = await res.json();
        if (json.success) setGroups(json.data || []);
      } catch {
        // silent fallback to local filter
      }
    }, 350);
  };

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        (g.name || "").toLowerCase().includes(q) ||
        (g.code || "").toLowerCase().includes(q) ||
        (g.course?.title || "").toLowerCase().includes(q),
    );
  }, [groups, query]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={handleSearch}
          placeholder={tr("ابحث باسم الجروب أو الكود أو الكورس...", "Search by group name, code, or course...")}
          className={`${inputCls} ps-9`}
          autoFocus
        />
        {loading && <Loader2 className="absolute top-1/2 -translate-y-1/2 end-3 w-4 h-4 text-primary animate-spin" />}
      </div>

      {!loading && filtered.length > 0 && (
        <div className="flex items-center justify-between px-1 text-[11px] text-SlateBlueText dark:text-darktext">
          <span>{tr("الجروبات المتاحة", "Available groups")}</span>
          <span className="font-semibold tabular-nums">{filtered.length}</span>
        </div>
      )}

      {loading && groups.length === 0 ? (
        <LoadingRows message={tr("جاري تحميل الجروبات...", "Loading groups...")} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={AlertCircle} message={tr("مفيش جروبات مطابقة للبحث", "No matching groups found")} />
      ) : (
        <div className="max-h-96 overflow-y-auto space-y-2 custom-scrollbar pe-0.5">
          {filtered.map((g) => {
            const isSelected = selected?._id === g._id;
            return (
              <button
                key={g._id}
                type="button"
                onClick={() => onSelect(g)}
                className={pickerRowCls(isSelected)}
              >
                <div className={pickerIconWrapCls(isSelected)}>
                  <Users className={`w-4 h-4 ${isSelected ? "text-white" : "text-primary"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-MidnightNavyText dark:text-white truncate">{g.name}</p>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                      g.status === "active"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                        : "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300"
                    }`}>
                      {g.status === "active" ? tr("نشط", "Active") : tr("مكتمل", "Completed")}
                    </span>
                  </div>
                  <p className="text-xs text-SlateBlueText dark:text-darktext mt-0.5 truncate">
                    {g.course?.title || "—"} · {g.code}
                  </p>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {g.deliveryMode === "offline" ? (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300 font-medium flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5" />{tr("أوفلاين", "Offline")}
                      </span>
                    ) : (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300 font-medium flex items-center gap-1">
                        <Globe className="w-2.5 h-2.5" />{tr("أونلاين", "Online")}
                      </span>
                    )}
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                      {g.studentsCount ?? 0} {tr("طالب", "students")}
                    </span>
                    {g.instructors?.length > 0 && (
                      <span className="text-[10px] text-SlateBlueText dark:text-darktext truncate">
                        {g.instructors.map((i) => i.name).join("، ")}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-primary rtl:rotate-180 flex-shrink-0 mt-1" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Step 1: Session Picker ───────────────────────────────────────────────────
function SessionPicker({ sessions, loading, selected, onSelect, isAr }) {
  const tr = (ar, en) => (isAr ? ar : en);
  if (loading) return <LoadingRows message={tr("جاري تحميل السيشنز...", "Loading sessions...")} />;
  if (!sessions.length) return <EmptyState icon={AlertCircle} message={tr("مفيش سيشنز في الجروب ده", "No sessions in this group")} />;

  return (
    <div className="space-y-2 max-h-[420px] overflow-y-auto custom-scrollbar pe-0.5">
      {sessions.map((s) => {
        const statusMeta = STATUS_META[s.status] || STATUS_META.scheduled;
        const absentCount = (s.studentAttendanceStatuses || []).filter((a) => a.status === "absent").length;
        const presentCount = (s.studentAttendanceStatuses || []).filter((a) => a.status === "present").length;
        const isSelected = selected?._id === s._id;

        return (
          <button key={s._id} type="button" onClick={() => onSelect(s)} className={pickerRowCls(isSelected)}>
            <div className={pickerIconWrapCls(isSelected)}>
              <BookOpen className={`w-4 h-4 ${isSelected ? "text-white" : "text-primary"}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-MidnightNavyText dark:text-white truncate">{s.title}</p>
              <p className="text-xs text-SlateBlueText dark:text-darktext mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span>{new Date(s.scheduledDate).toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "short", year: "numeric", month: "short", day: "numeric" })}</span>
                <span className="text-gray-300 dark:text-darkmuted">·</span>
                <span>{s.startTime} - {s.endTime}</span>
              </p>
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ring-1 ring-inset ${statusMeta.cls}`}>
                  {isAr ? statusMeta.ar : statusMeta.en}
                </span>
                {absentCount > 0 && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
                    {absentCount} {tr("غائب", "absent")}
                  </span>
                )}
                {presentCount > 0 && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                    {presentCount} {tr("حاضر", "present")}
                  </span>
                )}
                <span className="text-[10px] text-SlateBlueText dark:text-darktext">
                  {tr("موديول", "Module")} {s.moduleIndex + 1} · {tr("سيشن", "S")}{s.sessionNumber}
                </span>
              </div>
            </div>
            {isSelected && (
              <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="w-3 h-3 text-white" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─── Step 2: Multi / All Students Picker ──────────────────────────────────────
function GroupStudentsPicker({
  students,
  loading,
  selectedSession,
  selectedIds,
  onToggleStudent,
  onSelectAllEligible,
  onSelectAbsentOnly,
  onClearSelection,
  isAr,
}) {
  const [query, setQuery] = useState("");
  const tr = (ar, en) => (isAr ? ar : en);

  const attendanceMap = useMemo(() => {
    const map = new Map();
    (selectedSession?.studentAttendanceStatuses || []).forEach((a) => {
      map.set(String(a.studentId), a.status);
    });
    return map;
  }, [selectedSession]);

  const eligibleStudents = useMemo(() => students.filter((s) => s.eligible), [students]);

  const absentEligibleIds = useMemo(
    () =>
      eligibleStudents
        .filter((s) => attendanceMap.get(String(s._id)) === "absent")
        .map((s) => String(s._id)),
    [eligibleStudents, attendanceMap],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(q) ||
        (s.enrollmentNumber || "").toLowerCase().includes(q) ||
        (s.phone || "").toLowerCase().includes(q),
    );
  }, [students, query]);

  if (loading) return <LoadingRows message={tr("جاري تحميل طلاب الجروب...", "Loading group students...")} />;
  if (!students.length) return <EmptyState icon={AlertCircle} message={tr("مفيش طلاب مسجلين في الجروب ده", "No students enrolled in this group")} />;

  const allEligibleSelected =
    eligibleStudents.length > 0 &&
    eligibleStudents.every((s) => selectedIds.includes(String(s._id)));

  return (
    <div className="space-y-3">
      {/* Quick Selection Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl border border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darklight">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={eligibleStudents.length === 0}
            onClick={allEligibleSelected ? onClearSelection : onSelectAllEligible}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              allEligibleSelected
                ? "bg-primary text-white shadow-sm"
                : "bg-primary/10 text-primary hover:bg-primary hover:text-white"
            } disabled:opacity-40`}
          >
            {allEligibleSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
            {allEligibleSelected
              ? tr("إلغاء تحديد الكل", "Deselect All")
              : `${tr("تحديد كل الطلاب", "Select All")} (${eligibleStudents.length})`}
          </button>

          {absentEligibleIds.length > 0 && (
            <button
              type="button"
              onClick={() => onSelectAbsentOnly(absentEligibleIds)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white dark:bg-rose-500/15 dark:text-rose-300 transition"
            >
              <UserX className="w-3.5 h-3.5" />
              {tr("تحديد الغائبين فقط", "Select Absent")} ({absentEligibleIds.length})
            </button>
          )}

          {selectedIds.length > 0 && !allEligibleSelected && (
            <button
              type="button"
              onClick={onClearSelection}
              className="text-xs font-semibold text-gray-500 hover:text-rose-600 px-2 py-1"
            >
              {tr("مسح التحديد", "Clear")}
            </button>
          )}
        </div>

        <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300 tabular-nums">
          {selectedIds.length} / {eligibleStudents.length} {tr("مختار", "selected")}
        </span>
      </div>

      {/* Filter within group */}
      <div className="relative">
        <Search className="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr("ابحث داخل طلاب الجروب بالاسم أو الكود...", "Filter students by name or ID...")}
          className={`${inputCls} ps-9`}
        />
      </div>

      {/* Students checklist */}
      <div className="max-h-80 overflow-y-auto space-y-2 custom-scrollbar pe-0.5">
        {filtered.map((s) => {
          const idStr = String(s._id);
          const isSelected = selectedIds.includes(idStr);
          const isAdult = s.studentType === "adults";
          const attStatus = attendanceMap.get(idStr);
          const attMeta = attStatus ? ATTENDANCE_META[attStatus] : null;
          const disabled = !s.eligible;

          return (
            <button
              key={idStr}
              type="button"
              disabled={disabled}
              onClick={() => !disabled && onToggleStudent(s)}
              className={`${pickerRowCls(isSelected)} ${
                disabled ? "opacity-55 cursor-not-allowed hover:border-PowderBlueBorder hover:bg-transparent" : ""
              }`}
            >
              <div
                className={`mt-1 w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition ${
                  isSelected
                    ? "bg-primary border-primary text-white"
                    : "border-gray-300 dark:border-dark_border bg-white dark:bg-darkmode"
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-sm font-semibold text-MidnightNavyText dark:text-white truncate">
                    {s.name}
                  </p>
                  {isAdult && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-300">
                      {tr("بالغ", "Adult")}
                    </span>
                  )}
                  {attMeta && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${attMeta.cls}`}>
                      {isAr ? attMeta.ar : attMeta.en}
                    </span>
                  )}
                </div>
                <p className="text-xs text-SlateBlueText dark:text-darktext truncate mt-0.5">
                  {s.enrollmentNumber || "—"}{s.phone ? ` · ${s.phone}` : ""}
                </p>
              </div>

              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${
                  s.eligible
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                    : "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
                }`}
              >
                {s.eligible
                  ? `${s.remainingHours} ${tr("ساعة", "h")}`
                  : s.hasPackage
                    ? tr("رصيد صفر", "0h left")
                    : tr("بدون باقة", "No pkg")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Step 3: Instructor Picker ────────────────────────────────────────────────
function InstructorPicker({ instructors, selected, onSelect, isAr }) {
  const tr = (ar, en) => (isAr ? ar : en);
  if (!instructors.length) return <EmptyState icon={AlertCircle} message={tr("مفيش مدرسين مسجلين في الجروب ده", "No instructors in this group")} />;

  return (
    <div className="space-y-2">
      {instructors.map((i) => {
        const isSelected = String(selected?._id) === String(i._id);
        return (
          <button key={i._id} type="button" onClick={() => onSelect(i)} className={pickerRowCls(isSelected)}>
            <div className={pickerIconWrapCls(isSelected)}>
              <UserCheck className={`w-4 h-4 ${isSelected ? "text-white" : "text-primary"}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-MidnightNavyText dark:text-white">{i.name}</p>
              <p className="text-xs text-SlateBlueText dark:text-darktext truncate">{i.email || "—"}</p>
            </div>
            {isSelected && (
              <span className="w-5 h-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                <Check className="w-3 h-3 text-white" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─── Step 4: Details Form ─────────────────────────────────────────────────────
function DetailsForm({ form, onChange, isAr, selectedStudents }) {
  const tr = (ar, en) => (isAr ? ar : en);
  const adultCount = selectedStudents.filter((s) => s.studentType === "adults" || s.isAdult).length;
  const kidsCount = selectedStudents.length - adultCount;

  return (
    <div className="space-y-5">
      <div>
        <label className={labelCls}>{tr("اسم الجروب الجديد", "New Group Name")} *</label>
        <input
          type="text"
          value={form.newGroupName}
          onChange={(e) => onChange("newGroupName", e.target.value)}
          placeholder={tr("مثال: حصة تعويضية - جروب X", "e.g. Make-up - Group X")}
          className={inputCls}
        />
        <p className="text-[11px] text-SlateBlueText dark:text-darktext mt-1.5">
          {tr("لازم يكون اسم مختلف عن أي جروب موجود", "Must be different from any existing group")}
        </p>
      </div>

      {adultCount > 0 && (
        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-900/20 p-3.5 flex items-start gap-2.5">
          <span className="text-lg shrink-0">🧑</span>
          <div className="text-xs text-indigo-800 dark:text-indigo-300">
            <p className="font-bold mb-0.5">
              {kidsCount === 0
                ? tr("كل الطلاب المختارين بالغين — بدون رسائل لولي الأمر", "All selected students are adults — No guardian messages")
                : tr(`يوجد ${adultCount} طالب بالغ و ${kidsCount} طفل`, `${adultCount} adult(s) and ${kidsCount} kid(s) selected`)}
            </p>
            <p className="opacity-90">
              {tr("رسائل ولي الأمر بتتبعت لطلاب الـ Kids فقط وبتتخطى البالغين تلقائياً.",
                  "Guardian messages are sent for Kids students only and skipped for Adults automatically.")}
            </p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-PowderBlueBorder dark:border-dark_border p-3.5 space-y-3.5 bg-gray-50/50 dark:bg-dark_input/30">
        <div className="flex items-center gap-2 text-xs font-semibold text-SlateBlueText dark:text-darktext">
          <Clock className="w-3.5 h-3.5 text-primary" />{tr("الميعاد", "Schedule")}
        </div>
        <div>
          <label className={labelCls}>{tr("تاريخ الحصة", "Session Date")} *</label>
          <input
            type="date"
            value={form.scheduledDate}
            onChange={(e) => onChange("scheduledDate", e.target.value)}
            min={new Date().toISOString().split("T")[0]}
            className={`${inputCls} bg-white dark:bg-dark_input`}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{tr("من", "From")} *</label>
            <input type="time" value={form.startTime} onChange={(e) => onChange("startTime", e.target.value)} className={`${inputCls} bg-white dark:bg-dark_input`} />
          </div>
          <div>
            <label className={labelCls}>{tr("إلى", "To")} *</label>
            <input type="time" value={form.endTime} onChange={(e) => onChange("endTime", e.target.value)} className={`${inputCls} bg-white dark:bg-dark_input`} />
          </div>
        </div>
      </div>

      <div>
        <label className={labelCls}>{tr("نوع الجروب", "Delivery Mode")} *</label>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { value: "online",  icon: Globe,  labelAr: "أونلاين",         labelEn: "Online" },
            { value: "offline", icon: MapPin, labelAr: "أوفلاين (حضوري)", labelEn: "Offline" },
          ].map((m) => {
            const Icon = m.icon;
            const active = form.deliveryMode === m.value;
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => onChange("deliveryMode", m.value)}
                className={`flex items-center gap-2.5 p-3 rounded-xl border transition-all duration-200 ${
                  active
                    ? "border-primary/40 bg-gradient-to-br from-primary/[0.06] to-orange-deep/[0.04] dark:from-primary/15 dark:to-orange-deep/10 ring-1 ring-primary/15"
                    : "border-PowderBlueBorder dark:border-dark_border hover:border-primary/25 hover:bg-gray-50 dark:hover:bg-dark_input"
                }`}
              >
                <div className={pickerIconWrapCls(active) + " w-8 h-8 rounded-lg"}>
                  <Icon className={`w-3.5 h-3.5 ${active ? "text-white" : "text-primary"}`} />
                </div>
                <span className="text-sm font-medium text-MidnightNavyText dark:text-white">
                  {isAr ? m.labelAr : m.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {form.deliveryMode === "offline" && (
        <div className="pt-1 border-t border-PowderBlueBorder dark:border-dark_border">
          <label className={`${labelCls} mt-4`}>{tr("مكان الجروب", "Location")} *</label>
          <MapLocationPicker value={form.locationDetails} onChange={(v) => onChange("locationDetails", v)} t={tr} />
        </div>
      )}
    </div>
  );
}

// ─── Step 6: Review Step ──────────────────────────────────────────────────────
function ReviewStep({ data, isAr }) {
  const tr = (ar, en) => (isAr ? ar : en);
  const isOnline = data.details.deliveryMode === "online";
  const selectedStudents = data.selectedStudents || [];
  const kidsCount = selectedStudents.filter((s) => !(s.studentType === "adults" || s.isAdult)).length;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/[0.07] to-orange-deep/[0.05] dark:from-primary/15 dark:to-orange-deep/10 p-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-orange-deep flex items-center justify-center">
            <Gift className="w-3.5 h-3.5 text-white" />
          </span>
          <h4 className="text-sm font-bold text-MidnightNavyText dark:text-white">{tr("جاهزين للإنشاء", "Ready to create")}</h4>
        </div>
        <p className="text-xs text-SlateBlueText dark:text-darktext ps-9">
          {tr("راجع الملخص والطلاب المختارين، ولو كل حاجة تمام اضغط إنشاء الحصة التعويضية.",
              "Review the summary and selected students — if everything looks right, hit Create Make-up Session.")}
        </p>
      </div>

      {/* Selected Students Preview */}
      <div className={`${cardCls} p-4`}>
        <SectionHeading
          icon={Users}
          title={tr("الطلاب المشمولون في الحصة", "Included Students")}
          badge={selectedStudents.length}
        />
        <div className="flex flex-wrap gap-1.5">
          {selectedStudents.map((s) => (
            <span
              key={s._id}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-MidnightNavyText dark:text-white"
            >
              <User className="w-3 h-3 text-primary" />
              {s.name}
            </span>
          ))}
        </div>
      </div>

      {isOnline && data.selectedLinkIds?.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 p-3.5">
          <div className="flex items-center gap-2 mb-1">
            <Link2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              {tr(`اللينكات المختارة (${data.selectedLinkIds.length})`, `Selected Links (${data.selectedLinkIds.length})`)}
            </p>
          </div>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
            {tr("اللينكات دي هتتحجز للسيشن الجديدة أول ما تنشئ الحصة.",
                "These links will be reserved for the new session as soon as you create it.")}
          </p>
        </div>
      )}

      <div className="rounded-2xl p-3.5 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20">
        <div className="flex items-start gap-2.5">
          <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
            {tr(
              `سيتم توليد السيشن وحجز اللينكات وإرسال إشعارات الواتساب لـ ${selectedStudents.length} طالب${kidsCount > 0 ? ` + ${kidsCount} ولي أمر` : ""} + المدرس.`,
              `Session will be generated, links reserved, and WhatsApp messages sent to ${selectedStudents.length} student(s)${kidsCount > 0 ? `, ${kidsCount} guardian(s)` : ""}, and the instructor.`
            )}
          </p>
        </div>
      </div>

      <div className={`${cardCls} p-4 lg:hidden`}>
        <SectionHeading icon={Layers} title={tr("الملخص", "Summary")} badgeTone="muted" />
        <div className="space-y-2 text-xs">
          <div className="flex justify-between"><span className="text-SlateBlueText dark:text-darktext">{tr("الجروب", "Group")}</span><span className="font-semibold text-MidnightNavyText dark:text-white">{data.group?.name || "—"}</span></div>
          <div className="flex justify-between"><span className="text-SlateBlueText dark:text-darktext">{tr("الطلاب", "Students")}</span><span className="font-semibold text-MidnightNavyText dark:text-white">{selectedStudents.length}</span></div>
          <div className="flex justify-between"><span className="text-SlateBlueText dark:text-darktext">{tr("المدرس", "Instructor")}</span><span className="font-semibold text-MidnightNavyText dark:text-white">{data.instructor?.name || "—"}</span></div>
          <div className="flex justify-between"><span className="text-SlateBlueText dark:text-darktext">{tr("الميعاد", "Schedule")}</span><span className="font-semibold text-MidnightNavyText dark:text-white">{data.details.scheduledDate ? `${data.details.scheduledDate} · ${data.details.startTime}-${data.details.endTime}` : "—"}</span></div>
          {isOnline && (
            <div className="flex justify-between"><span className="text-SlateBlueText dark:text-darktext">{tr("اللينك", "Link")}</span><span className="font-semibold text-MidnightNavyText dark:text-white">{data.selectedLinkIds?.length || 0} {tr("مختار", "selected")}</span></div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
export default function MakeupSessionForm({ onClose, onSaved }) {
  const { locale } = useLocale();
  const isAr = locale === "ar";
  const tr = (ar, en) => (isAr ? ar : en);

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const [group, setGroup] = useState(null);
  const [groupDataLoading, setGroupDataLoading] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [groupStudents, setGroupStudents] = useState([]);

  const [session, setSession] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [instructor, setInstructor] = useState(null);

  const [details, setDetails] = useState({
    newGroupName: "",
    scheduledDate: "",
    startTime: "17:00",
    endTime: "19:00",
    deliveryMode: "online",
    locationDetails: {
      lat: null, lng: null, placeName: "", country: "", address: "", extraDetails: "",
    },
  });

  const [selectedLinkIds, setSelectedLinkIds] = useState([]);
  const [forceActivate, setForceActivate] = useState(false);
  const [releaseReserved, setReleaseReserved] = useState(false);

  const selectedStudents = useMemo(() => {
    const idSet = new Set(selectedStudentIds.map(String));
    return groupStudents.filter((s) => idSet.has(String(s._id)));
  }, [groupStudents, selectedStudentIds]);

  const eligibleStudents = useMemo(() => groupStudents.filter((s) => s.eligible), [groupStudents]);

  const scheduleForPicker = useMemo(() => {
    if (!details.scheduledDate) return null;
    return {
      daysOfWeek: [
        new Date(details.scheduledDate).toLocaleDateString("en-US", { weekday: "long" }),
      ],
      timeFrom: details.startTime,
      timeTo: details.endTime,
    };
  }, [details.scheduledDate, details.startTime, details.endTime]);

  // ─── Handlers ──────────────────────────────────────────────────────────
  const handleSelectGroup = (g) => {
    setGroup(g);
    setSession(null);
    setSelectedStudentIds([]);
    setSessions([]);
    setGroupStudents([]);
    setSelectedLinkIds([]);
    setGroupDataLoading(true);

    setDetails((d) => ({
      ...d,
      newGroupName: "",
      deliveryMode: g.deliveryMode || "online",
    }));

    setInstructor(g.instructors?.length === 1 ? g.instructors[0] : null);

    fetch(`/api/admin/makeup-session?groupId=${g._id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setSessions(json.data || []);
          setGroupStudents(json.students || []);
        } else {
          toast.error(json.error || tr("فشل تحميل بيانات الجروب", "Failed to load group data"));
        }
      })
      .catch(() => toast.error(tr("فشل تحميل بيانات الجروب", "Failed to load group data")))
      .finally(() => setGroupDataLoading(false));

    setStep(1);
  };

  const handleSelectSession = (s) => {
    setSession(s);
    setStep(2);
  };

  const handleToggleStudent = (s) => {
    const idStr = String(s._id);
    setSelectedStudentIds((prev) =>
      prev.includes(idStr) ? prev.filter((x) => x !== idStr) : [...prev, idStr],
    );
  };

  const handleSelectAllEligible = () => {
    setSelectedStudentIds(eligibleStudents.map((s) => String(s._id)));
  };

  const handleSelectAbsentOnly = (absentIds) => {
    setSelectedStudentIds(absentIds);
  };

  const handleClearSelection = () => {
    setSelectedStudentIds([]);
  };

  const handleSelectInstructor = (i) => {
    setInstructor(i);
    setStep(4);
  };

  const handleChangeDetail = useCallback((key, value) => {
    setDetails((prev) => ({ ...prev, [key]: value }));
    if (key === "deliveryMode") {
      setSelectedLinkIds([]);
      setForceActivate(false);
      setReleaseReserved(false);
    }
    if (["scheduledDate", "startTime", "endTime"].includes(key)) {
      setSelectedLinkIds([]);
      setForceActivate(false);
    }
  }, []);

  // Auto-populate suggested name when entering Details step (or before if empty)
  useEffect(() => {
    if (step === 4 && !details.newGroupName.trim() && group && selectedStudents.length > 0) {
      setDetails((prev) => ({
        ...prev,
        newGroupName: buildSuggestedGroupName({
          selectedStudents,
          allEligibleCount: eligibleStudents.length,
          group,
        }),
      }));
    }
  }, [step, details.newGroupName, group, selectedStudents, eligibleStudents.length]);

  const canProceed = useMemo(() => {
    if (step === 0) return !!group;
    if (step === 1) return !!session;
    if (step === 2) return selectedStudentIds.length > 0;
    if (step === 3) return !!instructor;
    if (step === 4) {
      if (!details.newGroupName?.trim()) return false;
      if (!details.scheduledDate) return false;
      if (!details.startTime || !details.endTime) return false;
      if (details.deliveryMode === "offline") {
        const loc = details.locationDetails;
        return !!(loc?.placeName?.trim() || (loc?.lat && loc?.lng));
      }
      return true;
    }
    if (step === 5) {
      if (details.deliveryMode === "offline") return true;
      return forceActivate || selectedLinkIds.length > 0;
    }
    return true;
  }, [step, group, session, selectedStudentIds, instructor, details, selectedLinkIds, forceActivate]);

  const next = () => { if (canProceed) setStep((s) => Math.min(s + 1, STEPS.length - 1)); };
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  // ─── SUBMIT ─────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!group || !session || selectedStudentIds.length === 0 || !instructor) {
      toast.error(tr("فيه بيانات ناقصة", "Missing data"));
      return;
    }
    if (details.deliveryMode === "online" && !forceActivate && selectedLinkIds.length === 0) {
      toast.error(tr("اختر لينك أو فعّل خيار الإنشاء من غير لينك", "Choose a link or enable create-without-link"));
      return;
    }

    setLoading(true);
    const toastId = toast.loading(
      tr("جاري إنشاء الحصة التعويضية وإرسال الرسائل...", "Creating make-up session and sending messages..."),
    );

    try {
      const payload = {
        studentIds: selectedStudentIds,
        studentId: selectedStudentIds[0],
        maxStudents: selectedStudentIds.length,
        groupId: group._id,
        sessionId: session._id,
        instructorId: instructor._id,
        scheduledDate: details.scheduledDate,
        startTime: details.startTime,
        endTime: details.endTime,
        newGroupName: details.newGroupName.trim(),
        deliveryMode: details.deliveryMode,
        location: details.deliveryMode === "offline"
          ? [details.locationDetails?.extraDetails, details.locationDetails?.placeName, details.locationDetails?.country]
              .filter(Boolean).join(" — ")
          : "",
        locationDetails: details.deliveryMode === "offline" ? details.locationDetails : null,
        selectedLinkIds: details.deliveryMode === "online" ? selectedLinkIds : [],
      };

      const res = await fetch("/api/admin/makeup-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        if (json.linkConflicts?.length) {
          toast.error(
            tr("فيه لينكات متعارضة — ارجع لخطوة اللينك واختار تاني", "Some links conflict — go back to the link step and re-select"),
            { id: toastId, duration: 7000 },
          );
          setStep(5);
          setSelectedLinkIds([]);
        } else {
          const msg = json.conflictMessage || json.error || tr("فشل الإنشاء", "Creation failed");
          toast.error(msg, { id: toastId, duration: 7000 });
        }
        return;
      }

      const notif = json.notifications || {};
      const summary = notif.summary;

      if (summary) {
        const failedParts = [];
        if (summary.studentFailed > 0) failedParts.push(`${summary.studentFailed} ${tr("طالب", "student(s)")}`);
        if (summary.guardianFailed > 0) failedParts.push(`${summary.guardianFailed} ${tr("ولي أمر", "guardian(s)")}`);
        if (!summary.instructorSent) failedParts.push(tr("المدرس", "instructor"));

        if (failedParts.length === 0) {
          toast.success(
            tr(
              `🎉 تم إنشاء الحصة التعويضية لـ ${summary.totalStudents} طالب وإرسال كل الرسائل بنجاح`,
              `🎉 Make-up session created for ${summary.totalStudents} student(s) and all messages sent`,
            ),
            { id: toastId, duration: 6000 },
          );
        } else {
          toast(
            tr(
              `تم إنشاء الحصة لـ ${summary.totalStudents} طالب، لكن تعذّر إرسال رسائل لـ: ${failedParts.join(" • ")}`,
              `Session created for ${summary.totalStudents} student(s), but some messages failed: ${failedParts.join(" • ")}`,
            ),
            { id: toastId, icon: "⚠️", duration: 10000 },
          );
        }
      } else {
        toast.success(
          tr("🎉 تم إنشاء الحصة التعويضية وتفعيلها بنجاح", "🎉 Make-up session created and activated"),
          { id: toastId, duration: 6000 },
        );
      }

      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message || tr("خطأ في الاتصال", "Connection error"), { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  const currentStep = STEPS[step];
  const StepIcon = currentStep.icon;
  const isOnline = details.deliveryMode === "online";

  const summaryDoneCount = [
    !!group,
    !!session,
    selectedStudentIds.length > 0,
    !!instructor,
    !!(details.scheduledDate && details.startTime),
    step >= 5 && (!isOnline || selectedLinkIds.length > 0 || forceActivate),
    step >= 6,
  ].filter(Boolean).length;

  const isLastStep = step === STEPS.length - 1;
  const linkReady = !isOnline || forceActivate || selectedLinkIds.length > 0;
  const canSubmit = isLastStep && !loading && linkReady;

  return (
    <div className="flex flex-col h-full bg-gray-50/60 dark:bg-darkmode" dir={isAr ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darkmode">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-orange-deep flex items-center justify-center shadow-md shadow-primary/25">
              <Gift className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-MidnightNavyText dark:text-white">
                {tr("إنشاء حصة تعويضية", "Create Make-up Session")}
              </h2>
              <p className="text-xs text-SlateBlueText dark:text-darktext flex items-center gap-1.5">
                <StepIcon className="w-3 h-3 text-primary" />
                {isAr ? currentStep.titleAr : currentStep.titleEn}
                <span className="text-gray-300 dark:text-darkmuted">·</span>
                {step + 1}/{STEPS.length}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-dark_input flex items-center justify-center text-gray-500 hover:text-primary hover:bg-primary/10 transition-all disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileSummaryOpen((o) => !o)}
          className="lg:hidden mt-4 w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border border-PowderBlueBorder dark:border-dark_border bg-gray-50/60 dark:bg-dark_input/40"
        >
          <div className="flex items-center gap-2.5">
            <RadialProgress percent={(summaryDoneCount / 7) * 100} size={32} stroke={4} label="" gradientId="makeupRadialGradMobile" />
            <span className="text-xs font-semibold text-MidnightNavyText dark:text-white">
              {tr("ملخص الحصة", "Session summary")} · {summaryDoneCount}/7
            </span>
          </div>
          {mobileSummaryOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>

        {mobileSummaryOpen && (
          <div className="lg:hidden mt-3 p-3.5 rounded-2xl border border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darklight">
            <SummaryPanel
              group={group}
              session={session}
              selectedStudents={selectedStudents}
              instructor={instructor}
              details={details}
              selectedLinkIds={selectedLinkIds}
              step={step}
              isAr={isAr}
            />
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-hidden flex">
        <div className="flex-1 overflow-y-auto">
          <div className="p-5 max-w-2xl mx-auto">
            <div className="flex items-center gap-3 mb-5 p-4 rounded-2xl bg-gradient-to-br from-IcyBreeze to-PaleCyan dark:from-primary/10 dark:to-orange-deep/10 border border-primary/15">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary to-orange-deep flex items-center justify-center shadow-md shadow-primary/25 flex-shrink-0">
                <StepIcon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-MidnightNavyText dark:text-white flex items-center gap-2 flex-wrap">
                  {isAr ? currentStep.titleAr : currentStep.titleEn}
                  {selectedStudentIds.length > 0 && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-primary/15 text-primary">
                      {selectedStudentIds.length} {tr("طالب", "student(s)")}
                    </span>
                  )}
                </h3>
                <p className="text-xs text-SlateBlueText dark:text-darktext">
                  {step === 0 && tr("ابحث واختر الجروب اللي عايز تعمل له حصة تعويضية", "Search and pick the original group")}
                  {step === 1 && tr("اختر السيشن اللي عايز تعوّضها من هذا الجروب", "Pick the session to compensate")}
                  {step === 2 && tr("اختر طالب واحد، عدة طلاب، أو كل طلاب الجروب", "Select one student, multiple students, or all students")}
                  {step === 3 && tr("اختر المدرس المسؤول", "Pick the responsible instructor")}
                  {step === 4 && tr("حدد تفاصيل الحصة التعويضية", "Set the make-up session details")}
                  {step === 5 && (isOnline
                    ? tr("اختر لينك الاجتماع للحصة الجديدة", "Pick a meeting link for the new session")
                    : tr("الحصة أوفلاين — مش محتاجة لينك", "Offline session — no link needed"))}
                  {step === 6 && tr("راجع كل حاجة قبل الإنشاء", "Review before creating")}
                </p>
              </div>
            </div>

            {step === 0 && <GroupSearchPicker selected={group} onSelect={handleSelectGroup} isAr={isAr} />}
            {step === 1 && <SessionPicker sessions={sessions} loading={groupDataLoading} selected={session} onSelect={handleSelectSession} isAr={isAr} />}
            {step === 2 && (
              <GroupStudentsPicker
                students={groupStudents}
                loading={groupDataLoading}
                selectedSession={session}
                selectedIds={selectedStudentIds}
                onToggleStudent={handleToggleStudent}
                onSelectAllEligible={handleSelectAllEligible}
                onSelectAbsentOnly={handleSelectAbsentOnly}
                onClearSelection={handleClearSelection}
                isAr={isAr}
              />
            )}
            {step === 3 && <InstructorPicker instructors={group?.instructors || []} selected={instructor} onSelect={handleSelectInstructor} isAr={isAr} />}
            {step === 4 && <DetailsForm form={details} onChange={handleChangeDetail} isAr={isAr} selectedStudents={selectedStudents} />}

            {step === 5 && (
              isOnline ? (
                <MakeupLinksPicker
                  schedule={scheduleForPicker}
                  selectedLinks={selectedLinkIds}
                  setSelectedLinks={setSelectedLinkIds}
                  forceActivate={forceActivate}
                  setForceActivate={setForceActivate}
                  releaseReserved={releaseReserved}
                  setReleaseReserved={setReleaseReserved}
                  isAr={isAr}
                />
              ) : (
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 p-5 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center mx-auto mb-3">
                    <MapPin className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    {tr("الحصة أوفلاين — مش محتاجة لينك اجتماع", "Offline session — no meeting link needed")}
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1.5">
                    {tr("الطلاب والمدرس هيستقبلوا اسم المكان والعنوان ولينك الخريطة في الرسائل.",
                        "Students and instructor will receive the location name, address, and maps link in messages.")}
                  </p>
                </div>
              )
            )}

            {step === 6 && (
              <ReviewStep
                data={{ group, session, selectedStudents, instructor, details, selectedLinkIds }}
                isAr={isAr}
              />
            )}
          </div>
        </div>

        <aside className="hidden lg:block w-[280px] flex-shrink-0 border-s border-PowderBlueBorder dark:border-dark_border bg-white dark:bg-darkmode overflow-y-auto custom-scrollbar">
          <div className="p-5">
            <SummaryPanel
              group={group}
              session={session}
              selectedStudents={selectedStudents}
              instructor={instructor}
              details={details}
              selectedLinkIds={selectedLinkIds}
              step={step}
              isAr={isAr}
            />
          </div>
        </aside>
      </div>

      {/* Footer */}
      <div className="sticky bottom-0 bg-white dark:bg-darkmode border-t border-PowderBlueBorder dark:border-dark_border px-5 py-4 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
        <div className="flex gap-3 max-w-2xl mx-auto lg:mx-0 lg:max-w-none lg:me-[296px]">
          {step === 0 ? (
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 border border-PowderBlueBorder dark:border-dark_border py-2.5 px-4 rounded-xl font-semibold text-MidnightNavyText dark:text-white hover:bg-gray-50 dark:hover:bg-dark_input flex items-center justify-center gap-2 disabled:opacity-50 text-sm transition-colors"
            >
              <X className="w-4 h-4" />{tr("إلغاء", "Cancel")}
            </button>
          ) : (
            <button
              type="button"
              onClick={prev}
              disabled={loading}
              className="flex-1 border border-PowderBlueBorder dark:border-dark_border py-2.5 px-4 rounded-xl font-semibold text-MidnightNavyText dark:text-white hover:bg-gray-50 dark:hover:bg-dark_input flex items-center justify-center gap-2 disabled:opacity-50 text-sm transition-colors"
            >
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              {tr("رجوع", "Back")}
            </button>
          )}

          {!isLastStep ? (
            <button
              type="button"
              onClick={next}
              disabled={!canProceed}
              className="flex-1 bg-gradient-to-r from-primary to-orange-deep text-white py-2.5 px-4 rounded-xl font-semibold shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/30 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2 transition-all text-sm active:scale-[0.98]"
            >
              {tr("التالي", "Next")}
              {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="flex-[1.4] bg-gradient-to-r from-emerald-600 to-emerald-700 text-white py-2.5 px-4 rounded-xl font-semibold shadow-md shadow-emerald-600/25 hover:shadow-lg hover:shadow-emerald-600/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all text-sm active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {tr("جاري الإنشاء والإرسال...", "Creating & sending...")}
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  {tr("إنشاء الحصة التعويضية", "Create Make-up Session")}
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
