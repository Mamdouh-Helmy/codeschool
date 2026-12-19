import { connectDB } from "@/lib/mongodb";
import CurriculumStage from "@/app/models/CurriculumStage";
import CurriculumCategory from "@/app/models/CurriculumCategory";
import AgeCategory from "@/app/models/AgeCategory";

/**
 * داتا اللستة (خفيفة): من غير media_url ولا outcomes، والوصف مقصوص.
 * التفاصيل الكاملة بتتجاب من /api/curriculum/[id] لما حد يفتح كورس.
 */
export async function fetchCurriculumList() {
  await connectDB();

  const [stages, categories, ageCategories] = await Promise.all([
    CurriculumStage.aggregate([
      { $sort: { order_index: 1 } },
      {
        $project: {
          title_en: 1,
          title_ar: 1,
          platform: 1,
          duration: 1,
          lessons_count: 1,
          projects_count: 1,
          order_index: 1,
          age_category_id: 1,
          category_id: 1,
          age_range: 1,
          language_type: 1,
          description_en: { $substrCP: [{ $ifNull: ["$description_en", ""] }, 0, 160] },
          description_ar: { $substrCP: [{ $ifNull: ["$description_ar", ""] }, 0, 160] },
        },
      },
    ]),
    // cover_image مش مستخدمة في الصفحة العامة، فشلناها من هنا
    CurriculumCategory.find({})
      .select("name slug description color order")
      .sort({ order: 1, createdAt: 1 })
      .lean(),
    AgeCategory.find({ is_active: true })
      .select("age_range name_en name_ar description_en description_ar order icon")
      .sort({ order: 1 })
      .lean(),
  ]);

  // ObjectId / Date → نصوص عشان تتخزن في الكاش وتتبعت للـ Client
  return JSON.parse(JSON.stringify({ stages, categories, ageCategories }));
}