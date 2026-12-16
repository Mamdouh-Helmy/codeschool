import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import HighlightSettings from "../../models/HighlightSettings";
import { ensureAdmin } from "@/lib/adminGuard";

const DEFAULT_DATA = {
  stats: [
    { number: "2500+", label_ar: "أولياء أمور راضون", label_en: "Happy Parents" },
    { number: "890+", label_ar: "مبرمجون صغار جاهزون", label_en: "Young Coders Ready" },
    { number: "3214+", label_ar: "إجمالي المشاركين", label_en: "Total Participants" },
    { number: "16+", label_ar: "شراكات ملهمة", label_en: "Inspiring Partnerships" },
  ],
  stories: [
    {
      title_ar: "حفل التخرج",
      title_en: "Graduation Ceremony",
      url: "https://youtube.com/shorts/5N1bYifaCws?si=iy3qO9nS0WXymkM2",
      thumb: "",
    },
    {
      title_ar: "مشاريع الطلاب",
      title_en: "Student Projects",
      url: "https://youtube.com/shorts/Xl6WWxK8HWY?si=vhUt4IfSGuMIVz_j",
      thumb: "",
    },
    {
      title_ar: "عرض الطلاب 2024",
      title_en: "Student Showcase 2024",
      url: "https://www.facebook.com/reel/1241224360842408",
      thumb: "/images/highlight/showcase.jpg",
    },
    {
      title_ar: "مسابقة البرمجة",
      title_en: "Coding Competition",
      url: "https://www.facebook.com/reel/846940067682949",
      thumb: "/images/highlight/competition.jpg",
    },
  ],
};

export async function GET() {
  try {
    await connectDB();
    const doc = await HighlightSettings.findOne({ key: "main" }).lean();
    return NextResponse.json({
      success: true,
      data: {
        stats: doc?.stats?.length ? doc.stats : DEFAULT_DATA.stats,
        stories: doc?.stories?.length ? doc.stories : DEFAULT_DATA.stories,
      },
    });
  } catch (error) {
    console.error("Error fetching highlights:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch highlights" },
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

    const updated = await HighlightSettings.findOneAndUpdate(
      { key: "main" },
      {
        $set: {
          stats: Array.isArray(body.stats) ? body.stats : [],
          stories: Array.isArray(body.stories) ? body.stories : [],
        },
      },
      { new: true, upsert: true, runValidators: true },
    ).lean();

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Highlights saved successfully",
    });
  } catch (error) {
    console.error("Error updating highlights:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update highlights" },
      { status: 500 },
    );
  }
}
