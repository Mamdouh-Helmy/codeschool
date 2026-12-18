import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import CurriculumStage from "../../../models/CurriculumStage";
import CurriculumCategory from "../../../models/CurriculumCategory";
import AgeCategory from "../../../models/AgeCategory";

export async function GET() {
  try {
    await connectDB();
    const [stages, categories, ageCategories] = await Promise.all([
      CurriculumStage.find({})
        .select(
          "title_en title_ar platform duration lessons_count projects_count description_en description_ar order_index age_category_id category_id age_range language_type media_url",
        )
        .sort({ order_index: 1 })
        .lean(),
      CurriculumCategory.find({})
        .select("name slug cover_image color order")
        .sort({ order: 1, createdAt: 1 })
        .lean(),
      AgeCategory.find({ is_active: true })
        .select("age_range name_en name_ar description_en description_ar order icon")
        .sort({ order: 1 })
        .lean(),
    ]);

    return NextResponse.json(
      {
        success: true,
        data: stages,
        categories,
        ageCategories,
      },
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
        {
          success: false,
          message: `Missing required fields: ${missingFields.join(", ")}`,
        },
        { status: 400 },
      );
    }

    const newStage = await CurriculumStage.create(body);

    return NextResponse.json(
      {
        success: true,
        data: newStage,
        message: "Curriculum stage created successfully",
      },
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
        {
          success: false,
          message: "Curriculum stage with this order index already exists",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { success: false, message: "Failed to create curriculum stage" },
      { status: 500 },
    );
  }
}
