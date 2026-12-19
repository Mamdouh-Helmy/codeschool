// scripts/migrate-media.mjs
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

await mongoose.connect(process.env.MONGODB_URI, { dbName: "codeschool" });

const targets = [
  { col: "curriculumstages", field: "media_url" },
  { col: "curriculumcategories", field: "cover_image" },
];

for (const { col, field } of targets) {
  const coll = mongoose.connection.collection(col);
  const cursor = coll.find({ [field]: /^data:/ }, { projection: { [field]: 1 } });
  for await (const doc of cursor) {
    const res = await cloudinary.uploader.upload(doc[field], { folder: "curriculum-migrated" });
    await coll.updateOne({ _id: doc._id }, { $set: { [field]: res.secure_url } });
    console.log(col, String(doc._id), "→", res.secure_url);
  }
}
process.exit(0);