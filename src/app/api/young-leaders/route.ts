import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import YoungLeader from "../../models/YoungLeader";
import { ensureAdmin } from "@/lib/adminGuard";

export async function GET() {
  try {
    await connectDB();
    const leaders = await YoungLeader.find({})
      .sort({ order: 1, createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, data: leaders });
  } catch (error) {
    console.error("Error fetching young leaders:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch young leaders" },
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
        { success: false, message: "Student name is required" },
        { status: 400 },
      );
    }

    const created = await YoungLeader.create({
      name,
      title: body.title?.trim() || "",
      age: body.age?.trim() || "",
      description: body.description?.trim() || "",
      image: body.image?.trim() || "",
      video: body.video?.trim() || "",
      portfolioLink: body.portfolioLink?.trim() || "",
      featured: body.featured !== false,
      order: Number.isFinite(Number(body.order)) ? Number(body.order) : 0,
    });

    return NextResponse.json(
      { success: true, data: created, message: "Young leader created" },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error creating young leader:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create young leader" },
      { status: 500 },
    );
  }
}
