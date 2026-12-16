import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import AboutSettings from "../../models/AboutSettings";
import { ABOUT_CONTENT } from "@/components/About/aboutContent";
import { ensureAdmin } from "@/lib/adminGuard";

export async function GET() {
  try {
    await connectDB();
    const doc = await AboutSettings.findOne({ key: "main" }).lean();

    const data = {
      ar: doc?.ar || ABOUT_CONTENT.ar,
      en: doc?.en || ABOUT_CONTENT.en,
    };

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Error fetching about settings:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch about settings" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const denied = await ensureAdmin(request);
    if (denied) return denied;

    await connectDB();
    const body = await request.json();

    const update: Record<string, unknown> = {};
    if (body.ar && typeof body.ar === "object") update.ar = body.ar;
    if (body.en && typeof body.en === "object") update.en = body.en;

    const updated = await AboutSettings.findOneAndUpdate(
      { key: "main" },
      { $set: update },
      { new: true, upsert: true },
    ).lean();

    return NextResponse.json({
      success: true,
      data: {
        ar: updated?.ar || ABOUT_CONTENT.ar,
        en: updated?.en || ABOUT_CONTENT.en,
      },
      message: "About settings saved successfully",
    });
  } catch (error) {
    console.error("Error updating about settings:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update about settings" },
      { status: 500 },
    );
  }
}
