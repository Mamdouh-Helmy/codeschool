//app/(site)/curriculum/page.tsx
import CurriculumTimeline from '@/components/Curriculum/CurriculumTimeline';
import HeroSub from "@/components/SharedComponent/HeroSub";
import React from "react";
import { Metadata } from "next";
import TicketSection from '@/components/Home/TicketSection';
import { connectDB } from '@/lib/mongodb';
import CurriculumCategory from '@/app/models/CurriculumCategory';
import CurriculumStage from '@/app/models/CurriculumStage';

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Curriculum | المناهج التعليمية | Code School",
  description: "Explore Code School coding curriculum categories and learning stages.",
};

export default async function CurriculumPage() {
  const breadcrumbLinks = [
    { href: "/", text: "Home" },
    { href: "/curriculum", text: "Curriculum" },
  ];

  let categories: any[] = [];
  let stages: any[] = [];

  try {
    await connectDB();
    [categories, stages] = await Promise.all([
      CurriculumCategory.find({}).sort({ order: 1, createdAt: 1 }).lean(),
      CurriculumStage.find({}).sort({ order_index: 1 }).lean(),
    ]);
  } catch (e) {
    console.error("Failed to load curriculum categories:", e);
  }

  return (
    <>
      <HeroSub
        title="Curriculum"
        description="Discover a wealth of insightful materials meticulously crafted to provide you with a comprehensive understanding of the subject matter."
        breadcrumbLinks={breadcrumbLinks}
      />

      {categories.length > 0 && (
        <section className="py-12 bg-slate-950 text-white">
          <div className="container mx-auto px-4 space-y-10">
            {categories.map((cat: any) => {
              const catId = cat._id.toString();
              const catStages = stages.filter(
                (st: any) => st.category_id && st.category_id.toString() === catId,
              );
              const accent = cat.color || "#f97316";

              return (
                <div
                  key={catId}
                  className="rounded-3xl overflow-hidden border border-white/10 bg-slate-900/80 shadow-xl"
                >
                  <div
                    className="relative p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6"
                    style={{
                      borderTop: `4px solid ${accent}`,
                      background: `linear-gradient(135deg, ${accent}22, transparent 65%)`,
                    }}
                  >
                    {cat.cover_image ? (
                      <img
                        src={cat.cover_image}
                        alt={cat.name}
                        className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover shrink-0 border border-white/15"
                      />
                    ) : (
                      <div
                        className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl flex items-center justify-center text-3xl font-bold text-white shrink-0"
                        style={{ backgroundColor: accent }}
                      >
                        {String(cat.name || "C").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-bold">{cat.name}</h2>
                      <p className="text-sm text-slate-300 mt-1">
                        {catStages.length} Stage{catStages.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>

                  {catStages.length > 0 && (
                    <div className="p-6 pt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {catStages.map((st: any) => (
                        <div
                          key={st._id.toString()}
                          className="rounded-2xl bg-slate-800/70 border border-white/10 p-4 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-xs font-semibold px-2.5 py-0.5 rounded-full text-white"
                              style={{ backgroundColor: accent }}
                            >
                              {st.platform}
                            </span>
                            <span className="text-xs text-slate-400">
                              {st.duration}
                            </span>
                          </div>
                          <h3 className="font-semibold text-base text-white">
                            {st.title_en || st.title_ar}
                          </h3>
                          <p className="text-xs text-slate-300 line-clamp-2">
                            {st.description_en || st.description_ar}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <CurriculumTimeline />
      <TicketSection />
    </>
  );
}