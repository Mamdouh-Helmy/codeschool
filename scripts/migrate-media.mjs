// scripts/migrate-media.mjs
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";

const MONGODB_URI = process.env.MONGODB_URI;
const CLOUDINARY_CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;

const missing = [
  ["MONGODB_URI", MONGODB_URI],
  ["NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", CLOUDINARY_CLOUD_NAME],
  ["CLOUDINARY_API_KEY", CLOUDINARY_API_KEY],
  ["CLOUDINARY_API_SECRET", CLOUDINARY_API_SECRET],
]
  .filter(([, v]) => !v)
  .map(([k]) => k);

if (missing.length) {
  console.error("❌ ناقص متغيرات بيئة:", missing.join(", "));
  process.exit(1);
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
});

await mongoose.connect(MONGODB_URI, { dbName: "codeschool" });

const targets = [
  { col: "curriculumstages", field: "media_url" },
  { col: "curriculumcategories", field: "cover_image" },
];

let done = 0;
let failed = 0;

for (const { col, field } of targets) {
  const coll = mongoose.connection.collection(col);
  const total = await coll.countDocuments({ [field]: /^data:/ });
  console.log(`\n${col}.${field}: لقيت ${total} صورة base64`);

  const cursor = coll.find({ [field]: /^data:/ }, { projection: { [field]: 1 } });
  for await (const doc of cursor) {
    try {
      const res = await cloudinary.uploader.upload(doc[field], {
        folder: "curriculum-migrated",
        resource_type: "image",
      });
      await coll.updateOne({ _id: doc._id }, { $set: { [field]: res.secure_url } });
      done++;
      console.log(`✅ ${String(doc._id)} → ${res.secure_url}`);
    } catch (err) {
      failed++;
      console.error(`❌ ${String(doc._id)}:`, err?.message || err);
    }
  }
}

console.log(`\nخلصت. نجح: ${done} | فشل: ${failed}`);
await mongoose.disconnect();
process.exit(0);