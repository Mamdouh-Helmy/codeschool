import mongoose from "mongoose";

const AboutSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "main",
      unique: true,
    },
    ar: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    en: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true },
);

export default mongoose.models.AboutSettings ||
  mongoose.model("AboutSettings", AboutSettingsSchema);
