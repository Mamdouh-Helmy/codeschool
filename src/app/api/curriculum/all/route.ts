// src/app/api/curriculum/all/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import CurriculumStage from "../../../models/CurriculumStage";
import { fetchCurriculumList } from "@/lib/curriculumData";
import { revalidateCurriculum } from "@/lib/revalidateCurriculum";

/** يقبل array أو نص متعدد الأسطر (كل سطر نقطة) ويرجّع array نضيفة */
function normalizeOutcomes(value: unknown): string[] | undefined {
  if (value === undefined) return undefined;
  const arr = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split("\n")
      : [];
  return arr
    .filter((x): x is string => typeof x === "string")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function GET() {
  try {
    const { stages, categories, ageCategories } = await fetchCurriculumList();

    return NextResponse.json(
      { success: true, data: stages, categories, ageCategories },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      },
    );
  } catch (error) {
    console.error("Error fetching curriculum stages:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch curriculum stages" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();
    const body = await request.json();

    const requiredFields = [
      "age_range",
      "title_en",
      "title_ar",
      "platform",
      "language_type",
      "duration",
      "lessons_count",
      "projects_count",
      "description_en",
      "description_ar",
      "order_index",
    ];
    const missingFields = requiredFields.filter((field) => !body[field]);

    if (missingFields.length > 0) {
      return NextResponse.json(
        { success: false, message: `Missing required fields: ${missingFields.join(", ")}` },
        { status: 400 },
      );
    }

    const newStage = await CurriculumStage.create({
      ...body,
      outcomes_en: normalizeOutcomes(body.outcomes_en) ?? [],
      outcomes_ar: normalizeOutcomes(body.outcomes_ar) ?? [],
    });

    revalidateCurriculum();

    return NextResponse.json(
      { success: true, data: newStage, message: "Curriculum stage created successfully" },
      { status: 201 },
    );
  } catch (error: any) {
    console.error("Error creating curriculum stage:", error);

    if (error.name === "ValidationError") {
      return NextResponse.json(
        { success: false, message: "Validation error", errors: error.errors },
        { status: 400 },
      );
    }
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: "Curriculum stage with this order index already exists" },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to create curriculum stage" },
      { status: 500 },
    );
  }
}