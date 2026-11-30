// /src/app/services/groupAutomation.js
import mongoose from "mongoose";
import Group from "../models/Group";
import Student from "../models/Student";
import Session from "../models/Session";
import User from "../models/User";
import MessageTemplate from "../models/MessageTemplate";
import { wapilotService } from "./wapilot-service";
import {
  isSessionLockedByHold,
  notPausedInGroup,
  isStudentPausedInGroup,
} from "./holdGuard";
import { routeMessage } from "./messageRouting";
import { resolveDeliveryMode } from "./deliveryMode";

// ═══════════════════════════════════════════════════════════════════════════
// ✅ HOLD GUARD — حماية من إرسال أي رسالة لجروب على Hold
// ═══════════════════════════════════════════════════════════════════════════

export async function canGroupSendMessages(groupId) {
  if (!groupId) return { ok: false, reason: "no_group_id" };

  try {
    const group = await Group.findById(groupId)
      .select("name code status hold isDeleted isArchived")
      .lean();

    if (!group) return { ok: false, reason: "group_not_found" };
    if (group.isDeleted) return { ok: false, reason: "group_deleted" };
    if (group.isArchived) return { ok: false, reason: "group_archived", group };
    if (group.status !== "active") {
      return { ok: false, reason: `group_status_${group.status}`, group };
    }
    if (group.hold?.isHeld) {
      return { ok: false, reason: "group_on_hold", group };
    }

    return { ok: true, group };
  } catch (err) {
    console.error("❌ canGroupSendMessages error:", err.message);
    return { ok: false, reason: "check_failed" };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ HOLD GUARD — على مستوى السيشن نفسها (مش الجروب كله)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * ✅ هل يُسمح بإرسال رسائل مرتبطة بسيشن معينة؟
 * - لو الجروب مش Active أو محذوف أو مش على Hold أصلاً → نفس فحص canGroupSendMessages
 * - لو الـ Hold نوعه duration/indefinite → بيقفل كل حاجة (زي القديم)
 * - لو الـ Hold نوعه sessions/until_session → بيقفل بس لو السيشن دي بالذات مقفولة،
 *   وباقي سيشنات الجروب تفضل تقدر تبعت رسايلها عادي
 */
export async function canSessionSendMessages(sessionId) {
  if (!sessionId) return { ok: false, reason: "no_session_id" };

  try {
    const session = await Session.findById(sessionId)
      .populate({
        path: "groupId",
        select: "name code status hold isDeleted isArchived",
      })
      .select("_id moduleIndex sessionNumber scheduledDate status groupId")
      .lean();

    if (!session) return { ok: false, reason: "session_not_found" };

    const group = session.groupId;
    if (!group) return { ok: false, reason: "group_not_found" };
    if (group.isDeleted) return { ok: false, reason: "group_deleted" };
    if (group.isArchived) return { ok: false, reason: "group_archived", group };

    // ✅ جروب completed لكن السيشن دي لسه قادمة → مسموح
    const sessionPending = ["scheduled", "postponed"].includes(session.status);
    const statusOk =
      group.status === "active" ||
      (group.status === "completed" && sessionPending);
    if (!statusOk) {
      return { ok: false, reason: `group_status_${group.status}`, group };
    }

    if (!group.hold?.isHeld) return { ok: true, group };

    if (
      group.hold.holdType === "duration" ||
      group.hold.holdType === "indefinite"
    ) {
      return { ok: false, reason: "group_on_hold", group };
    }

    const allGroupSessions = await Session.find({
      groupId: group._id,
      isDeleted: false,
    })
      .select("_id moduleIndex sessionNumber scheduledDate status")
      .lean();

    const locked = isSessionLockedByHold(session, group, allGroupSessions);
    if (locked) {
      return { ok: false, reason: "session_on_hold", group };
    }

    return { ok: true, group };
  } catch (err) {
    console.error("❌ canSessionSendMessages error:", err.message);
    return { ok: false, reason: "check_failed" };
  }
}

// ── Fetch TemplateVariable map from DB ────────────────────────────────────
async function fetchDbVars(genderContext = {}) {
  try {
    const TemplateVariable = (await import("../models/TemplateVariable"))
      .default;
    const vars = await TemplateVariable.find({ isActive: true }).lean();
    const map = {};
    vars.forEach((v) => {
      map[v.key] = v;
    });
    return map;
  } catch (err) {
    console.warn("⚠️ Could not load TemplateVariable:", err.message);
    return {};
  }
}

// ============================================================
// ✅ استخراج الاسم المختصر للحصة من الـ title
// ============================================================
export function extractSessionShortName(title) {
  if (!title) return "";
  if (title.includes(":")) {
    const afterColon = title.split(":").slice(1).join(":").trim();
    if (afterColon.includes("&")) {
      return afterColon.split("&")[0].trim();
    }
    return afterColon;
  }
  if (title.includes(" - ")) {
    return title.split(" - ").slice(1).join(" - ").trim();
  }
  return title;
}

/**
 * ✅ التحقق من صلاحية الطالب لاستقبال الرسائل
 */
export async function canSendMessage(
  student,
  { isComplimentary = false } = {},
) {
  if (!student) return false;

  const whatsappEnabled =
    student.communicationPreferences?.notificationChannels?.whatsapp;
  const remainingHours =
    student.creditSystem?.currentPackage?.remainingHours || 0;

  // الحصة التعويضية مبتخصمش → الرصيد مش شرط.
  // قناة الواتساب بتتقفل أوتوماتيك عند الصفر، فبنتجاهلها في الحالة دي بس.
  if (isComplimentary) {
    return remainingHours > 0 ? !!whatsappEnabled : true;
  }

  if (!student.creditSystem?.currentPackage) return false;

  if (remainingHours <= 0) {
    console.log(
      `🔕 Student ${student._id} has zero balance - notifications disabled`,
    );
    return false;
  }

  if (!whatsappEnabled) return false;

  return true;
}

/**
 * ✅ تصفية الطلاب الصالحين لاستقبال الرسائل
 */
async function filterEligibleStudents(students) {
  const eligibleStudents = [];
  for (const student of students) {
    const canSend = await canSendMessage(student);
    if (canSend) {
      eligibleStudents.push(student);
    } else {
      console.log(
        `⏭️ Skipping student ${student._id} - not eligible for messages`,
      );
    }
  }
  return eligibleStudents;
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ CORE — توليد السيشنات + حجز اللينكات (مشترك بين العادي والتعويضي)
// options.linkAssignmentMode: "first_available" (default) | "round_robin"
// ═══════════════════════════════════════════════════════════════════════════
export async function activateGroupSessionsCore(
  groupId,
  userId,
  selectedLinkIds = [],
  options = {},
) {
  const group = await Group.findById(groupId)
    .populate("courseId")
    .populate("instructors", "name email profile");
  if (!group) throw new Error("Group not found");

  if (
    !group.schedule.daysOfWeek ||
    group.schedule.daysOfWeek.length === 0 ||
    group.schedule.daysOfWeek.length > 3
  ) {
    throw new Error(
      `Group must have 1 to 3 days selected (currently ${group.schedule.daysOfWeek?.length || 0})`,
    );
  }

  const Session = (await import("../models/Session")).default;
  const existingSessionsCount = await Session.countDocuments({
    groupId,
    isDeleted: false,
  });

  if (group.sessionsGenerated || existingSessionsCount > 0) {
    const existingSessions = await Session.find({
      groupId,
      isDeleted: false,
      meetingLinkId: { $ne: null },
    });

    for (const session of existingSessions) {
      try {
        const { releaseMeetingLink } =
          await import("../../utils/sessionGenerator");
        await releaseMeetingLink(session._id);
      } catch (e) {
        console.warn(
          `⚠️ releaseMeetingLink failed for ${session._id}:`,
          e.message,
        );
      }
    }

    await Session.deleteMany({ groupId });
    await Group.findByIdAndUpdate(groupId, {
      $set: { sessionsGenerated: false, totalSessionsCount: 0 },
    });
  }

  // ✅ generateSessionsForGroup بيوزّع اللينكات وبيسجّل الحجز الفعلي
  // (persistLinkReservations) بالأيام الفعلية لكل لينك — فمفيش حجز تاني هنا.
  const { generateSessionsForGroup } =
    await import("../../utils/sessionGenerator");
  const sessionsResult = await generateSessionsForGroup(
    groupId,
    group,
    userId,
    selectedLinkIds,
    options,
  );

  if (!sessionsResult.success) {
    throw new Error(sessionsResult.message || "Failed to generate sessions");
  }

  if (sessionsResult.sessions?.length > 0) {
    try {
      await Session.insertMany(sessionsResult.sessions, { ordered: false });

      await Group.findByIdAndUpdate(groupId, {
        $set: {
          sessionsGenerated: true,
          totalSessionsCount: sessionsResult.totalGenerated,
          "metadata.updatedAt": new Date(),
          "metadata.sessionsGeneratedAt": new Date(),
          "metadata.lastSessionGeneration": {
            date: new Date(),
            sessionsCount: sessionsResult.totalGenerated,
            userId,
          },
        },
      });
    } catch (insertError) {
      if (insertError.code === 11000) {
        for (const sessionData of sessionsResult.sessions) {
          try {
            await Session.findOneAndUpdate(
              {
                groupId: sessionData.groupId,
                moduleIndex: sessionData.moduleIndex,
                sessionNumber: sessionData.sessionNumber,
              },
              sessionData,
              { upsert: true, new: true, setDefaultsOnInsert: true },
            );
          } catch {}
        }
        await Group.findByIdAndUpdate(groupId, {
          $set: {
            sessionsGenerated: true,
            totalSessionsCount: sessionsResult.sessions.length,
            "metadata.updatedAt": new Date(),
          },
        });
      } else {
        throw insertError;
      }
    }
  }

  return { group, sessionsResult, existingSessionsCount };
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ EVENT 1: Group Activated (للجروبات العادية فقط)
// ═══════════════════════════════════════════════════════════════════════════
export async function onGroupActivated(
  groupId,
  userId,
  selectedLinkIds = [],
  options = {},
) {
  try {
    console.log(`\n🎯 EVENT: Group Activated ==========`);
    console.log(`👥 Group: ${groupId}`);
    console.log(`👤 Activated by: ${userId}`);
    console.log(
      `🔗 Selected Link IDs: ${selectedLinkIds.join(", ") || "none"}`,
    );
    console.log(
      `🔗 Link assignment mode: ${options.linkAssignmentMode || "first_available"}`,
    );

    const { group, sessionsResult, existingSessionsCount } =
      await activateGroupSessionsCore(
        groupId,
        userId,
        selectedLinkIds,
        options,
      );

    console.log(`📊 Sessions Generation Result:`, sessionsResult.distribution);

    if (group.automation?.whatsappEnabled && group.instructors?.length > 0) {
      console.log("📱 Sending notifications to instructors...");
      for (const instructor of group.instructors) {
        console.log(
          `📤 Notify instructor: ${instructor.name} (${instructor.email})`,
        );
      }
    }

    return {
      success: true,
      sessionsGenerated: sessionsResult.totalGenerated,
      groupCode: group.code,
      groupName: group.name,
      distribution: sessionsResult.distribution,
      startDate: sessionsResult.startDate,
      endDate: sessionsResult.endDate,
      regeneration: existingSessionsCount > 0,
      meetingLinks: sessionsResult.meetingLinks, // ✅ { assigned, failed, mode, linksUsed }
    };
  } catch (error) {
    console.error("❌ Error in onGroupActivated:", error);
    throw error;
  }
}

export async function getMessageTemplate(
  templateType,
  language = "ar",
  recipientType = "guardian",
) {
  const validLanguage = ["ar", "en"].includes(language) ? language : "ar";

  try {
    const template = await MessageTemplate.findOne({
      templateType,
      recipientType,
      isActive: true,
      isDefault: true,
    }).lean();

    if (template) {
      let content = "";
      if (validLanguage === "ar") {
        content = template.contentAr;
      } else {
        content = template.contentEn;
      }

      if (!content || content.trim() === "") {
        content =
          validLanguage === "ar" ? template.contentEn : template.contentAr;

        if (!content || content.trim() === "") {
          const fallbackContent = getFallbackTemplate(
            templateType,
            validLanguage,
            recipientType,
          );
          return {
            content: fallbackContent,
            templateId: template._id,
            templateName: template.name,
            recipientType: template.recipientType,
            isCustom: false,
            isDefault: true,
            isFallback: true,
          };
        }
      }

      return {
        content: content || "",
        templateId: template._id,
        templateName: template.name,
        recipientType: template.recipientType,
        isCustom: false,
        isDefault: true,
      };
    }

    const fallbackContent = getFallbackTemplate(
      templateType,
      validLanguage,
      recipientType,
    );

    return {
      content: fallbackContent,
      isCustom: false,
      isFallback: true,
      recipientType,
    };
  } catch (error) {
    console.error(`❌ Error fetching template [${templateType}]:`, error);
    const fallbackContent = getFallbackTemplate(
      templateType,
      validLanguage,
      recipientType,
    );
    return {
      content: fallbackContent,
      isCustom: false,
      isFallback: true,
      recipientType,
      error: error.message,
    };
  }
}

export async function getAttendanceTemplates(attendanceStatus, student) {
  try {
    const language =
      student.communicationPreferences?.preferredLanguage || "ar";

    // ✅ مصدر واحد: routeMessage
    const { isAdult, templateType, recipientType } = routeMessage({
      event: "attendance",
      status: attendanceStatus,
      student,
    });

    if (!templateType) {
      throw new Error(`Unknown attendance status: ${attendanceStatus}`);
    }

    const template = await getMessageTemplate(
      templateType,
      language,
      recipientType,
    );

    return {
      // ✅ نحتفظ بالمفتاح "guardian" عشان الـ frontend القديم يفضل شغال —
      // بس القالب اللي بيتحط جواه هو الصح حسب نوع الطالب
      guardian: template,
      student: template,
      recipientType,
      isAdult,
      metadata: {
        language,
        gender: student.personalInfo?.gender || "male",
        relationship: student.guardianInfo?.relationship || "father",
        studentName: student.personalInfo?.fullName?.split(" ")[0] || "الطالب",
        guardianName: student.guardianInfo?.name?.split(" ")[0] || "ولي الأمر",
        isAdult,
      },
    };
  } catch (error) {
    console.error("❌ Error in getAttendanceTemplates:", error);
    throw error;
  }
}

export async function getAttendanceTemplatesForFrontend(
  attendanceStatus,
  studentId,
  extraData = {},
) {
  try {
    const student = await Student.findById(studentId).lean();
    if (!student) throw new Error("Student not found");
    return await getAttendanceTemplates(attendanceStatus, student);
  } catch (error) {
    console.error("❌ Error in getAttendanceTemplatesForFrontend:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ إرسال إشعارات الغياب
// ✅ NEW:
//   - kids → إشعار لولي الأمر (زي ما كان)
//   - adults → إشعار للطالب مباشرة باستخدام _adult templates
// ═══════════════════════════════════════════════════════════════════════════
export async function sendAbsenceNotifications(
  sessionId,
  attendanceData,
  customMessages = {},
) {
  try {
    console.log(`\n📤 Sending absence notifications for session ${sessionId}`);

    const session = await Session.findById(sessionId)
      .populate("groupId")
      .lean();
    if (!session) throw new Error("Session not found");

    const group = session.groupId;
    const isComplimentary = session.isComplimentary === true;

    const holdCheck = await canSessionSendMessages(sessionId);
    if (!holdCheck.ok) {
      console.log(
        `⏭️ [HOLD GUARD] sendAbsenceNotifications skipped — ${holdCheck.reason}`,
      );
      return {
        success: true,
        sentCount: 0,
        skippedCount: 0,
        reason: holdCheck.reason,
      };
    }

    const studentsNeedingNotifications = attendanceData.filter((record) =>
      ["absent", "late", "excused"].includes(record.status),
    );

    if (studentsNeedingNotifications.length === 0) {
      return { success: true, sentCount: 0, skippedCount: 0 };
    }

    let sentCount = 0;
    let skippedCount = 0;
    const results = [];

    for (const record of studentsNeedingNotifications) {
      const student = await Student.findById(record.studentId);
      if (!student) {
        skippedCount++;
        continue;
      }

       // ✅ NEW: الطالب موقوف في الجروب ده → مفيش رسائل
      if (isStudentPausedInGroup(student, group._id)) {
        skippedCount++;
        results.push({
          studentId: student._id,
          status: "skipped",
          reason: "student_paused",
        });
        continue;
      }

      // ✅ الحصة التعويضية: الرصيد الصفري مش بيمنع الرسالة
      const canSend = await canSendMessage(student, { isComplimentary });
      if (!canSend) {
        skippedCount++;
        results.push({
          studentId: student._id,
          status: "skipped",
          reason: "zero_balance_or_disabled",
        });
        continue;
      }

      // ✅ Minor → قالب ولي الأمر + ولي الأمر | Adult → قالب _adult + الطالب
      const {
        isAdult,
        templateType,
        recipientType: recipientLabel,
        recipientPhone,
      } = routeMessage({ event: "attendance", status: record.status, student });

      if (!templateType) {
        skippedCount++;
        continue;
      }

      if (!recipientPhone) {
        skippedCount++;
        results.push({
          studentId: student._id,
          status: "skipped",
          reason: isAdult ? "no_student_phone" : "no_guardian_phone",
        });
        continue;
      }

      const { variables, language } = await prepareStudentVariables(
        student,
        group,
        session,
        { attendanceStatus: record.status },
      );

      let messageContent = customMessages[student._id.toString()];
      if (!messageContent) {
        const template = await getMessageTemplate(
          templateType,
          language,
          recipientLabel,
        );
        messageContent = template.content;
      }
      if (!messageContent) {
        skippedCount++;
        continue;
      }

      const finalMessage = replaceVariables(messageContent, variables);

      const sendResult = await wapilotService.sendAndLogMessage({
        studentId: student._id,
        phoneNumber: recipientPhone,
        messageContent: finalMessage,
        messageType: templateType,
        language,
        metadata: {
          sessionId: session._id,
          sessionTitle: session.title,
          attendanceStatus: record.status,
          recipientType: recipientLabel,
          isAdult,
          isComplimentary,
          remainingHours: student.creditSystem?.currentPackage?.remainingHours,
          dedupe: true, // ✅ single-send: نفس السيشن + نفس النوع + نفس الرقم مرة واحدة
        },
      });

      if (sendResult.success) {
        sentCount++;
        results.push({
          studentId: student._id,
          status: "sent",
          recipient: recipientLabel,
          messageId: sendResult.messageId,
          isAdult,
        });
      } else {
        skippedCount++;
        results.push({
          studentId: student._id,
          status: "skipped",
          reason: sendResult.duplicate ? "duplicate" : "send_failed",
        });
      }
    }

    console.log(
      `✅ Notifications sent: ${sentCount}, skipped: ${skippedCount}`,
    );
    return { success: true, sentCount, skippedCount, results };
  } catch (error) {
    console.error("❌ Error sending absence notifications:", error);
    return {
      success: false,
      error: error.message,
      sentCount: 0,
      skippedCount: 0,
    };
  }
}
/**
 * ✅ القوالب الاحتياطية
 * ✅ NEW: ضفنا قوالب _adult للـ reminders/attendance/evaluation
 */
function getFallbackTemplate(
  templateType,
  language = "ar",
  recipientType = "guardian",
) {
  const templates = {
    reminder_24h_student: {
      ar: `{salutation_ar} 👋
حبيت أفكرك إن ميعادنا بكرة إن شاء الله ✨
📘 الـ Session: {sessionName}
📅 التاريخ: {date}
⏰ الوقت: {time}
🔗 لينك الحصة:
{meetingLink}
💡 ياريت تتأكد إن اللاب مشحون، النت مستقر، والكاميرا جاهزة عشان تكون مستعد بنسبة 100% 👍
متحمسين نشوفك بكرة 💻🚀
نور ✨
فريق المتابعة`,
      en: `{salutation_en} 👋
Just a reminder that our session is tomorrow, God willing ✨
📘 Session: {sessionName}
📅 Date: {date}
⏰ Time: {time}
🔗 Meeting Link:
{meetingLink}
💡 Please make sure your laptop is charged, internet is stable, and camera is ready 👍
Excited to see you tomorrow 💻🚀
Nour ✨
Follow-up Team`,
    },
    reminder_15min_student: {
      ar: `{salutation_ar} 👋
فاضل ربع ساعة بالظبط ونبدأ session {sessionName} ✨
🔗 لينك الدخول:
{meetingLink}
يلا استعد من دلوقتي! خليك جاهز قبلها بـ 5 دقايق، واتأكد إن اللاب مشحون، النت مستقر، والكاميرا جاهزة 👍
مستنيينك 💻🚀
نور ✨
فريق المتابعة`,
      en: `{salutation_en} 👋
Session {sessionName} starts in 15 minutes ✨
🔗 Join Link:
{meetingLink}
Get ready now! Be there 5 minutes early, make sure your laptop is charged, internet is stable, and camera is ready 👍
We're waiting for you 💻🚀
Nour ✨
Follow-up Team`,
    },
    reminder_1h_student: {
      ar: `{salutation_ar} 👋
فاضل ربع ساعة بالظبط ونبدأ session {sessionName} ✨
🔗 لينك الدخول:
{meetingLink}
يلا استعد من دلوقتي! خليك جاهز قبلها بـ 5 دقايق، واتأكد إن اللاب مشحون، النت مستقر، والكاميرا جاهزة 👍
مستنيينك 💻🚀
نور ✨
فريق المتابعة`,
      en: `{salutation_en} 👋
Session {sessionName} starts in 15 minutes ✨
🔗 Join Link:
{meetingLink}
Get ready now! Be there 5 minutes early, make sure your laptop is charged, internet is stable, and camera is ready 👍
We're waiting for you 💻🚀
Nour ✨
Follow-up Team`,
    },
    reminder_24h_guardian: {
      ar: `{guardianSalutation} 👋
بفكر حضرتك بميعاد حصة {childTitle} {studentName} بكرة إن شاء الله ✨
📘 الـ Session: {sessionName}
📅 التاريخ: {date}
⏰ الوقت: {time}
🔗 لينك الحصة:
{meetingLink}
علشان نضمن لـ {studentName} أفضل تركيز، ياريت نتأكد قبل الـ session إن اللاب مشحون، والإنترنت مستقر، والكاميرا جاهزة 👍
إن شاء الله تكون حصة ممتعة ومفيدة 💻🚀
نور ✨
فريق المتابعة`,
      en: `{guardianSalutation} 👋
Just a reminder about {childTitle} {studentName}'s session tomorrow, God willing ✨
📘 Session: {sessionName}
📅 Date: {date}
⏰ Time: {time}
🔗 Meeting Link:
{meetingLink}
To ensure {studentName}'s best focus, please make sure the laptop is charged, internet is stable, and camera is ready 👍
Hope it's a fun and productive session 💻🚀
Nour ✨
Follow-up Team`,
    },
    reminder_15min_guardian: {
      ar: `{guardianSalutation} 👋
بفكّر حضرتك إن حصة {childTitle} {studentName} في {sessionName} هتبدأ بعد ربع ساعة بالظبط ✨
🔗 لينك الحصة:
{meetingLink}
علشان يبدأ الحصة بتركيز، ياريت نتأكد إن اللاب مشحون، والإنترنت مستقر، والكاميرا جاهزة قبل الميعاد بدقايق 👍
نور ✨
فريق المتابعة`,
      en: `{guardianSalutation} 👋
Reminding you that {childTitle} {studentName}'s session in {sessionName} starts in exactly 15 minutes ✨
🔗 Meeting Link:
{meetingLink}
To start the session focused, please make sure the laptop is charged, internet is stable, and camera is ready 👍
Nour ✨
Follow-up Team`,
    },
    reminder_1h_guardian: {
      ar: `{guardianSalutation} 👋
بفكّر حضرتك إن حصة {childTitle} {studentName} في {sessionName} هتبدأ بعد ربع ساعة بالظبط ✨
🔗 لينك الحصة:
{meetingLink}
علشان يبدأ الحصة بتركيز، ياريت نتأكد إن اللاب مشحون، والإنترنت مستقر، والكاميرا جاهزة قبل الميعاد بدقايق 👍
نور ✨
فريق المتابعة`,
      en: `{guardianSalutation} 👋
Reminding you that {childTitle} {studentName}'s session in {sessionName} starts in exactly 15 minutes ✨
🔗 Meeting Link:
{meetingLink}
To start the session focused, please make sure the laptop is charged, internet is stable, and camera is ready 👍
Nour ✨
Follow-up Team`,
    },
    session_cancelled_student: {
      ar: `{studentSalutation}،

نود إعلامك بأنه تم إلغاء جلستك:

📘 الجلسة: {sessionName}
📅 التاريخ: {date}
⏰ الوقت: {time}

📌 ملاحظات هامة:
- هذه الجلسة لن تحسب من باقتك.
- سيتم إعلامك بموعد الجلسة التعويضية قريباً.

نعتذر عن أي إزعاج،
فريق Code School 💻`,
      en: `{studentSalutation},

We would like to inform you that your session has been cancelled:

📘 Session: {sessionName}
📅 Date: {date}
⏰ Time: {time}

📌 Important Notes:
- This session will not be counted from your package.
- We will inform you about the makeup session soon.

We apologize for any inconvenience,
Code School Team 💻`,
    },
    session_cancelled_guardian: {
      ar: `{guardianSalutation}،

نود إعلامكم بأنه تم إلغاء جلسة {childTitle} **{studentName}**:

📘 الجلسة: {sessionName}
📅 التاريخ: {date}
⏰ الوقت: {time}

📌 ملاحظات هامة:
- هذه الجلسة لن تحسب من الباقة.
- سيتم إعلامكم بموعد الجلسة التعويضية قريباً.

نعتذر عن أي إزعاج،
فريق Code School 💻`,
      en: `{guardianSalutation},

We would like to inform you that {childTitle} **{studentName}**'s session has been cancelled:

📘 Session: {sessionName}
📅 Date: {date}
⏰ Time: {time}

📌 Important Notes:
- This session will not be counted from your package.
- We will inform you about the makeup session soon.

We apologize for any inconvenience,
Code School Team 💻`,
    },
    session_postponed_student: {
      ar: `{studentSalutation}،

نود إعلامك بأنه تم تأجيل جلستك:

📘 الجلسة: {sessionName}
📅 التاريخ الأصلي: {date}
⏰ الوقت الأصلي: {time}

📌 الموعد الجديد:
📅 {newDate}
⏰ {newTime}
🔗 رابط الاجتماع: {meetingLink}

شكراً لتفهمك،
فريق Code School 💻`,
      en: `{studentSalutation},

We would like to inform you that your session has been postponed:

📘 Session: {sessionName}
📅 Original Date: {date}
⏰ Original Time: {time}

📌 New Schedule:
📅 {newDate}
⏰ {newTime}
🔗 Meeting Link: {meetingLink}

Thank you for your understanding,
Code School Team 💻`,
    },
    session_postponed_guardian: {
      ar: `{guardianSalutation}،

نود إعلامكم بأنه تم تأجيل جلسة {childTitle} **{studentName}**:

📘 الجلسة: {sessionName}
📅 التاريخ الأصلي: {date}
⏰ الوقت الأصلي: {time}

📌 الموعد الجديد:
📅 {newDate}
⏰ {newTime}
🔗 رابط الاجتماع: {meetingLink}

شكراً لتفهمكم،
فريق Code School 💻`,
      en: `{guardianSalutation},

We would like to inform you that {childTitle} **{studentName}**'s session has been postponed:

📘 Session: {sessionName}
📅 Original Date: {date}
⏰ Original Time: {time}

📌 New Schedule:
📅 {newDate}
⏰ {newTime}
🔗 Meeting Link: {meetingLink}

Thank you for your understanding,
Code School Team 💻`,
    },
    group_completion_student: {
      ar: `{studentSalutation}،

مبروك على إتمام دورة **{courseName}** بنجاح! 🎓🎉

نحن فخورون بإنجازك وتفانيك طوال الرحلة التعليمية.

📚 المجموعة: {groupName} ({groupCode})

نتمنى لك التوفيق في مسيرتك! 🚀

فريق Code School 💻`,
      en: `{studentSalutation},

Congratulations on successfully completing **{courseName}**! 🎓🎉

We are proud of your achievement and dedication.

📚 Group: {groupName} ({groupCode})

We wish you success in your journey! 🚀

Code School Team 💻`,
    },
    group_completion_guardian: {
      ar: `{guardianSalutation}،

يسرنا إعلامكم بأن {childTitle} **{studentName}** قد أتم بنجاح دورة **{courseName}**! 🎓🎉

نحن فخورون بإنجازه وتفانيه طوال الرحلة التعليمية.

📚 المجموعة: {groupName} ({groupCode})

نتطلع لرؤية المزيد من النجاحات! 🚀

فريق Code School 💻`,
      en: `{guardianSalutation},

We are pleased to inform you that {childTitle} **{studentName}** has successfully completed **{courseName}**! 🎓🎉

We are proud of their achievement and dedication.

📚 Group: {groupName} ({groupCode})

We look forward to seeing more successes! 🚀

Code School Team 💻`,
    },
    absence_notification: {
      ar: `{guardianSalutation}،

نود إعلامكم بأن {childTitle} **{studentName}** كان غائباً عن الجلسة:

📘 الجلسة: {sessionName}
📅 التاريخ: {date}
⏰ الوقت: {time}

يرجى التواصل معنا في حال وجود أي استفسار.
فريق Code School 💻`,
      en: `{guardianSalutation},

We noticed that {childTitle} **{studentName}** was absent from the session:

📘 Session: {sessionName}
📅 Date: {date}
⏰ Time: {time}

Please contact us if you have any questions.
Code School Team 💻`,
    },
    late_notification: {
      ar: `{guardianSalutation}،

نود إعلامكم بأن {childTitle} **{studentName}** وصل متأخراً للجلسة:

📘 الجلسة: {sessionName}
📅 التاريخ: {date}

يرجى الحرص على المواعيد في المرات القادمة.
فريق Code School 💻`,
      en: `{guardianSalutation},

{childTitle} **{studentName}** arrived late to the session:

📘 Session: {sessionName}
📅 Date: {date}

Please ensure punctuality in future sessions.
Code School Team 💻`,
    },
    excused_notification: {
      ar: `{guardianSalutation}،

تم تسجيل غياب {childTitle} **{studentName}** بعذر عن الجلسة:

📘 الجلسة: {sessionName}
📅 التاريخ: {date}

فريق Code School 💻`,
      en: `{guardianSalutation},

{childTitle} **{studentName}**'s absence has been recorded as excused:

📘 Session: {sessionName}
📅 Date: {date}

Code School Team 💻`,
    },
    student_welcome: {
      ar: `{studentSalutation}،

يسرنا إعلامك بأنه تم تسجيلك بنجاح في Code School! 🎉

📘 البرنامج: {courseName}
👥 المجموعة: {groupName} ({groupCode})

رحلتك التعليمية ستبدأ قريباً! 🚀

فريق Code School 💻`,
      en: `{studentSalutation},

We are pleased to confirm your enrollment at Code School! 🎉

📘 Program: {courseName}
👥 Group: {groupName} ({groupCode})

Your learning journey starts soon! 🚀

Code School Team 💻`,
    },
    guardian_notification: {
      ar: `{guardianSalutation}،

يسرنا إعلامكم بأنه تم تسجيل {childTitle} **{studentName}** بنجاح في Code School! 🎉

📘 البرنامج: {courseName}
👥 المجموعة: {groupName} ({groupCode})

نتطلع لرؤية تقدم {studentName} معنا! 🚀

فريق Code School 💻`,
      en: `{guardianSalutation},

We are pleased to inform you that {childTitle} **{studentName}** has been successfully enrolled at Code School! 🎉

📘 Program: {courseName}
👥 Group: {groupName} ({groupCode})

We look forward to seeing {studentName}'s progress! 🚀

Code School Team 💻`,
    },
    credit_low_balance_4h_student: {
      ar: `{salutation_ar} 👋

⚠️ تنبيه: رصيد الساعات المتبقية في باقتك قارب على الانتهاء.

🔋 الساعات المتبقية: *{remainingHours}* ساعة
📦 الباقة: {packageName}

لتجنب توقف الجلسات، بننصحك بتجديد الباقة قبل ما الرصيد ينفذ.

فريق Code School 💻`,
      en: `{salutation_en} 👋

⚠️ Heads-up: Your remaining credit hours are running low.

🔋 Remaining hours: *{remainingHours}*
📦 Package: {packageName}

To avoid any session interruption, we recommend renewing your package before the balance runs out.

Code School Team 💻`,
    },
    credit_low_balance_4h_guardian: {
      ar: `{guardianSalutation} 👋

⚠️ تنبيه: رصيد ساعات {childTitle} *{studentName}* قارب على الانتهاء.

🔋 الساعات المتبقية: *{remainingHours}* ساعة
📦 الباقة: {packageName}

لتجنب توقف الجلسات، بننصح حضرتك بتجديد الباقة قبل ما الرصيد ينفذ.

فريق Code School 💻`,
      en: `{guardianSalutation} 👋

⚠️ Heads-up: {childTitle} *{studentName}*'s credit hours are running low.

🔋 Remaining hours: *{remainingHours}*
📦 Package: {packageName}

To avoid any session interruption, we recommend renewing the package before the balance runs out.

Code School Team 💻`,
    },
    credit_low_balance_2h_student: {
      ar: `{salutation_ar} 🚨

🚨 تنبيه عاجل: رصيد ساعاتك أوشك على النفاذ.

🔋 الساعات المتبقية: *{remainingHours}* ساعة فقط
📦 الباقة: {packageName}

برجاء التواصل مع الإدارة فورًا لتجديد الباقة، عشان ما توقفش الجلسات.

فريق Code School 💻`,
      en: `{salutation_en} 🚨

🚨 Urgent: Your credit hours are almost exhausted.

🔋 Remaining hours: *{remainingHours}* only
📦 Package: {packageName}

Please contact the administration immediately to renew your package, so your sessions don't stop.

Code School Team 💻`,
    },
    credit_low_balance_2h_guardian: {
      ar: `{guardianSalutation} 🚨

🚨 تنبيه عاجل: رصيد ساعات {childTitle} *{studentName}* أوشك على النفاذ.

🔋 الساعات المتبقية: *{remainingHours}* ساعة فقط
📦 الباقة: {packageName}

برجاء التواصل مع الإدارة فورًا لتجديد الباقة، عشان ما توقفش جلسات {childTitle}.

فريق Code School 💻`,
      en: `{guardianSalutation} 🚨

🚨 Urgent: {childTitle} *{studentName}*'s credit hours are almost exhausted.

🔋 Remaining hours: *{remainingHours}* only
📦 Package: {packageName}

Please contact the administration immediately to renew the package, so {childTitle}'s sessions don't stop.

Code School Team 💻`,
    },

    // ═══════════════════════════════════════════════════════════
    // ✅ ADULTS — Attendance (بيبعت للطالب مباشرة)
    // ═══════════════════════════════════════════════════════════
    absence_notification_adult: {
      ar: `{studentSalutation}،

نود إعلامك بأنه تم تسجيل غيابك عن الحصة:

📘 الحصة: {sessionName}
📅 التاريخ: {date}
⏰ الوقت: {time}

يرجى التواصل معنا في حال وجود أي استفسار.
فريق Code School 💻`,
      en: `{studentSalutation},

We would like to inform you that your absence has been recorded for the session:

📘 Session: {sessionName}
📅 Date: {date}
⏰ Time: {time}

Please contact us if you have any questions.
Code School Team 💻`,
    },
    late_notification_adult: {
      ar: `{studentSalutation}،

نود إعلامك بأنه تم تسجيل وصولك متأخراً للحصة:

📘 الحصة: {sessionName}
📅 التاريخ: {date}

يرجى الحرص على المواعيد في المرات القادمة.
فريق Code School 💻`,
      en: `{studentSalutation},

We would like to inform you that your late arrival has been recorded for the session:

📘 Session: {sessionName}
📅 Date: {date}

Please ensure punctuality in future sessions.
Code School Team 💻`,
    },
    excused_notification_adult: {
      ar: `{studentSalutation}،

تم تسجيل غيابك بعذر عن الحصة:

📘 الحصة: {sessionName}
📅 التاريخ: {date}

فريق Code School 💻`,
      en: `{studentSalutation},

Your absence has been recorded as excused for the session:

📘 Session: {sessionName}
📅 Date: {date}

Code School Team 💻`,
    },

    // ═══════════════════════════════════════════════════════════
    // ✅ ADULTS — Reminders (Online)
    // ═══════════════════════════════════════════════════════════
    reminder_24h_adult: {
      ar: `{studentSalutation} 👋

تذكير: حصتك *{sessionName}* بكرة إن شاء الله ✨

📘 الحصة: {sessionName}
📅 التاريخ: {date}
⏰ الوقت: {time}
🔗 لينك الحصة:
{meetingLink}

💡 ياريت تتأكد إن اللاب مشحون، النت مستقر، والكاميرا جاهزة 👍

متحمسين نشوفك بكرة 💻🚀
فريق Code School`,
      en: `{studentSalutation} 👋

Just a reminder that your session *{sessionName}* is tomorrow ✨

📘 Session: {sessionName}
📅 Date: {date}
⏰ Time: {time}
🔗 Meeting Link:
{meetingLink}

💡 Please make sure your laptop is charged, internet is stable, and camera is ready 👍

Excited to see you tomorrow 💻🚀
Code School Team`,
    },
    reminder_15min_adult: {
      ar: `{studentSalutation} 👋

⏳ تذكير: حصتك *{sessionName}* هتبدأ خلال *15 دقيقة* الساعة {time} ⏰

🔗 رابط الحصة:
{meetingLink}

Code School 💻`,
      en: `{studentSalutation} 👋

⏳ Reminder: Your session *{sessionName}* starts in *15 minutes* at {time} ⏰

🔗 Meeting link:
{meetingLink}

Code School 💻`,
    },

    // ═══════════════════════════════════════════════════════════
    // ✅ ADULTS — Reminders (Offline)
    // ═══════════════════════════════════════════════════════════
    reminder_24h_offline_adult: {
      ar: `{studentSalutation} 👋

تذكير: حصتك *{sessionName}* بكرة إن شاء الله ✨

📅 التاريخ: {date}
⏰ الوقت: {time}

📍 المكان: {placeName}
📌 العنوان: {address}
🗺️ اللوكيشن على الخريطة:
{mapsLink}

منتظرينك في الميعاد 💻
Code School`,
      en: `{studentSalutation} 👋

Reminder: Your session *{sessionName}* is tomorrow ✨

📅 Date: {date}
⏰ Time: {time}

📍 Location: {placeName}
📌 Address: {address}
🗺️ Location on Maps:
{mapsLink}

See you there 💻
Code School`,
    },
    reminder_30min_offline_adult: {
      ar: `{studentSalutation} 👋

⏰ فاضل 30 دقيقة على بداية الحصة *{sessionName}*

📍 المكان: {placeName}
🗺️ {mapsLink}

يلا استعد للنزول 👍
Code School 💻`,
      en: `{studentSalutation} 👋

⏰ 30 minutes left until *{sessionName}*

📍 Location: {placeName}
🗺️ {mapsLink}

Get ready to head out 👍
Code School 💻`,
    },

    // ═══════════════════════════════════════════════════════════
    // ✅ ADULTS — Evaluation (بيبعت للطالب مباشرة)
    // ═══════════════════════════════════════════════════════════
    evaluation_pass_adult: {
      ar: `{studentSalutation}،

تقرير الحصة 📃✨
📆 التاريخ : {sessionDate}
📑 رقم الحصة : {sessionNumber}
⏱️ مدة الحصة : ساعتين
👥 الحضور : {attendanceStatus}
📊 تقييم الأداء :
⭐ الالتزام والتركيز : {starsCommitment}
⭐ مستوى الاستيعاب : {starsUnderstanding}
⭐ تنفيذ المهام : {starsTaskExecution}
⭐ المشاركة داخل الحصة : {starsParticipation}
📝 تعليق المدرب :
{instructorComment}
🔢 عدد الحصص المنتهية : {completedSessions}
{recordingLink}
🏆 النتيجة : {evaluationDecision}
🙏 شكراً لثقتك في Code School
📞 للتواصل : +2 011 40 474 129`,
      en: `{studentSalutation},

Session Report 📃✨
📆 Date : {sessionDate}
📑 Session No. : {sessionNumber}
⏱️ Duration : 2 hours
👥 Attendance : {attendanceStatus}
📊 Performance Evaluation :
⭐ Commitment & Focus : {starsCommitment}
⭐ Understanding Level : {starsUnderstanding}
⭐ Task Execution : {starsTaskExecution}
⭐ Class Participation : {starsParticipation}
📝 Instructor's Comment :
{instructorComment}
🔢 Sessions Completed : {completedSessions}
{recordingLink}
🏆 Result : {evaluationDecision}
🙏 Thank you for trusting Code School
📞 Contact : +2 011 40 474 129`,
    },
    evaluation_review_adult: {
      ar: `{studentSalutation}،

تقرير الحصة 📃✨
📆 التاريخ : {sessionDate}
📑 رقم الحصة : {sessionNumber}
⏱️ مدة الحصة : ساعتين
👥 الحضور : {attendanceStatus}
📊 تقييم الأداء :
⭐ الالتزام والتركيز : {starsCommitment}
⭐ مستوى الاستيعاب : {starsUnderstanding}
⭐ تنفيذ المهام : {starsTaskExecution}
⭐ المشاركة داخل الحصة : {starsParticipation}
📝 تعليق المدرب :
{instructorComment}
🔢 عدد الحصص المنتهية : {completedSessions}
{recordingLink}
🏆 النتيجة : {evaluationDecision}
🙏 شكراً لثقتك في Code School
📞 للتواصل : +2 011 40 474 129`,
      en: `{studentSalutation},

Session Report 📃✨
📆 Date : {sessionDate}
📑 Session No. : {sessionNumber}
⏱️ Duration : 2 hours
👥 Attendance : {attendanceStatus}
📊 Performance Evaluation :
⭐ Commitment & Focus : {starsCommitment}
⭐ Understanding Level : {starsUnderstanding}
⭐ Task Execution : {starsTaskExecution}
⭐ Class Participation : {starsParticipation}
📝 Instructor's Comment :
{instructorComment}
🔢 Sessions Completed : {completedSessions}
{recordingLink}
🏆 Result : {evaluationDecision}
🙏 Thank you for trusting Code School
📞 Contact : +2 011 40 474 129`,
    },
    evaluation_repeat_adult: {
      ar: `{studentSalutation}،

تقرير الحصة 📃✨
📆 التاريخ : {sessionDate}
📑 رقم الحصة : {sessionNumber}
⏱️ مدة الحصة : ساعتين
👥 الحضور : {attendanceStatus}
📊 تقييم الأداء :
⭐ الالتزام والتركيز : {starsCommitment}
⭐ مستوى الاستيعاب : {starsUnderstanding}
⭐ تنفيذ المهام : {starsTaskExecution}
⭐ المشاركة داخل الحصة : {starsParticipation}
📝 تعليق المدرب :
{instructorComment}
🔢 عدد الحصص المنتهية : {completedSessions}
{recordingLink}
🏆 النتيجة : {evaluationDecision}
🙏 شكراً لثقتك في Code School
📞 للتواصل : +2 011 40 474 129`,
      en: `{studentSalutation},

Session Report 📃✨
📆 Date : {sessionDate}
📑 Session No. : {sessionNumber}
⏱️ Duration : 2 hours
👥 Attendance : {attendanceStatus}
📊 Performance Evaluation :
⭐ Commitment & Focus : {starsCommitment}
⭐ Understanding Level : {starsUnderstanding}
⭐ Task Execution : {starsTaskExecution}
⭐ Class Participation : {starsParticipation}
📝 Instructor's Comment :
{instructorComment}
🔢 Sessions Completed : {completedSessions}
{recordingLink}
🏆 Result : {evaluationDecision}
🙏 Thank you for trusting Code School
📞 Contact : +2 011 40 474 129`,
    },
  };

  const noSuffixTypes = [
    "absence_notification",
    "late_notification",
    "excused_notification",
    "guardian_notification",
    "student_welcome",
    "absence_notification_adult",
    "late_notification_adult",
    "excused_notification_adult",
  ];

  let templateKey;
  if (noSuffixTypes.includes(templateType)) {
    templateKey = templateType;
  } else if (templateType.endsWith("_adult")) {
    // ✅ القوالب اللي فيها _adult بتتاخد زي ما هي
    templateKey = templateType;
  } else {
    const baseKey = templateType
      .replace(/_guardian$/, "")
      .replace(/_student$/, "");
    templateKey =
      recipientType === "student"
        ? `${baseKey}_student`
        : `${baseKey}_guardian`;
  }

  const template = templates[templateKey];
  if (!template) {
    console.log(`⚠️ No fallback template found for key: ${templateKey}`);
    return "";
  }
  return template[language] || template.ar || "";
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ Dynamic variable resolver
// أي متغير نصي في الداتابيز (مجموعات: student / guardian / common) ومش متعالج
// في الكود، بيتحسب أوتوماتيك حسب genderType واللغة.
// ═══════════════════════════════════════════════════════════════════════════
const AUTO_RESOLVE_GROUPS = ["student", "guardian", "common"];
const AUTO_RESOLVE_SKIP_KEYS = ["decision"]; // متغيرات بتتحسب وقت التقييم، مش نص ثابت

function resolveDbVariableValue(v, lang, ctx) {
  const { isMale, isFather } = ctx;
  const pick = (a, b) => (a || "").trim() || (b || "").trim() || "";

  if (v.hasGender) {
    if (v.genderType === "student" || v.genderType === "instructor") {
      return lang === "ar"
        ? pick(isMale ? v.valueMaleAr : v.valueFemaleAr, v.valueAr)
        : pick(isMale ? v.valueMaleEn : v.valueFemaleEn, v.valueEn);
    }
    if (v.genderType === "guardian") {
      return lang === "ar"
        ? pick(isFather ? v.valueFatherAr : v.valueMotherAr, v.valueAr)
        : pick(isFather ? v.valueFatherEn : v.valueMotherEn, v.valueEn);
    }
  }
  return lang === "ar" ? pick(v.valueAr, "") : pick(v.valueEn, "");
}

export async function prepareStudentVariables(
  student,
  group,
  session = null,
  extra = {},
) {
  const language = student.communicationPreferences?.preferredLanguage || "ar";
  const gender = (student.personalInfo?.gender || "male").toLowerCase().trim();
  const relationship = (student.guardianInfo?.relationship || "father")
    .toLowerCase()
    .trim();
  const isMale = gender !== "female";
  const isFather = relationship !== "mother";
  const genderCtx = { studentGender: gender, guardianType: relationship };

  const isAdult = student.studentType === "adults";

  const dbVars = await fetchDbVars(genderCtx);

  function resolveVar(key, lang) {
    const v = dbVars[key];
    if (!v) return null;
    if (v.hasGender) {
      if (v.genderType === "student") {
        return lang === "ar"
          ? (isMale ? v.valueMaleAr : v.valueFemaleAr) || v.valueAr || null
          : (isMale ? v.valueMaleEn : v.valueFemaleEn) || v.valueEn || null;
      }
      if (v.genderType === "guardian") {
        return lang === "ar"
          ? (isFather ? v.valueFatherAr : v.valueMotherAr) || v.valueAr || null
          : (isFather ? v.valueFatherEn : v.valueMotherEn) || v.valueEn || null;
      }
      if (v.genderType === "instructor") {
        return lang === "ar"
          ? (isMale ? v.valueMaleAr : v.valueFemaleAr) || v.valueAr || null
          : (isMale ? v.valueMaleEn : v.valueFemaleEn) || v.valueEn || null;
      }
    }
    return lang === "ar" ? v.valueAr || null : v.valueEn || null;
  }

  // ── الأسماء (لكل لغة) ──
  const studentNameFor = (l) =>
    l === "ar"
      ? student.personalInfo?.nickname?.ar?.trim() ||
        student.personalInfo?.fullName?.split(" ")[0] ||
        "الطالب"
      : student.personalInfo?.nickname?.en?.trim() ||
        student.personalInfo?.fullName?.split(" ")[0] ||
        "Student";

  const guardianNameFor = (l) =>
    l === "ar"
      ? student.guardianInfo?.nickname?.ar?.trim() ||
        student.guardianInfo?.name?.split(" ")[0] ||
        "ولي الأمر"
      : student.guardianInfo?.nickname?.en?.trim() ||
        student.guardianInfo?.name?.split(" ")[0] ||
        "Guardian";

  const studentFirstName = studentNameFor(language);
  const guardianFirstName = guardianNameFor(language);

  // ✅ كل مفتاح تحية (مثلاً guardianSalutation_ar) يقرأ قيمته "هو" من الداتابيز،
  // ولو مش موجود يرجع للقيمة القديمة (fallback) — فمفيش رسالة قديمة بتتغير.
  const buildOwnSal = (key, lang, name, tokenPattern, fallback) => {
    const own = resolveVar(key, lang);
    if (!own) return fallback;
    const hasToken = new RegExp(`\\{(${tokenPattern})\\}`);
    const allTokens = new RegExp(`\\{(${tokenPattern})\\}`, "g");
    return hasToken.test(own) ? own.replace(allTokens, name) : `${own} ${name}`;
  };

  // ── {salutation_ar} / {salutation_en}: للقوالب القديمة (سيبناها زي ما هي) ──
  const salutationBase_ar =
    resolveVar("salutation_ar", "ar") ||
    (isMale ? "عزيزي الطالب" : "عزيزتي الطالبة");
  const salutationBase_en = resolveVar("salutation_en", "en") || "Dear";
  const salutation_ar = `${salutationBase_ar} ${studentNameFor("ar")}`;
  const salutation_en = `${salutationBase_en} ${studentNameFor("en")}`;

  // ── {studentSalutation}: من المتغير المحفوظ باسم studentSalutation ──
  const buildStudentSal = (l) => {
    const name = studentNameFor(l);
    const fromDb = resolveVar("studentSalutation", l);
    if (fromDb) {
      return /\{(studentName|name)\}/.test(fromDb)
        ? fromDb.replace(/\{(studentName|name)\}/g, name)
        : `${fromDb} ${name}`;
    }
    const base = l === "ar" ? salutationBase_ar : salutationBase_en;
    return `${base} ${name}`;
  };

  // ── {guardianSalutation}: من المتغير المحفوظ باسم guardianSalutation ──
  const buildGuardianSal = (l) => {
    const name = guardianNameFor(l);
    const fromDb = resolveVar("guardianSalutation", l);
    if (fromDb) {
      return /\{guardianName\}/.test(fromDb)
        ? fromDb.replace(/\{guardianName\}/g, name)
        : `${fromDb} ${name}`;
    }
    const base =
      resolveVar(
        l === "ar" ? "guardianSalutation_ar" : "guardianSalutation_en",
        l,
      ) ||
      (l === "ar"
        ? isFather
          ? "عزيزي الأستاذ"
          : "عزيزتي السيدة"
        : isFather
          ? "Dear Mr."
          : "Dear Mrs.");
    return `${base} ${name}`;
  };

  const studentSalutation_ar_legacy = buildStudentSal("ar");
  const studentSalutation_en_legacy = buildStudentSal("en");
  const studentSalutation =
    language === "ar" ? studentSalutation_ar_legacy : studentSalutation_en_legacy;

  // ✅ studentSalutation_ar/_en: لو ليهم قيمة في الداتابيز بنقراها، وإلا القديم
  const studentSalutation_ar = buildOwnSal(
    "studentSalutation_ar",
    "ar",
    studentNameFor("ar"),
    "studentName|name",
    studentSalutation_ar_legacy,
  );
  const studentSalutation_en = buildOwnSal(
    "studentSalutation_en",
    "en",
    studentNameFor("en"),
    "studentName|name",
    studentSalutation_en_legacy,
  );

  const guardianSalutation_ar_legacy = buildGuardianSal("ar");
  const guardianSalutation_en_legacy = buildGuardianSal("en");
  const guardianSalutation = isAdult
    ? ""
    : language === "ar"
      ? guardianSalutation_ar_legacy
      : guardianSalutation_en_legacy;

  // ✅ guardianSalutation_ar/_en: بيقرأوا قيمتهم "هما" من الداتابيز (دي بتاعت الاكتمال)
  const guardianSalutation_ar = buildOwnSal(
    "guardianSalutation_ar",
    "ar",
    guardianNameFor("ar"),
    "guardianName",
    guardianSalutation_ar_legacy,
  );
  const guardianSalutation_en = buildOwnSal(
    "guardianSalutation_en",
    "en",
    guardianNameFor("en"),
    "guardianName",
    guardianSalutation_en_legacy,
  );

  const childTitleAr =
    resolveVar("childTitle", "ar") || (isMale ? "ابنك" : "ابنتك");
  const childTitleEn =
    resolveVar("childTitle", "en") || (isMale ? "your son" : "your daughter");
  const childTitle = isAdult
    ? ""
    : language === "ar"
      ? childTitleAr
      : childTitleEn;

  const sessionDate = session?.scheduledDate
    ? new Date(session.scheduledDate).toLocaleDateString(
        language === "ar" ? "ar-EG" : "en-US",
        { weekday: "long", year: "numeric", month: "long", day: "numeric" },
      )
    : language === "ar"
      ? "التاريخ"
      : "Date";

  const startDate = group?.schedule?.startDate
    ? new Date(group.schedule.startDate).toLocaleDateString(
        language === "ar" ? "ar-EG" : "en-US",
        { weekday: "long", year: "numeric", month: "long", day: "numeric" },
      )
    : "";

  const instructorNames = buildInstructorsNames(group?.instructors, language);
  const firstMeetingLink = await getFirstSessionMeetingLink(group?._id);

  const sessionShortName = session
    ? extractSessionShortName(session.title)
    : "";

  const isOffline =
    extra.isOffline === true || group?.deliveryMode === "offline";

  const loc = group?.locationDetails || {};
  const placeName = extra.placeName || loc.placeName || group?.location || "";
  const address = extra.address || loc.address || loc.extraDetails || "";
  let mapsLink = extra.mapsLink || "";

  if (isOffline && !mapsLink) {
    if (loc.lat != null && loc.lng != null) {
      mapsLink = `https://www.google.com/maps?q=${loc.lat},${loc.lng}`;
    } else if (address) {
      mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    } else if (placeName) {
      mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeName)}`;
    }
  }

  const sessionLocationBlock =
    isOffline && (placeName || address || mapsLink)
      ? `📍 المكان: ${placeName}\n📌 العنوان: ${address}${mapsLink ? `\n🗺️ اللوكيشن: ${mapsLink}` : ""}`
      : "";

  const variables = {
    // Student
    studentSalutation,
    studentSalutation_ar,
    studentSalutation_en,
    salutation_ar,
    salutation_en,
    studentName: studentFirstName,
    studentFullName: student.personalInfo?.fullName || "",
    studentGender:
      language === "ar"
        ? isMale
          ? "الابن"
          : "الابنة"
        : isMale
          ? "son"
          : "daughter",

    // ✅ متغيرات الأسماء بالـ suffix — قيمتها من بيانات الطالب الحقيقية
    // (قيم الداتابيز لها مجرد أمثلة فمنعالجهاش أوتوماتيك)
    studentName_ar: studentNameFor("ar"),
    studentName_en: studentNameFor("en"),
    name_ar: studentNameFor("ar"),
    name_en: studentNameFor("en"),
    fullName: student.personalInfo?.fullName || "",
    fullStudentName: student.personalInfo?.fullName || "",

    // ✅ الابن/الابنة — من الداتابيز حسب جنس الطالب
    studentGender_ar:
      resolveVar("studentGender_ar", "ar") || (isMale ? "الابن" : "الابنة"),
    studentGender_en:
      resolveVar("studentGender_en", "en") || (isMale ? "son" : "daughter"),

    // Guardian — لو adult → فاضية
    guardianSalutation: isAdult ? "" : guardianSalutation,
    guardianSalutation_ar: isAdult ? "" : guardianSalutation_ar,
    guardianSalutation_en: isAdult ? "" : guardianSalutation_en,
    salutation: isAdult ? studentSalutation : guardianSalutation,
    guardianName: isAdult ? "" : guardianFirstName,
    guardianFullName: isAdult ? "" : student.guardianInfo?.name || "",
    childTitle: isAdult ? "" : childTitle,

    // Group / Course
    groupName: group?.name || "",
    groupCode: group?.code || "",
    courseName: group?.courseSnapshot?.title || group?.courseId?.title || "",
    startDate,
    timeFrom: group?.schedule?.timeFrom || "",
    timeTo: group?.schedule?.timeTo || "",
    instructor: instructorNames,
    enrollmentNumber: student.enrollmentNumber || "",

    // Location / Link
    firstMeetingLink: isOffline ? "" : firstMeetingLink || "",
    meetingLink: isOffline ? "" : firstMeetingLink || "",
    placeName: isOffline ? placeName : "",
    address: isOffline ? address : "",
    mapsLink: isOffline ? mapsLink : "",
    sessionLocationBlock: isOffline ? sessionLocationBlock : "",
    isOffline,

    isAdult,
  };

  if (session) {
    Object.assign(variables, {
      sessionName: sessionShortName || session.title || "",
      sessionFullTitle: session.title || "",
      sessionDescription: session.description || "",
      sessionNumber: session.sessionNumber || "",
      date: sessionDate,
      time: `${session.startTime || ""} - ${session.endTime || ""}`,
      ...(isOffline
        ? {}
        : { meetingLink: session.meetingLink || firstMeetingLink || "" }),
    });
  }

  if (extra.newDate) {
    variables.newDate = new Date(extra.newDate).toLocaleDateString(
      language === "ar" ? "ar-EG" : "en-US",
      { weekday: "long", year: "numeric", month: "long", day: "numeric" },
    );
  }
  if (extra.newTime) variables.newTime = extra.newTime;

  if (extra.attendanceStatus) {
    const statusTextMap = {
      ar: {
        absent: isMale ? "غائب" : "غائبة",
        late: isMale ? "متأخر" : "متأخرة",
        excused: isMale ? "معذور" : "معذورة",
        present: isMale ? "حاضر" : "حاضرة",
      },
      en: {
        absent: "Absent",
        late: "Late",
        excused: "Excused",
        present: "Present",
      },
    };
    const statusText =
      (statusTextMap[language] || statusTextMap.ar)[extra.attendanceStatus] ||
      extra.attendanceStatus;

    variables.status = statusText;
    variables.attendanceStatus = statusText;
  }

  if (extra.attendanceNotes) variables.notes = extra.attendanceNotes;
  if (extra.feedbackLink) variables.feedbackLink = extra.feedbackLink;
  if (extra.moduleTitle) variables.moduleTitle = extra.moduleTitle;
  if (extra.moduleDescription)
    variables.moduleDescription = extra.moduleDescription;

  // ═══════════════════════════════════════════════════════════════════════
  // ✅ DYNAMIC: أي متغير جديد في الداتابيز (student / guardian / common)
  // ومش متعالج فوق، يتحسب أوتوماتيك حسب النوع (ابن/ابنة، أب/أم) واللغة.
  // المتغيرات اللي الكود عالجها فوق مبتتلمسش.
  // ═══════════════════════════════════════════════════════════════════════
  for (const [key, v] of Object.entries(dbVars)) {
    if (key in variables) continue;
    if (AUTO_RESOLVE_SKIP_KEYS.includes(key)) continue;
    if (!AUTO_RESOLVE_GROUPS.includes(v.group)) continue;

    // اللغة من suffix المفتاح (_ar / _en) لو موجود، وإلا لغة الطالب
    const keyLang = key.endsWith("_ar")
      ? "ar"
      : key.endsWith("_en")
        ? "en"
        : language;

    let value = resolveDbVariableValue(v, keyLang, { isMale, isFather });
    if (!value) continue;

    value = value
      .replace(/\{(studentName|name)\}/g, studentNameFor(keyLang))
      .replace(/\{guardianName\}/g, guardianNameFor(keyLang));

    // متغيرات ولي الأمر تتفرّغ للبالغين (زي باقي الكود)
    if (isAdult && v.genderType === "guardian") value = "";

    variables[key] = value;
  }

  return { variables, language, gender, relationship, isAdult };
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ prepareInstructorVariables — EXPORTED (يستخدمها makeupAutomation كمان)
// ═══════════════════════════════════════════════════════════════════════════
export async function prepareInstructorVariables(
  instructor,
  group,
  session = null,
) {
  const lang = instructor.language || "ar";
  const gender = instructor.gender || "male";
  const isMale = gender !== "female";

  const dbVars = await fetchDbVars({
    instructorGender: gender,
    studentGender: "male",
    guardianType: "father",
  });

  function resolveVar(key) {
    const v = dbVars[key];
    if (!v) return null;
    if (v.hasGender && v.genderType === "instructor") {
      return lang === "ar"
        ? (isMale ? v.valueMaleAr : v.valueFemaleAr) || v.valueAr || null
        : (isMale ? v.valueMaleEn : v.valueFemaleEn) || v.valueEn || null;
    }
    return lang === "ar" ? v.valueAr || null : v.valueEn || null;
  }

  const instructorFirstName = instructor.name?.split(" ")[0] || "";

  const salutationBase =
    resolveVar("instructorSalutation") ||
    (lang === "ar"
      ? isMale
        ? "عزيزي الأستاذ"
        : "عزيزتي الأستاذة"
      : isMale
        ? "Dear Mr."
        : "Dear Ms.");

  const instructorSalutation = `${salutationBase} ${instructorFirstName}`;

  const sessionDate = session?.scheduledDate
    ? new Date(session.scheduledDate).toLocaleDateString(
        lang === "ar" ? "ar-EG" : "en-US",
        { weekday: "long", year: "numeric", month: "long", day: "numeric" },
      )
    : "";

  const sessionShortName = session
    ? extractSessionShortName(session.title)
    : "";

  const variables = {
    instructorSalutation,
    salutation: instructorSalutation,
    instructorName: instructorFirstName,
    instructorFullName: instructor.name || "",
    groupName: group?.name || "",
    groupCode: group?.code || "",
    courseName: group?.courseSnapshot?.title || group?.courseId?.title || "",
    startDate: group?.schedule?.startDate
      ? new Date(group.schedule.startDate).toLocaleDateString(
          lang === "ar" ? "ar-EG" : "en-US",
          { weekday: "long", year: "numeric", month: "long", day: "numeric" },
        )
      : "",
    timeFrom: group?.schedule?.timeFrom || "",
    timeTo: group?.schedule?.timeTo || "",
    studentCount: group?.currentStudentsCount || group?.students?.length || 0,
  };

  if (session) {
    Object.assign(variables, {
      sessionName: sessionShortName || session.title || "",
      sessionFullTitle: session.title || "",
      sessionDescription: session.description || "",
      sessionNumber: session.sessionNumber || "",
      date: sessionDate,
      time: `${session.startTime || ""} - ${session.endTime || ""}`,
      meetingLink: session.meetingLink || "",
      username: session.meetingCredentials?.username || "",
      password: session.meetingCredentials?.password || "",
    });
  }

  return { variables, language: lang, gender };
}

export async function sendInstructorSessionReminder(
  sessionId,
  reminderType,
  metadata = {},
) {
  try {
    console.log(`\n🎯 Instructor Session Reminder ==========`);
    console.log(`📋 Session: ${sessionId} | Type: ${reminderType}`);

    const session = await Session.findById(sessionId)
      .populate("groupId")
      .lean();
    if (!session) throw new Error("Session not found");

    const holdCheck = await canSessionSendMessages(sessionId);
    if (!holdCheck.ok) {
      console.log(
        `⏭️ [HOLD GUARD] sendInstructorSessionReminder skipped — ${holdCheck.reason}`,
      );
      return {
        success: false,
        reason: holdCheck.reason,
        successCount: 0,
        failCount: 0,
        results: [],
      };
    }

    const group = await Group.findById(session.groupId._id || session.groupId)
      .populate("instructors.userId", "name email gender language profile")
      .lean();
    if (!group) throw new Error("Group not found");

    if (!group.instructors || group.instructors.length === 0) {
      return { success: false, reason: "no_instructors" };
    }

    const WhatsAppTemplateInstructor = (
      await import("../models/WhatsAppTemplateInstructor")
    ).default;

    const is24h = reminderType === "24hours";
    const dbTemplateType = is24h ? "reminder_24h" : "reminder_15min";

    const dbTemplate = await WhatsAppTemplateInstructor.findOne({
      templateType: dbTemplateType,
      isActive: true,
    }).lean();

    let successCount = 0;
    let failCount = 0;
    const results = [];

    for (const instructorEntry of group.instructors) {
      const instructor = instructorEntry.userId;
      if (!instructor?._id) {
        failCount++;
        continue;
      }

      const instructorPhone = instructor.profile?.phone?.trim();
      if (!instructorPhone) {
        failCount++;
        results.push({
          instructorId: instructor._id,
          status: "skipped",
          reason: "no_phone",
        });
        continue;
      }

      try {
        const { variables, language } = await prepareInstructorVariables(
          instructor,
          group,
          session,
        );

        let messageContent = "";
        if (dbTemplate) {
          messageContent =
            language === "ar"
              ? dbTemplate.contentAr || dbTemplate.content || ""
              : dbTemplate.contentEn || dbTemplate.contentAr || "";
        } else {
          if (is24h) {
            messageContent =
              language === "ar"
                ? `{instructorSalutation} 👋\nحبيت أفكرك إن ميعادنا بكرة إن شاء الله ✨\n\n📘 الـ Session: {sessionName}\n📝 وصف السيشن: {sessionDescription}\n📅 التاريخ: {date}\n⏰ الوقت: {time}\n🔗 لينك الحصة:\n{meetingLink}\n\n🔐 بيانات الدخول:\n👤 Username: {username}\n🔑 Password: {password}\n\n👥 المجموعة: {groupName}\n🔢 عدد الطلاب: {studentCount}\n\nمتحمسين نشوفك بكرة 💻🚀\nفريق Code School`
                : `{instructorSalutation} 👋\nJust a reminder that our session is tomorrow, God willing ✨\n\n📘 Session: {sessionName}\n📝 Overview: {sessionDescription}\n📅 Date: {date}\n⏰ Time: {time}\n🔗 Meeting Link:\n{meetingLink}\n\n🔐 Login Details:\n👤 Username: {username}\n🔑 Password: {password}\n\n👥 Group: {groupName}\n🔢 Students: {studentCount}\n\nCan't wait to see you tomorrow 💻🚀\nCode School Team`;
          } else {
            messageContent =
              language === "ar"
                ? `{instructorSalutation} 👋\nحبيت أفكرك إن ميعادنا هيبدأ خلال *15 دقيقة* إن شاء الله ✨\n\n📘 الـ Session: {sessionName}\n📝 وصف السيشن: {sessionDescription}\n⏰ الوقت: {time}\n🔗 لينك الحصة:\n{meetingLink}\n\n🔐 بيانات الدخول:\n👤 Username: {username}\n🔑 Password: {password}\n\n👥 المجموعة: {groupName}\n\nمتحمسين نشوفك دلوقتي 💻🚀\nفريق Code School`
                : `{instructorSalutation} 👋\nJust a reminder that our session starts in *15 minutes*, God willing ✨\n\n📘 Session: {sessionName}\n📝 Overview: {sessionDescription}\n⏰ Time: {time}\n🔗 Meeting Link:\n{meetingLink}\n\n🔐 Login Details:\n👤 Username: {username}\n🔑 Password: {password}\n\n👥 Group: {groupName}\n\nCan't wait to see you now 💻🚀\nCode School Team`;
          }
        }

        const finalMessage = replaceVariables(messageContent, variables);

        const preparedPhone =
          wapilotService.preparePhoneNumber(instructorPhone);
        if (!preparedPhone) throw new Error("Invalid phone number");

        // ✅ بيبعت + بيسجّل في notificationHistory مع الـ instance
        const sendResult = await wapilotService.sendAndLogUserMessage({
          userId: instructor._id,
          phoneNumber: preparedPhone,
          messageContent: finalMessage,
          messageType: is24h
            ? "reminder_24h_instructor"
            : "reminder_15min_instructor",
          language,
          metadata: { groupId: group._id, groupName: group.name },
          instance: "main",
        });

        if (sendResult?.success) {
          successCount++;
          results.push({
            instructorId: instructor._id,
            instructorName: instructor.name,
            status: "sent",
            language,
          });
        } else {
          throw new Error(sendResult?.error || "Send failed");
        }
      } catch (err) {
        failCount++;
        results.push({
          instructorId: instructor._id,
          instructorName: instructor.name,
          status: "failed",
          reason: err.message,
        });
        console.error(`❌ Failed for ${instructor.name}:`, err.message);
      }
    }

    return { success: successCount > 0, successCount, failCount, results };
  } catch (error) {
    console.error("❌ Error in sendInstructorSessionReminder:", error);
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ sendLowBalanceAlerts
// ✅ FIX: تتبع نجاح/فشل كل مستلم فعلياً + تحديث عداد lowBalanceAlertsSent
//         (logLowBalanceAlert مكانتش موجودة في Student schema)
// ═══════════════════════════════════════════════════════════════════════════
export async function sendLowBalanceAlerts(students, sessionId = null) {
  try {
    console.log(
      `\n📤 Sending low balance alerts to ${students.length} students`,
    );

    let sessionGroup = null;
    if (sessionId) {
      const holdCheck = await canSessionSendMessages(sessionId);
      if (!holdCheck.ok) {
        console.warn(
          `⏭️ [HOLD GUARD] sendLowBalanceAlerts skipped — ${holdCheck.reason} (session ${sessionId})`,
        );
        return {
          success: true,
          sentCount: 0,
          failCount: 0,
          reason: holdCheck.reason,
          results: students.map(({ student }) => ({
            studentId: student?._id,
            status: "skipped",
            reason: holdCheck.reason,
          })),
        };
      }
      sessionGroup = holdCheck.group || null;
    }

    let successCount = 0;
    let failCount = 0;
    const results = [];

    // helper: يبعت رسالة ويرجّع نتيجة حقيقية
    const sendOne = async ({ student, phone, content, type, language, metadata }) => {
      try {
        const res = await wapilotService.sendAndLogMessage({
          studentId: student._id,
          phoneNumber: phone,
          messageContent: content,
          messageType: type,
          language,
          metadata,
        });
        return {
          ok: !!res?.success,
          error: res?.success ? null : res?.error || "send_failed",
        };
      } catch (err) {
        console.error(
          `❌ Credit alert (${type}) failed for ${student._id}:`,
          err.message,
        );
        return { ok: false, error: err.message };
      }
    };

    for (const { student, remainingHours, alertType } of students) {
      try {
        const isAdult = student.studentType === "adults";

        const canSend = await canSendMessageForLowBalance(student);
        if (!canSend) {
          failCount++;
          results.push({
            studentId: student._id,
            status: "skipped",
            reason: "not_eligible",
          });
          continue;
        }

        const studentPhone = student.personalInfo?.whatsappNumber;
        const guardianPhone = isAdult
          ? null
          : student.guardianInfo?.whatsappNumber || student.guardianInfo?.phone;

        if (!studentPhone && !guardianPhone) {
          failCount++;
          results.push({
            studentId: student._id,
            status: "skipped",
            reason: "no_numbers",
          });
          continue;
        }

        let group = sessionGroup;
        if (!group) {
          const groupId = student.academicInfo?.groupIds?.[0];
          if (groupId) group = await Group.findById(groupId).lean();
        }

        if (
          group?.isArchived ||
          (group && isStudentPausedInGroup(student, group._id))
        ) {
          failCount++;
          results.push({
            studentId: student._id,
            status: "skipped",
            reason: group?.isArchived ? "group_archived" : "student_paused",
          });
          continue;
        }

        const { variables: baseVariables, language } =
          await prepareStudentVariables(student, group || {}, null, {});

        const templateKey = alertType || (remainingHours <= 0 ? "2h" : "4h");
        const isCritical = templateKey === "2h";

        const studentTemplateType = `credit_low_balance_${templateKey}_student`;
        const guardianTemplateType = `credit_low_balance_${templateKey}_guardian`;

        const packageName =
          student.creditSystem?.currentPackage?.packageName ||
          student.creditSystem?.currentPackage?.packageType ||
          (language === "ar" ? "الباقة" : "Package");

        const variables = {
          ...baseVariables,
          remainingHours: String(remainingHours),
          packageName,
        };

        const sent = { student: null, guardian: null };

        // ── Student message ──
        if (studentPhone) {
          const tpl = await getMessageTemplate(
            studentTemplateType,
            language,
            "student",
          );
          sent.student = await sendOne({
            student,
            phone: studentPhone,
            content: replaceVariables(tpl.content, variables),
            type: studentTemplateType,
            language,
            metadata: {
              remainingHours,
              alertType: isCritical ? "critical_2h" : "low_balance_4h",
              recipientType: "student",
              studentName: baseVariables.studentName,
              packageName,
              threshold: templateKey,
              isAdult,
            },
          });
        }

        // ── Guardian message — يتخطى للـ adults ──
        if (guardianPhone) {
          const tpl = await getMessageTemplate(
            guardianTemplateType,
            language,
            "guardian",
          );
          sent.guardian = await sendOne({
            student,
            phone: guardianPhone,
            content: replaceVariables(tpl.content, variables),
            type: guardianTemplateType,
            language,
            metadata: {
              remainingHours,
              alertType: isCritical ? "critical_2h" : "low_balance_4h",
              recipientType: "guardian",
              studentName: baseVariables.studentName,
              guardianName: baseVariables.guardianName,
              packageName,
              threshold: templateKey,
            },
          });
        } else if (isAdult) {
          console.log(
            `   ⏭️ [ADULT] Skipping guardian credit alert for ${student._id}`,
          );
        }

        const anyOk = !!(sent.student?.ok || sent.guardian?.ok);

        if (anyOk) {
          successCount++;
          // ✅ FIX: logLowBalanceAlert مش موجودة في الـ schema، فبنزوّد العداد مباشرة
          try {
            await Student.updateOne(
              { _id: student._id },
              { $inc: { "creditSystem.stats.lowBalanceAlertsSent": 1 } },
            );
          } catch (e) {
            console.warn("⚠️ Could not bump lowBalanceAlertsSent:", e.message);
          }
        } else {
          failCount++;
        }

        results.push({
          studentId: student._id,
          status: anyOk ? "sent" : "failed",
          remainingHours,
          threshold: templateKey,
          isAdult,
          student: sent.student,
          guardian: sent.guardian,
        });
      } catch (error) {
        console.error(
          `❌ Error sending low balance alert to student ${student._id}:`,
          error,
        );
        failCount++;
        results.push({
          studentId: student._id,
          status: "failed",
          error: error.message,
        });
      }
    }

    return {
      success: successCount > 0,
      sentCount: successCount,
      failCount,
      results,
    };
  } catch (error) {
    console.error("❌ Error in sendLowBalanceAlerts:", error);
    return {
      success: false,
      error: error.message,
      sentCount: 0,
      failCount: students.length,
    };
  }
}

export async function canSendMessageForLowBalance(student) {
  if (!student) return false;

  const whatsappEnabled =
    student.communicationPreferences?.notificationChannels?.whatsapp;
  if (!whatsappEnabled) return false;

  if (
    !student.personalInfo?.whatsappNumber &&
    !student.guardianInfo?.whatsappNumber &&
    !student.guardianInfo?.phone
  ) {
    return false;
  }

  return true;
}

export async function disableZeroBalanceNotifications(
  zeroBalanceStudents,
  sessionId = null,
) {
  try {
    console.log(
      `\n🔕 Disabling notifications for ${zeroBalanceStudents.length} students with zero balance`,
    );

    // ✅ FIX: مبقاش فيه HOLD GUARD هنا لأن الدالة دي بقت بس بتعطّل قناة
    // الواتساب في قاعدة البيانات — مش بتبعت أي رسالة، فمفيش داعي نمنعها
    // بسبب Hold. الإرسال الفعلي عند وصول الرصيد للصفر بقى مسؤولية
    // sendLowBalanceAlerts (قالب "2h") بس.

    let successCount = 0;
    let failCount = 0;
    const results = [];

    for (const { student } of zeroBalanceStudents) {
      try {
        // ✅ FIX: بنعطّل قناة الواتساب بس، من غير إرسال أي رسالة "تم استنفاد
        // الرصيد" منفصلة — الرسالة الوحيدة اللي المفروض تتبعت عند وصول
        // الرصيد للصفر هي قالب credit_low_balance_2h (من sendLowBalanceAlerts)
        student.communicationPreferences.notificationChannels = {
          ...student.communicationPreferences.notificationChannels,
          whatsapp: false,
        };
        await student.save();

        successCount++;
        results.push({ studentId: student._id, status: "disabled" });
      } catch (error) {
        console.error(
          `❌ Error disabling notifications for student ${student._id}:`,
          error,
        );
        failCount++;
        results.push({
          studentId: student._id,
          status: "failed",
          error: error.message,
        });
      }
    }

    return {
      success: successCount > 0,
      disabledCount: successCount,
      failCount,
      results,
    };
  } catch (error) {
    console.error("❌ Error in disableZeroBalanceNotifications:", error);
    return {
      success: false,
      error: error.message,
      disabledCount: 0,
      failCount: zeroBalanceStudents.length,
    };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ replaceVariables — EXPORTED (يستخدمها makeupAutomation كمان)
// ═══════════════════════════════════════════════════════════════════════════
export function replaceVariables(message, variables) {
  if (!message) return message;
  let result = message;
  Object.entries(variables).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      const regex = new RegExp(`\\{${key}\\}`, "g");
      result = result.replace(regex, String(value));
    }
  });
  return result;
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ getTemplatesForEvent
// ✅ NEW:
//   - Pre-Attendance Ping (Offline فقط) — مشترك بين kids/adults للطالب
//   - Offline (24h + 30min) — separate for kids/adults
//   - Online (24h + 15min) — separate for kids/adults
// ═══════════════════════════════════════════════════════════════════════════
export async function getTemplatesForEvent(eventType, student, extraData = {}) {
  try {
    const language =
      student.communicationPreferences?.preferredLanguage || "ar";
    const gender = student.personalInfo?.gender || "male";
    const relationship = student.guardianInfo?.relationship || "father";
    const isAdult = student.studentType === "adults";

    let studentTemplateType = "";
    let guardianTemplateType = "";

    switch (eventType) {
      case "session_cancelled":
        studentTemplateType = "session_cancelled_student";
        guardianTemplateType = isAdult ? null : "session_cancelled_guardian";
        break;
      case "session_postponed":
        studentTemplateType = "session_postponed_student";
        guardianTemplateType = isAdult ? null : "session_postponed_guardian";
        break;

      // ─── Online Reminders ──────────────────────────────────────
      case "reminder_24h":
        studentTemplateType = isAdult
          ? "reminder_24h_adult"
          : "reminder_24h_student";
        guardianTemplateType = isAdult ? null : "reminder_24h_guardian";
        break;
      case "reminder_15min":
      case "reminder_1h":
        studentTemplateType = isAdult
          ? "reminder_15min_adult"
          : "reminder_15min_student";
        guardianTemplateType = isAdult ? null : "reminder_15min_guardian";
        break;

      // ─── Offline Reminders ─────────────────────────────────────
      case "reminder_24h_offline":
        studentTemplateType = isAdult
          ? "reminder_24h_offline_adult"
          : "reminder_24h_offline_student";
        guardianTemplateType = isAdult ? null : "reminder_24h_offline_guardian";
        break;
      case "reminder_30min_offline":
        studentTemplateType = isAdult
          ? "reminder_30min_offline_adult"
          : "reminder_30min_offline_student";
        guardianTemplateType = isAdult
          ? null
          : "reminder_30min_offline_guardian";
        break;

      // ─── ✅ Pre-Attendance Ping (Offline فقط) ──────────────────
      // الطالب: قالب واحد مشترك بين kids/adults
      // ولي الأمر: للـ kids بس
      case "pre_attendance_ping":
        studentTemplateType = "pre_attendance_ping_student";
        guardianTemplateType = isAdult ? null : "pre_attendance_ping_guardian";
        break;

      case "student_welcome":
        studentTemplateType = "student_welcome";
        guardianTemplateType = isAdult ? null : "guardian_notification";
        break;
      case "group_completion":
        studentTemplateType = "group_completion_student";
        guardianTemplateType = isAdult ? null : "group_completion_guardian";
        break;
      case "absence":
        studentTemplateType = isAdult ? "absence_notification_adult" : null;
        guardianTemplateType = isAdult ? null : "absence_notification";
        break;
      case "late":
        studentTemplateType = isAdult ? "late_notification_adult" : null;
        guardianTemplateType = isAdult ? null : "late_notification";
        break;
      case "excused":
        studentTemplateType = isAdult ? "excused_notification_adult" : null;
        guardianTemplateType = isAdult ? null : "excused_notification";
        break;
      case "evaluation_pass":
        studentTemplateType = isAdult ? "evaluation_pass_adult" : null;
        guardianTemplateType = isAdult ? null : "evaluation_pass";
        break;
      case "evaluation_review":
        studentTemplateType = isAdult ? "evaluation_review_adult" : null;
        guardianTemplateType = isAdult ? null : "evaluation_review";
        break;
      case "evaluation_repeat":
        studentTemplateType = isAdult ? "evaluation_repeat_adult" : null;
        guardianTemplateType = isAdult ? null : "evaluation_repeat";
        break;
      default:
        throw new Error(`Unknown event type: ${eventType}`);
    }

    const [studentTemplate, guardianTemplate] = await Promise.all([
      studentTemplateType
        ? getMessageTemplate(studentTemplateType, language, "student")
        : Promise.resolve(null),
      guardianTemplateType
        ? getMessageTemplate(guardianTemplateType, language, "guardian")
        : Promise.resolve(null),
    ]);

    return {
      student: studentTemplate,
      guardian: guardianTemplate,
      metadata: {
        language,
        gender,
        relationship,
        isAdult,
        studentName: student.personalInfo?.fullName?.split(" ")[0] || "الطالب",
        guardianName: isAdult
          ? null
          : student.guardianInfo?.name?.split(" ")[0] || "ولي الأمر",
      },
    };
  } catch (error) {
    console.error("❌ Error in getTemplatesForEvent:", error);
    throw error;
  }
}

export async function getTemplatesForFrontend(
  eventType,
  studentId,
  extraData = {},
) {
  try {
    const student = await Student.findById(studentId).lean();
    if (!student) throw new Error("Student not found");
    return await getTemplatesForEvent(eventType, student, extraData);
  } catch (error) {
    console.error("❌ Error in getTemplatesForFrontend:", error);
    throw error;
  }
}

export function replaceInstructorVariables(message, instructor, group) {
  const instructorName =
    instructor.name?.split(" ")[0] || instructor.name || "";
  const gender = instructor.gender || "male";

  let salutation = "";
  if (gender === "male") {
    salutation = `عزيزي ${instructorName}`;
  } else if (gender === "female") {
    salutation = `عزيزتي ${instructorName}`;
  } else {
    salutation = `عزيزي/عزيزتي ${instructorName}`;
  }

  const groupName = group.name || "{groupName}";
  const courseName =
    group.courseSnapshot?.title || group.courseId?.title || "{courseName}";

  const startDate = group.schedule?.startDate
    ? new Date(group.schedule.startDate).toLocaleDateString("ar-EG", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "{startDate}";

  const timeFrom = group.schedule?.timeFrom || "{timeFrom}";
  const timeTo = group.schedule?.timeTo || "{timeTo}";
  const studentCount =
    group.currentStudentsCount || group.students?.length || 0;

  return message
    .replace(/\{salutation\}/g, salutation)
    .replace(/\{instructorName\}/g, instructorName)
    .replace(/\{groupName\}/g, groupName)
    .replace(/\{courseName\}/g, courseName)
    .replace(/\{startDate\}/g, startDate)
    .replace(/\{timeFrom\}/g, timeFrom)
    .replace(/\{timeTo\}/g, timeTo)
    .replace(/\{studentCount\}/g, studentCount.toString());
}

export async function sendInstructorWelcomeMessages(
  groupId,
  instructorMessages = {},
  options = {},
) {
  try {
    console.log(`\n🎯 EVENT: Send Instructor Welcome Messages ==========`);

    const group = await Group.findById(groupId)
      .populate("courseId", "title level")
      .populate("instructors.userId", "name email gender profile")
      .lean();

    if (!group) throw new Error("Group not found");

    if (group.isArchived) {
      return {
        success: false,
        message: "Group is archived",
        reason: "group_archived",
        instructorsCount: group.instructors?.length || 0,
        notificationsSent: 0,
      };
    }

    if (group.hold?.isHeld) {
      console.log(
        `⏭️ [HOLD GUARD] sendInstructorWelcomeMessages skipped — group_on_hold`,
      );
      return {
        success: false,
        message: "Group is on hold",
        reason: "group_on_hold",
        instructorsCount: group.instructors?.length || 0,
        notificationsSent: 0,
      };
    }

    if (!group.instructors || group.instructors.length === 0) {
      return {
        success: true,
        message: "No instructors to notify",
        instructorsCount: 0,
        notificationsSent: 0,
      };
    }

    if (!group.automation?.whatsappEnabled) {
      return {
        success: false,
        message: "WhatsApp notifications disabled",
        instructorsCount: group.instructors.length,
        notificationsSent: 0,
      };
    }

    let successCount = 0;
    let failCount = 0;
    const notificationResults = [];

    // ✅ لو اتحدد onlyInstructorIds نبعت لهم بس (إضافة مدرس جديد لجروب شغال)
    const onlyIds = (options.onlyInstructorIds || []).map(String);
    const instructorsToNotify = onlyIds.length
      ? group.instructors.filter((entry) =>
          onlyIds.includes(String(entry.userId?._id || entry.userId)),
        )
      : group.instructors;

    for (const instructorEntry of instructorsToNotify) {
      const instructor = instructorEntry.userId;
      if (!instructor || !instructor._id) {
        failCount++;
        notificationResults.push({
          status: "failed",
          reason: "Instructor userId not populated",
        });
        continue;
      }

      const instructorId = instructor._id.toString();
      const instructorPhone = instructor.profile?.phone?.trim() || null;

      if (!instructorPhone) {
        failCount++;
        notificationResults.push({
          instructorId,
          instructorName: instructor.name,
          status: "failed",
          reason: "No phone number registered",
        });
        continue;
      }

      let messageContent;
      let messageLang = "ar";

      const frontendMsg = instructorMessages[instructorId];

      if (frontendMsg) {
        if (typeof frontendMsg === "object" && frontendMsg.message) {
          messageContent = frontendMsg.message;
          messageLang = frontendMsg.language || "ar";
        } else if (typeof frontendMsg === "string") {
          messageContent = frontendMsg;
          messageLang = "ar";
        }
      } else {
        messageLang = "ar";

        const defaultTemplate = `{salutation}،

يسرنا إعلامك بأن مجموعة جديدة قد تم تعيينها وتفعيلها بنجاح تحت إشرافك بالتفاصيل التالية:

📘 البرنامج: {courseName}
👥 المجموعة: {groupName}
📅 تاريخ الحصة الأولى: {startDate}
⏰ الموعد: {timeFrom} – {timeTo}
👦👧 عدد الطلاب: {studentCount}

📌 يرجى التأكد من التالي:
- مراجعة المنهج وخطة الجلسة قبل الحصة الأولى
- فتح رابط الاجتماع قبل ١٠-١٥ دقيقة على الأقل
- التأكد من جاهزية جميع الأدوات والمواد المطلوبة
- تسجيل الحضور وتقييم الجلسة بعد كل حصة

نقدر التزامك واحترافيتك ونتمنى لك رحلة تعليمية ناجحة ومؤثرة مع طلابك 🚀

مع أطيب التحيات،
إدارة Code School 💻`;

        messageContent = replaceInstructorVariables(
          defaultTemplate,
          instructor,
          group,
        );
      }

      try {
        const preparedPhone =
          wapilotService.preparePhoneNumber(instructorPhone);
        if (!preparedPhone) {
          throw new Error(`Invalid phone number format: ${instructorPhone}`);
        }

        const sendResult = await wapilotService.sendTextMessage(
          preparedPhone,
          messageContent,
          "main",
        );

        if (!sendResult?.success) {
          throw new Error(sendResult?.error || "Send failed");
        }

        successCount++;
        notificationResults.push({
          instructorId,
          instructorName: instructor.name,
          status: "sent",
          language: messageLang,
        });

        try {
          await User.findByIdAndUpdate(instructor._id, {
            $set: {
              "metadata.lastGroupNotificationSent": new Date(),
              "metadata.lastNotificationGroupId": group._id,
            },
            $push: {
              notificationHistory: {
                groupId: group._id,
                groupName: group.name,
                courseName:
                  group.courseSnapshot?.title || group.courseId?.title || "",
                messageContent,
                language: messageLang,
                sentAt: new Date(),
                status: "sent",
                failureReason: "",
                instanceKey: "main", // ✅ NEW
              },
            },
          });
        } catch (updateError) {
          console.warn(
            `⚠️ Could not update instructor metadata:`,
            updateError.message,
          );
        }
      } catch (error) {
        failCount++;
        notificationResults.push({
          instructorId,
          instructorName: instructor.name,
          status: "failed",
          reason: error.message,
        });
      }
    }

    return {
      success: successCount > 0,
      message: `${successCount} notifications sent, ${failCount} failed`,
      instructorsCount: group.instructors.length,
      notificationsSent: successCount,
      notificationsFailed: failCount,
      notificationResults,
    };
  } catch (error) {
    console.error("❌ Error in sendInstructorWelcomeMessages:", error);
    throw error;
  }
}

async function sendToStudentWithLogging({
  studentId,
  student,
  studentMessage,
  guardianMessage,
  messageType,
  metadata = {},
}) {
  try {
    const studentWhatsApp = student.personalInfo?.whatsappNumber;
    const language =
      student.communicationPreferences?.preferredLanguage || "ar";

    const isAdult = student.studentType === "adults";
    const guardianWhatsApp = isAdult
      ? null
      : student.guardianInfo?.whatsappNumber;

    // ✅ metadata.dedupe = true → ممنوع تتبعت نفس الرسالة (نفس النوع + نفس الرقم + نفس السيشن/المقابلة) مرتين
    const dedupe = metadata?.dedupe === true;

    const results = {
      guardian: false,
      student: false,
      guardianDuplicate: false,
      studentDuplicate: false,
      guardianError: isAdult ? "skipped_adult_student" : null,
      studentError: null,
      isAdult,
    };

    // ── Guardian message ──
    if (guardianWhatsApp && guardianMessage) {
      try {
        const res = await wapilotService.sendAndLogMessage({
          studentId,
          phoneNumber: guardianWhatsApp,
          messageContent: guardianMessage,
          messageType,
          language,
          metadata: {
            ...metadata,
            recipientType: "guardian",
            guardianName: student.guardianInfo?.name,
            dedupe,
          },
        });
        if (res?.duplicate) results.guardianDuplicate = true;
        else if (res?.success) results.guardian = true;
        else results.guardianError = res?.error || "send_failed";
      } catch (error) {
        results.guardianError = error.message;
        console.error(`❌ Failed to send guardian message:`, error);
      }
    }

    // ── Student message ──
    if (studentWhatsApp && studentMessage) {
      try {
        const res = await wapilotService.sendAndLogMessage({
          studentId,
          phoneNumber: studentWhatsApp,
          messageContent: studentMessage,
          messageType,
          language,
          metadata: { ...metadata, recipientType: "student", dedupe },
        });
        if (res?.duplicate) results.studentDuplicate = true;
        else if (res?.success) results.student = true;
        else results.studentError = res?.error || "send_failed";
      } catch (error) {
        results.studentError = error.message;
        console.error(`❌ Failed to send student message:`, error);
      }
    }

    const anySent = results.guardian || results.student;
    const anyDuplicate = results.guardianDuplicate || results.studentDuplicate;

    return {
      // ✅ الـ duplicate بيتحسب نجاح (الرسالة وصلت قبل كده) عشان الـ cron مايعملش unlock ويعيد
      success: anySent || anyDuplicate,
      duplicate: !anySent && anyDuplicate,
      studentId,
      studentName: student.personalInfo?.fullName,
      isAdult,
      sentTo: { guardian: results.guardian, student: results.student },
      errors: {
        guardian: results.guardianError,
        student: results.studentError,
      },
    };
  } catch (error) {
    console.error(`❌ Critical error in sendToStudentWithLogging:`, error);
    return { success: false, error: error.message, studentId };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ onStudentAddedToGroup
// ✅ NEW: لو الطالب adults → رسالة ولي الأمر + moduleOverview تتخطى
// ═══════════════════════════════════════════════════════════════════════════
export async function onStudentAddedToGroup(
  studentId,
  groupId,
  customMessages = { student: null, guardian: null, moduleOverview: null },
  sendWhatsApp = true,
  moduleData = {},
) {
  try {
    console.log(`\n🎯 EVENT: Student Added to Group ==========`);
    console.log(`👤 Student: ${studentId} | 👥 Group: ${groupId}`);

    const [student, group] = await Promise.all([
      Student.findById(studentId),
      Group.findById(groupId)
        .populate("courseId")
        .populate("instructors.userId", "name email gender profile"),
    ]);

    if (!student || !group) throw new Error("Student or Group not found");

    if (group.isArchived) {
      throw new Error("لا يمكن إضافة طالب لجروب مؤرشف — استرجعه الأول");
    }

    if (group.hold?.isHeld) {
      console.log(
        `⏭️ [HOLD GUARD] onStudentAddedToGroup skipped — group_on_hold`,
      );
      throw new Error("لا يمكن إضافة طالب لجروب على Hold حاليًا");
    }

    // ✅ NEW: هل الطالب بالغ؟
    const isAdult = student.studentType === "adults";

        await Student.findByIdAndUpdate(
      studentId,
      {
        $addToSet: { "academicInfo.groupIds": groupId },
        $pull: { "academicInfo.pausedGroups": { groupId } }, // ✅ NEW
        $set: { "metadata.updatedAt": new Date() },
      },
      { new: true },
    );

    const isOffline = group.deliveryMode === "offline";
    const loc = group.locationDetails || {};
    const placeName =
      moduleData.placeName || loc.placeName || group.location || "";
    const address = moduleData.address || loc.address || loc.extraDetails || "";

    let mapsLink = moduleData.mapsLink || "";
    if (isOffline && !mapsLink) {
      if (loc.lat != null && loc.lng != null) {
        mapsLink = `https://www.google.com/maps?q=${loc.lat},${loc.lng}`;
      } else if (address) {
        mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
      } else if (placeName) {
        mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeName)}`;
      }
    }

    const groupTemplateType = isOffline
      ? "group_welcome_offline"
      : "group_welcome";

    let groupTemplate = null;
    try {
      const WhatsAppTemplateAddGroup = (
        await import("../models/WhatsAppTemplateAddGroup")
      ).default;

      groupTemplate = await WhatsAppTemplateAddGroup.findOne({
        templateType: groupTemplateType,
        isDefault: true,
        isActive: true,
      }).lean();

      if (!groupTemplate) {
        groupTemplate = await WhatsAppTemplateAddGroup.findOne({
          templateType: groupTemplateType,
          isActive: true,
        })
          .sort({ updatedAt: -1 })
          .lean();
      }
    } catch (templateErr) {
      console.warn(
        `⚠️ Could not load group template (${groupTemplateType}):`,
        templateErr.message,
      );
    }

    let studentMessageSent = false;
    let guardianMessageSent = false;
    let moduleOverviewSent = false;

    if (
      sendWhatsApp &&
      group.automation?.whatsappEnabled &&
      group.automation?.welcomeMessage
    ) {
      const { variables, language } = await prepareStudentVariables(
        student,
        group,
        null,
        {
          moduleTitle: moduleData.moduleTitle || "",
          moduleDescription: moduleData.moduleDescription || "",
          isOffline,
          placeName,
          address,
          mapsLink,
        },
      );

      // ── Student welcome ─────────────────────────────────────────
      if (student.personalInfo?.whatsappNumber) {
        let finalStudentMessage = "";

        if (customMessages.student) {
          finalStudentMessage = customMessages.student;
        } else if (groupTemplate) {
          const isMale =
            String(student.personalInfo?.gender || "male").toLowerCase() !==
            "female";

          let slotContent = "";
          if (isMale) {
            slotContent =
              language === "ar"
                ? groupTemplate.studentMaleContentAr
                : groupTemplate.studentMaleContentEn;
          } else {
            slotContent =
              language === "ar"
                ? groupTemplate.studentFemaleContentAr
                : groupTemplate.studentFemaleContentEn;
          }

          if (!slotContent) {
            slotContent =
              language === "ar"
                ? groupTemplate.studentContentAr || groupTemplate.content || ""
                : groupTemplate.studentContentEn || "";
          }

          finalStudentMessage = replaceVariables(slotContent || "", variables);
        } else {
          const template = await getMessageTemplate(
            "student_welcome",
            language,
            "student",
          );
          const studentVars = {
            ...variables,
            salutation: variables.studentSalutation,
          };
          finalStudentMessage = replaceVariables(template.content, studentVars);
        }

        try {
          await wapilotService.sendAndLogMessage({
            studentId,
            phoneNumber: student.personalInfo.whatsappNumber,
            messageContent: finalStudentMessage,
            messageType: "group_welcome_student",
            language,
            metadata: {
              groupId: group._id,
              groupName: group.name,
              groupCode: group.code,
              isCustomMessage: !!customMessages.student,
              automationType: "group_enrollment",
              recipientType: "student",
              isOffline,
              isAdult,
              templateType: groupTemplateType,
            },
          });
          studentMessageSent = true;
        } catch (err) {
          console.error("   ❌ Student message failed:", err.message);
        }
      }

      // ── Guardian welcome — ✅ يتخطى للـ adults ──────────────────
      if (!isAdult && student.guardianInfo?.whatsappNumber) {
        let finalGuardianMessage = "";

        if (customMessages.guardian) {
          finalGuardianMessage = customMessages.guardian;
        } else if (groupTemplate) {
          const isFather =
            String(
              student.guardianInfo?.relationship || "father",
            ).toLowerCase() !== "mother";

          let slotContent = "";
          if (isFather) {
            slotContent =
              language === "ar"
                ? groupTemplate.guardianFatherContentAr
                : groupTemplate.guardianFatherContentEn;
          } else {
            slotContent =
              language === "ar"
                ? groupTemplate.guardianMotherContentAr
                : groupTemplate.guardianMotherContentEn;
          }

          if (!slotContent) {
            slotContent =
              language === "ar"
                ? groupTemplate.guardianContentAr || ""
                : groupTemplate.guardianContentEn || "";
          }

          finalGuardianMessage = replaceVariables(slotContent || "", variables);
        } else {
          const template = await getMessageTemplate(
            "guardian_notification",
            language,
            "guardian",
          );
          const guardianVars = {
            ...variables,
            salutation: variables.guardianSalutation,
          };
          finalGuardianMessage = replaceVariables(
            template.content,
            guardianVars,
          );
        }

        try {
          await wapilotService.sendAndLogMessage({
            studentId,
            phoneNumber: student.guardianInfo.whatsappNumber,
            messageContent: finalGuardianMessage,
            messageType: "group_welcome_guardian",
            language,
            metadata: {
              groupId: group._id,
              groupName: group.name,
              groupCode: group.code,
              isCustomMessage: !!customMessages.guardian,
              automationType: "group_enrollment",
              recipientType: "guardian",
              guardianName: student.guardianInfo?.name,
              isOffline,
              templateType: groupTemplateType,
            },
          });
          guardianMessageSent = true;
        } catch (err) {
          console.error("   ❌ Guardian message failed:", err.message);
        }
      } else if (isAdult) {
        console.log(`   ⏭️ [ADULT] Skipping guardian welcome message`);
      }

      // ── Module overview — ✅ يتخطى للـ adults ──────────────────
      if (
        !isAdult &&
        customMessages.moduleOverview &&
        customMessages.moduleOverview.trim()
      ) {
        if (student.guardianInfo?.whatsappNumber) {
          try {
            await wapilotService.sendAndLogEvalMessage({
              studentId,
              phoneNumber: student.guardianInfo.whatsappNumber,
              messageContent: customMessages.moduleOverview,
              messageType: "guardian_notification",
              language,
              metadata: {
                groupId: group._id,
                groupName: group.name,
                groupCode: group.code,
                isCustomMessage: true,
                automationType: "group_enrollment",
                recipientType: "guardian",
                guardianName: student.guardianInfo?.name,
                messageSubType: "module_overview",
                isOffline,
              },
            });
            moduleOverviewSent = true;
          } catch (err) {
            console.error("   ❌ Module overview message failed:", err.message);
          }
        }
      } else if (isAdult && customMessages.moduleOverview) {
        console.log(
          `   ⏭️ [ADULT] Skipping module overview (guardian-targeted)`,
        );
      }
    }

    return {
      success: true,
      studentId,
      groupId,
      groupCode: group.code,
      studentName: student.personalInfo.fullName,
      isAdult,
      deliveryMode: group.deliveryMode,
      isOffline,
      templateType: groupTemplateType,
      messagesSent: {
        student: studentMessageSent,
        guardian: isAdult ? false : guardianMessageSent,
        moduleOverview: isAdult ? false : moduleOverviewSent,
      },
      timestamp: new Date(),
    };
  } catch (error) {
    console.error("❌ Error in onStudentAddedToGroup:", error);
    throw error;
  }
}

export function replaceStudentVariables(
  message,
  student,
  group,
  language = "ar",
  recipientType = "student",
) {
  const studentNickname =
    language === "ar"
      ? student.personalInfo?.nickname?.ar ||
        student.personalInfo?.fullName?.split(" ")[0]
      : student.personalInfo?.nickname?.en ||
        student.personalInfo?.fullName?.split(" ")[0];

  const guardianNickname =
    language === "ar"
      ? student.guardianInfo?.nickname?.ar ||
        student.guardianInfo?.name?.split(" ")[0]
      : student.guardianInfo?.nickname?.en ||
        student.guardianInfo?.name?.split(" ")[0];

  const gender = student.personalInfo?.gender || "Male";
  const relationship = student.guardianInfo?.relationship || "father";

  let salutation = "";
  if (recipientType === "student") {
    if (language === "ar") {
      salutation =
        gender === "Male"
          ? `عزيزي ${studentNickname}`
          : `عزيزتي ${studentNickname}`;
    } else {
      salutation = `Dear ${studentNickname}`;
    }
  } else {
    if (language === "ar") {
      if (relationship === "father") {
        salutation = `عزيزي الأستاذ ${guardianNickname}`;
      } else if (relationship === "mother") {
        salutation = `عزيزتي السيدة ${guardianNickname}`;
      } else {
        salutation = `عزيزي/عزيزتي ${guardianNickname}`;
      }
    } else {
      if (relationship === "father") {
        salutation = `Dear Mr. ${guardianNickname}`;
      } else if (relationship === "mother") {
        salutation = `Dear Mrs. ${guardianNickname}`;
      } else {
        salutation = `Dear ${guardianNickname}`;
      }
    }
  }

  const childTitle =
    language === "ar"
      ? gender === "Male"
        ? "ابنك"
        : "ابنتك"
      : gender === "Male"
        ? "your son"
        : "your daughter";

  const groupName = group.name || "{groupName}";
  const groupCode = group.code || "{groupCode}";
  const courseName =
    group.courseSnapshot?.title || group.courseId?.title || "{courseName}";

  const startDate = group.schedule?.startDate
    ? new Date(group.schedule.startDate).toLocaleDateString(
        language === "ar" ? "ar-EG" : "en-US",
        { weekday: "long", year: "numeric", month: "long", day: "numeric" },
      )
    : "{startDate}";

  const timeFrom = group.schedule?.timeFrom || "{timeFrom}";
  const timeTo = group.schedule?.timeTo || "{timeTo}";

  let instructorName = "";
  if (
    group.instructors &&
    Array.isArray(group.instructors) &&
    group.instructors.length > 0
  ) {
    const instructor = group.instructors[0];
    instructorName =
      instructor.name ||
      instructor.profile?.name ||
      instructor.fullName ||
      (typeof instructor === "string" ? instructor : "");
  }

  if (!instructorName && group.courseSnapshot?.instructor) {
    instructorName = group.courseSnapshot.instructor;
  }
  if (instructorName) instructorName = instructorName.trim();

  return message
    .replace(/\{salutation\}/g, salutation)
    .replace(/\{studentName\}/g, studentNickname)
    .replace(/\{guardianName\}/g, guardianNickname)
    .replace(/\{childTitle\}/g, childTitle)
    .replace(/\{groupName\}/g, groupName)
    .replace(/\{groupCode\}/g, groupCode)
    .replace(/\{courseName\}/g, courseName)
    .replace(/\{startDate\}/g, startDate)
    .replace(/\{timeFrom\}/g, timeFrom)
    .replace(/\{timeTo\}/g, timeTo)
    .replace(/\{instructor\}/g, instructorName);
}

export async function onAttendanceSubmitted(sessionId, customMessages = {}) {
  try {
    console.log(`\n🎯 EVENT: Attendance Submitted ==========`);

    const session = await Session.findById(sessionId)
      .populate("groupId")
      .lean();
    if (!session) throw new Error("Session not found");

    const notificationResult = await sendAbsenceNotifications(
      sessionId,
      session.attendance || [],
      customMessages,
    );

    return {
      success: true,
      successCount: notificationResult.sentCount,
      failCount: notificationResult.skippedCount,
      details: notificationResult,
    };
  } catch (error) {
    console.error("❌ Error in onAttendanceSubmitted:", error);
    return {
      success: false,
      error: error.message,
      successCount: 0,
      failCount: 0,
    };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ sendLowBalanceAlert (المفرد)
// ✅ NEW: لو الطالب adults → رسالة ولي الأمر تتخطى
// ═══════════════════════════════════════════════════════════════════════════
export async function sendLowBalanceAlert(student) {
  try {
    const canSend = await canSendMessageForLowBalance(student);
    if (!canSend) return { success: false, reason: "not_eligible" };

    // ✅ NEW: هل الطالب بالغ؟
    const isAdult = student.studentType === "adults";

    const language =
      student.communicationPreferences?.preferredLanguage || "ar";
    const studentPhone = student.personalInfo?.whatsappNumber;
    const guardianPhone = isAdult
      ? null
      : student.guardianInfo?.whatsappNumber || student.guardianInfo?.phone;

    const remainingHours =
      student.creditSystem?.currentPackage?.remainingHours || 0;

    const studentFirstName =
      language === "ar"
        ? student.personalInfo?.nickname?.ar?.trim() ||
          student.personalInfo?.fullName?.split(" ")[0] ||
          "الطالب"
        : student.personalInfo?.nickname?.en?.trim() ||
          student.personalInfo?.fullName?.split(" ")[0] ||
          "Student";

    const guardianFirstName =
      language === "ar"
        ? student.guardianInfo?.nickname?.ar?.trim() ||
          student.guardianInfo?.name?.split(" ")[0] ||
          "ولي الأمر"
        : student.guardianInfo?.nickname?.en?.trim() ||
          student.guardianInfo?.name?.split(" ")[0] ||
          "Guardian";

    if (!studentPhone && !guardianPhone) {
      return { success: false, reason: "no_numbers" };
    }

    let alertMessage = "";
    if (remainingHours <= 2) {
      alertMessage =
        language === "ar"
          ? `⚠️ تنبيه عاجل: رصيد الساعات الخاص بك على وشك النفاذ. الساعات المتبقية: ${remainingHours} ساعة فقط. يرجى التواصل مع الإدارة فوراً لتجديد الباقة.`
          : `⚠️ Urgent Alert: Your credit hours are almost exhausted. Remaining hours: ${remainingHours} only. Please contact administration immediately to renew your package.`;
    } else {
      alertMessage =
        language === "ar"
          ? `⚠️ تنبيه: رصيد الساعات الخاص بك على وشك النفاذ. الساعات المتبقية: ${remainingHours} ساعة. يرجى التواصل مع الإدارة لتجديد الباقة.`
          : `⚠️ Alert: Your credit hours are running low. Remaining hours: ${remainingHours}. Please contact administration to renew your package.`;
    }

    const results = [];

    // ── Student message ──
    if (studentPhone) {
      const studentResult = await wapilotService.sendAndLogMessage({
        studentId: student._id,
        phoneNumber: studentPhone,
        messageContent: alertMessage,
        messageType: "credit_alert",
        language,
        metadata: {
          remainingHours,
          alertType: remainingHours <= 2 ? "critical" : "low_balance",
          recipientType: "student",
          studentName: studentFirstName,
          isAdult,
        },
      });
      if (studentResult.success)
        results.push({ recipient: "student", success: true });
    }

    // ── Guardian message — ✅ يتخطى للـ adults ──
    if (guardianPhone) {
      const guardianMessage =
        language === "ar"
          ? `⚠️ تنبيه: رصيد ساعات ${studentFirstName} على وشك النفاذ. الساعات المتبقية: ${remainingHours} ساعة. يرجى التواصل مع الإدارة لتجديد الباقة.`
          : `⚠️ Alert: ${studentFirstName}'s credit hours are running low. Remaining hours: ${remainingHours}. Please contact administration to renew the package.`;

      const guardianResult = await wapilotService.sendAndLogMessage({
        studentId: student._id,
        phoneNumber: guardianPhone,
        messageContent: guardianMessage,
        messageType: "credit_alert",
        language,
        metadata: {
          remainingHours,
          alertType: remainingHours <= 2 ? "critical" : "low_balance",
          recipientType: "guardian",
          studentName: studentFirstName,
          guardianName: guardianFirstName,
        },
      });
      if (guardianResult.success)
        results.push({ recipient: "guardian", success: true });
    } else if (isAdult) {
      console.log(
        `   ⏭️ [ADULT] Skipping guardian credit alert for ${student._id}`,
      );
    }

    return { success: results.length > 0, results, isAdult };
  } catch (error) {
    console.error(`❌ Error sending low balance alert:`, error);
    return { success: false, error: error.message };
  }
}

export async function onSessionStatusChanged(
  sessionId,
  newStatus,
  customMessage = null,
  newDate = null,
  newTime = null,
  metadata = {},
) {
  try {
    console.log(`\n🔄 SESSION STATUS CHANGE ==========`);
    console.log(`📋 Session: ${sessionId} | Status: ${newStatus}`);

    if (newStatus !== "cancelled" && newStatus !== "postponed") {
      return { success: true, message: "No notifications needed" };
    }

    const session = await Session.findById(sessionId)
      .populate("groupId")
      .lean();
    if (!session) return { success: false, error: "Session not found" };

    const group = session.groupId;

    const holdCheck = await canSessionSendMessages(sessionId);
    if (!holdCheck.ok) {
      console.log(
        `⏭️ [HOLD GUARD] onSessionStatusChanged skipped — ${holdCheck.reason}`,
      );
      return {
        success: false,
        reason: holdCheck.reason,
        totalStudents: 0,
        successCount: 0,
        failCount: 0,
      };
    }

     const students = await Student.find({
      "academicInfo.groupIds": group._id,
      isDeleted: false,
      ...notPausedInGroup(group._id), // ✅ NEW
    }).lean();

    let successCount = 0;
    let failCount = 0;
    const notificationResults = [];

    for (const student of students) {
      try {
        const { variables, language } = await prepareStudentVariables(
          student,
          group,
          session,
          { newDate, newTime },
        );

        const studentIdStr = student._id.toString();

        let finalStudentMessage = "";
        const perStudentMsg = metadata?.studentMessages?.[studentIdStr];
        const sharedStudentMsg = metadata?.studentMessage;

        if (perStudentMsg) {
          finalStudentMessage = perStudentMsg;
        } else if (sharedStudentMsg) {
          finalStudentMessage = replaceVariables(sharedStudentMsg, variables);
        } else {
          const templateType =
            newStatus === "cancelled"
              ? "session_cancelled_student"
              : "session_postponed_student";
          const template = await getMessageTemplate(
            templateType,
            language,
            "student",
          );
          finalStudentMessage = replaceVariables(template.content, variables);
        }

        let finalGuardianMessage = "";
        const perGuardianMsg = metadata?.guardianMessages?.[studentIdStr];
        const sharedGuardianMsg = metadata?.guardianMessage;

        if (perGuardianMsg) {
          finalGuardianMessage = perGuardianMsg;
        } else if (sharedGuardianMsg) {
          finalGuardianMessage = replaceVariables(sharedGuardianMsg, variables);
        } else {
          const templateType =
            newStatus === "cancelled"
              ? "session_cancelled_guardian"
              : "session_postponed_guardian";
          const template = await getMessageTemplate(
            templateType,
            language,
            "guardian",
          );
          finalGuardianMessage = replaceVariables(template.content, variables);
        }

        const result = await sendToStudentWithLogging({
          studentId: student._id,
          student,
          studentMessage: finalStudentMessage,
          guardianMessage: finalGuardianMessage,
          messageType:
            newStatus === "cancelled"
              ? "session_cancelled"
              : "session_postponed",
          metadata: {
            sessionId,
            sessionTitle: session.title,
            groupId: group._id,
            oldStatus: session.status,
            newStatus,
            newDate,
            newTime,
          },
        });

        if (result.success) {
          successCount++;
          notificationResults.push({
            studentId: student._id,
            studentName: student.personalInfo?.fullName,
            status: "sent",
            sentTo: result.sentTo,
            language,
          });
        } else {
          failCount++;
        }
      } catch (error) {
        console.error(`Error processing student ${student._id}:`, error);
        failCount++;
      }
    }

    return {
      success: successCount > 0,
      totalStudents: students.length,
      successCount,
      failCount,
      notificationResults,
    };
  } catch (error) {
    console.error(`❌ Error in onSessionStatusChanged:`, error);
    return { success: false, error: error.message };
  }
}

// ✅ NEW: مفتاح معاد الحصة (تاريخ|وقت) — بيدخل في الـ dedupe
function scheduleKeyOf(session) {
  const d = new Date(session.scheduledDate).toISOString().slice(0, 10);
  return `${d}|${session.startTime || ""}`;
}

export async function sendManualSessionReminder(
  sessionId,
  reminderType,
  customMessage = null,
  metadata = {},
) {
  try {
    console.log(`\n🎯 Manual Session Reminder ==========`);
    console.log(`📋 Session: ${sessionId} | Type: ${reminderType}`);

    const session = await Session.findById(sessionId)
      .populate("groupId")
      .lean();
    if (!session) throw new Error("Session not found");

    const group = session.groupId;

    // ═══════════════════════════════════════════════════════════════
    // ✅ نوع التسليم — الجروب هو الـ Source of Truth
    //    metadata.isOffline من الواجهة بقى بيتتجاهل (كان بيكسر الجروبات الأونلاين)
    // ═══════════════════════════════════════════════════════════════
    const deliveryMode = resolveDeliveryMode(session, group);
    const isOfflineMode = deliveryMode === "offline";

    if (
      typeof metadata?.isOffline === "boolean" &&
      metadata.isOffline !== isOfflineMode
    ) {
      console.warn(
        `⚠️ [MODE MISMATCH] client sent isOffline=${metadata.isOffline} but group is "${deliveryMode}" — using group value (session ${sessionId})`,
      );
    }

    // ═══════════════════════════════════════════════════════════════
    // ✅ Pre-Attendance Ping — Offline فقط
    // ═══════════════════════════════════════════════════════════════
    const isPrePing = reminderType === "pre_attendance_ping";

    if (isPrePing && !isOfflineMode) {
      console.warn(
        `⏭️ [GUARD] sendManualSessionReminder — pre_attendance_ping is offline-only (${sessionId})`,
      );
      return {
        success: false,
        reason: "pre_ping_offline_only",
        deliveryMode,
        totalStudents: 0,
        successCount: 0,
        failCount: 0,
        reminderType,
        notificationResults: [],
      };
    }

    // ✅ لو الجروب Offline ومحاولين نبعت تذكير أونلاين عادي (24h / 15min) → نرفض
    if (isOfflineMode && metadata?.isOffline !== true && !isPrePing) {
      console.warn(
        `⏭️ [GUARD] sendManualSessionReminder skipped — group is OFFLINE (${sessionId}). Use offline reminder instead.`,
      );
      return {
        success: false,
        reason: "not_online_session",
        deliveryMode,
        totalStudents: 0,
        successCount: 0,
        failCount: 0,
        reminderType,
        notificationResults: [],
      };
    }

    // ── Hold Guard ──
    const holdCheck = await canSessionSendMessages(sessionId);
    if (!holdCheck.ok) {
      console.log(
        `⏭️ [HOLD GUARD] sendManualSessionReminder skipped — ${holdCheck.reason}`,
      );
      return {
        success: false,
        reason: holdCheck.reason,
        totalStudents: 0,
        successCount: 0,
        failCount: 0,
        reminderType,
        notificationResults: [],
      };
    }

    const students = await Student.find({
      "academicInfo.groupIds": group._id,
      isDeleted: false,
      ...notPausedInGroup(group._id),
    }).lean();

    if (students.length === 0)
      return { success: false, reason: "No students found" };

    let successCount = 0;
    let failCount = 0;
    const notificationResults = [];

    const is24h = reminderType === "24hours";

    // ✅ NEW: معاد الحصة وقت الإرسال (للـ dedupe)
    const scheduleKey = scheduleKeyOf(session);

    for (const student of students) {
      try {
        const isAdult = student.studentType === "adults";

        const { variables, language } = await prepareStudentVariables(
          student,
          group,
          session,
          {
            isOffline: isOfflineMode,
            ...(isOfflineMode
              ? {
                  placeName:
                    group?.locationDetails?.placeName || group?.location || "",
                  address:
                    group?.locationDetails?.address ||
                    group?.locationDetails?.extraDetails ||
                    "",
                }
              : {}),
          },
        );

        const studentIdStr = student._id.toString();

        // ═════════════════════════════════════════════════════════
        // ✅ تحديد الـ templates
        // ═════════════════════════════════════════════════════════
        let studentTemplateType;
        let guardianTemplateType;

        if (isPrePing) {
          studentTemplateType = "pre_attendance_ping_student";
          guardianTemplateType = "pre_attendance_ping_guardian"; // للـ kids فقط
        } else if (isOfflineMode) {
          if (isAdult) {
            studentTemplateType = is24h
              ? "reminder_24h_offline_adult"
              : "reminder_30min_offline_adult";
          } else {
            studentTemplateType = is24h
              ? "reminder_24h_offline_student"
              : "reminder_30min_offline_student";
          }
          guardianTemplateType = is24h
            ? "reminder_24h_offline_guardian"
            : "reminder_30min_offline_guardian";
        } else {
          if (isAdult) {
            studentTemplateType = is24h
              ? "reminder_24h_adult"
              : "reminder_15min_adult";
          } else {
            studentTemplateType = is24h
              ? "reminder_24h_student"
              : "reminder_15min_student";
          }
          guardianTemplateType = is24h
            ? "reminder_24h_guardian"
            : "reminder_15min_guardian";
        }

        // ── Student message ──────────────────────────────────────
        let finalStudentMessage = "";
        const perStudentTemplate = metadata?.studentMessages?.[studentIdStr];
        const sharedStudentTemplate = metadata?.studentMessage;

        if (perStudentTemplate) {
          finalStudentMessage = replaceVariables(perStudentTemplate, variables);
        } else if (sharedStudentTemplate) {
          if (language === "ar") {
            finalStudentMessage = replaceVariables(
              sharedStudentTemplate,
              variables,
            );
          } else {
            const template = await getMessageTemplate(
              studentTemplateType,
              "en",
              "student",
            );
            finalStudentMessage = replaceVariables(template.content, variables);
          }
        } else {
          const template = await getMessageTemplate(
            studentTemplateType,
            language,
            "student",
          );
          finalStudentMessage = replaceVariables(template.content, variables);
        }

        // ── Guardian message ────────────────────────────────────
        // ✅ للـ adults → مش هنبعت رسالة لولي أمر خالص
        let finalGuardianMessage = "";
        if (!isAdult) {
          const perGuardianTemplate =
            metadata?.guardianMessages?.[studentIdStr];
          const sharedGuardianTemplate = metadata?.guardianMessage;

          if (perGuardianTemplate) {
            finalGuardianMessage = replaceVariables(
              perGuardianTemplate,
              variables,
            );
          } else if (sharedGuardianTemplate) {
            if (language === "ar") {
              finalGuardianMessage = replaceVariables(
                sharedGuardianTemplate,
                variables,
              );
            } else {
              const template = await getMessageTemplate(
                guardianTemplateType,
                "en",
                "guardian",
              );
              finalGuardianMessage = replaceVariables(
                template.content,
                variables,
              );
            }
          } else {
            const template = await getMessageTemplate(
              guardianTemplateType,
              language,
              "guardian",
            );
            finalGuardianMessage = replaceVariables(
              template.content,
              variables,
            );
          }
        }

        const result = await sendToStudentWithLogging({
          studentId: student._id,
          student,
          studentMessage: finalStudentMessage,
          guardianMessage: isAdult ? null : finalGuardianMessage,
          messageType: studentTemplateType,
          metadata: {
            sessionId,
            sessionTitle: session.title,
            scheduleKey, // ✅ NEW
            groupId: group._id,
            reminderType,
            isAdult,
            isOffline: isOfflineMode,
            deliveryMode,
            isPrePing,
            dedupe: metadata?.automatedCron === true,
          },
        });

        if (result.success) {
          successCount++;
          notificationResults.push({
            ...result,
            language,
            isAdult,
            isOffline: isOfflineMode,
            isPrePing,
          });
        } else {
          failCount++;
        }
      } catch (error) {
        console.error(`Error processing student ${student._id}:`, error);
        failCount++;
      }
    }

    // ── Update automation events (للكرون بس) ──
    if (metadata?.automatedCron && successCount > 0) {
      try {
        let updateField = {};

        if (isPrePing) {
          updateField = {
            "automationEvents.preAttendancePingSent": true,
            "automationEvents.preAttendancePingSentAt": new Date(),
            "automationEvents.preAttendancePingStudentsNotified": successCount,
            "automationEvents.reminderStatsOffline.totalPingSent": successCount,
            "automationEvents.reminderStatsOffline.totalPingFailed": failCount,
          };
        } else if (isOfflineMode) {
          if (is24h) {
            updateField = {
              "automationEvents.reminder24hOfflineSent": true,
              "automationEvents.reminder24hOfflineSentAt": new Date(),
              "automationEvents.reminder24hOfflineStudentsNotified":
                successCount,
              "automationEvents.reminderStatsOffline.total24hSent":
                successCount,
              "automationEvents.reminderStatsOffline.total24hFailed": failCount,
            };
          } else {
            updateField = {
              "automationEvents.reminder30minOfflineSent": true,
              "automationEvents.reminder30minOfflineSentAt": new Date(),
              "automationEvents.reminder30minOfflineStudentsNotified":
                successCount,
              "automationEvents.reminderStatsOffline.total30minSent":
                successCount,
              "automationEvents.reminderStatsOffline.total30minFailed":
                failCount,
            };
          }
        } else {
          if (is24h) {
            updateField = {
              "automationEvents.reminder24hSent": true,
              "automationEvents.reminder24hSentAt": new Date(),
              "automationEvents.reminder24hStudentsNotified": successCount,
              "automationEvents.reminderSent": true,
              "automationEvents.reminderSentAt": new Date(),
              "automationEvents.reminderStats.total24hSent": successCount,
              "automationEvents.reminderStats.total24hFailed": failCount,
            };
          } else {
            updateField = {
              "automationEvents.reminder15minSent": true,
              "automationEvents.reminder15minSentAt": new Date(),
              "automationEvents.reminder15minStudentsNotified": successCount,
              "automationEvents.reminder1hSent": true,
              "automationEvents.reminder1hSentAt": new Date(),
              "automationEvents.reminder1hStudentsNotified": successCount,
              "automationEvents.reminderSent": true,
              "automationEvents.reminderSentAt": new Date(),
              "automationEvents.reminderStats.total1hSent": successCount,
              "automationEvents.reminderStats.total1hFailed": failCount,
            };
          }
        }

        await Session.findByIdAndUpdate(sessionId, { $set: updateField });
      } catch (markError) {
        console.error(
          "⚠️ Failed to mark reminder as sent in DB (non-critical):",
          markError.message,
        );
      }
    }

    return {
      success: successCount > 0,
      totalStudents: students.length,
      successCount,
      failCount,
      reminderType,
      deliveryMode,
      isOffline: isOfflineMode,
      isPrePing,
      notificationResults,
    };
  } catch (error) {
    console.error("❌ Error in sendManualSessionReminder:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ onGroupCompleted
// ✅ NEW: ضفنا "studentType" في الـ select عشان الـ Kids/Adults يشتغل صح
//         (sendToStudentWithLogging هيستخدمه لتخطي رسالة ولي الأمر للـ adults)
// ═══════════════════════════════════════════════════════════════════════════
export async function onGroupCompleted(
  groupId,
  customMessage = null,
  feedbackLink = null,
  customMessages = {},
) {
  try {
    console.log(`\n🎯 Group Completed ==========`);

    const group = await Group.findById(groupId)
      .populate("courseId", "title level curriculum hasCertificate")
      .lean();
    if (!group) return { success: false, error: "Group not found" };

   if (group.isArchived) {
      console.log(`⏭️ [ARCHIVE GUARD] onGroupCompleted skipped — group_archived`);
      return { success: false, error: "Group is archived", reason: "group_archived" };
    }
    if (group.hold?.isHeld) {
      console.log(`⏭️ [HOLD GUARD] onGroupCompleted skipped — group_on_hold`);
      return { success: false, error: "Group is on hold", reason: "group_on_hold" };
    }

        const students = await Student.find({
      "academicInfo.groupIds": new mongoose.Types.ObjectId(groupId),
      isDeleted: false,
      ...notPausedInGroup(group._id), // ✅ NEW
    })
      .select(
        "personalInfo guardianInfo communicationPreferences enrollmentNumber creditSystem issuedCertificates studentType academicInfo",
      )
      .lean();

    if (students.length === 0)
      return { success: false, error: "No students in group" };

    const totalSessions =
      group.totalSessionsCount ||
      (await Session.countDocuments({
        groupId,
        isDeleted: false,
        status: "completed",
      }));

    const lastSession = await Session.findOne({
      groupId,
      isDeleted: false,
      status: "completed",
    })
      .sort({ scheduledDate: -1 })
      .select("scheduledDate")
      .lean();

    const completionDate = lastSession?.scheduledDate
      ? new Date(lastSession.scheduledDate)
      : new Date();

    let successCount = 0;
    let failCount = 0;
    const notificationResults = [];

    for (const student of students) {
      try {
        // ✅ NEW: هل الطالب بالغ؟
        const isAdult = student.studentType === "adults";

        const { variables, language } = await prepareStudentVariables(
          student,
          group,
          null,
          { feedbackLink: feedbackLink || "" },
        );

        const courseName =
          group.courseId?.title || group.courseSnapshot?.title || "";

        const completionDateFormatted = completionDate.toLocaleDateString(
          language === "ar" ? "ar-EG" : "en-US",
          { weekday: "long", year: "numeric", month: "long", day: "numeric" },
        );

        const enhancedVars = {
          ...variables,
          courseName,
          totalSessions: String(totalSessions),
          completionDate: completionDateFormatted,
          groupName: group.name || "",
          groupCode: group.code || "",
          feedbackLink: feedbackLink || "",
        };

        const certificates = await getStudentCertificates(
          student,
          group,
          group.courseId,
        );

        let certificateLine = "";
        if (certificates.length > 0) {
          if (language === "ar") {
            certificateLine =
              certificates.length === 1
                ? `\n\n🏆 شهادتك جاهزة!\n${certificates[0].moduleTitle}: ${certificates[0].imageUrl}`
                : `\n\n🏆 شهاداتك جاهزة (${certificates.length}):\n` +
                  certificates
                    .map((c) => `• ${c.moduleTitle}: ${c.imageUrl}`)
                    .join("\n");
          } else {
            certificateLine =
              certificates.length === 1
                ? `\n\n🏆 Your certificate is ready!\n${certificates[0].moduleTitle}: ${certificates[0].imageUrl}`
                : `\n\n🏆 Your certificates are ready (${certificates.length}):\n` +
                  certificates
                    .map((c) => `• ${c.moduleTitle}: ${c.imageUrl}`)
                    .join("\n");
          }
        }

        // ── Student message ─────────────────────────────────────────
        let finalStudentMessage = "";
        const studentIdStr = student._id.toString();
        const perStudentMsgs = customMessages[studentIdStr];

        if (perStudentMsgs?.student?.trim()) {
          finalStudentMessage = perStudentMsgs.student;
        } else if (customMessage) {
          finalStudentMessage = replaceVariables(customMessage, enhancedVars);
        } else {
          const template = await getMessageTemplate(
            "group_completion_student",
            language,
            "student",
          );
          finalStudentMessage = replaceVariables(
            template.content,
            enhancedVars,
          );
        }

        // ── Guardian message ────────────────────────────────────────
        // ✅ لو الطالب بالغ → نتخطى بناء رسالة ولي الأمر بالكامل
        let finalGuardianMessage = "";
        if (!isAdult) {
          if (perStudentMsgs?.guardian?.trim()) {
            finalGuardianMessage = perStudentMsgs.guardian;
          } else if (customMessage) {
            finalGuardianMessage = replaceVariables(
              customMessage,
              enhancedVars,
            );
          } else {
            const template = await getMessageTemplate(
              "group_completion_guardian",
              language,
              "guardian",
            );
            finalGuardianMessage = replaceVariables(
              template.content,
              enhancedVars,
            );
          }
        } else {
          console.log(
            `   ⏭️ [ADULT] Skipping guardian completion message for ${student._id}`,
          );
        }

        // ✅ إضافة سطر الشهادات — للطالب دايمًا، ولولي الأمر بس لو kids
        if (certificateLine) {
          if (!finalStudentMessage.includes("🏆")) {
            finalStudentMessage += certificateLine;
          }
          if (
            !isAdult &&
            finalGuardianMessage &&
            !finalGuardianMessage.includes("🏆")
          ) {
            finalGuardianMessage += certificateLine;
          }
        }

        // ✅ إضافة رابط التقييم — للطالب دايمًا، ولولي الأمر بس لو kids
        if (feedbackLink) {
          const feedbackSuffix =
            language === "ar"
              ? `\n\n📋 نرجو منك تقييم الدورة:\n${feedbackLink}`
              : `\n\n📋 Please rate the course:\n${feedbackLink}`;

          if (!finalStudentMessage.includes(feedbackLink)) {
            finalStudentMessage += feedbackSuffix;
          }
          if (
            !isAdult &&
            finalGuardianMessage &&
            !finalGuardianMessage.includes(feedbackLink)
          ) {
            finalGuardianMessage += feedbackSuffix;
          }
        }

        // ✅ sendToStudentWithLogging هيتخطى رسالة ولي الأمر تلقائيًا
        //    لو isAdult، حتى لو بعتناله guardianMessage (بس إحنا أصلاً
        //    مش بنبعته فاضي — كده أوضح)
        const result = await sendToStudentWithLogging({
          studentId: student._id,
          student,
          studentMessage: finalStudentMessage,
          guardianMessage: isAdult ? null : finalGuardianMessage,
          messageType: "group_completion",
          metadata: {
            groupId: group._id,
            groupName: group.name,
            groupCode: group.code,
            certificatesCount: certificates.length,
            totalSessions,
            isAdult,
          },
        });

        if (result.success) {
          successCount++;
          notificationResults.push({
            studentId: student._id,
            studentName: student.personalInfo?.fullName,
            status: "sent",
            sentTo: result.sentTo,
            language,
            certificatesSent: certificates.length,
            isAdult,
          });
        } else {
          failCount++;
        }
      } catch (error) {
        console.error(`Error processing student:`, error);
        failCount++;
      }
    }

    return {
      success: successCount > 0,
      totalStudents: students.length,
      successCount,
      failCount,
      successRate: ((successCount / students.length) * 100).toFixed(1),
      totalSessions,
      completionDate,
      notificationResults,
    };
  } catch (error) {
    console.error(`❌ Error in onGroupCompleted:`, error);
    return { success: false, error: error.message };
  }
}

export function processCustomMessage(message, student, session, group, status) {
  const guardianName = student.guardianInfo?.name || "Guardian";
  const studentName = student.personalInfo?.fullName || "Student";

  const variables = {
    guardianName,
    studentName,
    sessionName:
      extractSessionShortName(session.title) || session.title || "Session",
    sessionNumber: `Session ${session.sessionNumber || "N/A"}`,
    date: session.scheduledDate
      ? new Date(session.scheduledDate).toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "N/A",
    time: `${session.startTime} - ${session.endTime}` || "N/A",
    status: status.charAt(0).toUpperCase() + status.slice(1),
    groupCode: group.code || "N/A",
    groupName: group.name || "N/A",
  };

  let processedMessage = message;
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\{${key}\\}`, "g");
    processedMessage = processedMessage.replace(regex, value);
  });
  return processedMessage;
}

export function processCompletionMessage(
  message,
  student,
  group,
  feedbackLink,
) {
  const studentName = student.personalInfo?.fullName || "Student";
  const courseName =
    group.courseId?.title || group.courseSnapshot?.title || "Course";

  const variables = {
    studentName,
    groupName: group.name,
    groupCode: group.code,
    courseName,
    feedbackLink: feedbackLink || "Contact admin for feedback form",
  };

  let processedMessage = message;
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\{${key}\\}`, "g");
    processedMessage = processedMessage.replace(regex, value);
  });
  return processedMessage;
}

export function prepareCompletionMessage(
  studentName,
  group,
  feedbackLink,
  language = "ar",
) {
  const courseName =
    group.courseId?.title || group.courseSnapshot?.title || "Course";

  if (language === "en") {
    return `🎓 Congratulations! You've Completed the Course!

Dear ${studentName},

Congratulations on successfully completing:
📚 ${courseName}
👥 Group: ${group.code}

We're proud of your achievement! 🎉

${feedbackLink ? `📋 Please share your feedback:\n${feedbackLink}\n\n` : ""}
Code School Team 💻`;
  } else {
    return `🎓 مبروك! أتممت الكورس بنجاح!

عزيزي/عزيزتي ${studentName},

مبروك على إتمامك:
📚 ${courseName}
👥 المجموعة: ${group.code}

نحن فخورون بإنجازك! 🎉

${feedbackLink ? `📋 نرجو منك تقييم تجربتك:\n${feedbackLink}\n\n` : ""}
فريق Code School 💻`;
  }
}

export function prepareAbsenceNotificationMessage(
  guardianName,
  studentName,
  session,
  group,
  status = "absent",
  language = "ar",
) {
  const sessionDate = new Date(session.scheduledDate).toLocaleDateString(
    language === "en" ? "en-US" : "ar-EG",
  );
  const shortName = extractSessionShortName(session.title) || session.title;

  if (language === "en") {
    if (status === "absent") {
      return `📢 Absence Notification

Dear ${guardianName},

${studentName} was absent from today's session:

📚 Session: ${shortName}
👥 Group: ${group.code}
📅 Date: ${sessionDate}
⏰ Time: ${session.startTime} - ${session.endTime}

Code School Team 💻`;
    } else if (status === "late") {
      return `⏰ Late Arrival Notification

Dear ${guardianName},

${studentName} arrived late to today's session:

📚 Session: ${shortName}
👥 Group: ${group.code}
📅 Date: ${sessionDate}

Code School Team 💻`;
    } else if (status === "excused") {
      return `ℹ️ Excused Absence

Dear ${guardianName},

${studentName} was excused from today's session:

📚 Session: ${shortName}
📅 Date: ${sessionDate}

Code School Team 💻`;
    }
  } else {
    if (status === "absent") {
      return `📢 إشعار غياب

عزيزي/عزيزتي ${guardianName},

لاحظنا أن ${studentName} كان/ت غائب/ة عن محاضرة اليوم:

📚 المحاضرة: ${shortName}
👥 المجموعة: ${group.code}
📅 التاريخ: ${sessionDate}
⏰ الوقت: ${session.startTime} - ${session.endTime}

فريق Code School 💻`;
    } else if (status === "late") {
      return `⏰ إشعار تأخير

عزيزي/عزيزتي ${guardianName},

${studentName} وصل/ت متأخر/ة إلى محاضرة اليوم:

📚 المحاضرة: ${shortName}
📅 التاريخ: ${sessionDate}

فريق Code School 💻`;
    } else if (status === "excused") {
      return `ℹ️ إشعار غياب بعذر

عزيزي/عزيزتي ${guardianName},

${studentName} كان/ت غائب/ة بعذر:

📚 المحاضرة: ${shortName}
📅 التاريخ: ${sessionDate}

فريق Code School 💻`;
    }
  }

  return `Notification for ${studentName} - Status: ${status}`;
}

export function prepareSessionUpdateMessage(
  recipientName,
  session,
  group,
  status,
  language = "ar",
  guardianName = "ولي الأمر",
  studentName = "الطالب",
  enrollmentNumber = "N/A",
) {
  const sessionDate = new Date(session.scheduledDate);
  const formattedDate = sessionDate.toLocaleDateString(
    language === "en" ? "en-US" : "ar-EG",
    { weekday: "long", year: "numeric", month: "long", day: "numeric" },
  );
  const shortName = extractSessionShortName(session.title) || session.title;

  if (language === "en") {
    if (status === "cancelled") {
      return `ℹ️ Session Cancellation – Code School

Dear ${guardianName},

Today's session has been cancelled:

📘 Session: ${shortName}
👨‍🎓 Student: ${studentName} (ID: ${enrollmentNumber})
📅 Date: ${formattedDate}
⏰ Time: ${session.startTime} - ${session.endTime}

This session will NOT be counted from your package.
A makeup session will be arranged soon.

Code School Team 💻`;
    } else {
      return `📅 Session Rescheduling – Code School

Dear ${guardianName},

The upcoming session has been rescheduled:

📘 Session: ${shortName}
👨‍🎓 Student: ${studentName} (ID: ${enrollmentNumber})
📅 Original Date: ${formattedDate}
⏰ Time: ${session.startTime} - ${session.endTime}

This session will NOT be lost from your package.

Code School Team 💻`;
    }
  } else {
    if (status === "cancelled") {
      return `ℹ️ إشعار إلغاء الجلسة – Code School

عزيزي/عزيزتي ${guardianName}،

تم إلغاء جلسة اليوم:

📘 الجلسة: ${shortName}
👨‍🎓 الطالب: ${studentName} (الرقم: ${enrollmentNumber})
📅 التاريخ: ${formattedDate}
⏰ الوقت: ${session.startTime} - ${session.endTime}

هذه الجلسة لن تحسب من الباقة.
سيتم ترتيب جلسة تعويضية قريباً.

إدارة Code School 💻`;
    } else {
      return `📅 إشعار إعادة جدولة – Code School

عزيزي/عزيزتي ${guardianName}،

تمت إعادة جدولة الجلسة القادمة:

📘 الجلسة: ${shortName}
👨‍🎓 الطالب: ${studentName} (الرقم: ${enrollmentNumber})
📅 التاريخ الأصلي: ${formattedDate}
⏰ الوقت: ${session.startTime} - ${session.endTime}

هذه الجلسة لن تضيع من الباقة.

إدارة Code School 💻`;
    }
  }
}

export function prepareReminderMessages(
  studentName,
  session,
  group,
  reminderType,
  language,
  guardianName,
  enrollmentNumber = "",
) {
  const sessionDate = new Date(session.scheduledDate);
  const formattedDate = sessionDate.toLocaleDateString(
    language === "en" ? "en-US" : "ar-EG",
    { weekday: "long", year: "numeric", month: "long", day: "numeric" },
  );
  const shortName = extractSessionShortName(session.title) || session.title;

  const guardianMessage = {};
  const studentMessage = {};
  const is15min = reminderType === "15min" || reminderType === "1hour";

  if (language === "en") {
    if (!is15min) {
      guardianMessage.content = `📅 Session Reminder – Code School

Dear ${guardianName},

24-hour reminder for ${studentName} (ID: ${enrollmentNumber}):

📘 Session: ${shortName}
👥 Group: ${group.name || group.code}
📅 Date: ${formattedDate}
⏰ Time: ${session.startTime} – ${session.endTime}

Code School Team 💻`;

      studentMessage.content = `📅 Session Reminder – Code School

Hello ${studentName},

Your session is tomorrow:

📘 Session: ${shortName}
👥 Group: ${group.name || group.code}
📅 Date: ${formattedDate}
⏰ Time: ${session.startTime} – ${session.endTime}
${session.meetingLink ? `🔗 Meeting Link: ${session.meetingLink}` : ""}

Code School Team 💻`;
    } else {
      guardianMessage.content = `⏰ Session Starting in 15 Minutes – Code School

Dear ${guardianName},

${studentName}'s session starts in 15 minutes:

📘 Session: ${shortName}
⏰ Time: ${session.startTime} – ${session.endTime}
${session.meetingLink ? `🔗 Join Link: ${session.meetingLink}` : ""}

Code School Team 💻`;

      studentMessage.content = `⏰ Session Starting in 15 Minutes!

Hello ${studentName},

Your session starts in 15 minutes:

📘 Session: ${shortName}
⏰ Time: ${session.startTime} – ${session.endTime}
${session.meetingLink ? `🔗 Join Link: ${session.meetingLink}` : ""}

Get ready now! 🚀
Code School Team 💻`;
    }
  } else {
    if (!is15min) {
      guardianMessage.content = `📅 تذكير الجلسة – Code School

عزيزي/عزيزتي ${guardianName}،

تذكير قبل 24 ساعة لحصة ${studentName}:

📘 الجلسة: ${shortName}
👥 المجموعة: ${group.name || group.code}
📅 التاريخ: ${formattedDate}
⏰ الوقت: ${session.startTime} – ${session.endTime}

فريق Code School 💻`;

      studentMessage.content = `📅 تذكير الجلسة – Code School

مرحباً ${studentName}،

جلستك بكرة:

📘 الجلسة: ${shortName}
📅 التاريخ: ${formattedDate}
⏰ الوقت: ${session.startTime} – ${session.endTime}

فريق Code School 💻`;
    } else {
      guardianMessage.content = `⏰ الحصة هتبدأ بعد ربع ساعة – Code School

عزيزي/عزيزتي ${guardianName}،

حصة ${studentName} هتبدأ بعد 15 دقيقة:

📘 الجلسة: ${shortName}
⏰ الوقت: ${session.startTime} – ${session.endTime}
${session.meetingLink ? `🔗 رابط الدخول: ${session.meetingLink}` : ""}

فريق Code School 💻`;

      studentMessage.content = `⏰ الحصة هتبدأ بعد ربع ساعة!

مرحباً ${studentName}،

جلستك هتبدأ بعد 15 دقيقة:

📘 الجلسة: ${shortName}
⏰ الوقت: ${session.startTime} – ${session.endTime}
${session.meetingLink ? `🔗 رابط الدخول: ${session.meetingLink}` : ""}

استعد دلوقتي! 🚀
فريق Code School 💻`;
    }
  }

  guardianMessage.recipientType = "guardian";
  studentMessage.recipientType = "student";

  return { guardianMessage, studentMessage };
}

export function prepareReminderMessage(
  studentName,
  session,
  group,
  reminderType,
  language = "ar",
) {
  const messages = prepareReminderMessages(
    studentName,
    session,
    group,
    reminderType,
    language,
    "ولي الأمر",
    "",
  );
  return messages.studentMessage.content;
}

export function getDefaultGuardianMessage(language = "ar") {
  if (language === "ar") {
    return `{salutation}،

يسرنا إعلامكم بأنه تم تسجيل {childTitle} {studentName} بنجاح في Code School! 🎉

📘 البرنامج: {courseName}
👥 المجموعة: {groupName}
📅 تاريخ البدء: {startDate}
⏰ الموعد: {timeFrom} – {timeTo}
{instructor}

نتطلع لرؤية تقدم {studentName} معنا! 🚀

فريق Code School 💻`;
  } else {
    return `{salutation},

We are pleased to inform you that {childTitle} {studentName} has been successfully enrolled at Code School! 🎉

📘 Program: {courseName}
👥 Group: {groupName}
📅 Start Date: {startDate}
⏰ Schedule: {timeFrom} – {timeTo}
{instructor}

We look forward to seeing {studentName}'s progress! 🚀

Code School Team 💻`;
  }
}

export function getDefaultStudentMessage(language = "ar") {
  if (language === "ar") {
    return `{salutation}،

يسرنا إعلامك بأنه تم تسجيلك بنجاح في Code School! 🎉

📘 البرنامج: {courseName}
👥 المجموعة: {groupName}
📅 تاريخ البدء: {startDate}
⏰ الموعد: {timeFrom} – {timeTo}
{instructor}

فريق Code School 💻`;
  } else {
    return `{salutation},

We are pleased to confirm your enrollment at Code School! 🎉

📘 Program: {courseName}
👥 Group: {groupName}
📅 Start Date: {startDate}
⏰ Schedule: {timeFrom} – {timeTo}
{instructor}

Code School Team 💻`;
  }
}

export function getDefaultCompletionMessage(language = "ar") {
  if (language === "ar") {
    return `🎓 مبروك {studentName}!

تهانينا على إتمام دورة {courseName} بنجاح! 🎉

📚 المجموعة: {groupName} ({groupCode})

مع أطيب التمنيات،
فريق Code School`;
  } else {
    return `🎓 Congratulations {studentName}!

Congratulations on successfully completing {courseName}! 🎉

📚 Group: {groupName} ({groupCode})

Best regards,
Code School Team`;
  }
}

function buildInstructorsNames(instructors, language = "ar") {
  if (!instructors || instructors.length === 0) return "";

  const names = instructors
    .map((i) => i.userId?.name || i.name)
    .filter(Boolean);

  if (names.length === 0) return "";
  if (names.length === 1) return names[0];

  if (language === "ar") {
    if (names.length === 2) return `${names[0]} و ${names[1]}`;
    return names.slice(0, -1).join(" / ") + " / " + names[names.length - 1];
  } else {
    if (names.length === 2) return `${names[0]} & ${names[1]}`;
    return names.slice(0, -1).join(", ") + " & " + names[names.length - 1];
  }
}

async function getFirstSessionMeetingLink(groupId) {
  try {
    const firstSession = await Session.findOne({
      groupId,
      isDeleted: false,
      status: { $in: ["scheduled", "completed"] },
      meetingLink: { $exists: true, $ne: null, $ne: "" },
    })
      .sort({ scheduledDate: 1 })
      .select("meetingLink")
      .lean();
    return firstSession?.meetingLink || "";
  } catch (error) {
    console.error("❌ Error fetching first session meeting link:", error);
    return "";
  }
}

async function getCompletedModuleIndexes(groupId) {
  const sessions = await Session.find({ groupId, isDeleted: false }).lean();

  const byModule = {};
  sessions.forEach((s) => {
    if (!byModule[s.moduleIndex]) byModule[s.moduleIndex] = [];
    byModule[s.moduleIndex].push(s);
  });

  const completed = [];
  Object.entries(byModule).forEach(([idx, moduleSessions]) => {
    const allDone =
      moduleSessions.length > 0 &&
      moduleSessions.every((s) => s.status === "completed");
    if (allDone) completed.push(Number(idx));
  });

  return completed.sort((a, b) => a - b);
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ sendModuleOverviewMessage
// ✅ NEW:
//   - kids  → بيتبعت لولي الأمر (زي ما كان)
//   - adults → بيتبعت للطالب مباشرة باستخدام قالب module_overview_adult
// ═══════════════════════════════════════════════════════════════════════════
async function sendModuleOverviewMessage(
  student,
  group,
  moduleData,
  moduleIdx,
) {
  const language = student.communicationPreferences?.preferredLanguage || "ar";
  const gender = student.personalInfo?.gender || "male";
  const relationship = student.guardianInfo?.relationship || "father";
  const guardianName = student.guardianInfo?.name || "";
  const guardianNickname = student.guardianInfo?.nickname || null;
  const studentNickname = student.personalInfo?.nickname || null;
  const studentName = student.personalInfo?.fullName || "";

  // ✅ هل الطالب بالغ؟
  const isAdult = student.studentType === "adults";

  // ✅ اختيار المستلم حسب النوع
  const recipientType = isAdult ? "student" : "guardian";
  const recipientPhone = isAdult
    ? student.personalInfo?.whatsappNumber
    : student.guardianInfo?.whatsappNumber || student.guardianInfo?.phone;

  if (!recipientPhone) {
    return {
      success: false,
      skipped: true,
      reason: isAdult ? "no_student_phone" : "no_guardian_phone",
    };
  }

  // ✅ اختيار القالب حسب النوع
  const templateType = isAdult ? "module_overview_adult" : "module_overview";

  const template = await getMessageTemplate(
    templateType,
    language,
    recipientType,
  );

  const studentDisplayName =
    (language === "ar" ? studentNickname?.ar : studentNickname?.en) ||
    studentName.split(" ")[0] ||
    studentName;

  const supervisorName =
    (await wapilotService.getDbVariable("supervisorName", language)) || "";

  const courseName = group.courseSnapshot?.title || group.courseId?.title || "";

  // ✅ بناء المتغيرات حسب المستلم
  let vars;
  if (isAdult) {
    const studentSalutation = await wapilotService.getStudentSalutation(
      gender,
      language,
      studentNickname?.ar,
      studentNickname?.en,
    );
    vars = {
      studentSalutation,
      studentName: studentDisplayName,
      moduleTitle: moduleData?.title || "",
      moduleDescription: moduleData?.description || "",
      supervisorName,
      courseName,
      groupName: group.name || "",
    };
  } else {
    const guardianSalutation = await wapilotService.getGuardianSalutation(
      guardianName,
      relationship,
      guardianNickname,
      language,
    );
    const childTitle = await wapilotService.getStudentChildTitle(
      gender,
      language,
    );
    vars = {
      guardianSalutation,
      childTitle,
      studentName: studentDisplayName,
      moduleTitle: moduleData?.title || "",
      moduleDescription: moduleData?.description || "",
      supervisorName,
      courseName,
      groupName: group.name || "",
    };
  }

  let content = template.content;
  Object.entries(vars).forEach(([key, value]) => {
    content = content.replace(new RegExp(`\\{${key}\\}`, "g"), value ?? "");
  });

  return await wapilotService.sendAndLogEvalMessage({
    studentId: student._id,
    phoneNumber: recipientPhone,
    messageContent: content,
    messageType: templateType,
    language,
    metadata: {
      groupId: group._id,
      groupName: group.name,
      moduleIndex: moduleIdx,
      moduleTitle: moduleData?.title,
      recipientType,
      isAdult,
      automationType: "module_progress_cron",
    },
  });
}

async function claimModuleOverviewSlot(
  studentId,
  groupId,
  courseId,
  moduleIdx,
  moduleTitle,
) {
  try {
    const updated = await Student.findOneAndUpdate(
      {
        _id: studentId,
        moduleOverviewsSent: {
          $not: { $elemMatch: { groupId, moduleIndex: moduleIdx } },
        },
      },
      {
        $push: {
          moduleOverviewsSent: {
            groupId,
            courseId,
            moduleIndex: moduleIdx,
            moduleTitle,
            sentAt: new Date(),
            status: "sending",
          },
        },
      },
      { new: true },
    );
    return !!updated;
  } catch (err) {
    console.error(
      `❌ claimModuleOverviewSlot error [student=${studentId}, module=${moduleIdx}]:`,
      err.message,
    );
    return false;
  }
}

async function markModuleOverviewSent(studentId, groupId, moduleIdx) {
  try {
    await Student.updateOne(
      {
        _id: studentId,
        moduleOverviewsSent: {
          $elemMatch: { groupId, moduleIndex: moduleIdx, status: "sending" },
        },
      },
      { $set: { "moduleOverviewsSent.$.status": "sent" } },
    );
  } catch (err) {
    console.error(
      `⚠️ markModuleOverviewSent error [student=${studentId}, module=${moduleIdx}]:`,
      err.message,
    );
  }
}

// ✅ بعد محاولة إرسال فعلية فشلت: منمسحش الحجز (ممكن الرسالة وصلت فعلاً
// والـ API رجّع خطأ/timeout). بنعلّمها failed عشان الكرون ما يبعتهاش تاني.
async function markModuleOverviewFailed(
  studentId,
  groupId,
  moduleIdx,
  errorMsg,
) {
  try {
    await Student.updateOne(
      {
        _id: studentId,
        moduleOverviewsSent: {
          $elemMatch: { groupId, moduleIndex: moduleIdx, status: "sending" },
        },
      },
      {
        $set: {
          "moduleOverviewsSent.$.status": "failed",
          "moduleOverviewsSent.$.error": String(errorMsg || "").slice(0, 500),
        },
      },
    );
  } catch (err) {
    console.error(
      `⚠️ markModuleOverviewFailed error [student=${studentId}, module=${moduleIdx}]:`,
      err.message,
    );
  }
}

async function releaseModuleOverviewClaim(studentId, groupId, moduleIdx) {
  try {
    await Student.updateOne(
      {
        _id: studentId,
        moduleOverviewsSent: {
          $elemMatch: { groupId, moduleIndex: moduleIdx, status: "sending" },
        },
      },
      {
        $pull: {
          moduleOverviewsSent: {
            groupId,
            moduleIndex: moduleIdx,
            status: "sending",
          },
        },
      },
    );
  } catch (err) {
    console.error(
      `⚠️ releaseModuleOverviewClaim error [student=${studentId}, module=${moduleIdx}]:`,
      err.message,
    );
  }
}

export async function checkAndSendModuleOverviewNotifications() {
  const groups = await Group.find({
    status: "active",
    isDeleted: false,
    isArchived: { $ne: true },
    sessionsGenerated: true,
    "hold.isHeld": { $ne: true },
    isMakeupGroup: { $ne: true },
  })
    .populate({ path: "courseId", select: "title curriculum" })
    .populate("students");

  const results = [];

  for (const group of groups) {
    try {
      if (group.isMakeupGroup === true) {
        console.log(
          `⏭️ [MAKEUP GUARD] Skipping makeup group ${group._id} in module overview cron`,
        );
        continue;
      }

      const curriculum =
        group.courseId?.curriculum?.length > 0
          ? group.courseId.curriculum
          : group.courseSnapshot?.curriculum || [];

      if (!curriculum.length) continue;

      const completedModules = await getCompletedModuleIndexes(group._id);
      if (completedModules.length === 0) continue;

      const highestCompleted = Math.max(...completedModules);

      // ✅ الموديول الجديد الوحيد اللي هيتبعت: اللي بعد آخر موديول خلص
      const nextModuleIdx = highestCompleted + 1;
      if (nextModuleIdx < 1 || nextModuleIdx >= curriculum.length) continue;

      const moduleData = curriculum[nextModuleIdx];

      const studentsInGroup = (group.students || []).filter(
        (s) => s && !isStudentPausedInGroup(s, group._id),
      );

      for (const student of studentsInGroup) {
        if (!student) continue;

        const isAdult = student.studentType === "adults";

        // ✅ فحص الصلاحية قبل الحجز
        const eligible = await canSendMessage(student);
        if (!eligible) continue;

        const moduleIdx = nextModuleIdx;

        // 🔒 حجز atomic — أي entry موجودة (sending/sent/failed) = ممنوع الإرسال
        const claimed = await claimModuleOverviewSlot(
          student._id,
          group._id,
          group.courseId?._id,
          moduleIdx,
          moduleData?.title,
        );

        if (!claimed) {
          results.push({
            studentId: student._id,
            groupId: group._id,
            moduleIndex: moduleIdx,
            success: false,
            skipped: "already_claimed",
          });
          continue;
        }

        let sendResult;
        try {
          sendResult = await sendModuleOverviewMessage(
            student,
            group,
            moduleData,
            moduleIdx,
          );
        } catch (sendErr) {
          console.error(
            `❌ sendModuleOverviewMessage threw [student=${student._id}, module=${moduleIdx}]:`,
            sendErr.message,
          );
          sendResult = { success: false, error: sendErr.message };
        }

        if (sendResult?.success) {
          await markModuleOverviewSent(student._id, group._id, moduleIdx);
        } else if (sendResult?.skipped) {
          // مفيش إرسال حصل (مفيش رقم) → نفك الحجز
          await releaseModuleOverviewClaim(student._id, group._id, moduleIdx);
        } else {
          // محاولة إرسال فعلية فشلت → منكررش
          await markModuleOverviewFailed(
            student._id,
            group._id,
            moduleIdx,
            sendResult?.error,
          );
        }

        results.push({
          studentId: student._id,
          groupId: group._id,
          moduleIndex: moduleIdx,
          success: !!sendResult?.success,
          isAdult,
          recipientType: isAdult ? "student" : "guardian",
          skipped: sendResult?.skipped ? sendResult.reason : undefined,
          error: sendResult?.success ? undefined : sendResult?.error,
        });
      }
    } catch (groupErr) {
      console.error(`❌ Error checking group ${group._id}:`, groupErr.message);
    }
  }

  console.log(
    `\n✅ MODULE OVERVIEW CRON DONE — sent: ${results.filter((r) => r.success).length}/${results.length}`,
  );
  return {
    processed: results.length,
    sent: results.filter((r) => r.success).length,
    results,
  };
}

async function isGroupFullyCompleted(groupId) {
  const sessions = await Session.find({ groupId, isDeleted: false })
    .select("status")
    .lean();
  if (sessions.length === 0) return false;
  return sessions.every((s) => ["completed", "cancelled"].includes(s.status));
}

async function getStudentCertificates(student, group, course) {
  try {
    const issued = student.issuedCertificates || [];
    if (issued.length === 0) return [];

    const courseIdStr = course?._id?.toString();
    if (!courseIdStr) return [];

    const curriculum =
      course.curriculum?.length > 0
        ? course.curriculum
        : group.courseSnapshot?.curriculum || [];

    const certificates = [];

    for (const cert of issued) {
      if (cert.courseId?.toString() !== courseIdStr) continue;
      if (!cert.imageUrl) continue;

      const moduleIdStr = cert.moduleId?.toString();
      let moduleTitle = "";
      let moduleIndex = -1;

      for (let i = 0; i < curriculum.length; i++) {
        if (curriculum[i]?._id?.toString() === moduleIdStr) {
          moduleTitle = curriculum[i].title || "";
          moduleIndex = i;
          break;
        }
      }

      if (moduleIndex === -1 && moduleIdStr?.startsWith("module-")) {
        const parsed = parseInt(moduleIdStr.replace("module-", ""), 10);
        if (!isNaN(parsed) && curriculum[parsed]) {
          moduleTitle = curriculum[parsed].title || "";
          moduleIndex = parsed;
        }
      }

      certificates.push({
        moduleTitle: moduleTitle || `Module ${moduleIndex + 1}`,
        imageUrl: cert.imageUrl,
        moduleIndex,
      });
    }

    certificates.sort((a, b) => a.moduleIndex - b.moduleIndex);
    return certificates;
  } catch (err) {
    console.error("❌ getStudentCertificates error:", err.message);
    return [];
  }
}

export async function checkAndSendGroupCompletionNotifications() {
  console.log(`\n🎓 Checking for completed groups...`);

    const groups = await Group.find({
    isDeleted: false,
    isArchived: { $ne: true }, // ✅ NEW
    status: { $in: ["active", "completed"] },
    "hold.isHeld": { $ne: true },
    "metadata.completionNotification.sent": { $ne: true },
    isMakeupGroup: { $ne: true },
  })
    .populate({ path: "courseId", select: "title curriculum hasCertificate" })
    .populate("students");

  console.log(`📋 Found ${groups.length} candidate group(s)`);

  const results = [];

  for (const group of groups) {
    try {
      if (group.isMakeupGroup === true) {
        console.log(
          `⏭️ [MAKEUP GUARD] Skipping makeup group "${group.name}" (${group._id}) in completion cron`,
        );
        results.push({
          groupId: group._id,
          groupName: group.name,
          groupCode: group.code,
          success: false,
          skipped: "makeup_group",
        });
        continue;
      }

      const fullyCompleted = await isGroupFullyCompleted(group._id);
      if (!fullyCompleted) continue;

      // 🔒 Claim ذري — أول كرون يحجز الجروب، أي كرون تاني (متوازي) يتخطاه
      const claimed = await Group.findOneAndUpdate(
        {
          _id: group._id,
          "metadata.completionNotification.sent": { $ne: true },
        },
        {
          $set: {
            "metadata.completionNotification.sent": true,
            "metadata.completionNotification.sentAt": new Date(),
          },
        },
      );

      if (!claimed) {
        console.log(
          `🔒 Group "${group.name}" completion already claimed — skipping`,
        );
        results.push({
          groupId: group._id,
          groupName: group.name,
          groupCode: group.code,
          success: false,
          skipped: "already_claimed",
        });
        continue;
      }

      console.log(
        `\n🎓 Group "${group.name}" is fully completed — sending notifications`,
      );

      const feedbackLink = group.metadata?.feedbackLink || null;

      const sendResult = await onGroupCompleted(
        group._id,
        null,
        feedbackLink,
        {},
      );

      // ✅ لو ولا رسالة اتبعتت (فشل كلي) نفك الحجز عشان يحاول تاني.
      //    لو حتى رسالة واحدة اتبعتت يفضل محجوز → ممنوع التكرار.
      await Group.findByIdAndUpdate(group._id, {
        $set: {
          "metadata.completionNotification": {
            sent: !!sendResult.success,
            sentAt: new Date(),
            studentsNotified: sendResult.successCount || 0,
            studentsFailed: sendResult.failCount || 0,
            feedbackLink: feedbackLink || "",
            results: sendResult.notificationResults || [],
          },
          "metadata.completionNotifiedAt": new Date(),
          ...(sendResult.success ? { status: "completed" } : {}),
        },
      });

      results.push({
        groupId: group._id,
        groupName: group.name,
        groupCode: group.code,
        success: sendResult.success,
        successCount: sendResult.successCount || 0,
        failCount: sendResult.failCount || 0,
      });
    } catch (groupErr) {
      // ⚠️ مش بنفك الحجز هنا: ممكن رسايل اتبعتت قبل الـ exception، وده أأمن ضد التكرار
      console.error(
        `❌ Error processing group ${group._id}:`,
        groupErr.message,
      );
      results.push({
        groupId: group._id,
        groupName: group.name,
        success: false,
        error: groupErr.message,
      });
    }
  }

  console.log(
    `\n✅ GROUP COMPLETION CRON DONE — sent: ${results.filter((r) => r.success).length}/${results.length}`,
  );

  return {
    processed: results.length,
    sent: results.filter((r) => r.success).length,
    results,
  };
}

function buildMapsLink(group, session) {
  const loc = group?.locationDetails || {};

  if (loc.lat != null && loc.lng != null) {
    return `https://www.google.com/maps?q=${loc.lat},${loc.lng}`;
  }
  if (loc.address) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.address)}`;
  }
  if (loc.placeName || group?.location) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      loc.placeName || group.location,
    )}`;
  }
  return "";
}

async function prepareOfflineLocationVariables(
  group,
  session,
  language = "ar",
) {
  const loc = group?.locationDetails || {};

  const placeName =
    loc.placeName ||
    group?.location ||
    (language === "ar" ? "مقر Code School" : "Code School Campus");

  const address =
    loc.address ||
    loc.extraDetails ||
    (language === "ar" ? "يرجى مراجعة الإدارة" : "Please contact admin");

  const mapsLink = buildMapsLink(group, session);

  return { placeName, address, mapsLink };
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ sendOfflineLocationReminder (24h)
// ✅ NEW:
//   - kids → reminder_24h_offline_student/guardian
//   - adults → reminder_24h_offline_adult (للطالب فقط)
// ═══════════════════════════════════════════════════════════════════════════
export async function sendOfflineLocationReminder(sessionId, metadata = {}) {
  try {
    console.log(`\n📍 OFFLINE 24h Reminder ==========`);
    console.log(`📋 Session: ${sessionId}`);

    const session = await Session.findById(sessionId)
      .populate("groupId")
      .lean();
    if (!session) throw new Error("Session not found");

    const group = await Group.findById(session.groupId._id || session.groupId)
      .populate("instructors.userId", "name email gender language profile")
      .lean();
    if (!group) throw new Error("Group not found");

    const holdCheck = await canSessionSendMessages(sessionId);
    if (!holdCheck.ok) {
      console.log(
        `⏭️ [HOLD GUARD] sendOfflineLocationReminder skipped — ${holdCheck.reason}`,
      );
      return { success: false, reason: holdCheck.reason };
    }

    const deliveryMode = resolveDeliveryMode(session, group);
    if (deliveryMode !== "offline") {
      return {
        success: false,
        reason: "not_offline",
        message: "Session is not offline",
      };
    }

    const students = await Student.find({
      "academicInfo.groupIds": group._id,
      isDeleted: false,
      ...notPausedInGroup(group._id),
    }).lean();

    let sentCount = 0;
    let failCount = 0;
    const results = [];

    const scheduleKey = scheduleKeyOf(session); // ✅ NEW

    for (const student of students) {
      try {
        const eligible = await canSendMessage(student);
        if (!eligible) {
          failCount++;
          continue;
        }

        const isAdult = student.studentType === "adults";

        const { variables, language } = await prepareStudentVariables(
          student,
          group,
          session,
        );
        const locVars = await prepareOfflineLocationVariables(
          group,
          session,
          language,
        );
        Object.assign(variables, locVars);

        const studentTemplateType = isAdult
          ? "reminder_24h_offline_adult"
          : "reminder_24h_offline_student";
        const studentTpl = await getMessageTemplate(
          studentTemplateType,
          language,
          "student",
        );
        const finalStudentMessage = replaceVariables(
          studentTpl.content,
          variables,
        );

        let finalGuardianMessage = null;
        if (!isAdult) {
          const guardianTemplateType = "reminder_24h_offline_guardian";
          const guardianTpl = await getMessageTemplate(
            guardianTemplateType,
            language,
            "guardian",
          );
          finalGuardianMessage = replaceVariables(
            guardianTpl.content,
            variables,
          );
        }

        const result = await sendToStudentWithLogging({
          studentId: student._id,
          student,
          studentMessage: finalStudentMessage,
          guardianMessage: finalGuardianMessage,
          messageType: studentTemplateType,
          metadata: {
            sessionId,
            sessionTitle: session.title,
            scheduleKey, // ✅ NEW
            groupId: group._id,
            reminderType: "24hours_offline",
            mapsLink: locVars.mapsLink,
            placeName: locVars.placeName,
            isAdult,
            dedupe: metadata?.automatedCron === true,
          },
        });

        if (result.success) {
          sentCount++;
          results.push({ studentId: student._id, status: "sent", isAdult });
        } else {
          failCount++;
        }
      } catch (err) {
        console.error(`❌ Error for student ${student._id}:`, err.message);
        failCount++;
      }
    }

    return {
      success: sentCount > 0,
      totalStudents: students.length,
      successCount: sentCount,
      failCount,
      results,
    };
  } catch (error) {
    console.error("❌ Error in sendOfflineLocationReminder:", error);
    return { success: false, error: error.message };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ✅ sendOfflineDropoffAlert (30min)
// ✅ NEW:
//   - kids → reminder_30min_offline_student/guardian
//   - adults → reminder_30min_offline_adult (للطالب فقط)
// ═══════════════════════════════════════════════════════════════════════════
export async function sendOfflineDropoffAlert(sessionId, metadata = {}) {
  try {
    console.log(`\n🚗 OFFLINE 30min Drop-off Alert ==========`);
    const session = await Session.findById(sessionId)
      .populate("groupId")
      .lean();
    if (!session) throw new Error("Session not found");

    const group = await Group.findById(session.groupId._id || session.groupId)
      .populate("instructors.userId", "name email gender language profile")
      .lean();
    if (!group) throw new Error("Group not found");

    const holdCheck = await canSessionSendMessages(sessionId);
    if (!holdCheck.ok) {
      console.log(
        `⏭️ [HOLD GUARD] sendOfflineDropoffAlert skipped — ${holdCheck.reason}`,
      );
      return { success: false, reason: holdCheck.reason };
    }

    const deliveryMode = resolveDeliveryMode(session, group);
    if (deliveryMode !== "offline") {
      return { success: false, reason: "not_offline" };
    }

    const students = await Student.find({
      "academicInfo.groupIds": group._id,
      isDeleted: false,
      ...notPausedInGroup(group._id),
    }).lean();

    let sentCount = 0;
    let failCount = 0;
    const results = [];

    const scheduleKey = scheduleKeyOf(session); // ✅ NEW

    for (const student of students) {
      try {
        const eligible = await canSendMessage(student);
        if (!eligible) {
          failCount++;
          continue;
        }

        const isAdult = student.studentType === "adults";

        const { variables, language } = await prepareStudentVariables(
          student,
          group,
          session,
        );
        const locVars = await prepareOfflineLocationVariables(
          group,
          session,
          language,
        );
        Object.assign(variables, locVars);

        const studentTemplateType = isAdult
          ? "reminder_30min_offline_adult"
          : "reminder_30min_offline_student";
        const studentTpl = await getMessageTemplate(
          studentTemplateType,
          language,
          "student",
        );
        const finalStudentMessage = replaceVariables(
          studentTpl.content,
          variables,
        );

        let finalGuardianMessage = null;
        if (!isAdult) {
          const guardianTemplateType = "reminder_30min_offline_guardian";
          const guardianTpl = await getMessageTemplate(
            guardianTemplateType,
            language,
            "guardian",
          );
          finalGuardianMessage = replaceVariables(
            guardianTpl.content,
            variables,
          );
        }

        const result = await sendToStudentWithLogging({
          studentId: student._id,
          student,
          studentMessage: finalStudentMessage,
          guardianMessage: finalGuardianMessage,
          messageType: studentTemplateType,
          metadata: {
            sessionId,
            sessionTitle: session.title,
            scheduleKey, // ✅ NEW
            groupId: group._id,
            reminderType: "30min_offline",
            mapsLink: locVars.mapsLink,
            placeName: locVars.placeName,
            isAdult,
            dedupe: metadata?.automatedCron === true,
          },
        });

        if (result.success) {
          sentCount++;
          results.push({ studentId: student._id, status: "sent", isAdult });
        } else {
          failCount++;
        }
      } catch (err) {
        console.error(`❌ Error for student ${student._id}:`, err.message);
        failCount++;
      }
    }

    return {
      success: sentCount > 0,
      totalStudents: students.length,
      successCount: sentCount,
      failCount,
      results,
    };
  } catch (error) {
    console.error("❌ Error in sendOfflineDropoffAlert:", error);
    return { success: false, error: error.message };
  }
}

export async function sendOfflinePreAttendancePing(sessionId, metadata = {}) {
  try {
    console.log(`\n✅ OFFLINE Pre-Attendance Ping ==========`);
    const session = await Session.findById(sessionId)
      .populate("groupId")
      .lean();
    if (!session) throw new Error("Session not found");

    const group = await Group.findById(session.groupId._id || session.groupId)
      .populate("instructors.userId", "name email gender language profile")
      .lean();
    if (!group) throw new Error("Group not found");

    const holdCheck = await canSessionSendMessages(sessionId);
    if (!holdCheck.ok) {
      console.log(
        `⏭️ [HOLD GUARD] sendOfflinePreAttendancePing skipped — ${holdCheck.reason}`,
      );
      return { success: false, reason: holdCheck.reason };
    }

    const deliveryMode = resolveDeliveryMode(session, group);
    if (deliveryMode !== "offline") {
      return { success: false, reason: "not_offline" };
    }

    const students = await Student.find({
      "academicInfo.groupIds": group._id,
      isDeleted: false,
      ...notPausedInGroup(group._id),
    }).lean();

    let sentCount = 0;
    let failCount = 0;
    const results = [];

    const scheduleKey = scheduleKeyOf(session); // ✅ NEW

    for (const student of students) {
      try {
        const eligible = await canSendMessage(student);
        if (!eligible) {
          failCount++;
          continue;
        }

        const { variables, language } = await prepareStudentVariables(
          student,
          group,
          session,
        );

        const studentTpl = await getMessageTemplate(
          "pre_attendance_ping_student",
          language,
          "student",
        );
        const finalStudentMessage = replaceVariables(
          studentTpl.content,
          variables,
        );

        const guardianTpl = await getMessageTemplate(
          "pre_attendance_ping_guardian",
          language,
          "guardian",
        );
        const finalGuardianMessage = replaceVariables(
          guardianTpl.content,
          variables,
        );

        const result = await sendToStudentWithLogging({
          studentId: student._id,
          student,
          studentMessage: finalStudentMessage,
          guardianMessage: finalGuardianMessage,
          messageType: "pre_attendance_ping",
          metadata: {
            sessionId,
            sessionTitle: session.title,
            scheduleKey, // ✅ NEW
            groupId: group._id,
            reminderType: "pre_attendance_ping",
            dedupe: metadata?.automatedCron === true,
          },
        });

        if (result.success) {
          sentCount++;
          results.push({ studentId: student._id, status: "sent" });
        } else {
          failCount++;
        }
      } catch (err) {
        console.error(`❌ Error for student ${student._id}:`, err.message);
        failCount++;
      }
    }

    return {
      success: sentCount > 0,
      totalStudents: students.length,
      successCount: sentCount,
      failCount,
      results,
    };
  } catch (error) {
    console.error("❌ Error in sendOfflinePreAttendancePing:", error);
    return { success: false, error: error.message };
  }
}

export async function sendInstructorOfflineReminder(
  sessionId,
  reminderType,
  metadata = {},
) {
  try {
    console.log(`\n👨‍🏫 Instructor OFFLINE Reminder | Type: ${reminderType}`);

    const session = await Session.findById(sessionId)
      .populate("groupId")
      .lean();
    if (!session) throw new Error("Session not found");

    const group = await Group.findById(session.groupId._id || session.groupId)
      .populate("instructors.userId", "name email gender language profile")
      .lean();
    if (!group) throw new Error("Group not found");

    const holdCheck = await canSessionSendMessages(sessionId);
    if (!holdCheck.ok) {
      console.log(
        `⏭️ [HOLD GUARD] sendInstructorOfflineReminder skipped — ${holdCheck.reason}`,
      );
      return { success: false, reason: holdCheck.reason };
    }

    const deliveryMode = resolveDeliveryMode(session, group);
    if (deliveryMode !== "offline") {
      return { success: false, reason: "not_offline" };
    }

    if (!group.instructors || group.instructors.length === 0) {
      return { success: false, reason: "no_instructors" };
    }

    const WhatsAppTemplateInstructor = (
      await import("../models/WhatsAppTemplateInstructor")
    ).default;

    const dbTemplateTypeMap = {
      "24hours_offline": "reminder_24h_offline",
      "30min_offline": "reminder_30min_offline",
      pre_attendance_ping: "pre_attendance_ping",
    };

    const dbTemplateType = dbTemplateTypeMap[reminderType] || reminderType;
    const dbTemplate = await WhatsAppTemplateInstructor.findOne({
      templateType: dbTemplateType,
      isActive: true,
    }).lean();

    let successCount = 0;
    let failCount = 0;
    const results = [];

    for (const instructorEntry of group.instructors) {
      const instructor = instructorEntry.userId;
      if (!instructor?._id) {
        failCount++;
        continue;
      }

      const instructorPhone = instructor.profile?.phone?.trim();
      if (!instructorPhone) {
        failCount++;
        results.push({
          instructorId: instructor._id,
          status: "skipped",
          reason: "no_phone",
        });
        continue;
      }

      try {
        const { variables, language } = await prepareInstructorVariables(
          instructor,
          group,
          session,
        );
        const locVars = await prepareOfflineLocationVariables(
          group,
          session,
          language,
        );
        Object.assign(variables, locVars);

        let messageContent = "";

        if (dbTemplate) {
          messageContent =
            language === "ar"
              ? dbTemplate.contentAr || dbTemplate.content || ""
              : dbTemplate.contentEn || dbTemplate.contentAr || "";
        } else {
          if (reminderType === "24hours_offline") {
            messageContent =
              language === "ar"
                ? `{instructorSalutation} 👋\n\nتذكير: عندك حصة *{sessionName}* بكرة إن شاء الله (Offline)\n\n📅 التاريخ: {date}\n⏰ الوقت: {time}\n\n📍 المكان: {placeName}\n📌 {address}\n🗺️ {mapsLink}\n\n👥 المجموعة: {groupName}\n🔢 عدد الطلاب: {studentCount}\n\nفريق Code School 💻`
                : `{instructorSalutation} 👋\n\nReminder: You have an *offline* session *{sessionName}* tomorrow\n\n📅 Date: {date}\n⏰ Time: {time}\n\n📍 Location: {placeName}\n📌 {address}\n🗺️ {mapsLink}\n\n👥 Group: {groupName}\n🔢 Students: {studentCount}\n\nCode School 💻`;
          } else if (reminderType === "30min_offline") {
            messageContent =
              language === "ar"
                ? `{instructorSalutation} 👋\n\n⏰ فاضل 30 دقيقة على بداية حصة *{sessionName}*\n\n📍 المكان: {placeName}\n🗺️ {mapsLink}\n\n👥 المجموعة: {groupName}\n\nفريق Code School 💻`
                : `{instructorSalutation} 👋\n\n⏰ 30 minutes until *{sessionName}* starts\n\n📍 Location: {placeName}\n🗺️ {mapsLink}\n\n👥 Group: {groupName}\n\nCode School 💻`;
          } else {
            messageContent =
              language === "ar"
                ? `{instructorSalutation} 👋\n\nالحصة *{sessionName}* هتبدأ دلوقتي، ياريت نتأكد إن الطلاب موجودين وجاهزين ونسجل الحضور ✨\n\nفريق Code School 💻`
                : `{instructorSalutation} 👋\n\n*{sessionName}* is about to start, please make sure students are present and take attendance ✨\n\nCode School 💻`;
          }
        }

        const finalMessage = replaceVariables(messageContent, variables);
        const preparedPhone =
          wapilotService.preparePhoneNumber(instructorPhone);
        if (!preparedPhone) throw new Error("Invalid phone number");

        // ✅ بيبعت + بيسجّل في notificationHistory مع الـ instance
        const sendResult = await wapilotService.sendAndLogUserMessage({
          userId: instructor._id,
          phoneNumber: preparedPhone,
          messageContent: finalMessage,
          messageType: `${dbTemplateType}_instructor`,
          language,
          metadata: { groupId: group._id, groupName: group.name },
          instance: "main",
        });

        if (sendResult?.success) {
          successCount++;
          results.push({
            instructorId: instructor._id,
            instructorName: instructor.name,
            status: "sent",
            language,
          });
        } else {
          throw new Error(sendResult?.error || "Send failed");
        }
      } catch (err) {
        failCount++;
        results.push({
          instructorId: instructor._id,
          instructorName: instructor.name,
          status: "failed",
          reason: err.message,
        });
        console.error(`❌ Failed for ${instructor.name}:`, err.message);
      }
    }

    return { success: successCount > 0, successCount, failCount, results };
  } catch (error) {
    console.error("❌ Error in sendInstructorOfflineReminder:", error);
    return { success: false, error: error.message };
  }
}