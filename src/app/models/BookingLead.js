import mongoose from "mongoose";

const BookingLeadSchema = new mongoose.Schema(
  {
    requestKey: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    eventType: {
      type: String,
      enum: ["booking_confirmed", "whatsapp_click"],
      required: true,
      index: true,
    },
    planId: {
      type: String,
      required: true,
    },
    planName: {
      type: String,
      default: "",
    },
    price: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: "EGP",
    },
    parentName: {
      type: String,
      trim: true,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    locale: {
      type: String,
      enum: ["ar", "en"],
      default: "ar",
    },
    source: {
      type: String,
      enum: ["mobile", "desktop"],
      default: "mobile",
    },
  },
  { timestamps: true },
);

BookingLeadSchema.index({ eventType: 1, createdAt: -1 });

export default mongoose.models.BookingLead ||
  mongoose.model("BookingLead", BookingLeadSchema);
