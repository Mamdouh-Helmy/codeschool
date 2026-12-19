// components/Curriculum/curriculumShared.tsx
// أدوات خفيفة مشتركة (من غير gsap) عشان CurriculumTimeline ما يحمّلش StageModal إلا لما الزائر يفتح كورس.

export const STAGE_GLYPHS = ["</>", "{ }", "▶", "Aa", "★", "01"];

/** ألوان بلاطات المراحل (بتتكرر كل 6) — نفس اللي في StageModal */
export const TILE_COLORS = ["#FFB9A0", "#FEAF00", "#8FD1C9", "#FF6700", "#FFB9A0", "#FEAF00"];

/** الأرقام دايماً LTR عشان "9–12" ما تتعكسش جوه سياق عربي */
export function AgeNum({ value }: { value: string }) {
  return (
    <bdi dir="ltr" className="inline-block">
      {value}
    </bdi>
  );
}

/**
 * بيفصل أي صيغة للسن لرقم + وحدة، بالعربي والإنجليزي:
 *  "9–12 سنة"   → { num: "9–12", unit: "سنة" }
 *  "Ages 11–12" → { num: "11–12", unit: "years" }
 *  "6-7 years"  → { num: "6–7", unit: "years" }
 * الوحدة بتتظبط على لغة الصفحة (لو الداتا جاية بلغة تانية بنستخدم الافتراضي).
 */
export function parseAge(label: string | undefined | null, isAr: boolean): { num: string; unit: string } {
  const fallbackUnit = isAr ? "سنة" : "years";
  const s = (label || "").trim();
  if (!s) return { num: "", unit: "" };

  const m = s.match(/[\d٠-٩]+(?:\s*[–—-]\s*[\d٠-٩]+)?\+?/);
  if (!m || m.index === undefined) return { num: s, unit: "" };

  const num = m[0].replace(/\s*[–—-]\s*/, "–").replace(/\s+/g, "");

  let rest = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`
    .replace(/\bages?\b/gi, " ")
    .replace(/[()·.:,\-–—]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // لو الوحدة بلغة غير لغة الصفحة نرجع للافتراضي
  const restIsArabic = /[\u0600-\u06FF]/.test(rest);
  if (!rest || restIsArabic !== isAr) rest = fallbackUnit;

  return { num, unit: rest };
}