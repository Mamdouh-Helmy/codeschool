// app/api/admin/makeup-session/route.js
// ═══════════════════════════════════════════════════════════════════════════
// ✅ ADMIN — إنشاء حصة تعويضية (Make-up Session) — Group-First + Multi/All Students
// ═══════════════════════════════════════════════════════════════════════════
//
// GET                               → جيب الجروبات النشطة/المكتملة لاختيار الجروب أولاً (?search=)
// GET ?mode=students&search=xxx     → جيب الطلاب المؤهلين (للتوافق)
// GET ?studentId=xxx                → جيب جروبات الطالب (للتوافق)
// GET ?groupId=xxx                  → جيب سيشنز الجروب + طلاب الجروب مع بيانات الرصيد والحضور
// GET ?action=available-links       → جيب اللينكات المتاحة للجدول الجديد
// POST                              → أنشئ جروب تعويضي لطالب واحد أو عدة طلاب أو كل طلاب الجروب

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Group from "../../../models/Group";
import Student from "../../../models/Student";
import Session from "../../../models/Session";
import Course from "../../../models/Course"; // ensure Course model registered for populate
import MeetingLink from "../../../models/MeetingLink";
import { requireAdmin } from "@/utils/authMiddleware";
import { findScheduleConflict } from "@/utils/checkMeetingLinks";
import { onMakeupGroupActivated } from "../../../services/makeupAutomation";

void Course;

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ─── Helper: تنسيق بيانات الطالب للفرونت ─────────────────────────────────────
function formatStudentRecord(s) {
  const studentType = s.studentType || "kids";
  const pkg = s.creditSystem?.currentPackage || null;
  const remainingHours = pkg?.remainingHours || 0;

  return {
    _id: s._id,
    name: s.personalInfo?.fullName || "",
    enrollmentNumber: s.enrollmentNumber || "",
    phone: s.personalInfo?.phone || "",
    whatsappNumber: s.personalInfo?.whatsappNumber || "",
    gender: s.personalInfo?.gender || "male",
    nickname: s.personalInfo?.nickname || null,
    studentType,
    isAdult: studentType === "adults",
    remainingHours,
    hasPackage: !!pkg,
    eligible: !!pkg && remainingHours > 0,
    packageName: pkg?.packageName || "",
    packageType: pkg?.packageType || "",
  };
}

// ─── Helper: تنسيق بيانات الجروب للفرونت ─────────────────────────────────────
function formatGroupRecord(g) {
  const studentIds = (g.students || []).map((st) => (st?.studentId || st)?.toString()).filter(Boolean);
  return {
    _id: g._id,
    name: g.name,
    code: g.code,
    status: g.status,
    groupType: g.groupType || "kids",
    deliveryMode: g.deliveryMode || "online",
    location: g.location || "",
    locationDetails: g.locationDetails || null,
    schedule: g.schedule,
    totalSessionsCount: g.totalSessionsCount || 0,
    studentsCount: studentIds.length,
    course: g.courseId
      ? {
          _id: g.courseId._id || g.courseId,
          title: g.courseId.title || g.courseSnapshot?.title || "",
          level: g.courseId.level || g.courseSnapshot?.level || "",
        }
      : g.courseSnapshot?.title
        ? { title: g.courseSnapshot.title, level: g.courseSnapshot.level || "" }
        : null,
    instructors: (g.instructors || []).map((i) => ({
      _id: i.userId?._id || i.userId,
      name: i.userId?.name || "",
      email: i.userId?.email || "",
      gender: i.userId?.gender || "",
    })),
  };
}

// ─── Helper: التحقق من تعارض المدرس ──────────────────────────────────────────
async function checkInstructorConflicts(instructorIds, schedule, excludeGroupId = null) {
  if (!instructorIds?.length || !schedule) return [];

  const scheduleDays = schedule.daysOfWeek || [];
  const timeFrom = schedule.timeFrom;
  const timeTo = schedule.timeTo;
  const conflicts = [];

  for (const instructorId of instructorIds) {
    const userId = instructorId?.userId || instructorId;
    const query = {
      "instructors.userId": userId,
      isDeleted: false,
      status: { $in: ["draft", "active"] },
    };
    if (excludeGroupId) query._id = { $ne: excludeGroupId };

    const conflictingGroups = await Group.find(query)
      .populate("instructors.userId", "name")
      .lean();

    for (const existingGroup of conflictingGroups) {
      const es = existingGroup.schedule;
      if (!es) continue;

      const dayOverlap = scheduleDays.some((day) => es.daysOfWeek?.includes(day));
      if (!dayOverlap) continue;

      const newFrom = timeFrom.replace(":", "");
      const newTo = timeTo.replace(":", "");
      const existFrom = es.timeFrom?.replace(":", "") || "0000";
      const existTo = es.timeTo?.replace(":", "") || "2359";
      const hasTimeConflict = !(newTo <= existFrom || newFrom >= existTo);
      if (!hasTimeConflict) continue;

      const instructorEntry = existingGroup.instructors?.find(
        (i) => (i.userId?._id || i.userId)?.toString() === userId.toString(),
      );
      const instructorName = instructorEntry?.userId?.name || "المدرب";
      const overlapDays = scheduleDays.filter((day) => es.daysOfWeek?.includes(day));

      conflicts.push({
        instructorId: userId,
        instructorName,
        conflictGroupName: existingGroup.name,
        conflictGroupCode: existingGroup.code,
        conflictDays: overlapDays,
        conflictTime: `${es.timeFrom} - ${es.timeTo}`,
      });
    }
  }

  return conflicts;
}

// ─── Helper: توحيد وتصفية معرفات الطلاب ─────────────────────────────────────
function normalizeStudentIdsInput(studentIds, studentId) {
  const rawList =
    Array.isArray(studentIds) && studentIds.length > 0
      ? studentIds
      : studentId
        ? [studentId]
        : [];

  const unique = [];
  const seen = new Set();
  for (const id of rawList) {
    const str = id ? String(id).trim() : "";
    if (str && !seen.has(str)) {
      seen.add(str);
      unique.push(str);
    }
  }
  return unique;
}

// ═══════════════════════════════════════════════════════════════════════════
// GET — جلب بيانات للـ Form (Group-First + backward compatible)
// ═══════════════════════════════════════════════════════════════════════════
export async function GET(req) {
  try {
    const authCheck = await requireAdmin(req);
    if (!authCheck.authorized) return authCheck.response;

    await connectDB();

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");
    const groupId = searchParams.get("groupId");
    const searchQuery = searchParams.get("search");
    const action = searchParams.get("action");
    const mode = searchParams.get("mode");

    // ─── 0. available-links ────────────────────────────────────────────────
    if (action === "available-links") {
      const daysParam = searchParams.get("days");
      const timeFrom = searchParams.get("timeFrom");
      const timeTo = searchParams.get("timeTo");

      if (!daysParam || !timeFrom || !timeTo) {
        return NextResponse.json(
          { success: false, error: "Missing required params: days, timeFrom, timeTo" },
          { status: 400 },
        );
      }

      const daysOfWeek = daysParam.split(",").map((d) => d.trim()).filter(Boolean);
      const newSchedule = { daysOfWeek, timeFrom, timeTo };

      const allLinks = await MeetingLink.find({
        isDeleted: false,
        status: { $in: ["available", "reserved", "in_use"] },
      })
        .sort({ "stats.totalUses": 1 })
        .lean();

      const availableLinks = [];
      const reservedLinks = [];

      for (const link of allLinks) {
        const conflict = findScheduleConflict(link, newSchedule, null);
        if (conflict) {
          reservedLinks.push({
            _id: link._id,
            id: link._id,
            name: link.name,
            platform: link.platform,
            link: link.link,
            reservedDays: conflict.conflictingDays || [],
            reservedTime: conflict.conflictingTime || "",
            conflictingGroupId: conflict.conflictingGroupId,
          });
        } else {
          availableLinks.push({
            _id: link._id,
            id: link._id,
            name: link.name,
            platform: link.platform,
            link: link.link,
          });
        }
      }

      return NextResponse.json({
        success: true,
        data: {
          totalLinks: allLinks.length,
          availableLinksCount: availableLinks.length,
          reservedLinksCount: reservedLinks.length,
          hasNoLinks: allLinks.length === 0,
          hasAvailableLinks: availableLinks.length > 0,
          availableLinks,
          reservedLinks,
        },
      });
    }

    // ─── 1. mode=students (للتوافق إذا طُلب قائمة الطلاب مباشرة) ─────────────
    if (mode === "students" && !studentId && !groupId) {
      const q = (searchQuery || "").trim();
      const filter = {
        isDeleted: false,
        "creditSystem.currentPackage.remainingHours": { $gt: 0 },
      };

      if (q.length >= 2) {
        const safeQ = escapeRegex(q);
        filter.$or = [
          { "personalInfo.fullName": { $regex: safeQ, $options: "i" } },
          { enrollmentNumber: { $regex: safeQ, $options: "i" } },
          { "personalInfo.phone": { $regex: safeQ, $options: "i" } },
          { "personalInfo.whatsappNumber": { $regex: safeQ, $options: "i" } },
        ];
      }

      const students = await Student.find(filter)
        .select(
          "_id enrollmentNumber personalInfo.fullName personalInfo.phone " +
            "personalInfo.whatsappNumber personalInfo.gender personalInfo.nickname " +
            "createdAt studentType creditSystem.currentPackage",
        )
        .sort(q.length >= 2 ? { "personalInfo.fullName": 1 } : { createdAt: -1 })
        .limit(q.length >= 2 ? 30 : 50)
        .lean();

      return NextResponse.json({
        success: true,
        data: students.map(formatStudentRecord),
      });
    }

    // ─── 2. Group-First Default: قائمة الجروبات النشطة والمكتملة ──────────
    if (!studentId && !groupId) {
      const q = (searchQuery || "").trim();
      const filter = {
        isDeleted: false,
        isMakeupGroup: { $ne: true },
        status: { $in: ["active", "completed"] },
      };

      if (q.length >= 1) {
        const safeQ = escapeRegex(q);
        filter.$or = [
          { name: { $regex: safeQ, $options: "i" } },
          { code: { $regex: safeQ, $options: "i" } },
          { "courseSnapshot.title": { $regex: safeQ, $options: "i" } },
        ];
      }

      const groups = await Group.find(filter)
        .populate({ path: "courseId", select: "title level" })
        .populate({ path: "instructors.userId", select: "name email gender profile" })
        .select(
          "_id name code groupType courseId courseSnapshot instructors students deliveryMode location locationDetails schedule totalSessionsCount status",
        )
        .sort({ status: 1, createdAt: -1 })
        .limit(80)
        .lean();

      return NextResponse.json({
        success: true,
        data: groups.map(formatGroupRecord),
      });
    }

    // ─── 3. ?studentId=xxx (للتوافق) ────────────────────────────────────────
    if (studentId) {
      if (!mongoose.Types.ObjectId.isValid(studentId)) {
        return NextResponse.json(
          { success: false, error: "Invalid studentId" },
          { status: 400 },
        );
      }

      const groups = await Group.find({
        students: studentId,
        isDeleted: false,
        status: { $in: ["active", "completed"] },
      })
        .populate({ path: "courseId", select: "title level curriculum" })
        .populate({ path: "instructors.userId", select: "name email gender profile" })
        .select(
          "_id name code groupType courseId courseSnapshot instructors students deliveryMode location locationDetails schedule totalSessionsCount status",
        )
        .lean();

      return NextResponse.json({
        success: true,
        data: groups.map(formatGroupRecord),
      });
    }

    // ─── 4. ?groupId=xxx → السيشنز + طلاب الجروب مع الرصيد وحالة الحضور ───
    if (groupId) {
      if (!mongoose.Types.ObjectId.isValid(groupId)) {
        return NextResponse.json(
          { success: false, error: "Invalid groupId" },
          { status: 400 },
        );
      }

      const group = await Group.findById(groupId).select("_id name code students").lean();
      if (!group) {
        return NextResponse.json(
          { success: false, error: "Group not found" },
          { status: 404 },
        );
      }

      const rawStudentIds = (group.students || [])
        .map((s) => s?.studentId || s)
        .filter((id) => mongoose.Types.ObjectId.isValid(id));

      const [sessions, students] = await Promise.all([
        Session.find({ groupId, isDeleted: false })
          .select(
            "_id title moduleIndex sessionNumber lessonIndexes scheduledDate startTime endTime status attendanceTaken attendance",
          )
          .sort({ moduleIndex: 1, sessionNumber: 1 })
          .lean(),
        Student.find({
          isDeleted: false,
          $or: [
            ...(rawStudentIds.length ? [{ _id: { $in: rawStudentIds } }] : []),
            { "academicInfo.groupIds": new mongoose.Types.ObjectId(groupId) },
          ],
        })
          .select(
            "_id enrollmentNumber personalInfo.fullName personalInfo.phone " +
              "personalInfo.whatsappNumber personalInfo.gender personalInfo.nickname " +
              "studentType creditSystem.currentPackage",
          )
          .sort({ "personalInfo.fullName": 1 })
          .lean(),
      ]);

      const groupStudentIdSet = new Set(students.map((st) => st._id.toString()));

      const sessionsWithStatus = sessions.map((s) => {
        const studentAttendance = (s.attendance || []).filter((a) =>
          groupStudentIdSet.has(a.studentId?.toString()),
        );

        return {
          _id: s._id,
          title: s.title,
          moduleIndex: s.moduleIndex,
          sessionNumber: s.sessionNumber,
          lessonIndexes: s.lessonIndexes,
          scheduledDate: s.scheduledDate,
          startTime: s.startTime,
          endTime: s.endTime,
          status: s.status,
          attendanceTaken: s.attendanceTaken,
          studentAttendanceStatuses: studentAttendance.map((a) => ({
            studentId: a.studentId,
            status: a.status,
          })),
        };
      });

      const formattedStudents = students.map(formatStudentRecord);

      return NextResponse.json({
        success: true,
        data: sessionsWithStatus,
        students: formattedStudents,
        meta: {
          studentsTotal: formattedStudents.length,
          eligibleCount: formattedStudents.filter((s) => s.eligible).length,
        },
      });
    }

    return NextResponse.json(
      { success: false, error: "Provide search, studentId, groupId, or action" },
      { status: 400 },
    );
  } catch (error) {
    console.error("❌ [Make-up GET]:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// POST — إنشاء وتفعيل جروب تعويضي (طالب / عدة طلاب / كل طلاب الجروب)
// ═══════════════════════════════════════════════════════════════════════════
export async function POST(req) {
  try {
    const authCheck = await requireAdmin(req);
    if (!authCheck.authorized) return authCheck.response;

    const adminUser = authCheck.user;
    await connectDB();

    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ success: false, error: "Invalid JSON" }, { status: 400 });
    }

    const {
      studentId,
      studentIds,
      groupId,
      sessionId,
      instructorId,
      scheduledDate,
      startTime,
      endTime,
      newGroupName,
      deliveryMode,
      location,
      locationDetails,
      maxStudents,
      selectedLinkIds = [],
    } = body;

    const uniqueStudentIds = normalizeStudentIdsInput(studentIds, studentId);

    // ─── Validation ───────────────────────────────────────────────────────
    if (uniqueStudentIds.length === 0 || !groupId || !sessionId || !instructorId) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Missing required fields: studentIds (at least 1 student), groupId, sessionId, instructorId",
        },
        { status: 400 },
      );
    }

    if (uniqueStudentIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      return NextResponse.json(
        { success: false, error: "One or more invalid student IDs" },
        { status: 400 },
      );
    }

    if (!scheduledDate || !startTime || !endTime) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: scheduledDate, startTime, endTime" },
        { status: 400 },
      );
    }

    if (!newGroupName || !newGroupName.trim()) {
      return NextResponse.json(
        { success: false, error: "Group name is required" },
        { status: 400 },
      );
    }

    if (!["online", "offline"].includes(deliveryMode)) {
      return NextResponse.json(
        { success: false, error: "deliveryMode must be 'online' or 'offline'" },
        { status: 400 },
      );
    }

    // ─── 1. تحقق من الجروب الأصلي والطلاب والسيشن بالتوازي ────────────────
    const [originalGroup, students, originalSession] = await Promise.all([
      Group.findById(groupId)
        .populate({ path: "courseId", select: "title level curriculum" })
        .lean(),
      Student.find({ _id: { $in: uniqueStudentIds }, isDeleted: false }).lean(),
      Session.findOne({ _id: sessionId, groupId, isDeleted: false }).lean(),
    ]);

    if (!originalGroup) {
      return NextResponse.json(
        { success: false, error: "Original group not found" },
        { status: 404 },
      );
    }

    if (!originalSession) {
      return NextResponse.json(
        { success: false, error: "Original session not found in this group" },
        { status: 404 },
      );
    }

    const studentsById = new Map(students.map((s) => [s._id.toString(), s]));
    const missingIds = uniqueStudentIds.filter((id) => !studentsById.has(id));
    if (missingIds.length > 0) {
      return NextResponse.json(
        { success: false, error: `Students not found: ${missingIds.join(", ")}` },
        { status: 404 },
      );
    }

    // تحقق إن كل الطلاب ينتمون للجروب الأصلي (في Group.students أو academicInfo.groupIds)
    const originalGroupStudentSet = new Set(
      (originalGroup.students || []).map((s) => (s.studentId || s).toString()),
    );
    const notInGroup = students.filter(
      (s) =>
        !originalGroupStudentSet.has(s._id.toString()) &&
        !(s.academicInfo?.groupIds || []).some((gid) => gid.toString() === groupId.toString()),
    );
    if (notInGroup.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `الطلاب دول مش مسجلين في الجروب ده: ${notInGroup.map((s) => s.personalInfo?.fullName || s._id).join("، ")}`,
        },
        { status: 400 },
      );
    }

    // ─── 2. فحص الرصيد لكل طالب مختار ──────────────────────────────────────
    const ineligibleStudents = students.filter((s) => {
      const pkg = s.creditSystem?.currentPackage;
      return !pkg || (pkg.remainingHours || 0) <= 0;
    });

    if (ineligibleStudents.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `مينفعش إضافة طلاب رصيدهم صفر أو بدون باقة: ${ineligibleStudents
            .map((s) => s.personalInfo?.fullName || s._id)
            .join("، ")}`,
          reason: "ineligible_students",
          ineligibleStudentIds: ineligibleStudents.map((s) => s._id.toString()),
        },
        { status: 400 },
      );
    }

    const allAdults = students.every((s) => s.studentType === "adults");
    const resolvedGroupType = allAdults ? "adults" : "kids";

    // ─── 3. تحقق من المدرس في الجروب الأصلي ───────────────────────────────
    const instructorEntry = (originalGroup.instructors || []).find(
      (i) => (i.userId?._id || i.userId)?.toString() === instructorId.toString(),
    );
    if (!instructorEntry) {
      return NextResponse.json(
        { success: false, error: "Instructor is not assigned to this group" },
        { status: 400 },
      );
    }

    // ─── 4. تحقق من تفرد اسم الجروب الجديد ────────────────────────────────
    const trimmedName = newGroupName.trim();
    const duplicateName = await Group.findOne({
      name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: "i" },
      isDeleted: false,
    }).lean();

    if (duplicateName) {
      return NextResponse.json(
        {
          success: false,
          error: `يوجد مجموعة بنفس الاسم "${trimmedName}" بالفعل. اختر اسم مختلف.`,
        },
        { status: 409 },
      );
    }

    // ─── 5. منع تكرار حصة تعويضية لنفس الطالب لنفس السيشن ─────────────────
    const existingMakeups = await Group.find({
      isMakeupGroup: true,
      "makeupInfo.originalSessionId": sessionId,
      isDeleted: false,
    })
      .select("name students makeupInfo")
      .lean();

    for (const existing of existingMakeups) {
      const existingIds = new Set([
        ...(existing.students || []).map((id) => id.toString()),
        ...(existing.makeupInfo?.studentIds || []).map((id) => id.toString()),
        ...(existing.makeupInfo?.studentId ? [existing.makeupInfo.studentId.toString()] : []),
      ]);
      const overlapping = students.filter((s) => existingIds.has(s._id.toString()));
      if (overlapping.length > 0) {
        return NextResponse.json(
          {
            success: false,
            error: `يوجد حصة تعويضية بالفعل لهذه السيشن (${existing.name}) للطلاب: ${overlapping
              .map((s) => s.personalInfo?.fullName || s._id)
              .join("، ")}`,
            existingGroupId: existing._id,
          },
          { status: 409 },
        );
      }
    }

    // ─── 6. تحقق من المكان لو Offline ──────────────────────────────────────
    if (deliveryMode === "offline") {
      const hasLocationInfo =
        location?.trim() ||
        locationDetails?.placeName?.trim() ||
        (locationDetails?.lat && locationDetails?.lng);

      if (!hasLocationInfo) {
        return NextResponse.json(
          { success: false, error: "لازم تحدد مكان الجروب على الماب في حالة الأوفلاين" },
          { status: 400 },
        );
      }
    }

    // ─── 7. بناء الـ Schedule والتحقق من تعارض المدرس ──────────────────────
    const scheduledDateObj = new Date(scheduledDate);
    const dayName = scheduledDateObj.toLocaleDateString("en-US", { weekday: "long" });

    const newSchedule = {
      startDate: scheduledDateObj,
      daysOfWeek: [dayName],
      timeFrom: startTime,
      timeTo: endTime,
      timezone: "Africa/Cairo",
    };

    const conflicts = await checkInstructorConflicts([instructorId], newSchedule);
    if (conflicts.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "تعارض في مواعيد المدرب",
          conflictType: "instructor_schedule",
          conflicts,
          conflictMessage: conflicts
            .map(
              (c) =>
                `المدرب "${c.instructorName}" مشغول بالفعل في مجموعة "${c.conflictGroupName}" في نفس الموعد (${c.conflictDays.join("، ")} - ${c.conflictTime})`,
            )
            .join("\n"),
        },
        { status: 409 },
      );
    }

    // ─── 8. تحقق من اللينكات للـ Online ────────────────────────────────────
    let validatedLinkIds = [];
    if (deliveryMode === "online") {
      if (!Array.isArray(selectedLinkIds) || selectedLinkIds.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: "لازم تختار لينك واحد على الأقل للجروب الأونلاين، أو غيّر النوع لأوفلاين",
          },
          { status: 400 },
        );
      }

      const validLinkIds = selectedLinkIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
      if (validLinkIds.length === 0) {
        return NextResponse.json({ success: false, error: "Invalid link IDs" }, { status: 400 });
      }

      const linksToCheck = await MeetingLink.find({
        _id: { $in: validLinkIds },
        isDeleted: false,
      }).lean();

      if (linksToCheck.length === 0) {
        return NextResponse.json(
          { success: false, error: "اللينكات المختارة مش موجودة" },
          { status: 404 },
        );
      }

      const conflictingLinks = [];
      const freeLinks = [];

      for (const link of linksToCheck) {
        const conflict = findScheduleConflict(link, newSchedule, null);
        if (conflict) {
          conflictingLinks.push({
            linkId: link._id,
            linkName: link.name,
            conflictingGroupId: conflict.conflictingGroupId,
            conflictingDays: conflict.conflictingDays || [],
            conflictingTime: conflict.conflictingTime || "",
          });
        } else {
          freeLinks.push(link);
        }
      }

      if (freeLinks.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: "كل اللينكات المختارة متعارضة مع جروبات تانية",
            linkConflicts: conflictingLinks,
          },
          { status: 409 },
        );
      }

      const order = validLinkIds.map(String);
      validatedLinkIds = freeLinks
        .sort((a, b) => order.indexOf(a._id.toString()) - order.indexOf(b._id.toString()))
        .map((l) => l._id.toString());
    }

    // ─── 9. بناء courseSnapshot وإنشاء الجروب ─────────────────────────────
    const course = originalGroup.courseId;
    const courseSnapshot = {
      title: course?.title || originalGroup.courseSnapshot?.title || "",
      level: course?.level || originalGroup.courseSnapshot?.level || "",
      curriculumModulesCount: course?.curriculum?.length || originalGroup.courseSnapshot?.curriculumModulesCount || 0,
      totalLessons:
        course?.curriculum?.reduce((sum, m) => sum + (m.lessons?.length || 0), 0) ||
        originalGroup.courseSnapshot?.totalLessons ||
        0,
      totalSessions: 1,
      curriculum:
        course?.curriculum?.map((m) => ({
          title: m.title,
          order: m.order,
          lessons:
            m.lessons?.map((l) => ({
              title: l.title,
              order: l.order,
              sessionsCount: l.sessionsCount || 2,
            })) || [],
        })) ||
        originalGroup.courseSnapshot?.curriculum ||
        [],
    };

    const groupCode = `MAKEUP-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    const normalizedLocationDetails =
      deliveryMode === "offline"
        ? {
            lat: locationDetails?.lat ?? null,
            lng: locationDetails?.lng ?? null,
            placeName: locationDetails?.placeName || "",
            country: locationDetails?.country || "",
            address: locationDetails?.address || "",
            extraDetails: locationDetails?.extraDetails || "",
          }
        : { lat: null, lng: null, placeName: "", country: "", address: "", extraDetails: "" };

    const resolvedMaxStudents = Math.max(
      uniqueStudentIds.length,
      parseInt(maxStudents, 10) || uniqueStudentIds.length,
    );

    const newGroupData = {
      name: trimmedName,
      code: groupCode,
      courseId: course?._id || originalGroup.courseId,
      courseSnapshot,
      groupType: resolvedGroupType,
      instructors: [{ userId: instructorId, countTime: 0 }],
      students: uniqueStudentIds,
      maxStudents: resolvedMaxStudents,
      currentStudentsCount: uniqueStudentIds.length,
      schedule: newSchedule,
      deliveryMode,
      location: deliveryMode === "offline" ? (location || "").trim() : "",
      locationDetails: normalizedLocationDetails,
      pricing: {
        price: 0,
        paymentType: "full",
        installmentPlan: { numberOfInstallments: 0, amountPerInstallment: 0 },
      },
      automation: {
        whatsappEnabled: true,
        welcomeMessage: true,
        reminderEnabled: true,
        reminderBeforeHours: 24,
        notifyGuardianOnAbsence: true,
        notifyOnSessionUpdate: true,
        completionMessage: false,
      },
      moduleSelection: {
        mode: "specific",
        selectedModules: [originalSession.moduleIndex],
      },
      status: "draft",
      sessionsGenerated: false,
      totalSessionsCount: 1,
      isMakeupGroup: true,
      makeupInfo: {
        studentId: uniqueStudentIds[0],
        studentIds: uniqueStudentIds,
        originalSessionId: sessionId,
        originalGroupId: groupId,
        originalSessionTitle: originalSession.title || "",
        originalSessionDate: originalSession.scheduledDate || null,
        createdBy: adminUser.id,
        createdAt: new Date(),
      },
      metadata: {
        selectedLinkIds: validatedLinkIds,
      },
      createdBy: adminUser.id,
      updatedAt: new Date(),
      tags: [],
    };

    const newGroup = await Group.create(newGroupData);

    // ─── 10. ربط الجروب بكل الطلاب المختارين وتفعيله ──────────────────────
    await Student.updateMany(
      { _id: { $in: uniqueStudentIds } },
      { $addToSet: { "academicInfo.groupIds": newGroup._id } },
    );

    await Group.findByIdAndUpdate(newGroup._id, {
      $set: {
        status: "active",
        "metadata.activatedAt": new Date(),
        "metadata.lastModifiedBy": adminUser.id,
        "metadata.updatedAt": new Date(),
      },
    });

    let activation;
    try {
      activation = await onMakeupGroupActivated(
        newGroup._id,
        adminUser.id,
        deliveryMode === "online" ? validatedLinkIds : [],
      );
    } catch (activationError) {
      console.error("❌ [Make-up] Activation failed — rolling back:", activationError);

      await Session.deleteMany({ groupId: newGroup._id });
      await Group.findByIdAndUpdate(newGroup._id, {
        $set: { isDeleted: true, status: "draft" },
      });
      await Student.updateMany(
        { _id: { $in: uniqueStudentIds } },
        { $pull: { "academicInfo.groupIds": newGroup._id } },
      );

      return NextResponse.json(
        { success: false, error: `فشل توليد الحصة التعويضية: ${activationError.message}` },
        { status: 500 },
      );
    }

    const populatedGroup = await Group.findById(newGroup._id)
      .populate("courseId", "title level")
      .populate("instructors.userId", "name email")
      .populate("createdBy", "name email")
      .lean();

    const notifications = activation.makeupNotifications || {
      success: false,
      reason: "not_triggered",
      results: {},
      perStudent: [],
      summary: { totalStudents: uniqueStudentIds.length },
    };

    console.log(
      `✅ [Make-up] Group created & activated: ${newGroup.code} for ${students.length} student(s) (${deliveryMode}, ${resolvedGroupType})`,
    );

    const formattedSelectedStudents = students.map(formatStudentRecord);

    return NextResponse.json(
      {
        success: true,
        message: "تم إنشاء الحصة التعويضية وتفعيلها بنجاح",
        isAdult: allAdults,
        isGroupMakeup: students.length > 1,
        notifications: {
          success: notifications.success,
          reason: notifications.reason || null,
          isAdult: allAdults,
          results: notifications.results || {},
          perStudent: notifications.perStudent || [],
          summary: notifications.summary || null,
        },
        data: {
          isAdult: allAdults,
          group: {
            _id: populatedGroup._id,
            name: populatedGroup.name,
            code: populatedGroup.code,
            status: populatedGroup.status,
            isMakeupGroup: true,
            groupType: populatedGroup.groupType || resolvedGroupType,
            deliveryMode: populatedGroup.deliveryMode,
            studentsCount: students.length,
            course: populatedGroup.courseId,
            instructors: (populatedGroup.instructors || []).map((i) => ({
              _id: i.userId?._id || i.userId,
              name: i.userId?.name || "",
              email: i.userId?.email || "",
            })),
            schedule: populatedGroup.schedule,
            selectedLinkIds: populatedGroup.metadata?.selectedLinkIds || [],
            sessionsGenerated: activation.sessionsGenerated,
          },
          student: formattedSelectedStudents[0],
          students: formattedSelectedStudents,
          originalSession: {
            _id: originalSession._id,
            title: originalSession.title,
            moduleIndex: originalSession.moduleIndex,
            sessionNumber: originalSession.sessionNumber,
            scheduledDate: originalSession.scheduledDate,
          },
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("❌ [Make-up POST]:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to create make-up group",
        details: process.env.NODE_ENV === "development" ? error.stack : undefined,
      },
      { status: 500 },
    );
  }
}
