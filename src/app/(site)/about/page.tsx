// src/app/(site)/about/page.tsx
import type { Metadata } from "next";
import { Baloo_Bhaijaan_2 } from "next/font/google";
import AboutHero from "@/components/About/AboutHero";
import AboutStory from "@/components/About/AboutStory";
import AboutStats from "@/components/About/AboutStats";
import AboutPrinciples from "@/components/About/AboutPrinciples";
import AboutJourney from "@/components/About/AboutJourney";
import AboutCta from "@/components/About/AboutCta";
import "@/components/About/about.css";
import { connectDB } from "@/lib/mongodb";
import AboutSettings from "@/app/models/AboutSettings";

export const revalidate = 60;

const display = Baloo_Bhaijaan_2({
  subsets: ["arabic", "latin"],
  weight: ["600", "800"],
  variable: "--font-about-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "About | CodeSchool",
  description: "تعرّف على قصة CodeSchool ورسالتنا في تعليم البرمجة للأطفال والمبتدئين",
};

export default async function AboutPage() {
  let settings: any = null;
  try {
    await connectDB();
    settings = await AboutSettings.findOne({ key: "main" }).lean();
  } catch (e) {
    console.error("AboutPage DB fetch error:", e);
  }

  const youngLeaders = settings?.youngLeaders || [];
  const showcaseProjects = settings?.showcaseProjects || [];
  const highlights = settings?.highlights || [];

  return (
    <main className={display.variable}>
      <AboutHero />
      <AboutStory />
      <AboutStats />
      <AboutPrinciples />

      {/* سكشن قادة التكنولوجيا الصغار (الطلاب) */}
      {youngLeaders.length > 0 && (
        <section className="py-16 bg-slate-950 text-white">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold mb-2">
              تعرّف على قادة التكنولوجيا الصغار
            </h2>
            <p className="text-slate-400 mb-8">
              طلابنا المتميزون في رحلتهم نحو الإبداع والابتكار البرمجي.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {youngLeaders.map((student: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-900 border border-white/10 p-5 text-center space-y-3"
                >
                  {student.image ? (
                    <img
                      src={student.image}
                      alt={student.name}
                      className="w-24 h-24 rounded-full object-cover mx-auto border-2 border-orange-500/60"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-orange-500/20 text-orange-400 flex items-center justify-center text-2xl font-bold mx-auto">
                      {String(student.name || "S").charAt(0)}
                    </div>
                  )}
                  <h3 className="font-bold text-lg">{student.name}</h3>
                  {student.role && (
                    <p className="text-xs text-orange-400">{student.role}</p>
                  )}
                  {student.age && (
                    <p className="text-xs text-slate-400">Age: {student.age}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* سكشن مشاريع الطلاب (يظهر بعد سكشن الطلاب) */}
      {showcaseProjects.length > 0 && (
        <section className="py-16 bg-slate-900 text-white">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold mb-2">مشاريع طلابنا</h2>
            <p className="text-slate-400 mb-8">
              نماذج حقيقية من تطبيقات وألعاب طوّرها طلاب Code School.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {showcaseProjects.map((proj: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-950 border border-white/10 overflow-hidden"
                >
                  {proj.image && (
                    <img
                      src={proj.image}
                      alt={proj.title}
                      className="w-full h-44 object-cover"
                    />
                  )}
                  <div className="p-5 space-y-1.5">
                    {proj.platform && (
                      <span className="inline-block text-xs px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-400">
                        {proj.platform}
                      </span>
                    )}
                    <h3 className="font-bold text-lg">{proj.title}</h3>
                    {proj.studentName && (
                      <p className="text-xs text-slate-400">
                        By {proj.studentName}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <AboutJourney />

      {/* سكشن الـ Highlights */}
      {highlights.length > 0 && (
        <section className="py-16 bg-slate-950 text-white">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold mb-2">مدرسة البرمجة في العمل</h2>
            <p className="text-slate-400 mb-8">
              لقطات ومشاريع ومسابقات من فعاليات Code School.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {highlights.map((hl: any, idx: number) => (
                <a
                  key={idx}
                  href={hl.videoUrl || "#"}
                  target={hl.videoUrl ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="rounded-2xl bg-slate-900 border border-white/10 overflow-hidden hover:border-orange-500/50 transition-colors"
                >
                  {hl.thumbnail && (
                    <img
                      src={hl.thumbnail}
                      alt={hl.title}
                      className="w-full h-40 object-cover"
                    />
                  )}
                  <div className="p-4 space-y-1">
                    <span className="text-xs font-semibold text-orange-400">
                      {hl.platform || "YT"}
                    </span>
                    <h3 className="font-bold text-base">{hl.title}</h3>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      <AboutCta />
    </main>
  );
}