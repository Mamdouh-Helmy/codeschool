import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import YoungLeader from "../../../models/YoungLeader";
import { ensureAdmin } from "@/lib/adminGuard";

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

    const updated = await YoungLeader.findByIdAndUpdate(
      id,
      {
        $set: {
          name: body.name?.trim(),
          title: body.title?.trim() ?? "",
          age: body.age?.trim() ?? "",
          description: body.description?.trim() ?? "",
          image: body.image?.trim() ?? "",
          video: body.video?.trim() ?? "",
          portfolioLink: body.portfolioLink?.trim() ?? "",
          featured: body.featured !== false,
          order: Number.isFinite(Number(body.order)) ? Number(body.order) : 0,
        },
      },
      { new: true, runValidators: true },
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Leader not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating young leader:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update young leader" },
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
    const deleted = await YoungLeader.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Leader not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ success: true, message: "Deleted" });
  } catch (error) {
    console.error("Error deleting young leader:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete young leader" },
      { status: 500 },
    );
  }
}
