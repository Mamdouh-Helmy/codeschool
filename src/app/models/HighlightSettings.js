import mongoose from "mongoose";

const HighlightSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "main",
      unique: true,
    },
    stats: [
      {
        number: { type: String, required: true },
        label_ar: { type: String, default: "" },
        label_en: { type: String, default: "" },
      },
    ],
    stories: [
      {
        title_ar: { type: String, required: true },
        title_en: { type: String, default: "" },
        url: { type: String, required: true },
        thumb: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true },
);

export default mongoose.models.HighlightSettings ||
  mongoose.model("HighlightSettings", HighlightSettingsSchema);
