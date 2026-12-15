import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import AboutSettings from "../../models/AboutSettings";

export async function GET() {
  try {
    await connectDB();
    let doc = await AboutSettings.findOne({ key: "main" }).lean();
    if (!doc) {
      doc = await AboutSettings.create({ key: "main" });
    }
    return NextResponse.json({ success: true, data: doc });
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
    await connectDB();
    const body = await request.json();

    const allowed = {
      heroTitle: body.heroTitle ?? "عن Code School",
      heroSubtitle: body.heroSubtitle ?? "",
      storyTitle: body.storyTitle ?? "",
      storyText: body.storyText ?? "",
      stats: Array.isArray(body.stats) ? body.stats : [],
      youngLeaders: Array.isArray(body.youngLeaders) ? body.youngLeaders : [],
      showcaseProjects: Array.isArray(body.showcaseProjects)
        ? body.showcaseProjects
        : [],
      highlights: Array.isArray(body.highlights) ? body.highlights : [],
    };

    const updated = await AboutSettings.findOneAndUpdate(
      { key: "main" },
      { $set: allowed },
      { new: true, upsert: true, runValidators: true },
    ).lean();

    return NextResponse.json({
      success: true,
      data: updated,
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
