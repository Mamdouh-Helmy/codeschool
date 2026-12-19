// src/app/api/curriculum/[id]/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import CurriculumStage from '../../../models/CurriculumStage';
import mongoose from 'mongoose';
import { revalidateCurriculum } from '@/lib/revalidateCurriculum';

/** يقبل array أو نص متعدد الأسطر (كل سطر نقطة) ويرجّع array نضيفة */
function normalizeOutcomes(value: unknown): string[] | undefined {
  if (value === undefined) return undefined;
  const arr = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split('\n')
      : [];
  return arr
    .filter((x): x is string => typeof x === 'string')
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: 'Invalid stage ID' },
        { status: 400 }
      );
    }

    // lean + من غير populate: أسرع وأخف
    const stage = await CurriculumStage.findById(id).lean();

    if (!stage) {
      return NextResponse.json(
        { success: false, message: 'Stage not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: stage });
  } catch (error) {
    console.error('Error fetching curriculum stage:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch curriculum stage' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    const body = await request.json();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: 'Invalid stage ID' },
        { status: 400 }
      );
    }

    // منع إضافة مرحلة إلى فولدر آخر إذا كانت مرتبطة بفولدر حالي بالفعل
    if (body.category_id) {
      const existingStage = await CurriculumStage.findById(id)
        .select('category_id')
        .lean();

      if (!existingStage) {
        return NextResponse.json(
          { success: false, message: 'Stage not found' },
          { status: 404 }
        );
      }

      if (
        existingStage.category_id &&
        existingStage.category_id.toString() !== String(body.category_id)
      ) {
        return NextResponse.json(
          {
            success: false,
            message:
              'This stage is already assigned to another folder. Remove it from its current folder first.',
          },
          { status: 409 }
        );
      }
    }

    const update: Record<string, unknown> = { ...body };
    const outcomesEn = normalizeOutcomes(body.outcomes_en);
    const outcomesAr = normalizeOutcomes(body.outcomes_ar);
    if (outcomesEn !== undefined) update.outcomes_en = outcomesEn;
    if (outcomesAr !== undefined) update.outcomes_ar = outcomesAr;

    const updatedStage = await CurriculumStage.findByIdAndUpdate(
      id,
      update,
      { new: true, runValidators: true }
    );

    if (!updatedStage) {
      return NextResponse.json(
        { success: false, message: 'Stage not found' },
        { status: 404 }
      );
    }

    revalidateCurriculum();

    return NextResponse.json({
      success: true,
      data: updatedStage,
      message: 'Stage updated successfully'
    });
  } catch (error: any) {
    console.error('Error updating curriculum stage:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update stage' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: 'Invalid stage ID' },
        { status: 400 }
      );
    }

    const deletedStage = await CurriculumStage.findByIdAndDelete(id);

    if (!deletedStage) {
      return NextResponse.json(
        { success: false, message: 'Stage not found' },
        { status: 404 }
      );
    }

    revalidateCurriculum();

    return NextResponse.json({
      success: true,
      message: 'Stage deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting curriculum stage:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete stage' },
      { status: 500 }
    );
  }
}