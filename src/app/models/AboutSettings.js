import mongoose from "mongoose";

const AboutSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "main",
      unique: true,
    },
    heroTitle: { type: String, default: "عن Code School" },
    heroSubtitle: {
      type: String,
      default: "نُعدّ جيلاً جديداً من المبرمجين الصغار وقادة التكنولوجيا.",
    },
    storyTitle: { type: String, default: "قصتنا" },
    storyText: { type: String, default: "" },
    stats: [
      {
        label: { type: String, required: true },
        value: { type: String, required: true },
      },
    ],
    // سكشن تعرف على قادة التكنولوجيا الصغار (الطلاب)
    youngLeaders: [
      {
        name: { type: String, required: true },
        role: { type: String, default: "" },
        image: { type: String, default: "" },
        age: { type: String, default: "" },
      },
    ],
    // سكشن المشاريع (يظهر بعد سكشن الطلاب)
    showcaseProjects: [
      {
        title: { type: String, required: true },
        studentName: { type: String, default: "" },
        image: { type: String, default: "" },
        videoUrl: { type: String, default: "" },
        platform: { type: String, default: "" },
      },
    ],
    // سكشن الـ Highlights (مدرسة البرمجة في العمل)
    highlights: [
      {
        title: { type: String, required: true },
        platform: { type: String, default: "YT" },
        videoUrl: { type: String, default: "" },
        thumbnail: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true },
);

export default mongoose.models.AboutSettings ||
  mongoose.model("AboutSettings", AboutSettingsSchema);
