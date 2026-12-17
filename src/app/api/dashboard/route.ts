// app/api/dashboard/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";

import Student from "../../models/Student";
import Group from "../../models/Group";
import Invoice from "../../models/Invoice";
import Payment from "../../models/Payment";
import StudentEvaluation from "../../models/StudentEvaluation";
import User from "../../models/User";
import Project from "../../models/Project";
import BlogPost from "../../models/BlogPost";
import { ensureAdmin } from "@/lib/adminGuard";
import { FLOW_COLORS } from "../../../lib/constants/dashboard";

// ═══════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════

function getLocale(req: Request): "ar" | "en" {
  return (req.headers.get("accept-language") || "").startsWith("ar") ? "ar" : "en";
}

function fmtTimeAgo(date: Date | string, locale: "ar" | "en"): string {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.max(0, Math.floor(diff / 60000));
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);

  if (locale === "ar") {
    if (m < 1) return "الآن";
    if (m < 60) return `قبل ${m} دقيقة`;
    if (h < 24) return `قبل ${h} ساعة`;
    return `قبل ${d} يوم`;
  }
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${d}d ago`;
}

function parseOptionalDate(val: string | null): Date | null {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

// ═══════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const denied = await ensureAdmin(request);
    if (denied) return denied;

    const locale = getLocale(request);
    const { searchParams } = new URL(request.url);
    const fromParam = parseOptionalDate(searchParams.get("from"));
    const toParam = parseOptionalDate(searchParams.get("to"));

    await connectDB();

    const now = new Date();
    const hasCustomRange = !!(fromParam || toParam);

    // الفترة الحالية: إما النطاق المحدد أو الشهر الحالي
    const periodStart = fromParam
      ? new Date(fromParam.setHours(0, 0, 0, 0))
      : new Date(now.getFullYear(), now.getMonth(), 1);
    const periodEnd = toParam
      ? new Date(toParam.setHours(23, 59, 59, 999))
      : now;

    // الفترة السابقة المقابلة لحساب نسبة النمو بدقة
    const periodDurationMs = Math.max(86400000, periodEnd.getTime() - periodStart.getTime());
    const prevStart = hasCustomRange
      ? new Date(periodStart.getTime() - periodDurationMs)
      : new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevEnd = hasCustomRange
      ? new Date(periodStart.getTime() - 1)
      : new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    const dateMatchField = hasCustomRange
      ? { $gte: periodStart, $lte: periodEnd }
      : undefined;

    // ─── COUNTS (parallel) ──────────────────────────────────
    const [
      totalStudents,
      activeSubscriptions,
      totalGroups,
      activeGroups,
      totalInstructors,
      totalProjects,
      featuredProjects,
      totalBlogs,
      draftPosts,
      pendingInvoices,
      overdueInvoices,
      completedEvals,
      totalEvals,
      zeroBalanceStudents,
    ] = await Promise.all([
      Student.countDocuments({
        isDeleted: false,
        ...(dateMatchField ? { createdAt: dateMatchField } : {}),
      }),

      Student.countDocuments({
        isDeleted: false,
        "creditSystem.status": "active",
        "creditSystem.currentPackage.remainingHours": { $gt: 0 },
      }),

      Group.countDocuments({ isDeleted: false, isMakeupGroup: { $ne: true } }),

      Group.countDocuments({
        isDeleted: false,
        isMakeupGroup: { $ne: true },
        status: "active",
        "hold.isHeld": false,
      }),

      User.countDocuments({ role: "instructor", isActive: true }),

      Project.countDocuments({ isActive: true }),
      Project.countDocuments({ isActive: true, featured: true }),
      BlogPost.countDocuments({ status: "published" }),
      BlogPost.countDocuments({ status: "draft" }),

      Invoice.countDocuments({ status: "Pending" }),
      Invoice.countDocuments({
        status: { $in: ["Pending", "Suspended"] },
        dueDate: { $lt: now },
      }),

      StudentEvaluation.countDocuments({
        isDeleted: false,
        finalDecision: "pass",
        ...(dateMatchField ? { createdAt: dateMatchField } : {}),
      }),
      StudentEvaluation.countDocuments({
        isDeleted: false,
        ...(dateMatchField ? { createdAt: dateMatchField } : {}),
      }),

      Student.countDocuments({
        isDeleted: false,
        "creditSystem.currentPackage": { $ne: null },
        "creditSystem.currentPackage.remainingHours": { $lte: 0 },
      }),
    ]);

    // ─── REVENUE (collected period + total recognized + escrow) ───
    const [
      thisPeriodAgg,
      prevPeriodAgg,
      allTimeCollectedAgg,
      invoiceEscrowAgg,
      paymentEscrowAgg,
    ] = await Promise.all([
      Payment.aggregate([
        {
          $match: {
            type: "payment",
            status: "completed",
            date: { $gte: periodStart, $lte: periodEnd },
          },
        },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        {
          $match: {
            type: "payment",
            status: "completed",
            date: { $gte: prevStart, $lte: prevEnd },
          },
        },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $match: { type: "payment", status: "completed" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Invoice.aggregate([
        { $match: { status: "Escrow" } },
        {
          $group: {
            _id: null,
            total: { $sum: { $max: [0, { $subtract: ["$totalAmount", "$paidAmount"] }] } },
          },
        },
      ]),
      Payment.aggregate([
        {
          $match: {
            type: "payment",
            status: "completed",
            "escrow.status": "in_escrow",
          },
        },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);

    const monthlyRevenue = Math.round(thisPeriodAgg[0]?.total || 0);
    const prevRevenue = Math.round(prevPeriodAgg[0]?.total || 0);
    const totalCollectedRevenue = Math.round(allTimeCollectedAgg[0]?.total || 0);
    const escrowFromInvoices = Math.round(invoiceEscrowAgg[0]?.total || 0);
    const escrowFromPayments = Math.round(paymentEscrowAgg[0]?.total || 0);
    const escrowAmount = escrowFromPayments > 0 ? escrowFromPayments : escrowFromInvoices;

    const revenueTrendPct =
      prevRevenue > 0
        ? Math.round(((monthlyRevenue - prevRevenue) / prevRevenue) * 100)
        : monthlyRevenue > 0
          ? 100
          : 0;

    const courseCompletion =
      totalEvals > 0 ? Math.min(100, Math.round((completedEvals / totalEvals) * 100)) : 0;

    // ─── PERFORMANCE (weekly group capacity clamped 0–100%) ──
    const activeGroupsList = await Group.find({
      isDeleted: false,
      isMakeupGroup: { $ne: true },
      status: "active",
      "hold.isHeld": false,
    })
      .select("schedule.daysOfWeek currentStudentsCount maxStudents")
      .lean();

    const daysEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const daysAr = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

    const performance = daysEn.map((dayEn, idx) => {
      const matchedGroups = activeGroupsList.filter((g: any) =>
        g.schedule?.daysOfWeek?.includes(dayEn)
      );
      const label = locale === "ar" ? daysAr[idx] : dayEn.slice(0, 3);
      if (matchedGroups.length === 0) return { label, value: 0, groups: 0 };
      const avg =
        matchedGroups.reduce((sum: number, g: any) => {
          const cap =
            g.maxStudents > 0
              ? Math.min(100, ((g.currentStudentsCount || 0) / g.maxStudents) * 100)
              : 0;
          return sum + cap;
        }, 0) / matchedGroups.length;
      return { label, value: Math.min(100, Math.round(avg)), groups: matchedGroups.length };
    });

    // ─── STUDENT LIFECYCLE ─────────────────────────────────
    const [allStudentsCount, inGroup, withPackage, attended] = await Promise.all([
      Student.countDocuments({ isDeleted: false }),
      Student.countDocuments({ isDeleted: false, "academicInfo.groupIds.0": { $exists: true } }),
      Student.countDocuments({ isDeleted: false, "creditSystem.status": "active" }),
      Student.countDocuments({
        isDeleted: false,
        "creditSystem.stats.totalSessionsAttended": { $gt: 0 },
      }),
    ]);

    const studentLifecycle = [
      { stage: "enrolled", count: allStudentsCount, color: FLOW_COLORS.lifecycle.enrolled },
      { stage: "assigned_to_group", count: inGroup, color: FLOW_COLORS.lifecycle.assigned_to_group },
      { stage: "has_active_package", count: withPackage, color: FLOW_COLORS.lifecycle.has_active_package },
      { stage: "attended_session", count: attended, color: FLOW_COLORS.lifecycle.attended_session },
    ];

    // ─── BILLING FUNNEL ─────────────────────────────────────
    const billingAgg = await Invoice.aggregate([
      {
        $match: {
          status: { $ne: "Voided" },
          ...(dateMatchField ? { createdAt: dateMatchField } : {}),
        },
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          amount: { $sum: { $max: [0, { $subtract: ["$totalAmount", "$paidAmount"] }] } },
        },
      },
    ]);

    const bMap = billingAgg.reduce((acc: any, b: any) => {
      acc[b._id] = { count: b.count, amount: Math.max(0, b.amount || 0) };
      return acc;
    }, {} as Record<string, { count: number; amount: number }>);

    const billingFunnel = [
      { stage: "pending", count: bMap.Pending?.count || 0, amount: bMap.Pending?.amount || 0, color: FLOW_COLORS.billing.pending },
      { stage: "escrow", count: bMap.Escrow?.count || 0, amount: bMap.Escrow?.amount || 0, color: FLOW_COLORS.billing.escrow },
      { stage: "suspended", count: bMap.Suspended?.count || 0, amount: bMap.Suspended?.amount || 0, color: FLOW_COLORS.billing.suspended },
      { stage: "paid", count: bMap.Paid?.count || 0, amount: 0, color: FLOW_COLORS.billing.paid },
    ];

    // ─── CREDIT HEALTH (ثابت: القيم السالبة تُحسب zero مش good) ─
    const creditAgg = await Student.aggregate([
      { $match: { isDeleted: false, "creditSystem.currentPackage": { $ne: null } } },
      {
        $project: {
          bucket: {
            $switch: {
              branches: [
                {
                  case: { $lte: ["$creditSystem.currentPackage.remainingHours", 0] },
                  then: "zero",
                },
                {
                  case: { $lte: ["$creditSystem.currentPackage.remainingHours", 5] },
                  then: "critical",
                },
                {
                  case: { $lte: ["$creditSystem.currentPackage.remainingHours", 15] },
                  then: "low",
                },
              ],
              default: "good",
            },
          },
        },
      },
      { $group: { _id: "$bucket", count: { $sum: 1 } } },
    ]);

    const creditHealth = [
      { level: "zero", count: creditAgg.find((b: any) => b._id === "zero")?.count || 0, color: FLOW_COLORS.credit.zero },
      { level: "critical", count: creditAgg.find((b: any) => b._id === "critical")?.count || 0, color: FLOW_COLORS.credit.critical },
      { level: "low", count: creditAgg.find((b: any) => b._id === "low")?.count || 0, color: FLOW_COLORS.credit.low },
      { level: "good", count: creditAgg.find((b: any) => b._id === "good")?.count || 0, color: FLOW_COLORS.credit.good },
    ];

    // ─── REVENUE TREND (6 months or filtered range) ─────────
    const trendStart = hasCustomRange
      ? periodStart
      : new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const trendAgg = await Payment.aggregate([
      {
        $match: {
          type: "payment",
          status: "completed",
          date: { $gte: trendStart, $lte: periodEnd },
        },
      },
      {
        $group: {
          _id: {
            y: { $year: "$date" },
            m: { $month: "$date" },
            escrow: { $ifNull: ["$escrow.status", "recognized"] },
          },
          total: { $sum: "$amount" },
        },
      },
    ]);

    const revenueTrend = [];
    for (let i = 5; i >= 0; i--) {
      const ref = hasCustomRange ? periodEnd : now;
      const d = new Date(ref.getFullYear(), ref.getMonth() - i, 1);
      const label = d.toLocaleString(locale === "ar" ? "ar-EG" : "en-US", { month: "short" });
      const y = d.getFullYear();
      const m = d.getMonth() + 1;

      const collected = trendAgg
        .filter((t: any) => t._id.y === y && t._id.m === m && t._id.escrow === "recognized")
        .reduce((s: number, t: any) => s + t.total, 0);

      const esc = trendAgg
        .filter((t: any) => t._id.y === y && t._id.m === m && t._id.escrow === "in_escrow")
        .reduce((s: number, t: any) => s + t.total, 0);

      revenueTrend.push({ month: label, collected: Math.round(collected), escrow: Math.round(esc) });
    }

    // ─── ACTIVITIES ────────────────────────────────────────
    const [payments, evals, groups, users] = await Promise.all([
      Payment.find({
        type: "payment",
        status: "completed",
        ...(dateMatchField ? { date: dateMatchField } : {}),
      })
        .sort({ date: -1 })
        .limit(4)
        .populate("studentId", "personalInfo.fullName")
        .lean(),
      StudentEvaluation.find({
        isDeleted: false,
        ...(dateMatchField ? { createdAt: dateMatchField } : {}),
      })
        .sort({ createdAt: -1 })
        .limit(3)
        .populate("studentId", "personalInfo.fullName")
        .populate("groupId", "name")
        .lean(),
      Group.find({
        isDeleted: false,
        isMakeupGroup: { $ne: true },
        ...(dateMatchField ? { createdAt: dateMatchField } : {}),
      })
        .sort({ createdAt: -1 })
        .limit(2)
        .select("name code courseSnapshot status createdAt")
        .lean(),
      User.find({
        role: "student",
        isActive: true,
        ...(dateMatchField ? { createdAt: dateMatchField } : {}),
      })
        .sort({ createdAt: -1 })
        .limit(2)
        .select("name createdAt")
        .lean(),
    ]);

    const activities: any[] = [];

    payments.forEach((p: any) => {
      activities.push({
        id: `pay-${p._id}`,
        title: `${locale === "ar" ? "دفعة مستلمة" : "Payment received"} — ${(p.amount || 0).toLocaleString()} EGP`,
        description: `${p.studentId?.personalInfo?.fullName || (locale === "ar" ? "طالب" : "Student")} • ${p.method || "cash"}`,
        timestamp: fmtTimeAgo(p.date, locale),
        rawTime: new Date(p.date).getTime(),
        icon: "ion:cash-outline",
        tone: "success",
      });
    });

    evals.forEach((e: any) => {
      activities.push({
        id: `eval-${e._id}`,
        title: `${locale === "ar" ? "تقييم" : "Evaluation"}: ${(e.finalDecision || "").toUpperCase()}`,
        description: `${e.studentId?.personalInfo?.fullName || "—"} ${locale === "ar" ? "في" : "in"} ${e.groupId?.name || "Group"}`,
        timestamp: fmtTimeAgo(e.createdAt, locale),
        rawTime: new Date(e.createdAt).getTime(),
        icon: "ion:ribbon-outline",
        tone: e.finalDecision === "pass" ? "success" : "warning",
      });
    });

    groups.forEach((g: any) => {
      activities.push({
        id: `grp-${g._id}`,
        title: `${locale === "ar" ? "جروب جديد" : "New group"}: ${g.name}`,
        description: `${g.courseSnapshot?.title || g.code} • ${g.status}`,
        timestamp: fmtTimeAgo(g.createdAt, locale),
        rawTime: new Date(g.createdAt).getTime(),
        icon: "ion:people-circle-outline",
        tone: "info",
      });
    });

    users.forEach((u: any) => {
      activities.push({
        id: `usr-${u._id}`,
        title: locale === "ar" ? "تسجيل طالب جديد" : "New Student Registration",
        description: `${u.name} ${locale === "ar" ? "انضم للمنصة" : "joined the platform"}`,
        timestamp: fmtTimeAgo(u.createdAt, locale),
        rawTime: new Date(u.createdAt).getTime(),
        icon: "ion:person-add",
        tone: "success",
      });
    });

    if (zeroBalanceStudents > 0) {
      activities.push({
        id: "zero-balance",
        title: `${zeroBalanceStudents} ${locale === "ar" ? "طالب برصيد صفر" : "students with zero balance"}`,
        description: locale === "ar"
          ? "الرصيد استنفد — يُنصح بمتابعة التجديد"
          : "Credit exhausted — follow up for renewal",
        timestamp: locale === "ar" ? "الآن" : "now",
        rawTime: Date.now(),
        icon: "ion:alert-circle-outline",
        tone: "warning",
      });
    }

    activities.sort((a, b) => b.rawTime - a.rawTime);

    // ─── ENROLLMENTS ───────────────────────────────────────
    const recentStudents = await Student.find({
      isDeleted: false,
      ...(dateMatchField ? { "enrollmentInfo.enrollmentDate": dateMatchField } : {}),
    })
      .sort({ "enrollmentInfo.enrollmentDate": -1, createdAt: -1 })
      .limit(9)
      .populate({
        path: "academicInfo.groupIds",
        select: "name courseSnapshot",
      })
      .select(
        "personalInfo.fullName personalInfo.email enrollmentInfo.enrollmentDate creditSystem.status creditSystem.currentPackage academicInfo.groupIds"
      )
      .lean();

    const enrollments = recentStudents.map((s: any, i: number) => {
      const pkg = s.creditSystem?.currentPackage;
      const creditStatus = s.creditSystem?.status;
      const progress =
        pkg && pkg.totalHours > 0
          ? Math.max(0, Math.min(100, Math.round(((pkg.totalHours - pkg.remainingHours) / pkg.totalHours) * 100)))
          : 0;

      let status: "active" | "pending" | "trial" = "pending";
      if (creditStatus === "active" || pkg?.status === "active") status = "active";
      else if (!s.academicInfo?.groupIds?.length) status = "trial";

      const firstGroup = s.academicInfo?.groupIds?.[0];

      return {
        id: s._id?.toString() || `enroll-${i}-${Date.now()}`,
        name: s.personalInfo?.fullName || (locale === "ar" ? "غير معروف" : "Unknown"),
        email: s.personalInfo?.email || "—",
        course:
          firstGroup?.courseSnapshot?.title ||
          firstGroup?.name ||
          (locale === "ar" ? "غير محدد" : "Not assigned"),
        progress,
        enrolledOn: new Date(s.enrollmentInfo?.enrollmentDate || Date.now()).toLocaleDateString(
          locale === "ar" ? "ar-EG" : "en-US"
        ),
        status,
      };
    });

    // ─── RESPONSE ──────────────────────────────────────────
    return NextResponse.json({
      success: true,
      hasData: true,
      timestamp: new Date().toISOString(),
      data: {
        stats: {
          totalStudents,
          activeSubscriptions,
          monthlyRevenue,
          totalCollectedRevenue,
          courseCompletion,
          totalProjects,
          featuredProjects,
          totalBlogs,
          totalGroups,
          activeGroups,
          totalInstructors,
          pendingInvoices,
          overdueInvoices,
          escrowAmount,
          revenueTrendPct,
          zeroBalanceStudents,
          allStudentsTotal: allStudentsCount,
        },
        performance,
        activities: activities.slice(0, 8).map(({ rawTime, ...r }) => r),
        enrollments: enrollments.slice(0, 6),
        content: {
          stats: [
            {
              label: locale === "ar" ? "المقالات المنشورة" : "Published Posts",
              value: totalBlogs.toString(),
              change: `${draftPosts} ${locale === "ar" ? "مسودة" : "drafts"}`,
              isPositive: true,
              icon: "ion:document-text",
            },
            {
              label: locale === "ar" ? "المشاريع النشطة" : "Active Projects",
              value: totalProjects.toString(),
              change: `${featuredProjects} ${locale === "ar" ? "مميز" : "featured"}`,
              isPositive: featuredProjects > 0,
              icon: "ion:rocket",
            },
          ],
          actions: [
            {
              label: locale === "ar" ? "كتابة مقال جديد" : "Write New Blog Post",
              description: locale === "ar" ? "إدارة المقالات" : "Manage blog posts",
              href: "/admin/blogs",
            },
            {
              label: locale === "ar" ? "عرض مشاريع الطلاب" : "View Student Projects",
              description: locale === "ar" ? "معرض المشاريع" : "Projects showcase",
              href: "/admin/projects",
            },
            {
              label: locale === "ar" ? "إدارة صفحة عن الأكاديمية" : "Manage About Page",
              description: locale === "ar" ? "تحرير المحتوى والقصص" : "Edit story & stats",
              href: "/admin/about",
            },
          ],
        },
        flows: { studentLifecycle, billingFunnel, creditHealth },
        revenueTrend,
      },
    });
  } catch (error: any) {
    console.error("❌ Dashboard API error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch dashboard" },
      { status: 500 }
    );
  }
}
