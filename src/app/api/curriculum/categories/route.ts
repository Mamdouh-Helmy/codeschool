// src/app/api/curriculum/categories/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import CurriculumCategory from "../../../models/CurriculumCategory";
import { ensureAdmin } from "@/lib/adminGuard";
import { revalidateCurriculum } from "@/lib/revalidateCurriculum";

function makeSlug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function GET() {
  try {
    await connectDB();
    const categories = await CurriculumCategory.find({})
      .sort({ order: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({ success: true, data: categories });
  } catch (error) {
    console.error("Error fetching curriculum categories:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch curriculum categories" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const denied = await ensureAdmin(request);
    if (denied) return denied;

    await connectDB();
    const body = await request.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json(
        { success: false, message: "Category name is required" },
        { status: 400 },
      );
    }

    const slug =
      typeof body.slug === "string" && body.slug.trim()
        ? makeSlug(body.slug)
        : makeSlug(name) || `category-${Date.now()}`;

    const category = await CurriculumCategory.create({
      name,
      slug,
      description: typeof body.description === "string" ? body.description.trim() : "",
      cover_image: typeof body.cover_image === "string" ? body.cover_image.trim() : "",
      color: typeof body.color === "string" && body.color.trim() ? body.color.trim() : "#f97316",
      order: Number.isFinite(Number(body.order)) ? Number(body.order) : 0,
    });

    revalidateCurriculum();

    return NextResponse.json(
      { success: true, data: category, message: "Category created successfully" },
      { status: 201 },
    );
  } catch (error: any) {
    console.error("Error creating curriculum category:", error);
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: "Category slug already exists" },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to create category" },
      { status: 500 },
    );
  }
}