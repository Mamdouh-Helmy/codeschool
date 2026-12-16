import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import BookingLead from "../../models/BookingLead";
import { requireAdmin } from "@/utils/authMiddleware";

export async function GET(req: NextRequest) {
  const authCheck = await requireAdmin(req);
  if (!authCheck.authorized) {
    return "response" in authCheck
      ? authCheck.response
      : NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const leads = await BookingLead.find({}).sort({ createdAt: -1 }).limit(200).lean();
  return NextResponse.json({ success: true, data: leads });
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    const eventType =
      body.eventType === "whatsapp_click" ? "whatsapp_click" : "booking_confirmed";
    const planId = String(body.planId || "").trim();

    if (!planId) {
      return NextResponse.json(
        { success: false, message: "planId is required" },
        { status: 400 },
      );
    }

    if (eventType === "booking_confirmed") {
      const parentName = String(body.parentName || "").trim();
      const phone = String(body.phone || "").trim();
      const requestKey = String(body.requestKey || "").trim();

      if (!parentName || !phone) {
        return NextResponse.json(
          {
            success: false,
            message: "يرجى إدخال الاسم ورقم الهاتف لتأكيد الحجز",
          },
          { status: 400 },
        );
      }

      if (requestKey) {
        // Atomic idempotent upsert: guarantees the booking reaches the team only once
        const existing = await BookingLead.findOne({ requestKey }).lean();
        if (existing) {
          return NextResponse.json({
            success: true,
            duplicate: true,
            data: existing,
            message: "Booking already confirmed",
          });
        }
      }

      const created = await BookingLead.create({
        ...(requestKey ? { requestKey } : {}),
        eventType: "booking_confirmed",
        planId,
        planName: String(body.planName || ""),
        price: Number(body.price) || 0,
        currency: String(body.currency || "EGP"),
        parentName,
        phone,
        locale: body.locale === "en" ? "en" : "ar",
        source: body.source === "desktop" ? "desktop" : "mobile",
      });

      return NextResponse.json(
        { success: true, duplicate: false, data: created },
        { status: 201 },
      );
    }

    // Separate tracking for WhatsApp click (never mixed with confirmed booking)
    const waEvent = await BookingLead.create({
      eventType: "whatsapp_click",
      planId,
      planName: String(body.planName || ""),
      price: Number(body.price) || 0,
      currency: String(body.currency || "EGP"),
      parentName: String(body.parentName || "").trim(),
      phone: String(body.phone || "").trim(),
      locale: body.locale === "en" ? "en" : "ar",
      source: body.source === "desktop" ? "desktop" : "mobile",
    });

    return NextResponse.json({ success: true, data: waEvent }, { status: 201 });
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json({
        success: true,
        duplicate: true,
        message: "Booking already confirmed",
      });
    }
    console.error("POST /api/booking-leads error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to process booking request" },
      { status: 500 },
    );
  }
}
