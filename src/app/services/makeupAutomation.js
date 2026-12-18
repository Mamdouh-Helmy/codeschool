// /src/app/services/makeupAutomation.js
import Group from "../models/Group";
import Student from "../models/Student";
import Session from "../models/Session";
import User from "../models/User";
import MessageTemplate from "../models/MessageTemplate";
import WhatsAppTemplateInstructor from "../models/WhatsAppTemplateInstructor";
import { wapilotService } from "./wapilot-service";
import {
  activateGroupSessionsCore,
  prepareStudentVariables,
  prepareInstructorVariables,
  replaceVariables,
} from "./groupAutomation";
import { resolveDeliveryMode } from "./deliveryMode";

// ═══════════════════════════════════════════════════════════════════════════
// 🎁 MAKE-UP SESSION — Automation
// ═══════════════════════════════════════════════════════════════════════════
//
// ⚙️ الفكرة:
//   - الملف ده مسؤول عن الحصة التعويضية فقط.
//   - بيعتمد على activateGroupSessionsCore لتوليد السيشن وحجز اللينك.
//   - المتغيرات اللي بتتبعت للقوالب بتتبني في buildMakeupVariables() — مكان واحد
//     واضح، عشان تقدر تعدّل/تضيف براحتك من غير ما تلمس منطق الإرسال.
//   - القوالب بتتقرا من الداتا بيس فقط (مفيش fallback في الكود).
//
// ✅ NEW (Kids/Adults):
//   - لو الطالب studentType === "adults" → مش بنبعت رسالة لولي الأمر خالص،
//     ومتغيرات ولي الأمر بتتطلع فاضية "" في القاموس.
// ═══════════════════════════════════════════════════════════════════════════

const MAKEUP_TEMPLATE_TYPES = {
  student:    { online: "makeup_session_student",     offline: "makeup_session_student_offline" },
  guardian:   { online: "makeup_session_guardian",    offline: "makeup_session_guardian_offline" },
  instructor: { online: "makeup_session_instructor",  offline: "makeup_session_instructor_offline" },
};

const EMPTY_LOCATION = { placeName: "", address: "", mapsLink: "" };

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatLongDate(date, lang) {
  if (!date) return "";
  return new Date(date).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
}

function formatTimeRange(session) {
  return session ? `${session.startTime} - ${session.endTime}` : "";
}

function getMakeupLocation(group) {
  const loc = group.locationDetails || {};
  return {
    placeName: loc.placeName || group.location || "",
    address: loc.address || loc.extraDetails || "",
    mapsLink: buildMapsLink(group),
  };
}

function buildMapsLink(group) {
  const loc = group?.locationDetails || {};
  if (loc.lat != null && loc.lng != null) {
    return `https://www.google.com/maps?q=${loc.lat},${loc.lng}`;
  }
  if (loc.address) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.address)}`;
  }
  if (loc.placeName || group?.location) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.placeName || group.location)}`;
  }
  return "";
}

function buildSessionLocationBlock({ isOffline, meetingLink, location, lang }) {
  const ar = lang === "ar";
  if (!isOffline) {
    return meetingLink ? `🔗 ${ar ? "رابط الحصة" : "Meeting Link"}: ${meetingLink}` : "";
  }
  return [
    location.placeName && `📍 ${ar ? "المكان" : "Location"}: ${location.placeName}`,
    location.address   && `📌 ${ar ? "العنوان" : "Address"}: ${location.address}`,
    location.mapsLink  && `🗺️ ${ar ? "اللوكيشن" : "Maps"}: ${location.mapsLink}`,
  ].filter(Boolean).join("\n");
}

async function resolveMakeupSession(groupId, generatedSessions) {
  const saved = await Session.findOne({ groupId, isDeleted: false })
    .sort({ scheduledDate: 1 }).lean();
  return saved || generatedSessions[0] || null;
}

async function findMakeupInstructor(group) {
  const entry = group.instructors?.[0];
  const id = entry?.userId?._id || entry?.userId;
  if (!id) return null;
  return User.findById(id).select("name email gender language profile").lean();
}

// ─── 🎯 بناء المتغيرات (مكان واحد — عدّل هنا بس) ─────────────────────────

async function buildMakeupVariables({
  group,
  newSession,
  originalSession,
  student,
  instructor,
  lang,
  isOffline,
}) {
  const location = isOffline ? getMakeupLocation(group) : EMPTY_LOCATION;

  // ✅ NEW: هل الطالب بالغ؟
  const isAdult = student.studentType === "adults";

  // ── Salutations + الأسماء (من TemplateVariable DB) ─────────────
  const studentPrep = await prepareStudentVariables(
    student,
    group,
    newSession,
    { isOffline, ...location },
  );
  const sv = studentPrep.variables;

  let instructorSalutation = "";
  let instructorFirstName = "";
  if (instructor) {
    const instructorPrep = await prepareInstructorVariables(
      instructor,
      group,
      newSession,
    );
    instructorSalutation = instructorPrep.variables.instructorSalutation || "";
    instructorFirstName = instructorPrep.variables.instructorName || "";
  }

  // ✅ نقرا {studentSalutation} و {guardianSalutation} من TemplateVariable DB
  const TemplateVariable = (await import("../models/TemplateVariable")).default;

  const studentGender = (student.personalInfo?.gender || "male")
    .toLowerCase()
    .trim();
  const guardianRelation = (student.guardianInfo?.relationship || "father")
    .toLowerCase()
    .trim();

  const varsMap = await TemplateVariable.getVarsMap(lang, {
    studentGender,
    guardianType: guardianRelation,
    instructorGender: instructor?.gender || "male",
  });

  const studentSalutationBase = (varsMap["{studentSalutation}"] || "").trim();
  const guardianSalutationBase = (varsMap["{guardianSalutation}"] || "").trim();

  const studentNameForSalutation = sv.studentName || "";
  const guardianNameForSalutation = sv.guardianName || "";

  const studentSalutationFromDB = studentSalutationBase
    ? (studentSalutationBase.includes("{studentName}")
        ? studentSalutationBase.replace(/\{studentName\}/g, studentNameForSalutation)
        : `${studentSalutationBase} ${studentNameForSalutation}`.trim())
    : "";

  // ✅ لو الطالب adults → نبني التحية الفاضية، مش نروح نجيب من DB
  const guardianSalutationFromDB = isAdult
    ? ""
    : guardianSalutationBase
      ? (guardianSalutationBase.includes("{guardianName}")
          ? guardianSalutationBase.replace(/\{guardianName\}/g, guardianNameForSalutation)
          : `${guardianSalutationBase} ${guardianNameForSalutation}`.trim())
      : "";

  // ── القاموس النهائي ────────────────────────────────────────────
  return {
    // Student
    studentSalutation:
      studentSalutationFromDB || sv.studentSalutation || sv.salutation_ar || "",
    studentName: sv.studentName || "",

    // Guardian — ✅ كلها فاضية لو الطالب بالغ
    guardianSalutation: isAdult
      ? ""
      : (guardianSalutationFromDB || sv.guardianSalutation || ""),
    guardianName: isAdult ? "" : (sv.guardianName || ""),
    childTitle:   isAdult ? "" : (sv.childTitle   || ""),

    // Instructor
    instructorSalutation,
    instructorName: instructorFirstName || instructor?.name?.split(" ")[0] || "",

    // Group / Course
    groupName: group.name || "",
    courseName: group.courseSnapshot?.title || group.courseId?.title || "",

    // Original session
    originalDate: formatLongDate(originalSession?.scheduledDate, lang),
    originalTime: formatTimeRange(originalSession),
    originalSessionTitle: originalSession?.title || "",

    // New (make-up) session
    newDate: formatLongDate(newSession.scheduledDate, lang),
    newTime: formatTimeRange(newSession),
    newSessionTitle: newSession.title || "",

    // Location / Meeting link
    meetingLink: isOffline ? "" : newSession.meetingLink || "",
    placeName:   isOffline ? location.placeName : "",
    address:     isOffline ? location.address   : "",
    mapsLink:    isOffline ? location.mapsLink  : "",
    sessionLocationBlock: buildSessionLocationBlock({
      isOffline,
      meetingLink: newSession.meetingLink,
      location,
      lang,
    }),
  };
}

// ─── Template loading & rendering ──────────────────────────────────────────

async function loadMakeupTemplate(templateType, role, lang) {
  if (role === "instructor") {
    try {
      const doc = await WhatsAppTemplateInstructor.findOne({
        templateType,
        isActive: true,
      })
        .sort({ isDefault: -1, updatedAt: -1 })
        .lean();

      if (doc) {
        const [preferred, other] =
          lang === "ar"
            ? [doc.contentAr, doc.contentEn]
            : [doc.contentEn, doc.contentAr];
        const content = preferred?.trim() ? preferred : other;
        if (content?.trim()) return { id: doc._id, content };
      }
    } catch (err) {
      console.warn(`⚠️ [Make-up] WhatsAppTemplateInstructor read failed:`, err.message);
    }
  }

  const tpl = await MessageTemplate.findOne({
    templateType,
    recipientType: role,
    isActive: true,
  })
    .sort({ isDefault: -1, updatedAt: -1 })
    .lean();

  if (!tpl) return null;

  const [preferred, other] =
    lang === "ar"
      ? [tpl.contentAr, tpl.contentEn]
      : [tpl.contentEn, tpl.contentAr];
  const content = preferred?.trim() ? preferred : other;

  return content?.trim() ? { id: tpl._id, content } : null;
}

async function renderMakeupTemplate({ templateType, role, lang, variables }) {
  const template = await loadMakeupTemplate(templateType, role, lang);
  if (!template) return null;

  let content = template.content.replace(/\{groupCode\}/g, "");

  let text = replaceVariables(content, variables).trim();

  text = text
    .replace(/\(\s*\)/g, "")
    .replace(/\[\s*\]/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  const unresolved = text.match(/\{\w+\}/g);
  if (unresolved) {
    console.warn(
      `⚠️ [Make-up] Unresolved placeholders in ${templateType} [${lang}]:`,
      [...new Set(unresolved)].join(", "),
    );
  }
  return { text, templateId: template.id };
}

// ─── Sending ──────────────────────────────────────────────────────────────

async function sendMakeupMessage(ctx, { role, phone, lang, vars }) {
  if (!phone) return { sent: false, error: "no_phone" };

  const { group, student, instructor, newSession, originalSessionId, isOffline } = ctx;
  const messageType = MAKEUP_TEMPLATE_TYPES[role][isOffline ? "offline" : "online"];

  try {
    const rendered = await renderMakeupTemplate({
      templateType: messageType,
      role,
      lang,
      variables: vars,
    });

    if (!rendered) {
      console.error(
        `❌ [Make-up] Template "${messageType}" (${role}) missing/empty in DB`,
      );
      return { sent: false, error: `template_missing:${messageType}` };
    }

    const payload = {
      phoneNumber: phone,
      messageContent: rendered.text,
      messageType,
      language: lang,
      metadata: {
        groupId: group._id,
        groupName: group.name,
        sessionId: newSession._id,
        originalSessionId,
        templateId: rendered.templateId,
        recipientType: role,
        automationType: "makeup_session",
        isOffline,
      },
    };

    const result =
      role === "instructor"
        ? await wapilotService.sendAndLogUserMessage({ userId: instructor._id, ...payload })
        : await wapilotService.sendAndLogMessage({ studentId: student._id, ...payload });

    return result?.success
      ? { sent: true, error: null, templateId: rendered.templateId }
      : { sent: false, error: result?.error || "send_failed" };
  } catch (err) {
    console.error(`❌ [Make-up] ${role} message failed:`, err.message);
    return { sent: false, error: err.message };
  }
}

// ─── Helpers: resolve target student IDs for single or multi-student make-up ─
function resolveMakeupStudentIds(group) {
  const fromMakeupArray = Array.isArray(group?.makeupInfo?.studentIds)
    ? group.makeupInfo.studentIds
    : [];
  const fromGroupStudents = Array.isArray(group?.students) ? group.students : [];
  const fromSingle = group?.makeupInfo?.studentId ? [group.makeupInfo.studentId] : [];

  const merged =
    fromMakeupArray.length > 0
      ? fromMakeupArray
      : fromGroupStudents.length > 0
        ? fromGroupStudents
        : fromSingle;

  const unique = [];
  const seen = new Set();
  for (const raw of merged) {
    const id = (raw?._id || raw?.studentId || raw)?.toString();
    if (id && !seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  return unique;
}

function formatStudentNamesSummary(students, lang) {
  const names = students
    .map((s) => s.personalInfo?.fullName?.trim())
    .filter(Boolean);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length <= 3) return names.join(lang === "ar" ? "، " : ", ");
  const head = names.slice(0, 3).join(lang === "ar" ? "، " : ", ");
  const rest = names.length - 3;
  return lang === "ar" ? `${head} و${rest} آخرين` : `${head} & ${rest} more`;
}

// ─── Main ─────────────────────────────────────────────────────────────────

export async function sendMakeupGroupNotifications(group, generatedSessions = []) {
  const { originalSessionId } = group.makeupInfo || {};
  const targetStudentIds = resolveMakeupStudentIds(group);

  if (targetStudentIds.length === 0) {
    return { success: false, reason: "no_student", results: {}, perStudent: [] };
  }

  const newSession = await resolveMakeupSession(group._id, generatedSessions);
  if (!newSession) {
    return { success: false, reason: "no_session", results: {}, perStudent: [] };
  }

  const [students, originalSession, instructor] = await Promise.all([
    Student.find({ _id: { $in: targetStudentIds }, isDeleted: false }).lean(),
    originalSessionId
      ? Session.findById(originalSessionId)
          .select("title scheduledDate startTime endTime")
          .lean()
      : null,
    findMakeupInstructor(group),
  ]);

  if (!students.length) {
    return { success: false, reason: "student_not_found", results: {}, perStudent: [] };
  }

  const isOffline = resolveDeliveryMode(newSession, group) === "offline";
  const allAdult = students.every((s) => s.studentType === "adults");

  console.log(
    `\n🎁 [Make-up] ${group.name} (${isOffline ? "OFFLINE" : "ONLINE"}, ${students.length} student(s)) → ${newSession.title}` +
      `${allAdult ? "  [ALL ADULT — skip guardians]" : ""}`,
  );

  // ── 1. Send notifications per student (Student + Guardian if non-adult) ──
  const perStudent = [];
  let lastStudentVars = null;

  for (const student of students) {
    const isAdult = student.studentType === "adults";
    const studentLang = student.communicationPreferences?.preferredLanguage || "ar";

    const learnerVars = await buildMakeupVariables({
      group,
      newSession,
      originalSession,
      student,
      instructor,
      lang: studentLang,
      isOffline,
    });
    lastStudentVars = { vars: learnerVars, lang: studentLang };

    const ctx = {
      group,
      student,
      instructor,
      newSession,
      originalSessionId,
      isOffline,
    };

    const studentRes = await sendMakeupMessage(ctx, {
      role: "student",
      phone: student.personalInfo?.whatsappNumber,
      lang: studentLang,
      vars: learnerVars,
    });

    const guardianRes = isAdult
      ? { sent: false, error: "skipped_adult_student" }
      : await sendMakeupMessage(ctx, {
          role: "guardian",
          phone: student.guardianInfo?.whatsappNumber || student.guardianInfo?.phone,
          lang: studentLang,
          vars: learnerVars,
        });

    console.log(
      `   👤 ${student.personalInfo?.fullName || student._id}: student=${studentRes.sent ? "✅" : `❌ ${studentRes.error}`}, guardian=${isAdult ? "⏭️ adult" : guardianRes.sent ? "✅" : `❌ ${guardianRes.error}`}`,
    );

    perStudent.push({
      studentId: student._id.toString(),
      name: student.personalInfo?.fullName || "",
      isAdult,
      student: studentRes,
      guardian: guardianRes,
    });
  }

  // ── 2. Send ONE notification to the Instructor ─────────────────────────
  const instructorLang = instructor?.language || "ar";
  let instructorRes = { sent: false, error: "no_instructor" };

  if (instructor) {
    const instructorVars =
      students.length === 1 && lastStudentVars && instructorLang === lastStudentVars.lang
        ? lastStudentVars.vars
        : await buildMakeupVariables({
            group,
            newSession,
            originalSession,
            student: students[0],
            instructor,
            lang: instructorLang,
            isOffline,
          });

    if (students.length > 1) {
      instructorVars.studentName = formatStudentNamesSummary(students, instructorLang);
      instructorVars.studentSalutation = instructorVars.studentName;
    }

    instructorRes = await sendMakeupMessage(
      { group, student: students[0], instructor, newSession, originalSessionId, isOffline },
      {
        role: "instructor",
        phone: instructor?.profile?.phone?.trim(),
        lang: instructorLang,
        vars: instructorVars,
      },
    );
    console.log(
      `   👨‍🏫 instructor ${instructorRes.sent ? `✅ sent (template ${instructorRes.templateId})` : `❌ ${instructorRes.error}`}`,
    );
  }

  // ── 3. Aggregate summary + backward-compatible `results` ───────────────
  const studentSentCount = perStudent.filter((p) => p.student?.sent).length;
  const studentFailedCount = perStudent.length - studentSentCount;
  const guardianTargets = perStudent.filter((p) => !p.isAdult);
  const guardianSentCount = guardianTargets.filter((p) => p.guardian?.sent).length;
  const guardianFailedCount = guardianTargets.length - guardianSentCount;
  const guardianSkippedCount = perStudent.length - guardianTargets.length;

  const results = {
    student: {
      sent: studentFailedCount === 0 && studentSentCount > 0,
      sentCount: studentSentCount,
      totalCount: perStudent.length,
      error:
        studentFailedCount === 0
          ? null
          : perStudent.find((p) => !p.student?.sent)?.student?.error || "send_failed",
    },
    guardian: allAdult
      ? { sent: false, error: "skipped_adult_student", sentCount: 0, totalCount: 0 }
      : {
          sent: guardianFailedCount === 0 && guardianSentCount > 0,
          sentCount: guardianSentCount,
          totalCount: guardianTargets.length,
          error:
            guardianFailedCount === 0
              ? null
              : guardianTargets.find((p) => !p.guardian?.sent)?.guardian?.error || "send_failed",
        },
    instructor: instructorRes,
  };

  const anySent =
    studentSentCount > 0 || guardianSentCount > 0 || !!instructorRes?.sent;

  return {
    success: anySent,
    isOffline,
    isAdult: allAdult,
    results,
    perStudent,
    summary: {
      totalStudents: perStudent.length,
      studentSent: studentSentCount,
      studentFailed: studentFailedCount,
      guardianSent: guardianSentCount,
      guardianFailed: guardianFailedCount,
      guardianSkipped: guardianSkippedCount,
      instructorSent: !!instructorRes?.sent,
    },
  };
}

/**
 * 🎯 الدالة اللي الـ route بينادي عليها للحصة التعويضية.
 */
export async function onMakeupGroupActivated(groupId, userId, selectedLinkIds = []) {
  console.log(`\n🎁 [Make-up] Activating makeup group: ${groupId}`);

  const { group, sessionsResult } = await activateGroupSessionsCore(
    groupId,
    userId,
    selectedLinkIds,
  );

  let makeupNotifications;
  try {
    makeupNotifications = await sendMakeupGroupNotifications(
      group,
      sessionsResult.sessions || [],
    );
  } catch (err) {
    console.error(`⚠️ [Make-up] notifications failed:`, err.message);
    makeupNotifications = {
      success: false,
      reason: "exception",
      error: err.message,
      results: {},
    };
  }

  return {
    success: true,
    sessionsGenerated: sessionsResult.totalGenerated,
    groupCode: group.code,
    groupName: group.name,
    distribution: sessionsResult.distribution,
    startDate: sessionsResult.startDate,
    endDate: sessionsResult.endDate,
    makeupNotifications,
  };
}