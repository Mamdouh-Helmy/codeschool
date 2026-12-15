import mongoose from "mongoose";

const CurriculumCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, "Category slug is required"],
      trim: true,
      lowercase: true,
      unique: true,
    },
    cover_image: {
      type: String,
      trim: true,
      default: "",
    },
    color: {
      type: String,
      trim: true,
      default: "#f97316",
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

CurriculumCategorySchema.index({ order: 1, createdAt: 1 });

export default mongoose.models.CurriculumCategory ||
  mongoose.model("CurriculumCategory", CurriculumCategorySchema);
