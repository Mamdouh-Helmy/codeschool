// models/AgeCategory.js
import mongoose from 'mongoose';

const AgeCategorySchema = new mongoose.Schema({
  age_range: {
    type: {
      en: { type: String, required: true },
      ar: { type: String, required: true }
    },
    required: true
  },
  name_en: {
    type: String,
    required: true,
    maxlength: 100
  },
  name_ar: {
    type: String,
    required: true,
    maxlength: 100
  },
  description_en: {
    type: String,
    required: true,
    maxlength: 500
  },
  description_ar: {
    type: String,
    required: true,
    maxlength: 500
  },
  order: {
    type: Number,
    required: true,
    min: 1,
    max: 10
  },
  is_active: {
    type: Boolean,
    default: true
  },
  icon: {
    type: String,
    default: '👶'
  }
}, {
  timestamps: true
});

export default mongoose.models.AgeCategory ||
  mongoose.model('AgeCategory', AgeCategorySchema);