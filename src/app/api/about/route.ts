import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import AboutSettings from "../../models/AboutSettings";
import { ABOUT_CONTENT, type AboutContent } from "@/components/About/aboutContent";
import { ensureAdmin } from "@/lib/adminGuard";

export const dynamic = "force-dynamic";

function mergeLocale(fallback: AboutContent, saved?: Partial<AboutContent>): AboutContent {
  if (!saved) return fallback;
  return {
    hero: {
      ...fallback.hero,
      ...(saved.hero || {}),
      primaryCta: { ...fallback.hero.primaryCta, ...(saved.hero?.primaryCta || {}) },
      lines: Array.isArray(saved.hero?.lines) ? saved.hero.lines : fallback.hero.lines,
    },
    story: {
      ...fallback.story,
      ...(saved.story || {}),
      segments: Array.isArray(saved.story?.segments) ? saved.story.segments : fallback.story.segments,
      mission: { ...fallback.story.mission, ...(saved.story?.mission || {}) },
      vision: { ...fallback.story.vision, ...(saved.story?.vision || {}) },
    },
    stats: {
      ...fallback.stats,
      ...(saved.stats || {}),
      items: Array.isArray(saved.stats?.items) ? saved.stats.items : fallback.stats.items,
    },
    principles: {
      ...fallback.principles,
      ...(saved.principles || {}),
      items: Array.isArray(saved.principles?.items) ? saved.principles.items : fallback.principles.items,
    },
    journey: {
      ...fallback.journey,
      ...(saved.journey || {}),
      items: Array.isArray(saved.journey?.items) ? saved.journey.items : fallback.journey.items,
    },
    cta: {
      ...fallback.cta,
      ...(saved.cta || {}),
    },
  };
}

export async function GET() {
  try {
    await connectDB();
    const doc = (await AboutSettings.findOne({ key: "main" }).lean()) as {
      ar?: Partial<AboutContent>;
      en?: Partial<AboutContent>;
    } | null;

    const data = {
      ar: mergeLocale(ABOUT_CONTENT.ar, doc?.ar),
      en: mergeLocale(ABOUT_CONTENT.en, doc?.en),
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

    const updated = (await AboutSettings.findOneAndUpdate(
      { key: "main" },
      { $set: update },
      { new: true, upsert: true },
    ).lean()) as { ar?: Partial<AboutContent>; en?: Partial<AboutContent> } | null;

    try {
      revalidatePath("/about");
    } catch {
      // ignore if called outside Next request lifecycle
    }

    return NextResponse.json({
      success: true,
      data: {
        ar: mergeLocale(ABOUT_CONTENT.ar, updated?.ar),
        en: mergeLocale(ABOUT_CONTENT.en, updated?.en),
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
