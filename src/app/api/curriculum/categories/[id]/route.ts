// src/app/api/curriculum/categories/[id]/route.ts
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import CurriculumCategory from "../../../../models/CurriculumCategory";
import CurriculumStage from "../../../../models/CurriculumStage";
import { ensureAdmin } from "@/lib/adminGuard";
import { revalidateCurriculum } from "@/lib/revalidateCurriculum";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const denied = await ensureAdmin(request);
    if (denied) return denied;

    await connectDB();
    const { id } = await context.params;
    const body = await request.json();

    const updates: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) {
      updates.name = body.name.trim();
    }
    if (typeof body.slug === "string" && body.slug.trim()) {
      updates.slug = body.slug.trim().toLowerCase();
    }
    // الوصف ممكن يتفضّى (نص فاضي مسموح)
    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }
    if (typeof body.cover_image === "string") {
      updates.cover_image = body.cover_image.trim();
    }
    if (typeof body.color === "string" && body.color.trim()) {
      updates.color = body.color.trim();
    }
    if (body.order !== undefined && Number.isFinite(Number(body.order))) {
      updates.order = Number(body.order);
    }

    const updated = await CurriculumCategory.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Category not found" },
        { status: 404 },
      );
    }

    revalidateCurriculum();

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Category updated successfully",
    });
  } catch (error: any) {
    console.error("Error updating curriculum category:", error);
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: "Category slug already exists" },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to update category" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const denied = await ensureAdmin(request);
    if (denied) return denied;

    await connectDB();
    const { id } = await context.params;

    const deleted = await CurriculumCategory.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Category not found" },
        { status: 404 },
      );
    }

    await CurriculumStage.updateMany(
      { category_id: id },
      { $set: { category_id: null } },
    );

    revalidateCurriculum();

    return NextResponse.json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting curriculum category:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete category" },
      { status: 500 },
    );
  }
}