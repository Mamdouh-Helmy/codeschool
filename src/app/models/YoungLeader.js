import mongoose from "mongoose";

const YoungLeaderSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Student name is required"],
      trim: true,
    },
    title: {
      type: String,
      trim: true,
      default: "",
    },
    age: {
      type: String,
      trim: true,
      default: "",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    image: {
      type: String,
      trim: true,
      default: "",
    },
    video: {
      type: String,
      trim: true,
      default: "",
    },
    portfolioLink: {
      type: String,
      trim: true,
      default: "",
    },
    featured: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

YoungLeaderSchema.index({ featured: 1, order: 1, createdAt: -1 });

export default mongoose.models.YoungLeader ||
  mongoose.model("YoungLeader", YoungLeaderSchema);
